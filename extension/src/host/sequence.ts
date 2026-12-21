/** Reading sequences: tracks, frame grid, multicam clips. */

import type { Project, Sequence, TickTime, VideoClipTrackItem } from "@adobe/premierepro";

import { TICKS_PER_SECOND } from "../core/types.ts";
import { msg } from "../i18n/index.ts";
import { ppro } from "./env.ts";

export interface TrackSummary {
  /** Zero based: 0 is V1 or A1. */
  index: number;
  /** "V1", "A2", with the user's own track name when there is one. */
  label: string;
  clips: number;
}

export interface SequenceSummary {
  sequence: Sequence;
  id: string;
  name: string;
  ticksPerFrame: bigint;
  framesPerSecond: number;
  endTicks: bigint;
  video: TrackSummary[];
  audio: TrackSummary[];
}

export interface NestedClip {
  item: VideoClipTrackItem;
  name: string;
  trackIndex: number;
  /** Position in the sequence that holds the clip. */
  start: bigint;
  end: bigint;
  /** Time inside the nested sequence that is shown at `start`. */
  sourceIn: bigint;
  speed: number;
  /** The project item says it is a multi-camera source sequence. */
  flaggedMulticam: boolean;
  nested: Sequence;
}

export const ticks = (time: TickTime): bigint => BigInt(time.ticks);

export function tickTime(value: bigint) {
  return ppro.TickTime.createWithTicks(value.toString());
}

function trackLabel(prefix: string, index: number, name: string): string {
  const short = `${prefix}${index + 1}`;
  const custom = (name ?? "").trim();
  const isDefault = custom === "" || custom === short || new RegExp(`^(video|audio)\\s*${index + 1}$`, "i").test(custom);
  return isDefault ? short : `${short} · ${custom}`;
}

export async function summarize(sequence: Sequence): Promise<SequenceSummary> {
  const CLIP = ppro.Constants.TrackItemType.CLIP;

  // Frame grid: the settings object knows it exactly; the timebase string
  // ("ticks per frame") is the cross-check and the fallback.
  let ticksPerFrame = 0n;
  try {
    const rate = (await sequence.getSettings()).getVideoFrameRate();
    if (rate && rate.ticksPerFrame > 0) ticksPerFrame = BigInt(Math.round(rate.ticksPerFrame));
  } catch {
    // Fall through to the timebase.
  }
  if (ticksPerFrame <= 0n) {
    const timebase = Number(await sequence.getTimebase());
    if (!(timebase > 0)) throw new Error(msg.noFrameRate);
    // Some builds report frames per second here instead of ticks per frame.
    ticksPerFrame = BigInt(Math.round(timebase < 1000 ? TICKS_PER_SECOND / timebase : timebase));
  }

  const video: TrackSummary[] = [];
  const videoCount = await sequence.getVideoTrackCount();
  for (let i = 0; i < videoCount; i++) {
    const track = await sequence.getVideoTrack(i);
    video.push({ index: i, label: trackLabel("V", i, track.name), clips: track.getTrackItems(CLIP, false).length });
  }
  const audio: TrackSummary[] = [];
  const audioCount = await sequence.getAudioTrackCount();
  for (let i = 0; i < audioCount; i++) {
    const track = await sequence.getAudioTrack(i);
    audio.push({ index: i, label: trackLabel("A", i, track.name), clips: track.getTrackItems(CLIP, false).length });
  }

  return {
    sequence,
    id: sequence.guid.toString(),
    name: sequence.name,
    ticksPerFrame,
    framesPerSecond: TICKS_PER_SECOND / Number(ticksPerFrame),
    endTicks: ticks(await sequence.getEndTime()),
    video,
    audio,
  };
}

/** Clips in `summary` that are nested sequences: candidates for a multicam cut. */
export async function findNestedClips(summary: SequenceSummary, limit = 40): Promise<NestedClip[]> {
  const CLIP = ppro.Constants.TrackItemType.CLIP;
  const found: NestedClip[] = [];
  for (const track of summary.video) {
    if (track.clips === 0) continue;
    const items = (await summary.sequence.getVideoTrack(track.index)).getTrackItems(CLIP, false);
    // A cut-up timeline can hold thousands of clips; multicam masters come first.
    for (const item of items.slice(0, 200)) {
      try {
        const projectItem = await item.getProjectItem();
        const clip = projectItem ? ppro.ClipProjectItem.cast(projectItem) : null;
        if (!clip) continue;
        const flaggedMulticam = await clip.isMulticamClip();
        if (!flaggedMulticam && !(await clip.isSequence())) continue;
        const nested = await clip.getSequence();
        if (!nested) continue;
        found.push({
          item,
          name: await item.getName(),
          trackIndex: track.index,
          start: ticks(await item.getStartTime()),
          end: ticks(await item.getEndTime()),
          sourceIn: ticks(await item.getInPoint()),
          speed: await item.getSpeed(),
          flaggedMulticam,
          nested,
        });
        if (found.length >= limit) return found;
      } catch {
        // Not a clip we can use (offline, graphics, ...).
      }
    }
  }
  return found;
}

export async function activeSequence(): Promise<{ project: Project; sequence: Sequence | null } | null> {
  const project = await ppro.Project.getActiveProject();
  if (!project) return null;
  return { project, sequence: (await project.getActiveSequence()) ?? null };
}

/** hh:mm:ss:ff for messages and marker names. */
export function timecode(frame: number, framesPerSecond: number): string {
  const fps = Math.round(framesPerSecond);
  const pad = (n: number) => String(n).padStart(2, "0");
  const seconds = Math.floor(frame / fps);
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}:${pad(frame % fps)}`;
}
