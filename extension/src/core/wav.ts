/**
 * Streaming WAV reader that turns a file of any length into a loudness
 * envelope without ever holding the audio in memory.
 *
 * Handles what Premiere, Audition and field recorders actually write:
 * PCM 8/16/24/32 bit, IEEE float 32/64 bit, WAVE_FORMAT_EXTENSIBLE, any
 * channel count, extra chunks before `data`, RF64 and unfinished headers.
 */

import type { Envelope } from "./types.ts";

/** Random access to the bytes of a file. */
export interface ByteSource {
  size: number;
  /** Returns up to `length` bytes starting at `position`. */
  read(position: number, length: number): Promise<Uint8Array>;
}

export interface WavFormat {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  /** Bytes per sample frame (all channels). */
  blockAlign: number;
  float: boolean;
  dataOffset: number;
  dataBytes: number;
  durationSec: number;
}

export class WavError extends Error {}

const FORMAT_PCM = 1;
const FORMAT_FLOAT = 3;
const FORMAT_EXTENSIBLE = 0xfffe;

function tag(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
}

function view(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

export async function readWavFormat(source: ByteSource): Promise<WavFormat> {
  if (source.size < 12) throw new WavError("The file is too short to be a WAV file.");
  const riff = await source.read(0, 12);
  const container = tag(riff, 0);
  if ((container !== "RIFF" && container !== "RF64") || tag(riff, 8) !== "WAVE") {
    throw new WavError("Not a WAV file (no RIFF/WAVE header).");
  }

  let position = 12;
  let fmt: Omit<WavFormat, "dataOffset" | "dataBytes" | "durationSec"> | null = null;
  let rf64DataBytes = -1;

  // Walk the chunk list. Chunks are word aligned.
  while (position + 8 <= source.size) {
    const header = await source.read(position, 8);
    if (header.byteLength < 8) break;
    const id = tag(header, 0);
    const size = view(header).getUint32(4, true);
    const body = position + 8;

    if (id === "ds64") {
      const ds = view(await source.read(body, 28));
      // riffSize (8), dataSize (8), sampleCount (8)
      rf64DataBytes = ds.getUint32(8, true) + ds.getUint32(12, true) * 4294967296;
    } else if (id === "fmt ") {
      const f = view(await source.read(body, Math.min(size, 40)));
      let formatTag = f.getUint16(0, true);
      const channels = f.getUint16(2, true);
      const sampleRate = f.getUint32(4, true);
      const blockAlign = f.getUint16(12, true);
      const bitsPerSample = f.getUint16(14, true);
      if (formatTag === FORMAT_EXTENSIBLE && f.byteLength >= 26) {
        // The real format is the first two bytes of the sub format GUID.
        formatTag = f.getUint16(24, true);
      }
      if (formatTag !== FORMAT_PCM && formatTag !== FORMAT_FLOAT) {
        throw new WavError(`Unsupported WAV encoding (format tag ${formatTag}). Use PCM or float WAV.`);
      }
      if (!channels || !sampleRate || !bitsPerSample) {
        throw new WavError("The WAV header is damaged (zero channels, rate or bit depth).");
      }
      const float = formatTag === FORMAT_FLOAT;
      const okBits = float ? [32, 64] : [8, 16, 24, 32];
      if (!okBits.includes(bitsPerSample)) {
        throw new WavError(`Unsupported WAV bit depth: ${bitsPerSample}${float ? " float" : ""}.`);
      }
      fmt = {
        sampleRate,
        channels,
        bitsPerSample,
        blockAlign: blockAlign || (channels * bitsPerSample) / 8,
        float,
      };
    } else if (id === "data") {
      if (!fmt) throw new WavError("The WAV file has audio data before its format description.");
      const available = source.size - body;
      let dataBytes = size;
      // 0 and 0xFFFFFFFF mean "unknown": streamed or RF64 files.
      if (size === 0xffffffff || size === 0) dataBytes = rf64DataBytes > 0 ? rf64DataBytes : available;
      dataBytes = Math.min(dataBytes, available);
      dataBytes -= dataBytes % fmt.blockAlign;
      return {
        ...fmt,
        dataOffset: body,
        dataBytes,
        durationSec: dataBytes / fmt.blockAlign / fmt.sampleRate,
      };
    }
    position = body + size + (size & 1);
  }
  throw new WavError("The WAV file contains no audio data.");
}

export interface EnvelopeOptions {
  /** Target length of one envelope value. Rounded to whole samples. */
  hopSec?: number;
  /** High pass corner that keeps rumble and DC out of the measurement. */
  highPassHz?: number;
  /** Bytes read per step. */
  chunkBytes?: number;
  onProgress?: (fraction: number) => void;
  /** Checked between chunks; return true to stop with a WavError. */
  isCancelled?: () => boolean;
}

/** Returns samples of `bytes` as numbers in [-1, 1], interleaved. */
function decode(bytes: Uint8Array, format: WavFormat): Float32Array | Float64Array {
  const bytesPerSample = format.bitsPerSample / 8;
  const count = Math.floor(bytes.byteLength / bytesPerSample);
  // Typed array views need an aligned start; copy when the chunk is not.
  const aligned = (width: number): ArrayBuffer => {
    const length = count * width;
    if (bytes.byteOffset % width === 0 && bytes.buffer instanceof ArrayBuffer) {
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + length);
    }
    const copy = new Uint8Array(length);
    copy.set(bytes.subarray(0, length));
    return copy.buffer;
  };

  if (format.float) {
    return format.bitsPerSample === 32 ? new Float32Array(aligned(4)) : new Float64Array(aligned(8));
  }
  const out = new Float32Array(count);
  switch (format.bitsPerSample) {
    case 8:
      for (let i = 0; i < count; i++) out[i] = (bytes[i] - 128) / 128;
      break;
    case 16: {
      const ints = new Int16Array(aligned(2));
      for (let i = 0; i < count; i++) out[i] = ints[i] / 32768;
      break;
    }
    case 24:
      for (let i = 0, p = 0; i < count; i++, p += 3) {
        const value = bytes[p] | (bytes[p + 1] << 8) | (bytes[p + 2] << 16);
        out[i] = ((value << 8) >> 8) / 8388608;
      }
      break;
    default: {
      const ints = new Int32Array(aligned(4));
      for (let i = 0; i < count; i++) out[i] = ints[i] / 2147483648;
    }
  }
  return out;
}

