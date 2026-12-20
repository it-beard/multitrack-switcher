/**
 * The director: turns "who talks when" into a list of shots.
 *
 * The rules, in the order they are applied:
 *
 *  1. Phrases of one speaker that follow each other closely form a turn.
 *     Turns with too little speech in them (a "mhm", a laugh) are ignored.
 *  2. One person talking gets their own camera. Several people talking for a
 *     while get a wide shot if there is one; otherwise whoever had the floor
 *     keeps it until they stop.
 *  3. Nobody talking: the picture stays where it is.
 *  4. Shots shorter than the minimum are folded into their neighbours.
 *  5. Cuts to a new speaker happen slightly before their first word.
 *  6. Very long shots are broken up with cutaways, placed at the end of a
 *     phrase so they do not interrupt a thought.
 */

import type { CameraDef, DirectorSettings, Interval, Shot, ShotReason, SpeakerActivity } from "./types.ts";

interface Turn extends Interval {
  speaker: string;
}

interface Segment {
  start: number;
  end: number;
  /** Speakers the shot is meant to show; empty means "nobody talks yet". */
  speakers: string[];
  reason: ShotReason;
}

interface WorkingShot extends Shot {
  speakers: string[];
}

const EPSILON = 1e-6;

/** Groups phrases into turns and drops turns without enough actual speech. */
export function buildTurns(phrases: Interval[], turnGapSec: number, minTalkSec: number): Interval[] {
  const turns: Array<Interval & { speech: number }> = [];
  for (const phrase of phrases) {
    const last = turns[turns.length - 1];
    if (last && phrase.start - last.end <= turnGapSec + EPSILON) {
      last.end = Math.max(last.end, phrase.end);
      last.speech += phrase.end - phrase.start;
    } else {
      turns.push({ start: phrase.start, end: phrase.end, speech: phrase.end - phrase.start });
    }
  }
  return turns.filter((turn) => turn.speech >= minTalkSec - EPSILON).map(({ start, end }) => ({ start, end }));
}

/** Chooses cameras; rotates between equally suitable ones. */
class CameraPicker {
  private readonly cameras: CameraDef[];
  private readonly counters = new Map<string, number>();

  constructor(cameras: CameraDef[]) {
    this.cameras = cameras;
  }

  /** Cameras that show all of `speakers`, tightest framing first. */
  candidates(speakers: string[]): CameraDef[] {
    const fits = this.cameras.filter((camera) => camera.wide || speakers.every((s) => camera.shows.includes(s)));
    const size = (camera: CameraDef) => (camera.wide ? Number.MAX_SAFE_INTEGER : camera.shows.length);
    const tightest = Math.min(...fits.map(size));
    return fits.filter((camera) => size(camera) === tightest);
  }

  wideCameras(): CameraDef[] {
    return this.cameras.filter((camera) => camera.wide || camera.shows.length > 1);
  }

  /** True when some camera can show these speakers together. */
  canShow(speakers: string[]): boolean {
    return this.candidates(speakers).length > 0;
  }

  pick(speakers: string[], avoid?: string): string | null {
    return this.rotate(this.candidates(speakers), speakers.join("+") || "*", avoid);
  }

  rotate(options: CameraDef[], key: string, avoid?: string): string | null {
    const usable = options.length > 1 && avoid ? options.filter((camera) => camera.id !== avoid) : options;
    if (usable.length === 0) return null;
    const turn = this.counters.get(key) ?? 0;
    this.counters.set(key, turn + 1);
    return usable[turn % usable.length].id;
  }
}

function mergeSameCamera(shots: WorkingShot[]): WorkingShot[] {
  const out: WorkingShot[] = [];
  for (const shot of shots) {
    const last = out[out.length - 1];
    if (last && last.camera === shot.camera) last.end = shot.end;
    else out.push({ ...shot });
  }
  return out;
}

