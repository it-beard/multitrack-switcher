import assert from "node:assert/strict";
import { test } from "node:test";

import { buildTurns, planShots } from "../src/core/director.ts";
import { cameraRanges, planStats, snapToFrames, splitClip } from "../src/core/plan.ts";
import { DEFAULT_DIRECTOR, type CameraDef, type DirectorSettings, type Interval, type Shot, type SpeakerActivity } from "../src/core/types.ts";

function speaker(id: string, phrases: Array<[number, number]>): SpeakerActivity {
  const list: Interval[] = phrases.map(([start, end]) => ({ start, end }));
  return {
    id,
    phrases: list,
    noiseFloorDb: -60,
    speechPeakDb: -15,
    thresholdDb: -42,
    talkSec: list.reduce((sum, p) => sum + p.end - p.start, 0),
  };
}

const CAM_A: CameraDef = { id: "camA", shows: ["A"], wide: false };
const CAM_B: CameraDef = { id: "camB", shows: ["B"], wide: false };
const CAM_C: CameraDef = { id: "camC", shows: ["C"], wide: false };
const WIDE: CameraDef = { id: "wide", shows: [], wide: true };

const PLAIN: DirectorSettings = { ...DEFAULT_DIRECTOR, cutLeadSec: 0, maxShotSec: 0 };

function plan(speakers: SpeakerActivity[], cameras: CameraDef[], settings: Partial<DirectorSettings> = {}, durationSec = 60): Shot[] {
  const shots = planShots({ durationSec, speakers, cameras, settings: { ...PLAIN, ...settings } });
  // Invariants that must hold for every plan.
  assert.ok(shots.length > 0);
  assert.equal(shots[0].start, 0);
  assert.ok(Math.abs(shots[shots.length - 1].end - durationSec) < 1e-9);
  for (let i = 0; i < shots.length; i++) {
    assert.ok(shots[i].end > shots[i].start, `shot ${i} is empty`);
    if (i > 0) {
      assert.ok(Math.abs(shots[i].start - shots[i - 1].end) < 1e-9, `gap before shot ${i}`);
      assert.notEqual(shots[i].camera, shots[i - 1].camera, `shot ${i} repeats its camera`);
    }
  }
  return shots;
}

const brief = (shots: Shot[]) => shots.map((s) => `${s.camera}@${Number(s.start.toFixed(2))}`).join(" ");

test("cuts to whoever is talking and holds through silence", () => {
  const shots = plan([speaker("A", [[0.5, 10], [22, 30]]), speaker("B", [[11, 20], [31, 59]])], [CAM_A, CAM_B]);
  assert.equal(brief(shots), "camA@0 camB@11 camA@22 camB@31");
});

test("the cut leads the first word a little", () => {
  const shots = plan([speaker("A", [[0.5, 10]]), speaker("B", [[11, 59]])], [CAM_A, CAM_B], { cutLeadSec: 0.2 });
  assert.equal(brief(shots), "camA@0 camB@10.8");
});

test("short interjections do not steal the picture", () => {
  const shots = plan(
    [speaker("A", [[0, 30], [31, 59]]), speaker("B", [[12, 12.4], [20, 21.4]])],
    [CAM_A, CAM_B],
  );
  // 0.4 s is below minTalk; 1.4 s would be a shot shorter than the minimum.
  assert.equal(brief(shots), "camA@0");
});

test("a short answer followed by silence does get its shot", () => {
  const shots = plan([speaker("A", [[0, 10], [16, 59]]), speaker("B", [[11, 12.5]])], [CAM_A, CAM_B]);
  assert.equal(brief(shots), "camA@0 camB@11 camA@16");
});

test("hesitant starts are joined into one turn", () => {
  // "Well..." (0.3 s), pause, then the real answer.
  const shots = plan([speaker("A", [[0, 10]]), speaker("B", [[10.5, 10.8], [11.5, 59]])], [CAM_A, CAM_B]);
  assert.equal(brief(shots), "camA@0 camB@10.5");
  assert.deepEqual(buildTurns([{ start: 0, end: 0.3 }, { start: 5, end: 5.3 }], 1, 1), []);
});

test("an interruption hands over when the first speaker stops", () => {
  // B starts at 19 while A talks until 20: too short for a wide shot.
  const shots = plan([speaker("A", [[0, 20]]), speaker("B", [[19, 59]])], [CAM_A, CAM_B, WIDE]);
  assert.equal(brief(shots), "camA@0 camB@20");
});

