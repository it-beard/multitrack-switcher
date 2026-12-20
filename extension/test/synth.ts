/**
 * Synthetic conversations for the tests: speech-like noise bursts per
 * speaker, mixed into one WAV per microphone with room noise and bleed.
 */

import type { Interval } from "../src/core/types.ts";

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SynthSpeaker {
  /** When this person talks, in seconds. */
  talk: Interval[];
  /** Peak amplitude of the voice in their own microphone (0..1). */
  level?: number;
}

export interface SynthOptions {
  sampleRate?: number;
  durationSec: number;
  speakers: SynthSpeaker[];
  /** dB by which a voice is quieter in the other microphones. */
  bleedDb?: number;
  /** Room noise in dBFS. */
  noiseDb?: number;
  /** Gain per microphone in dB, to simulate uneven gain staging. */
  micGainDb?: number[];
  seed?: number;
}

/** One dry voice signal: noise shaped by a syllable rhythm. */
function voice(talk: Interval[], durationSec: number, sampleRate: number, level: number, random: () => number): Float32Array {
  const out = new Float32Array(Math.round(durationSec * sampleRate));
  let low = 0;
  for (const phrase of talk) {
    const from = Math.round(phrase.start * sampleRate);
    const to = Math.min(out.length, Math.round(phrase.end * sampleRate));
    for (let i = from; i < to; i++) {
      const t = (i - from) / sampleRate;
      // ~4 syllables per second, never fully silent inside a phrase.
      const syllable = 0.35 + 0.65 * Math.abs(Math.sin(Math.PI * 4 * t));
      // Crude low pass keeps the energy in the speech band.
      low += 0.35 * ((random() * 2 - 1) - low);
      out[i] = level * syllable * low * 2.2;
    }
  }
  return out;
}

/** Returns one mono Float32Array per microphone. */
export function synthMicrophones(options: SynthOptions): Float32Array[] {
  const sampleRate = options.sampleRate ?? 16000;
  const random = mulberry32(options.seed ?? 1);
  const bleed = Math.pow(10, -(options.bleedDb ?? 15) / 20);
  const noise = Math.pow(10, (options.noiseDb ?? -62) / 20);
  const delay = Math.round(0.003 * sampleRate); // ~1 m between people
  const voices = options.speakers.map((s) => voice(s.talk, options.durationSec, sampleRate, s.level ?? 0.25, random));
  const length = voices[0]?.length ?? Math.round(options.durationSec * sampleRate);

  return options.speakers.map((_, mic) => {
    const gain = Math.pow(10, (options.micGainDb?.[mic] ?? 0) / 20);
    const out = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      let sample = (random() * 2 - 1) * noise * 1.7;
      for (let v = 0; v < voices.length; v++) {
        if (v === mic) sample += voices[v][i];
        else if (bleed > 0 && i >= delay) sample += voices[v][i - delay] * bleed;
      }
      out[i] = Math.max(-1, Math.min(1, sample * gain));
    }
    return out;
  });
}

export interface WavEncodeOptions {
  sampleRate?: number;
  bits?: 16 | 24 | 32;
  float?: boolean;
  channels?: number;
  /** Extra chunk inserted before `data`, like the ones editors write. */
  junkBytes?: number;
}

/** Encodes mono samples as a WAV file (the signal is copied to all channels). */
export function encodeWav(samples: Float32Array, options: WavEncodeOptions = {}): Uint8Array {
  const sampleRate = options.sampleRate ?? 16000;
  const channels = options.channels ?? 1;
  const float = options.float ?? false;
  const bits = float ? 32 : (options.bits ?? 16);
  const bytesPerSample = bits / 8;
  const blockAlign = bytesPerSample * channels;
  const dataBytes = samples.length * blockAlign;
  const junk = options.junkBytes ?? 0;
  const junkChunk = junk > 0 ? 8 + junk + (junk & 1) : 0;
  const bytes = new Uint8Array(44 + junkChunk + dataBytes);
  const view = new DataView(bytes.buffer);
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) bytes[offset + i] = text.charCodeAt(i);
  };

  ascii(0, "RIFF");
  view.setUint32(4, bytes.length - 8, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, float ? 3 : 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bits, true);
  let offset = 36;
  if (junk > 0) {
    ascii(offset, "JUNK");
    view.setUint32(offset + 4, junk, true);
    offset += junkChunk;
  }
  ascii(offset, "data");
  view.setUint32(offset + 4, dataBytes, true);
  offset += 8;

  for (let i = 0; i < samples.length; i++) {
    const x = Math.max(-1, Math.min(1, samples[i]));
    for (let c = 0; c < channels; c++, offset += bytesPerSample) {
      if (float) view.setFloat32(offset, x, true);
      else if (bits === 16) view.setInt16(offset, Math.round(x * 32767), true);
      else if (bits === 32) view.setInt32(offset, Math.round(x * 2147483647), true);
      else {
        const v = Math.round(x * 8388607);
        bytes[offset] = v & 0xff;
        bytes[offset + 1] = (v >> 8) & 0xff;
        bytes[offset + 2] = (v >> 16) & 0xff;
      }
    }
  }
  return bytes;
}

/** Seconds during which exactly one of the two interval lists is "on". */
export function mismatchSec(a: Interval[], b: Interval[], durationSec: number, stepSec = 0.01): number {
  const on = (list: Interval[], t: number) => list.some((p) => p.start <= t && t < p.end);
  let mismatch = 0;
  for (let t = stepSec / 2; t < durationSec; t += stepSec) {
    if (on(a, t) !== on(b, t)) mismatch += stepSec;
  }
  return mismatch;
}