/** Step 2 and 3: resolve the turns into one target per moment. */
function resolveFloor(turns: Turn[], durationSec: number, picker: CameraPicker, settings: DirectorSettings): Segment[] {
  // Elementary intervals during which the set of talking people is constant.
  const times = new Set<number>([0, durationSec]);
  for (const turn of turns) {
    times.add(Math.min(turn.start, durationSec));
    times.add(Math.min(turn.end, durationSec));
  }
  const edges = [...times].sort((a, b) => a - b);

  interface Slice {
    start: number;
    end: number;
    talking: Turn[];
    overlapRun: number;
  }
  const slices: Slice[] = [];
  for (let i = 0; i + 1 < edges.length; i++) {
    const start = edges[i];
    const end = edges[i + 1];
    if (end - start <= EPSILON) continue;
    const middle = (start + end) / 2;
    slices.push({ start, end, talking: turns.filter((t) => t.start <= middle && middle < t.end), overlapRun: 0 });
  }

  // Length of each uninterrupted stretch of simultaneous talk.
  for (let i = 0; i < slices.length; ) {
    if (slices[i].talking.length < 2) {
      i++;
      continue;
    }
    let j = i;
    let run = 0;
    while (j < slices.length && slices[j].talking.length >= 2) run += slices[j].end - slices[j++].start;
    for (let k = i; k < j; k++) slices[k].overlapRun = run;
    i = j;
  }

  const segments: Segment[] = [];
  let incumbent: string | null = null;
  for (const slice of slices) {
    let speakers: string[] = [];
    let reason: ShotReason = "hold";
    if (slice.talking.length === 1) {
      incumbent = slice.talking[0].speaker;
      speakers = [incumbent];
      reason = "speech";
    } else if (slice.talking.length > 1) {
      const everyone = slice.talking.map((t) => t.speaker);
      const group = [...new Set(everyone)].sort();
      const wide = settings.overlapToWide && slice.overlapRun >= settings.overlapMinSec - EPSILON && group.length > 1 && picker.canShow(group);
      if (wide) {
        speakers = group;
        reason = "overlap";
      } else {
        // Whoever already had the floor keeps it; otherwise first come.
        if (!incumbent || !group.includes(incumbent)) {
          incumbent = [...slice.talking].sort((a, b) => a.start - b.start)[0].speaker;
        }
        speakers = [incumbent];
        reason = "speech";
      }
    }

    const last = segments[segments.length - 1];
    if (speakers.length === 0 && last) {
      last.end = slice.end; // silence: hold the shot
    } else if (last && last.speakers.join("+") === speakers.join("+") && last.reason !== "hold") {
      last.end = slice.end;
    } else {
      segments.push({ start: slice.start, end: slice.end, speakers, reason });
    }
  }
  return segments;
}

function enforceMinimumLength(shots: WorkingShot[], minShotSec: number): WorkingShot[] {
  let list = mergeSameCamera(shots);
  for (;;) {
    if (list.length < 2) return list;
    let shortest = -1;
    for (let i = 0; i < list.length; i++) {
      const length = list[i].end - list[i].start;
      if (length < minShotSec - EPSILON && (shortest < 0 || length < list[shortest].end - list[shortest].start)) shortest = i;
    }
    if (shortest < 0) return list;

    const shot = list[shortest];
    const next = list[shortest + 1];
    // A brief moment of crosstalk belongs to the person who takes over.
    const leadsIntoNext = shot.reason === "overlap" && next && next.speakers.length === 1 && shot.speakers.includes(next.speakers[0]);
    if (shortest === 0 || leadsIntoNext) next.start = shot.start;
    else list[shortest - 1].end = shot.end;
    list.splice(shortest, 1);
    list = mergeSameCamera(list);
  }
}