test("long crosstalk goes to the wide shot when there is one", () => {
  const speakers = [speaker("A", [[0, 24]]), speaker("B", [[20, 59]])];
  assert.equal(brief(plan(speakers, [CAM_A, CAM_B, WIDE])), "camA@0 wide@20 camB@24");
  // Without a wide camera the first speaker keeps the floor.
  assert.equal(brief(plan(speakers, [CAM_A, CAM_B])), "camA@0 camB@24");
  // And the wide shot can be switched off.
  assert.equal(brief(plan(speakers, [CAM_A, CAM_B, WIDE], { overlapToWide: false })), "camA@0 camB@24");
});

test("crosstalk too short for its own shot is given to the newcomer", () => {
  // 1.6 s of overlap qualifies for wide but is below the 2 s minimum shot.
  const shots = plan([speaker("A", [[0, 21.6]]), speaker("B", [[20, 59]])], [CAM_A, CAM_B, WIDE]);
  assert.equal(brief(shots), "camA@0 camB@20");
});

test("opens on the wide shot until somebody speaks", () => {
  const speakers = [speaker("A", [[5, 30]]), speaker("B", [[31, 59]])];
  assert.equal(brief(plan(speakers, [CAM_A, CAM_B, WIDE])), "wide@0 camA@5 camB@31");
  assert.equal(brief(plan(speakers, [CAM_A, CAM_B])), "camA@0 camB@31");
  // A one second opener would be shorter than the minimum shot.
  assert.equal(brief(plan([speaker("A", [[1, 30]]), speaker("B", [[31, 59]])], [CAM_A, CAM_B, WIDE])), "camA@0 camB@31");
});

test("no shot is shorter than the minimum", () => {
  const a: Array<[number, number]> = [];
  const b: Array<[number, number]> = [];
  // Rapid fire exchange: 1.2 s each.
  for (let t = 0; t < 58; t += 2.4) {
    a.push([t, t + 1.1]);
    b.push([t + 1.2, t + 2.3]);
  }
  for (const minShotSec of [1, 2, 4]) {
    const shots = plan([speaker("A", a), speaker("B", b)], [CAM_A, CAM_B], { minShotSec, minTalkSec: 0.5, turnGapSec: 0.05 });
    for (const shot of shots.slice(0, -1)) assert.ok(shot.end - shot.start >= minShotSec - 1e-6, `${minShotSec}: ${shot.end - shot.start}`);
    if (minShotSec === 1) assert.ok(shots.length > 40);
  }
});

test("long monologues get cutaways at phrase ends", () => {
  // A talks for 100 s in phrases that end at 24.2, 49.6 and 74.9.
  const a = speaker("A", [[0, 24.2], [24.8, 49.6], [50.2, 74.9], [75.5, 100]]);
  const b = speaker("B", [[101, 119]]);
  const shots = plan([a, b], [CAM_A, CAM_B, WIDE], { maxShotSec: 30, cutawaySec: 4, cutawaySource: "mixed", turnGapSec: 1 }, 120);
  assert.equal(brief(shots), "camA@0 camB@24.2 camA@28.2 wide@49.6 camA@53.6 camB@74.9 camA@78.9 camB@101");
  assert.deepEqual(shots.filter((s) => s.reason === "cutaway").map((s) => Number((s.end - s.start).toFixed(2))), [4, 4, 4]);

  const listener = plan([a, b], [CAM_A, CAM_B, WIDE], { maxShotSec: 30, cutawaySec: 4, cutawaySource: "listener" }, 120);
  assert.ok(listener.filter((s) => s.reason === "cutaway").every((s) => s.camera === "camB"));
  const wide = plan([a, b], [CAM_A, CAM_B, WIDE], { maxShotSec: 30, cutawaySec: 4, cutawaySource: "wide" }, 120);
  assert.ok(wide.filter((s) => s.reason === "cutaway").every((s) => s.camera === "wide"));
  // Asking for wide cutaways without a wide camera falls back to the listener.
  const fallback = plan([a, b], [CAM_A, CAM_B], { maxShotSec: 30, cutawaySec: 4, cutawaySource: "wide" }, 120);
  assert.ok(fallback.filter((s) => s.reason === "cutaway").every((s) => s.camera === "camB"));
  // Cutaways off.
  assert.equal(brief(plan([a, b], [CAM_A, CAM_B, WIDE], { maxShotSec: 0 }, 120)), "camA@0 camB@101");
});

