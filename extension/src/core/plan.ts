/**
 * From shots in seconds to an edit on the frame grid of a sequence.
 */

import { detectActivity, type ActivityInput } from "./activity.ts";
import { planShots } from "./director.ts";
import type { CameraDef, DetectionSettings, DirectorSettings, FrameShot, Shot, SpeakerActivity } from "./types.ts";

/** A half-open range of frames: [start, end). */
export interface FrameRange {
  start: number;
  end: number;
}

/**
 * Snaps shots to whole frames. The result covers [0, totalFrames) without
 * gaps or overlaps, and no two neighbours use the same camera.
 */
export function snapToFrames(shots: Shot[], framesPerSecond: number, totalFrames: number): FrameShot[] {
  const out: FrameShot[] = [];
  let cursor = 0;
  for (const shot of shots) {
    const end = Math.min(totalFrames, Math.max(cursor, Math.round(shot.end * framesPerSecond)));
    if (end <= cursor) continue;
    const last = out[out.length - 1];
    if (last && last.camera === shot.camera) last.endFrame = end;
    else out.push({ startFrame: cursor, endFrame: end, camera: shot.camera, reason: shot.reason });
    cursor = end;
  }
  if (out.length > 0) out[out.length - 1].endFrame = totalFrames;
  return out;
}

/** When each camera is on screen. */
export function cameraRanges(shots: FrameShot[]): Map<string, FrameRange[]> {
  const ranges = new Map<string, FrameRange[]>();
  for (const shot of shots) {
    const list = ranges.get(shot.camera) ?? [];
    const last = list[list.length - 1];
    if (last && last.end === shot.startFrame) last.end = shot.endFrame;
    else list.push({ start: shot.startFrame, end: shot.endFrame });
    ranges.set(shot.camera, list);
  }
  return ranges;
}

/**
 * Splits [clipStart, clipEnd) into the pieces a camera clip has to be cut
 * into: alternating stretches where the camera is on screen and where it is
 * not. `onRanges` must be sorted.
 */
export function splitClip(clipStart: number, clipEnd: number, onRanges: FrameRange[]): Array<FrameRange & { on: boolean }> {
  const pieces: Array<FrameRange & { on: boolean }> = [];
  let cursor = clipStart;
  for (const range of onRanges) {
    const start = Math.max(range.start, clipStart);
    const end = Math.min(range.end, clipEnd);
    if (end <= start) continue;
    if (start > cursor) pieces.push({ start: cursor, end: start, on: false });
    pieces.push({ start, end, on: true });
    cursor = end;
  }
  if (cursor < clipEnd) pieces.push({ start: cursor, end: clipEnd, on: false });
  return pieces;
}

export interface PlanStats {
  cuts: number;
  averageShotSec: number;
  longestShotSec: number;
  shortestShotSec: number;
  /** Share of screen time per camera, 0..1. */
  share: Record<string, number>;
}

export function planStats(shots: FrameShot[], framesPerSecond: number): PlanStats {
  const lengths = shots.map((s) => (s.endFrame - s.startFrame) / framesPerSecond);
  const total = lengths.reduce((a, b) => a + b, 0);
  const share: Record<string, number> = {};
  shots.forEach((shot, i) => {
    share[shot.camera] = (share[shot.camera] ?? 0) + (total > 0 ? lengths[i] / total : 0);
  });
  return {
    cuts: Math.max(0, shots.length - 1),
    averageShotSec: shots.length ? total / shots.length : 0,
    longestShotSec: lengths.length ? Math.max(...lengths) : 0,
    shortestShotSec: lengths.length ? Math.min(...lengths) : 0,
    share,
  };
}

export interface CutPlanInput {
  microphones: ActivityInput[];
  cameras: CameraDef[];
  detection: DetectionSettings;
  director: DirectorSettings;
  framesPerSecond: number;
  totalFrames: number;
}

export interface CutPlan {
  activity: SpeakerActivity[];
  shots: FrameShot[];
  stats: PlanStats;
  framesPerSecond: number;
  totalFrames: number;
}

/** The whole engine in one call: envelopes in, frame accurate shots out. */
export function createCutPlan(input: CutPlanInput): CutPlan {
  const activity = detectActivity(input.microphones, input.detection);
  return planFromActivity(activity, input);
}

/** Re-plans from cached speech detection; used when only style settings change. */
export function planFromActivity(activity: SpeakerActivity[], input: Omit<CutPlanInput, "microphones" | "detection">): CutPlan {
  const durationSec = input.totalFrames / input.framesPerSecond;
  const shots = planShots({ durationSec, speakers: activity, cameras: input.cameras, settings: input.director });
  const frameShots = snapToFrames(shots, input.framesPerSecond, input.totalFrames);
  return {
    activity,
    shots: frameShots,
    stats: planStats(frameShots, input.framesPerSecond),
    framesPerSecond: input.framesPerSecond,
    totalFrames: input.totalFrames,
  };
}