function addCutaways(
  shots: WorkingShot[],
  activity: Map<string, SpeakerActivity>,
  cameras: CameraDef[],
  picker: CameraPicker,
  settings: DirectorSettings,
): WorkingShot[] {
  if (settings.maxShotSec <= 0 || settings.cutawaySec <= 0) return shots;
  const soloOf = (speaker: string) => cameras.filter((c) => !c.wide && c.shows.length === 1 && c.shows[0] === speaker);
  const out: WorkingShot[] = [];
  let cutawayIndex = 0;

  shots.forEach((shot, index) => {
    const length = shot.end - shot.start;
    if (shot.reason !== "speech" || shot.speakers.length !== 1 || length <= settings.maxShotSec + EPSILON) {
      out.push(shot);
      return;
    }
    const speaker = shot.speakers[0];

    // Listeners, most recent conversation partner first.
    const listeners: string[] = [];
    const consider = (candidate: WorkingShot | undefined) => {
      for (const s of candidate?.speakers ?? []) {
        if (s !== speaker && !listeners.includes(s) && soloOf(s).length > 0) listeners.push(s);
      }
    };
    for (let i = index - 1; i >= 0; i--) consider(shots[i]);
    for (let i = index + 1; i < shots.length; i++) consider(shots[i]);
    for (const camera of cameras) consider({ ...shot, speakers: camera.wide ? [] : camera.shows });

    const wides = picker.wideCameras().filter((c) => c.id !== shot.camera);
    const phraseEnds = (activity.get(speaker)?.phrases ?? []).map((p) => p.end);
    const count = Math.ceil(length / settings.maxShotSec) - 1;
    const minGap = Math.max(settings.minShotSec, 0.5);
    let cursor = shot.start;

    for (let k = 1; k <= count; k++) {
      const ideal = shot.start + (length * k) / (count + 1) - settings.cutawaySec / 2;
      // Leave at the end of a phrase rather than mid sentence.
      let start = ideal;
      let best = 1.5;
      for (const phraseEnd of phraseEnds) {
        const distance = Math.abs(phraseEnd - ideal);
        if (distance < best && phraseEnd >= cursor + minGap) {
          best = distance;
          start = phraseEnd;
        }
      }
      const end = start + settings.cutawaySec;
      if (start < cursor + minGap - EPSILON || end > shot.end - minGap + EPSILON) continue;

      const preferWide = settings.cutawaySource === "wide" || (settings.cutawaySource === "mixed" && cutawayIndex % 2 === 1);
      let camera: string | null = null;
      const listenerCamera = () => {
        if (listeners.length === 0) return null;
        const listener = listeners[cutawayIndex % listeners.length];
        return picker.rotate(soloOf(listener), `cutaway:${listener}`);
      };
      const wideCamera = () => picker.rotate(wides, "cutaway:wide");
      camera = preferWide ? (wideCamera() ?? listenerCamera()) : (listenerCamera() ?? wideCamera());
      if (!camera || camera === shot.camera) continue;

      out.push({ ...shot, start: cursor, end: start });
      out.push({ start, end, camera, reason: "cutaway", speakers: [] });
      cursor = end;
      cutawayIndex++;
    }
    out.push({ ...shot, start: cursor, end: shot.end });
  });
  return out;
}

export interface DirectorInput {
  durationSec: number;
  speakers: SpeakerActivity[];
  cameras: CameraDef[];
  settings: DirectorSettings;
}

export function planShots(input: DirectorInput): Shot[] {
  const { durationSec, cameras, settings } = input;
  if (cameras.length === 0 || durationSec <= 0) return [];
  const picker = new CameraPicker(cameras);
  const activity = new Map(input.speakers.map((s) => [s.id, s]));

  const turns: Turn[] = [];
  for (const speaker of input.speakers) {
    for (const turn of buildTurns(speaker.phrases, settings.turnGapSec, settings.minTalkSec)) {
      if (turn.start < durationSec) turns.push({ ...turn, end: Math.min(turn.end, durationSec), speaker: speaker.id });
    }
  }
  const turnStarts = new Set(turns.map((t) => t.start));

  // Steps 2 and 3, then put a camera on every segment.
  const segments = resolveFloor(turns, durationSec, picker, settings);
  let shots: WorkingShot[] = [];
  for (const segment of segments) {
    const previous = shots[shots.length - 1];
    let camera: string | null;
    if (segment.speakers.length === 0) {
      // Before the first word: an establishing wide shot if there is one.
      const wides = picker.wideCameras();
      camera = wides.length > 0 ? wides[0].id : null;
    } else {
      camera = picker.pick(segment.speakers, previous?.camera);
    }
    if (!camera) {
      // Nobody films this speaker: stay where we are.
      if (previous) previous.end = segment.end;
      continue;
    }
    shots.push({ start: segment.start, end: segment.end, camera, reason: segment.reason, speakers: segment.speakers });
  }
  if (shots.length === 0) {
    const fallback = picker.wideCameras()[0] ?? cameras[0];
    return [{ start: 0, end: durationSec, camera: fallback.id, reason: "hold" }];
  }
  shots[0].start = 0;
  shots[shots.length - 1].end = durationSec;

  // Step 4.
  shots = enforceMinimumLength(shots, settings.minShotSec);

  // Step 5: lead into a new speaker, without starving the outgoing shot.
  for (let i = 1; i < shots.length; i++) {
    const cut = shots[i].start;
    if (settings.cutLeadSec <= 0 || !turnStarts.has(cut)) continue;
    const previous = shots[i - 1];
    const earliest = previous.start + Math.min(settings.minShotSec, previous.end - previous.start);
    const moved = Math.max(cut - settings.cutLeadSec, earliest);
    if (moved < cut) {
      previous.end = moved;
      shots[i].start = moved;
    }
  }

  // Step 6.
  shots = addCutaways(shots, activity, cameras, picker, settings);

  return mergeSameCamera(shots).map(({ start, end, camera, reason }) => ({ start, end, camera, reason }));
}
