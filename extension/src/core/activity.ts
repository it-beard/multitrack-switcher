/**
 * Who is talking when.
 *
 * Works on loudness envelopes, one per microphone, and answers with phrases
 * per speaker. Two things make this more than a volume threshold:
 *
 *  - Each microphone gets its own threshold, derived from its own noise floor
 *    and its own speech level, so nobody has to tune a sensitivity by hand.
 *  - Microphones in one room hear each other. For every pair we measure how
 *    loud speaker B arrives in microphone A (the "coupling"), and only count
 *    A as talking when A is clearly louder than B's bleed would explain.
 */

import type { DetectionSettings, Envelope, Interval, SpeakerActivity } from "./types.ts";

const FLOOR_DB = -120;

/** Fixed bin histogram for cheap percentiles over millions of values. */
class Histogram {
  private readonly bins: Uint32Array;
  private total = 0;
  private readonly min: number;
  private readonly step: number;

  constructor(min: number, max: number, step: number) {
    this.min = min;
    this.step = step;
    this.bins = new Uint32Array(Math.ceil((max - min) / step) + 1);
  }

  add(value: number): void {
    let bin = Math.round((value - this.min) / this.step);
    if (bin < 0) bin = 0;
    else if (bin >= this.bins.length) bin = this.bins.length - 1;
    this.bins[bin]++;
    this.total++;
  }

  get count(): number {
    return this.total;
  }

  /** Value below which the fraction `q` of all samples lies. */
  percentile(q: number): number {
    if (this.total === 0) return this.min;
    const target = q * this.total;
    let seen = 0;
    for (let i = 0; i < this.bins.length; i++) {
      seen += this.bins[i];
      if (seen >= target) return this.min + i * this.step;
    }
    return this.min + (this.bins.length - 1) * this.step;
  }
}

/** Centred moving average; the window shrinks at the edges. */
export function boxSmooth(values: Float32Array, radius: number): Float32Array {
  const n = values.length;
  if (radius <= 0 || n === 0) return values.slice();
  const out = new Float32Array(n);
  let sum = 0;
  let count = 0;
  for (let i = 0; i < Math.min(radius, n); i++) {
    sum += values[i];
    count++;
  }
  for (let i = 0; i < n; i++) {
    const entering = i + radius;
    if (entering < n) {
      sum += values[entering];
      count++;
    }
    const leaving = i - radius - 1;
    if (leaving >= 0) {
      sum -= values[leaving];
      count--;
    }
    out[i] = sum / count;
  }
  return out;
}

function padded(db: Float32Array, length: number): Float32Array {
  if (db.length === length) return db;
  const out = new Float32Array(length).fill(FLOOR_DB);
  out.set(db.subarray(0, Math.min(db.length, length)));
  return out;
}

/**
 * Speech threshold of one microphone from its level statistics.
 *
 * `floor` is where the microphone sits when nothing happens, `peak` where
 * loud speech sits. The threshold stays clear of the floor, never drops more
 * than 40 dB below speech (gated tracks have an absurdly low floor), and never
 * climbs closer than 15 dB to the peaks (or quiet syllables would be lost).
 */
export function speechThreshold(floor: number, peak: number): number {
  const range = peak - floor;
  const proportional = Math.min(floor + 0.4 * range, peak - 18);
  return Math.min(Math.max(floor + 8, peak - 40, proportional), peak - 15);
}

/** Turns a 0/1 mask into intervals, bridging short gaps and dropping blips. */
export function maskToPhrases(mask: Uint8Array, hopSec: number, hangoverSec: number, minBurstSec: number): Interval[] {
  const runs: Interval[] = [];
  let start = -1;
  for (let i = 0; i <= mask.length; i++) {
    const on = i < mask.length && mask[i] === 1;
    if (on && start < 0) start = i;
    else if (!on && start >= 0) {
      runs.push({ start: start * hopSec, end: i * hopSec });
      start = -1;
    }
  }
  const epsilon = hopSec / 2;
  const merged: Interval[] = [];
  for (const run of runs) {
    const last = merged[merged.length - 1];
    if (last && run.start - last.end <= hangoverSec + epsilon) last.end = run.end;
    else merged.push({ ...run });
  }
  return merged.filter((p) => p.end - p.start >= minBurstSec - epsilon);
}

