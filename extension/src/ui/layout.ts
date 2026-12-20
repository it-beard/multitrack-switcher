/**
 * Which track is whose microphone and whose camera.
 *
 * Kept free of Premiere types so it can be tested: tracks are described by
 * their index, label and number of clips only.
 */

import type { CameraDef, Envelope } from "../core/types.ts";

export interface TrackLike {
  index: number;
  label: string;
  clips: number;
}

/** "mic:<audio track index>", "wide" or "none". */
export type CameraRole = string;

export interface Mapping {
  /** Audio track indices that are microphones. */
  mics: number[];
  /** Role per video track index. */
  roles: Record<number, CameraRole>;
}

export const micId = (audioIndex: number) => `a${audioIndex}`;
export const cameraId = (videoIndex: number) => `v${videoIndex}`;
export const micRole = (audioIndex: number): CameraRole => `mic:${audioIndex}`;

/**
 * A first guess: camera on V1 belongs to the microphone on A1 and so on;
 * cameras left over once the microphones run out are wide shots.
 */
export function defaultMapping(video: TrackLike[], audio: TrackLike[]): Mapping {
  const cameras = video.filter((t) => t.clips > 0);
  const microphones = audio.filter((t) => t.clips > 0);
  const paired = Math.min(cameras.length, microphones.length);
  const roles: Record<number, CameraRole> = {};
  cameras.forEach((camera, i) => {
    roles[camera.index] = i < paired ? micRole(microphones[i].index) : "wide";
  });
  return { mics: microphones.slice(0, paired).map((m) => m.index), roles };
}

/** Drops whatever no longer fits the tracks (a stored mapping may be stale). */
export function sanitizeMapping(raw: unknown, video: TrackLike[], audio: TrackLike[]): Mapping | null {
  if (!raw || typeof raw !== "object") return null;
  const input = raw as Partial<Mapping>;
  if (!Array.isArray(input.mics) || !input.roles || typeof input.roles !== "object") return null;
  const audioIndices = new Set(audio.map((t) => t.index));
  const mics = [...new Set(input.mics.filter((i) => Number.isInteger(i) && audioIndices.has(i)))].sort((a, b) => a - b);
  const roles: Record<number, CameraRole> = {};
  for (const track of video) {
    const role = (input.roles as Record<string, unknown>)[String(track.index)];
    if (role === "wide" || role === "none") roles[track.index] = role;
    else if (typeof role === "string" && /^mic:\d+$/.test(role) && mics.includes(Number(role.slice(4)))) roles[track.index] = role;
    else roles[track.index] = "none";
  }
  return { mics, roles };
}

/** Ticking or unticking a microphone; cameras that pointed at it are released. */
export function setMic(mapping: Mapping, audioIndex: number, on: boolean): Mapping {
  const mics = new Set(mapping.mics);
  if (on) mics.add(audioIndex);
  else mics.delete(audioIndex);
  const roles: Record<number, CameraRole> = {};
  for (const [index, role] of Object.entries(mapping.roles)) {
    roles[Number(index)] = !on && role === micRole(audioIndex) ? "none" : role;
  }
  return { mics: [...mics].sort((a, b) => a - b), roles };
}

export function cameraDefs(mapping: Mapping): CameraDef[] {
  const cameras: CameraDef[] = [];
  for (const [index, role] of Object.entries(mapping.roles)) {
    if (role === "wide") cameras.push({ id: cameraId(Number(index)), shows: [], wide: true });
    else if (role.startsWith("mic:")) cameras.push({ id: cameraId(Number(index)), shows: [micId(Number(role.slice(4)))], wide: false });
  }
  return cameras.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
}

/** A sentence about what is wrong with the mapping, or null when it can be used. */
export function mappingProblem(mapping: Mapping): string | null {
  const cameras = cameraDefs(mapping);
  if (mapping.mics.length === 0) return "Tick at least one microphone track.";
  if (cameras.length < 2) return "At least two cameras are needed to have something to cut between.";
  if (!cameras.some((c) => !c.wide)) return "Assign at least one camera to a speaker.";
  const unused = mapping.mics.filter((mic) => !cameras.some((c) => c.shows.includes(micId(mic))));
  if (unused.length === mapping.mics.length) return "None of the microphones has a camera.";
  return null;
}

/** The part of an envelope between `startSec` and `startSec + durationSec`, padded with silence. */
export function sliceEnvelope(envelope: Envelope, startSec: number, durationSec: number): Envelope {
  const from = Math.max(0, Math.round(startSec / envelope.hopSec));
  const length = Math.max(0, Math.ceil(durationSec / envelope.hopSec));
  const db = new Float32Array(length).fill(-120);
  db.set(envelope.db.subarray(from, Math.min(envelope.db.length, from + length)));
  return { hopSec: envelope.hopSec, db };
}

/** Phrases thinned out for drawing: at most `limit` blocks, tiny gaps closed. */
export function drawable<T extends { start: number; end: number }>(items: T[], totalSec: number, limit = 400): Array<{ start: number; end: number }> {
  const out: Array<{ start: number; end: number }> = [];
  const minGap = items.length > limit ? totalSec / limit : 0;
  for (const item of items) {
    const last = out[out.length - 1];
    if (last && item.start - last.end <= minGap) last.end = Math.max(last.end, item.end);
    else out.push({ start: item.start, end: item.end });
  }
  return out;
}