test("three speakers, two cameras per speaker, and people without a camera", () => {
  const speakers = [speaker("A", [[0, 10], [30, 40]]), speaker("B", [[11, 20], [41, 50]]), speaker("C", [[21, 29], [51, 59]])];
  assert.equal(brief(plan(speakers, [CAM_A, CAM_B, CAM_C])), "camA@0 camB@11 camC@21 camA@30 camB@41 camC@51");

  // A second angle on A alternates turn by turn.
  const camA2: CameraDef = { id: "camA2", shows: ["A"], wide: false };
  assert.equal(brief(plan(speakers, [CAM_A, camA2, CAM_B, CAM_C])), "camA@0 camB@11 camC@21 camA2@30 camB@41 camC@51");

  // Nobody films C: with a wide shot C is shown there, without one the picture stays put.
  assert.equal(brief(plan(speakers, [CAM_A, CAM_B, WIDE])), "camA@0 camB@11 wide@21 camA@30 camB@41 wide@51");
  assert.equal(brief(plan(speakers, [CAM_A, CAM_B])), "camA@0 camB@11 camA@30 camB@41");

  // A two shot of A and B is preferred over the wide for their crosstalk.
  const twoShot: CameraDef = { id: "twoShot", shows: ["A", "B"], wide: false };
  const crosstalk = [speaker("A", [[0, 24]]), speaker("B", [[20, 40]]), speaker("C", [[41, 59]])];
  assert.equal(brief(plan(crosstalk, [CAM_A, CAM_B, CAM_C, twoShot, WIDE])), "camA@0 twoShot@20 camB@24 camC@41");
});

test("silence everywhere still yields one valid shot", () => {
  assert.equal(brief(plan([speaker("A", []), speaker("B", [])], [CAM_A, CAM_B, WIDE])), "wide@0");
  assert.equal(brief(plan([speaker("A", []), speaker("B", [])], [CAM_A, CAM_B])), "camA@0");
  assert.deepEqual(planShots({ durationSec: 10, speakers: [], cameras: [], settings: PLAIN }), []);
});

test("snapping to frames keeps the timeline gapless", () => {
  const shots: Shot[] = [
    { start: 0, end: 10.013, camera: "camA", reason: "speech" },
    { start: 10.013, end: 10.015, camera: "camB", reason: "speech" }, // vanishes at 25 fps
    { start: 10.015, end: 20.49, camera: "camA", reason: "speech" },
    { start: 20.49, end: 30, camera: "camB", reason: "speech" },
  ];
  const frames = snapToFrames(shots, 25, 750);
  assert.deepEqual(
    frames.map((s) => [s.camera, s.startFrame, s.endFrame]),
    [["camA", 0, 512], ["camB", 512, 750]],
  );

  // NTSC rates are not integers.
  const ntsc = snapToFrames(shots, 30000 / 1001, 899);
  assert.equal(ntsc[0].startFrame, 0);
  assert.equal(ntsc[ntsc.length - 1].endFrame, 899);
  for (let i = 1; i < ntsc.length; i++) assert.equal(ntsc[i].startFrame, ntsc[i - 1].endFrame);

  const stats = planStats(frames, 25);
  assert.equal(stats.cuts, 1);
  assert.ok(Math.abs(stats.share.camA + stats.share.camB - 1) < 1e-9);
  assert.ok(Math.abs(stats.longestShotSec - 20.48) < 1e-9);
});

test("camera ranges and clip splitting", () => {
  const frames = snapToFrames(
    [
      { start: 0, end: 4, camera: "camA", reason: "speech" },
      { start: 4, end: 8, camera: "camB", reason: "speech" },
      { start: 8, end: 12, camera: "camA", reason: "speech" },
    ],
    25,
    300,
  );
  const ranges = cameraRanges(frames);
  assert.deepEqual(ranges.get("camA"), [{ start: 0, end: 100 }, { start: 200, end: 300 }]);
  assert.deepEqual(ranges.get("camB"), [{ start: 100, end: 200 }]);

  // A clip that covers frames 50..250 of camera A's track.
  assert.deepEqual(splitClip(50, 250, ranges.get("camA")!), [
    { start: 50, end: 100, on: true },
    { start: 100, end: 200, on: false },
    { start: 200, end: 250, on: true },
  ]);
  assert.deepEqual(splitClip(0, 300, []), [{ start: 0, end: 300, on: false }]);
  assert.deepEqual(splitClip(100, 200, ranges.get("camB")!), [{ start: 100, end: 200, on: true }]);
});
