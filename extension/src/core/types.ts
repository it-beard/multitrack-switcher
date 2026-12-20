/**
 * Shared data model of the cutting engine.
 *
 * Everything in `core/` is host independent: it knows nothing about Premiere
 * or UXP, takes plain numbers in and gives plain numbers out, and therefore
 * runs (and is tested) under plain Node.
 */

/** Premiere's time base: ticks per second. */
export const TICKS_PER_SECOND = 254016000000;

/** A half-open time range in seconds: [start, end). */
export interface Interval {
  start: number;
  end: number;
}

/** Loudness of one microphone over time. */
export interface Envelope {
  /** Seconds covered by one value of `db`. */
  hopSec: number;
  /** RMS level per hop in dBFS, clamped to [-120, 0]. */
  db: Float32Array;
}

export interface DetectionSettings {
  /** Positive values lower the speech threshold (more sensitive), in dB. */
  sensitivityDb: number;
  /**
   * How far below the loudest microphone (each normalised to its own speech
   * level) a microphone may be and still count as its own speaker talking.
   * Smaller values reject more microphone bleed.
   */
  bleedMarginDb: number;
  /** Pauses shorter than this inside a phrase are bridged. */
  hangoverSec: number;
  /** Sounds shorter than this are discarded (clicks, coughs, bumps). */
  minBurstSec: number;
}

export interface SpeakerActivity {
  id: string;
  /** Phrases: stretches of continuous speech, sorted, non overlapping. */
  phrases: Interval[];
  noiseFloorDb: number;
  speechPeakDb: number;
  thresholdDb: number;
  /** Total seconds of detected speech. */
  talkSec: number;
}

export interface CameraDef {
  id: string;
  /** Ids of the speakers visible in this shot. */
  shows: string[];
  /** A wide shot shows everyone, whoever "everyone" turns out to be. */
  wide: boolean;
}

export type CutawaySource = "listener" | "wide" | "mixed";

export interface DirectorSettings {
  /** No shot is shorter than this. */
  minShotSec: number;
  /** A speaker has to talk this long before the camera goes to them. */
  minTalkSec: number;
  /** Phrases of one speaker closer than this belong to the same turn. */
  turnGapSec: number;
  /** Cut this long before the new speaker's first word. */
  cutLeadSec: number;
  /** Use a wide shot while several people talk at once. */
  overlapToWide: boolean;
  /** Simultaneous talk has to last this long to trigger the wide shot. */
  overlapMinSec: number;
  /** Shots longer than this get cutaways. 0 turns cutaways off. */
  maxShotSec: number;
  /** Length of one cutaway. */
  cutawaySec: number;
  cutawaySource: CutawaySource;
}

export type ShotReason = "speech" | "overlap" | "cutaway" | "hold";

/** One shot of the finished edit, in seconds. */
export interface Shot {
  start: number;
  end: number;
  camera: string;
  reason: ShotReason;
}

/** One shot snapped to the sequence frame grid. */
export interface FrameShot {
  startFrame: number;
  endFrame: number;
  camera: string;
  reason: ShotReason;
}

export const DEFAULT_DETECTION: DetectionSettings = {
  sensitivityDb: 0,
  bleedMarginDb: 6,
  hangoverSec: 0.35,
  minBurstSec: 0.18,
};

export const DEFAULT_DIRECTOR: DirectorSettings = {
  minShotSec: 2,
  minTalkSec: 1,
  turnGapSec: 1,
  cutLeadSec: 0.15,
  overlapToWide: true,
  overlapMinSec: 1.5,
  maxShotSec: 35,
  cutawaySec: 3.5,
  cutawaySource: "mixed",
};