/**
 * For every ordered pair (i, j): how many dB microphone i sits relative to
 * microphone j while speaker j is the one talking. `i` only counts as speaking
 * when it beats that by a margin.
 */
function estimateCoupling(levels: Float32Array[], peaks: number[], thresholds: number[]): number[][] {
  const count = levels.length;
  const NO_BLEED = -60;
  const coupling = levels.map(() => new Array<number>(count).fill(NO_BLEED));

  for (let j = 0; j < count; j++) {
    const loud = Math.max(peaks[j] - 15, thresholds[j]);
    for (let i = 0; i < count; i++) {
      if (i === j) continue;
      const histogram = new Histogram(-80, 80, 0.5);
      const a = levels[i];
      const b = levels[j];
      for (let k = 0; k < b.length; k++) {
        if (b[k] >= loud) histogram.add(a[k] - b[k]);
      }
      // The quiet quarter of those moments is "j talks, i listens".
      if (histogram.count >= 50) coupling[i][j] = Math.max(NO_BLEED, histogram.percentile(0.25));
    }
  }

  // Two real speakers attenuate each other in both directions, so the two
  // couplings add up to something clearly negative. When they do not, the
  // pair shares a single sound source: one microphone is merely listening.
  // The louder one is the source and must not be silenced by its own echo.
  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      if (coupling[i][j] + coupling[j][i] > -6) {
        if (coupling[i][j] >= coupling[j][i]) coupling[i][j] = NO_BLEED;
        else coupling[j][i] = NO_BLEED;
      }
    }
  }
  return coupling;
}

export interface ActivityInput {
  id: string;
  envelope: Envelope;
}

export function detectActivity(inputs: ActivityInput[], settings: DetectionSettings): SpeakerActivity[] {
  if (inputs.length === 0) return [];
  const hopSec = inputs[0].envelope.hopSec;
  for (const input of inputs) {
    if (Math.abs(input.envelope.hopSec - hopSec) > 1e-9) {
      throw new Error("All microphones must be measured with the same time resolution.");
    }
  }
  const length = Math.max(...inputs.map((input) => input.envelope.db.length));
  const frames = (seconds: number) => Math.max(0, Math.round(seconds / hopSec));

  // Short smoothing for the per microphone decision, longer smoothing for the
  // comparison between microphones (bleed arrives late and reverberant).
  const fine = inputs.map((input) => boxSmooth(padded(input.envelope.db, length), frames(0.025)));
  const coarse = inputs.map((input) => boxSmooth(padded(input.envelope.db, length), frames(0.075)));

  const floors: number[] = [];
  const peaks: number[] = [];
  const thresholds: number[] = [];
  for (const level of fine) {
    const histogram = new Histogram(FLOOR_DB, 0, 0.5);
    for (let k = 0; k < level.length; k++) histogram.add(level[k]);
    const floor = histogram.percentile(0.1);
    const peak = histogram.percentile(0.99);
    floors.push(floor);
    peaks.push(peak);
    thresholds.push(speechThreshold(floor, peak) - settings.sensitivityDb);
  }

  const coupling = estimateCoupling(coarse, peaks, thresholds);

  return inputs.map((input, i) => {
    const mask = new Uint8Array(length);
    const level = fine[i];
    const on = thresholds[i];
    const off = on - 3;
    let speaking = false;
    for (let k = 0; k < length; k++) {
      // Hysteresis: it takes more to start a phrase than to keep it going.
      speaking = speaking ? level[k] >= off : level[k] >= on;
      if (!speaking) continue;
      let own = true;
      for (let j = 0; j < inputs.length && own; j++) {
        if (j !== i && coarse[i][k] < coarse[j][k] + coupling[i][j] + settings.bleedMarginDb) own = false;
      }
      if (own) mask[k] = 1;
    }
    const phrases = maskToPhrases(mask, hopSec, settings.hangoverSec, settings.minBurstSec);
    return {
      id: input.id,
      phrases,
      noiseFloorDb: floors[i],
      speechPeakDb: peaks[i],
      thresholdDb: thresholds[i],
      talkSec: phrases.reduce((sum, p) => sum + (p.end - p.start), 0),
    };
  });
}
