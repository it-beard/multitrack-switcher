import assert from "node:assert/strict";
import { test } from "node:test";

import { memorySource, readWavFormat, wavEnvelope, WavError } from "../src/core/wav.ts";
import { encodeWav } from "./synth.ts";

function sine(frequency: number, amplitude: number, seconds: number, sampleRate: number): Float32Array {
  const out = new Float32Array(Math.round(seconds * sampleRate));
  for (let i = 0; i < out.length; i++) out[i] = amplitude * Math.sin((2 * Math.PI * frequency * i) / sampleRate);
  return out;
}

test("reads the format of a plain 16 bit file", async () => {
  const wav = encodeWav(sine(1000, 0.5, 1, 16000));
  const format = await readWavFormat(memorySource(wav));
  assert.equal(format.sampleRate, 16000);
  assert.equal(format.channels, 1);
  assert.equal(format.bitsPerSample, 16);
  assert.equal(format.float, false);
  assert.equal(format.dataOffset, 44);
  assert.ok(Math.abs(format.durationSec - 1) < 1e-9);
});

test("skips chunks that sit before the audio data", async () => {
  const wav = encodeWav(sine(1000, 0.5, 1, 48000), { sampleRate: 48000, junkBytes: 70001, channels: 2 });
  const format = await readWavFormat(memorySource(wav));
  assert.equal(format.channels, 2);
  assert.equal(format.dataOffset, 44 + 8 + 70002);
  assert.ok(Math.abs(format.durationSec - 1) < 1e-9);
});

test("measures the same level whatever the sample format", async () => {
  // A 0.5 amplitude sine has an RMS of 0.5 / sqrt(2) = -9.03 dBFS.
  const signal = sine(1000, 0.5, 2, 48000);
  const variants = [
    encodeWav(signal, { sampleRate: 48000, bits: 16 }),
    encodeWav(signal, { sampleRate: 48000, bits: 24 }),
    encodeWav(signal, { sampleRate: 48000, bits: 32 }),
    encodeWav(signal, { sampleRate: 48000, float: true }),
    encodeWav(signal, { sampleRate: 48000, bits: 16, channels: 2 }),
    encodeWav(signal, { sampleRate: 48000, bits: 24, channels: 2, junkBytes: 33 }),
  ];
  for (const wav of variants) {
    // An odd chunk size forces reads that are not aligned to the sample width.
    const envelope = await wavEnvelope(memorySource(wav), { chunkBytes: 4096 * 6 });
    assert.equal(envelope.db.length, 200);
    assert.ok(Math.abs(envelope.hopSec - 0.01) < 1e-12);
    const middle = envelope.db[100];
    assert.ok(Math.abs(middle - -9.03) < 0.2, `expected about -9.03 dB, got ${middle}`);
  }
});

test("silence reads as the floor and rumble is filtered out", async () => {
  const silent = await wavEnvelope(memorySource(encodeWav(new Float32Array(16000))));
  assert.ok(silent.db.every((value) => value <= -110));

  // 20 Hz rumble at full scale must not look like speech.
  const rumble = await wavEnvelope(memorySource(encodeWav(sine(20, 0.9, 2, 16000))));
  assert.ok(rumble.db[100] < -14, `rumble should be attenuated, got ${rumble.db[100]}`);
});

test("survives a file that is shorter than its header claims", async () => {
  const wav = encodeWav(sine(1000, 0.5, 1, 16000));
  const truncated = wav.subarray(0, 44 + 16001);
  const envelope = await wavEnvelope(memorySource(truncated));
  assert.equal(envelope.db.length, 50);
});

test("rejects files that are not WAV", async () => {
  await assert.rejects(() => readWavFormat(memorySource(new Uint8Array(64))), WavError);
  const compressed = encodeWav(sine(1000, 0.5, 0.1, 16000));
  new DataView(compressed.buffer).setUint16(20, 85, true); // MP3 in a WAV container
  await assert.rejects(() => readWavFormat(memorySource(compressed)), /Unsupported WAV encoding/);
});

test("reports progress and can be cancelled", async () => {
  const wav = encodeWav(sine(1000, 0.5, 2, 16000));
  const seen: number[] = [];
  await wavEnvelope(memorySource(wav), { chunkBytes: 8000, onProgress: (f) => seen.push(f) });
  assert.ok(seen.length >= 8);
  assert.equal(seen[seen.length - 1], 1);
  await assert.rejects(() => wavEnvelope(memorySource(wav), { isCancelled: () => true }), /Cancelled/);
});
