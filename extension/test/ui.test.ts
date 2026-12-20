import assert from "node:assert/strict";
import { test } from "node:test";

import { cameraDefs, defaultMapping, drawable, mappingProblem, sanitizeMapping, setMic, sliceEnvelope, type TrackLike } from "../src/ui/layout.ts";
import { DEFAULT_SETTINGS, matchingPace, PACES, sanitizeSettings, toDetection, toDirector, withPace } from "../src/ui/settings.ts";

const tracks = (prefix: string, clips: number[]): TrackLike[] => clips.map((count, index) => ({ index, label: `${prefix}${index + 1}`, clips: count }));

test("guesses the usual podcast layout", () => {
  // Two speakers and a wide camera; A3 is music without a camera of its own.
  const mapping = defaultMapping(tracks("V", [1, 1, 1]), tracks("A", [1, 1]));
  assert.deepEqual(mapping, { mics: [0, 1], roles: { 0: "mic:0", 1: "mic:1", 2: "wide" } });
  assert.equal(mappingProblem(mapping), null);
  assert.deepEqual(cameraDefs(mapping), [
    { id: "v0", shows: ["a0"], wide: false },
    { id: "v1", shows: ["a1"], wide: false },
    { id: "v2", shows: [], wide: true },
  ]);

  // Empty tracks are skipped, extra audio tracks are not microphones.
  const sparse = defaultMapping(tracks("V", [1, 0, 2]), tracks("A", [0, 3, 1, 1]));
  assert.deepEqual(sparse, { mics: [1, 2], roles: { 0: "mic:1", 2: "mic:2" } });
});

test("a stored mapping is fitted to the tracks that exist now", () => {
  const video = tracks("V", [1, 1]);
  const audio = tracks("A", [1, 1]);
  const stored = { mics: [1, 0, 7, 1, "x"], roles: { 0: "mic:1", 1: "mic:7", 5: "wide" } };
  assert.deepEqual(sanitizeMapping(stored, video, audio), { mics: [0, 1], roles: { 0: "mic:1", 1: "none" } });
  assert.equal(sanitizeMapping(null, video, audio), null);
  assert.equal(sanitizeMapping({ mics: "all" }, video, audio), null);
});

test("unticking a microphone releases its cameras", () => {
  const mapping = { mics: [0, 1], roles: { 0: "mic:0", 1: "mic:1", 2: "wide" } };
  const without = setMic(mapping, 1, false);
  assert.deepEqual(without, { mics: [0], roles: { 0: "mic:0", 1: "none", 2: "wide" } });
  assert.deepEqual(setMic(without, 3, true).mics, [0, 3]);
});

test("explains what is missing from a mapping", () => {
  assert.match(mappingProblem({ mics: [], roles: { 0: "wide", 1: "wide" } })!, /microphone/);
  assert.match(mappingProblem({ mics: [0], roles: { 0: "mic:0" } })!, /two cameras/);
  assert.match(mappingProblem({ mics: [0], roles: { 0: "wide", 1: "wide" } })!, /speaker/);
  assert.equal(mappingProblem({ mics: [0], roles: { 0: "mic:0", 1: "wide" } }), null);
  // Two cameras on one speaker are fine: they take turns.
  assert.equal(mappingProblem({ mics: [0], roles: { 0: "mic:0", 1: "mic:0" } }), null);
});

test("cuts the part of the audio that a clip shows", () => {
  const envelope = { hopSec: 0.5, db: Float32Array.from([-10, -20, -30, -40]) };
  assert.deepEqual([...sliceEnvelope(envelope, 0.5, 1).db], [-20, -30]);
  // Past the end of the audio there is silence.
  assert.deepEqual([...sliceEnvelope(envelope, 1.5, 1.5).db], [-40, -120, -120]);
  assert.deepEqual([...sliceEnvelope(envelope, 60, 1).db], [-120, -120]);
});

test("thins out phrases for drawing without losing coverage", () => {
  const phrases = Array.from({ length: 1000 }, (_, i) => ({ start: i, end: i + 0.5 }));
  const drawn = drawable(phrases, 1000, 100);
  assert.ok(drawn.length <= 100);
  assert.equal(drawn[0].start, 0);
  assert.equal(drawn[drawn.length - 1].end, 999.5);
  assert.deepEqual(drawable(phrases.slice(0, 3), 1000), phrases.slice(0, 3));
});

test("repairs settings from storage", () => {
  assert.deepEqual(sanitizeSettings(null), DEFAULT_SETTINGS);
  const repaired = sanitizeSettings({ minShotSec: "3,5", maxShotSec: 99999, cutawaySource: "sideways", duplicate: "yes", sensitivityDb: "abc", offScreen: "delete", unknown: 1 });
  assert.equal(repaired.minShotSec, 3.5);
  assert.equal(repaired.maxShotSec, 600);
  assert.equal(repaired.cutawaySource, DEFAULT_SETTINGS.cutawaySource);
  assert.equal(repaired.duplicate, DEFAULT_SETTINGS.duplicate);
  assert.equal(repaired.sensitivityDb, 0);
  assert.equal(repaired.offScreen, "delete");
  assert.ok(!("unknown" in repaired));
});

test("pace presets set the numbers and are recognised again", () => {
  assert.equal(matchingPace(DEFAULT_SETTINGS), "balanced");
  const lively = withPace(DEFAULT_SETTINGS, "lively");
  assert.equal(lively.minShotSec, PACES.lively.minShotSec);
  assert.equal(matchingPace(lively), "lively");
  assert.equal(matchingPace({ ...lively, minShotSec: 1.3 }), "custom");
  assert.deepEqual(withPace(lively, "custom"), { ...lively, pace: "custom" });
});

test("translates settings for the engine", () => {
  const director = toDirector({ ...DEFAULT_SETTINGS, cutLeadMs: 200, overlapMinSec: 0, cutawaySource: "off" });
  assert.equal(director.cutLeadSec, 0.2);
  assert.equal(director.overlapToWide, false);
  assert.equal(director.maxShotSec, 0, "no cutaways");
  assert.equal(toDirector(DEFAULT_SETTINGS).cutawaySource, "mixed");
  assert.deepEqual(toDetection({ ...DEFAULT_SETTINGS, sensitivityDb: 3, bleedMarginDb: 9 }).sensitivityDb, 3);
});
