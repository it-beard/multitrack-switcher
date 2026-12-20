import assert from "node:assert/strict";
import { test } from "node:test";

import { boxSmooth, detectActivity, maskToPhrases, speechThreshold } from "../src/core/activity.ts";
import { DEFAULT_DETECTION, type Envelope, type Interval } from "../src/core/types.ts";
import { memorySource, wavEnvelope } from "../src/core/wav.ts";
import { encodeWav, mismatchSec, synthMicrophones, type SynthOptions } from "./synth.ts";

async function envelopes(options: SynthOptions): Promise<Envelope[]> {
  const microphones = synthMicrophones(options);
  return Promise.all(microphones.map((samples) => wavEnvelope(memorySource(encodeWav(samples, { sampleRate: options.sampleRate ?? 16000 })))));
}

async function detect(options: SynthOptions, settings = DEFAULT_DETECTION) {
  const list = await envelopes(options);
  return detectActivity(
    list.map((envelope, i) => ({ id: `S${i + 1}`, envelope })),
    settings,
  );
}

// Alice and Bob take turns; Bob interrupts once (overlap from 21 to 23).
const ALICE: Interval[] = [
  { start: 1, end: 9 },
  { start: 15, end: 23 },
  { start: 31, end: 36 },
];
const BOB: Interval[] = [
  { start: 9.5, end: 14.5 },
  { start: 21, end: 30 },
  { start: 37, end: 39 },
];
const DURATION = 40;

test("finds each speaker's phrases despite microphone bleed", async () => {
  const [alice, bob] = await detect({ durationSec: DURATION, speakers: [{ talk: ALICE }, { talk: BOB }], bleedDb: 12 });
  assert.ok(mismatchSec(alice.phrases, ALICE, DURATION) < 1, `alice off by ${mismatchSec(alice.phrases, ALICE, DURATION)} s`);
  assert.ok(mismatchSec(bob.phrases, BOB, DURATION) < 1, `bob off by ${mismatchSec(bob.phrases, BOB, DURATION)} s`);
  assert.equal(alice.phrases.length, 3);
  assert.equal(bob.phrases.length, 3);
  // The simultaneous stretch is seen in both microphones.
  assert.ok(alice.phrases[1].end > 22.5 && bob.phrases[1].start < 21.5);
});

test("works without bleed (remote recordings) and with heavy bleed", async () => {
  for (const bleedDb of [80, 20, 8]) {
    const [alice, bob] = await detect({ durationSec: DURATION, speakers: [{ talk: ALICE }, { talk: BOB }], bleedDb });
    assert.ok(mismatchSec(alice.phrases, ALICE, DURATION) < 1.2, `bleed ${bleedDb}: alice ${mismatchSec(alice.phrases, ALICE, DURATION)}`);
    assert.ok(mismatchSec(bob.phrases, BOB, DURATION) < 1.2, `bleed ${bleedDb}: bob ${mismatchSec(bob.phrases, BOB, DURATION)}`);
  }
});

test("copes with uneven microphone gain and a quiet speaker", async () => {
  // Bob's microphone is 14 dB down, so Alice's bleed in it is as loud as Bob.
  const gain = await detect({ durationSec: DURATION, speakers: [{ talk: ALICE }, { talk: BOB }], bleedDb: 14, micGainDb: [0, -14] });
  assert.ok(mismatchSec(gain[0].phrases, ALICE, DURATION) < 1.2, `alice ${mismatchSec(gain[0].phrases, ALICE, DURATION)}`);
  assert.ok(mismatchSec(gain[1].phrases, BOB, DURATION) < 1.2, `bob ${mismatchSec(gain[1].phrases, BOB, DURATION)}`);

  const quiet = await detect({ durationSec: DURATION, speakers: [{ talk: ALICE, level: 0.3 }, { talk: BOB, level: 0.08 }], bleedDb: 18 });
  assert.ok(mismatchSec(quiet[0].phrases, ALICE, DURATION) < 1.2);
  assert.ok(mismatchSec(quiet[1].phrases, BOB, DURATION) < 1.2);
});

test("a microphone nobody talks into stays silent", async () => {
  const [alice, bob, spare] = await detect({
    durationSec: DURATION,
    speakers: [{ talk: ALICE }, { talk: BOB }, { talk: [] }],
    bleedDb: 12,
  });
  assert.ok(spare.talkSec < 0.5, `spare microphone reported ${spare.talkSec} s of speech`);
  assert.ok(mismatchSec(alice.phrases, ALICE, DURATION) < 1);
  assert.ok(mismatchSec(bob.phrases, BOB, DURATION) < 1);
});

test("a single microphone still works", async () => {
  const [alice] = await detect({ durationSec: DURATION, speakers: [{ talk: ALICE }] });
  assert.ok(mismatchSec(alice.phrases, ALICE, DURATION) < 0.8);
});

test("sensitivity moves the threshold", async () => {
  const list = await envelopes({ durationSec: DURATION, speakers: [{ talk: ALICE }, { talk: BOB }] });
  const inputs = list.map((envelope, i) => ({ id: `S${i}`, envelope }));
  const normal = detectActivity(inputs, DEFAULT_DETECTION);
  const keen = detectActivity(inputs, { ...DEFAULT_DETECTION, sensitivityDb: 6 });
  assert.equal(keen[0].thresholdDb, normal[0].thresholdDb - 6);
});

test("threshold stays between the noise floor and the speech level", () => {
  // Ordinary room, gated track, noisy track.
  for (const [floor, peak] of [[-62, -14], [-120, -12], [-38, -16], [-70, -30]] as const) {
    const threshold = speechThreshold(floor, peak);
    assert.ok(threshold <= peak - 15, `${floor}/${peak}: ${threshold}`);
    assert.ok(threshold >= peak - 40, `${floor}/${peak}: ${threshold}`);
  }
  assert.equal(speechThreshold(-62, -14), -42.8);
  assert.equal(speechThreshold(-120, -12), -52);
});

test("short gaps are bridged and blips removed", () => {
  const mask = new Uint8Array(1000);
  mask.fill(1, 100, 200); // 1.0 - 2.0
  mask.fill(1, 220, 300); // 2.2 - 3.0, gap of 0.2 s
  mask.fill(1, 500, 505); // a click
  mask.fill(1, 700, 800); // 7.0 - 8.0
  const phrases = maskToPhrases(mask, 0.01, 0.35, 0.18);
  assert.deepEqual(
    phrases.map((p) => [Number(p.start.toFixed(2)), Number(p.end.toFixed(2))]),
    [[1, 3], [7, 8]],
  );
});

test("smoothing keeps the average and handles the edges", () => {
  const values = new Float32Array([0, 0, 10, 0, 0]);
  const smooth = boxSmooth(values, 1);
  assert.deepEqual([...smooth].map((v) => Number(v.toFixed(3))), [0, 3.333, 3.333, 3.333, 0]);
  assert.deepEqual([...boxSmooth(values, 0)], [...values]);
  assert.equal(boxSmooth(new Float32Array(0), 3).length, 0);
});