/**
 * Measures the loudness of a WAV file: one RMS value (all channels together)
 * per hop, after a gentle high pass.
 */
export async function wavEnvelope(source: ByteSource, options: EnvelopeOptions = {}): Promise<Envelope & { format: WavFormat }> {
  const format = await readWavFormat(source);
  const hopSamples = Math.max(1, Math.round(format.sampleRate * (options.hopSec ?? 0.01)));
  const hopSec = hopSamples / format.sampleRate;
  const totalFrames = format.dataBytes / format.blockAlign;
  const db = new Float32Array(Math.ceil(totalFrames / hopSamples));

  const channels = format.channels;
  // One pole high pass per channel: y[n] = a * (y[n-1] + x[n] - x[n-1]).
  const corner = options.highPassHz ?? 110;
  const a = 1 / (1 + (2 * Math.PI * corner) / format.sampleRate);
  const prevIn = new Float64Array(channels);
  const prevOut = new Float64Array(channels);

  const chunkBytes = Math.max(format.blockAlign, (options.chunkBytes ?? 4 << 20) - ((options.chunkBytes ?? 4 << 20) % format.blockAlign));
  let hop = 0;
  let inHop = 0;
  let energy = 0;
  const flush = () => {
    const meanSquare = energy / (inHop * channels);
    db[hop++] = Math.max(-120, 10 * Math.log10(meanSquare + 1e-12));
    inHop = 0;
    energy = 0;
  };

  for (let done = 0; done < format.dataBytes; ) {
    if (options.isCancelled?.()) throw new WavError("Cancelled.");
    const want = Math.min(chunkBytes, format.dataBytes - done);
    const bytes = await source.read(format.dataOffset + done, want);
    const usable = bytes.byteLength - (bytes.byteLength % format.blockAlign);
    if (usable <= 0) break; // file shorter than its header claims
    const samples = decode(usable === bytes.byteLength ? bytes : bytes.subarray(0, usable), format);
    const frames = samples.length / channels;

    for (let f = 0, i = 0; f < frames; f++) {
      for (let c = 0; c < channels; c++, i++) {
        const x = samples[i];
        const y = a * (prevOut[c] + x - prevIn[c]);
        prevIn[c] = x;
        prevOut[c] = y;
        energy += y * y;
      }
      if (++inHop === hopSamples) flush();
    }
    done += usable;
    options.onProgress?.(done / format.dataBytes);
  }
  if (inHop > 0) flush();

  return { hopSec, db: hop === db.length ? db : db.subarray(0, hop), format };
}

/** A ByteSource over bytes that are already in memory. */
export function memorySource(bytes: Uint8Array): ByteSource {
  return {
    size: bytes.byteLength,
    read: async (position, length) => bytes.subarray(position, Math.min(bytes.byteLength, position + length)),
  };
}
