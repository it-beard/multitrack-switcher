/**
 * Putting a finished cut plan onto the timeline. Three ways, because
 * Premiere's scripting API differs a lot between versions:
 *
 *  - multicam: rewrites the multi-camera clip in a copy of the project file
 *    and brings the cut sequence back in. Works in every version.
 *  - tracks:   razors the camera tracks and disables whatever is off screen.
 *    Needs the razor API that arrives with Premiere 27.1.
 *  - markers:  only drops a marker on every cut. Always possible, changes
 *    nothing, good for checking a plan on the real timeline first.
 */

import type { Action, Project, Sequence, VideoClipTrackItem } from "@adobe/premierepro";
import { gunzipSync, gzipSync, strFromU8, strToU8 } from "fflate";

import { cameraRanges, splitClip, type FrameRange } from "../core/plan.ts";
import { rewriteMulticam, type MulticamCut } from "../core/prproj.ts";
import type { FrameShot } from "../core/types.ts";
import { errorText, joinPath, ppro, splitPath } from "./env.ts";
import { fileSize, readBytes, removeFile, tempFolder, writeBytes } from "./files.ts";
import { tickTime, ticks, timecode, type NestedClip, type SequenceSummary } from "./sequence.ts";

export type Log = (text: string) => void;

/** Runs `build` inside one undoable transaction. Throws when Premiere refuses. */
export function transact(project: Project, undoName: string, build: () => Action[]): number {
  let count = 0;
  let failure: unknown = null;
  let committed = false;
  // Since 26.3 actions may only be created while the project is locked.
  project.lockedAccess(() => {
    try {
      const actions = build();
      count = actions.length;
      if (count === 0) {
        committed = true;
        return;
      }
      committed = project.executeTransaction((compound) => {
        for (const action of actions) compound.addAction(action);
      }, undoName);
    } catch (error) {
      failure = error;
    }
  });
  if (failure) throw failure;
  if (!committed) throw new Error(`Premiere rejected the edit "${undoName}".`);
  return count;
}

/**
 * Remembers the sequences of a project, to tell afterwards which ones are new.
 * Counts them per id: an imported copy may arrive under the id of its original.
 */
async function sequenceSnapshot(project: Project): Promise<{ added(): Promise<Sequence[]> }> {
  const count = (list: Sequence[]) => {
    const counts = new Map<string, number>();
    for (const s of list) counts.set(s.guid.toString(), (counts.get(s.guid.toString()) ?? 0) + 1);
    return counts;
  };
  const before = count(await project.getSequences());
  return {
    async added() {
      const left = new Map(before);
      const fresh: Sequence[] = [];
      for (const s of await project.getSequences()) {
        const id = s.guid.toString();
        const known = left.get(id) ?? 0;
        if (known > 0) left.set(id, known - 1);
        else fresh.push(s);
      }
      return fresh;
    },
  };
}

/* ------------------------------------------------------------------ */
/* Multicam                                                             */
/* ------------------------------------------------------------------ */

export interface MulticamJob {
  project: Project;
  /** The sequence that holds the multicam clip. */
  summary: SequenceSummary;
  clip: NestedClip;
  /** Shots in frames, counted from the first frame of the clip. */
  shots: FrameShot[];
  /** Camera id -> camera angle (video track index in the multicam source). */
  angleOf: Map<string, number>;
  /** Bring the result into the open project, or leave it as a project file. */
  output: "import" | "file";
  /** Switch multi-camera on for a plain nested sequence instead of refusing it. */
  enableMulticam?: boolean;
}

export interface MulticamResult {
  pieces: number;
  /** Set when the result was left on disk as a project file. */
  projectFile?: string;
  /** Set when the result was imported as a new sequence. */
  sequenceName?: string;
  note?: string;
}

async function freePath(dir: string, stem: string, ext: string): Promise<string> {
  for (let i = 1; ; i++) {
    const path = joinPath(dir, `${stem}${i === 1 ? "" : ` ${i}`}${ext}`);
    if ((await fileSize(path)) === null) return path;
  }
}

export async function applyMulticam(job: MulticamJob, log: Log): Promise<MulticamResult> {
  const { project, summary, clip, shots } = job;
  if (!project.path) throw new Error("Save the project first: the cut is made in a copy of the project file.");

  const cuts: MulticamCut[] = shots.map((shot) => {
    const angle = job.angleOf.get(shot.camera);
    if (angle === undefined) throw new Error(`No camera angle for "${shot.camera}".`);
    return {
      start: clip.start + BigInt(shot.startFrame) * summary.ticksPerFrame,
      end: clip.start + BigInt(shot.endFrame) * summary.ticksPerFrame,
      angle,
    };
  });
  // The last shot ends where the clip ends, even if that is not on the frame grid.
  cuts[cuts.length - 1].end = clip.end;

  log("Saving the project…");
  if (!(await project.save())) throw new Error("Premiere could not save the project.");

  log("Reading the project file…");
  const packed = await readBytes(project.path);
  const xml = strFromU8(gunzipSync(packed));

  log(`Cutting the multicam clip into ${cuts.length} shots…`);
  const rewritten = rewriteMulticam(xml, { start: clip.start, end: clip.end, sequenceId: summary.id, enableMulticam: job.enableMulticam }, cuts);
  const bytes = gzipSync(strToU8(rewritten.xml), { level: 6 });

  const { dir, stem } = splitPath(project.path);
  const save = async (folder: string) => {
    const path = await freePath(folder, `${stem} - multicam cut`, ".prproj");
    await writeBytes(path, bytes);
    return path;
  };

  if (job.output === "file") {
    const projectFile = await save(dir);
    log(`Wrote ${projectFile}`);
    return { pieces: rewritten.pieces, projectFile };
  }

  const temporary = await save(await tempFolder());
  try {
    log("Importing the cut sequence…");
    const snapshot = await sequenceSnapshot(project);
    const imported = await project.importSequences(temporary, [summary.sequence.guid]);
    const added = await snapshot.added();
    if (!imported || added.length === 0) throw new Error("Premiere did not import the sequence.");

    // The import also brings the nested sequences; ours carries the original name.
    const cut = added.find((s) => s.name === summary.name) ?? added[0];
    const name = `${summary.name} - multicam cut`;
    try {
      const item = await cut.getProjectItem();
      transact(project, "Rename cut sequence", () => [item.createSetNameAction(name)]);
    } catch (error) {
      log(`Could not rename the new sequence: ${errorText(error)}`);
    }
    try {
      await project.openSequence(cut);
    } catch {
      // The sequence is in the project panel either way.
    }
    return { pieces: rewritten.pieces, sequenceName: name };
  } catch (error) {
    // Do not lose the work: leave the cut as a project file next to the original.
    const projectFile = await save(dir);
    return {
      pieces: rewritten.pieces,
      projectFile,
      note: `Importing into the open project failed (${errorText(error)}). The cut was saved as a separate project instead.`,
    };
  } finally {
    await removeFile(temporary);
  }
}

/* ------------------------------------------------------------------ */
/* Camera tracks                                                        */
/* ------------------------------------------------------------------ */

/** The razor API as it appears in Premiere 27.1; not in the 27.0 typings. */
interface RazorEditor {
  createRazorTrackAction(mediaType: number, trackIndex: number, position: unknown, razorLinked: boolean, alignTo: number): Action;
}

export function razorAvailable(sequence: Sequence): boolean {
  try {
    const editor = ppro.SequenceEditor.getEditor(sequence) as unknown as Partial<RazorEditor>;
    return typeof editor.createRazorTrackAction === "function";
  } catch {
    return false;
  }
}

export interface TracksJob {
  project: Project;
  summary: SequenceSummary;
  /** Shots in frames of the sequence. */
  shots: FrameShot[];
  /** Camera id -> video track index. */
  trackOf: Map<string, number>;
  /** What happens to the stretches where a camera is off screen. */
  offScreen: "disable" | "delete";
  /** Work on a duplicate of the sequence and leave the original alone. */
  duplicate: boolean;
}

export interface TracksResult {
  cuts: number;
  switched: number;
  sequenceName: string;
}

async function duplicateSequence(project: Project, sequence: Sequence, log: Log): Promise<Sequence> {
  const snapshot = await sequenceSnapshot(project);
  transact(project, "Duplicate sequence", () => [sequence.createCloneAction()]);
  const copy = (await snapshot.added())[0];
  if (!copy) throw new Error("Premiere did not duplicate the sequence.");
  try {
    const item = await copy.getProjectItem();
    transact(project, "Rename cut sequence", () => [item.createSetNameAction(`${sequence.name} - cut`)]);
  } catch (error) {
    log(`Could not rename the duplicate: ${errorText(error)}`);
  }
  await project.openSequence(copy);
  return copy;
}

export async function applyTracks(job: TracksJob, log: Log): Promise<TracksResult> {
  const { project, summary } = job;
  const VIDEO = ppro.Constants.MediaType.VIDEO;
  const CLIP = ppro.Constants.TrackItemType.CLIP;
  if (!razorAvailable(summary.sequence)) {
    throw new Error("Cutting camera tracks needs Premiere Pro 27.1 or newer. Use the multicam mode or markers in this version.");
  }

  const sequence = job.duplicate ? await duplicateSequence(project, summary.sequence, log) : summary.sequence;
  const editor = ppro.SequenceEditor.getEditor(sequence);
  const razor = editor as unknown as RazorEditor;
  const toFrame = (value: bigint) => Number(value / summary.ticksPerFrame);
  const toTicks = (frame: number) => BigInt(frame) * summary.ticksPerFrame;

  const onScreen = cameraRanges(job.shots);
  const tracks: Array<{ index: number; ranges: FrameRange[] }> = [];
  for (const [camera, index] of job.trackOf) tracks.push({ index, ranges: onScreen.get(camera) ?? [] });

  // 1. Razor every camera track where it goes on or off screen inside a clip.
  log("Cutting the camera tracks…");
  const cutPoints: Array<{ track: number; frame: number }> = [];
  for (const track of tracks) {
    const items = (await sequence.getVideoTrack(track.index)).getTrackItems(CLIP, false);
    for (const item of items) {
      const start = toFrame(ticks(await item.getStartTime()));
      const end = toFrame(ticks(await item.getEndTime()));
      for (const piece of splitClip(start, end, track.ranges).slice(1)) cutPoints.push({ track: track.index, frame: piece.start });
    }
  }
  const cuts = transact(project, "Multitrack Switcher: cut cameras", () =>
    cutPoints.map((cut) => razor.createRazorTrackAction(VIDEO, cut.track, tickTime(toTicks(cut.frame)), false, VIDEO)),
  );

  // 2. Every piece is now entirely on or entirely off screen.
  log("Switching cameras…");
  const pieces: Array<{ item: VideoClipTrackItem; on: boolean; disabled: boolean }> = [];
  for (const track of tracks) {
    const items = (await sequence.getVideoTrack(track.index)).getTrackItems(CLIP, false);
    for (const item of items) {
      const start = toFrame(ticks(await item.getStartTime()));
      const end = toFrame(ticks(await item.getEndTime()));
      const middle = (start + end) / 2;
      const on = track.ranges.some((range) => range.start <= middle && middle < range.end);
      pieces.push({ item, on, disabled: await item.isDisabled() });
    }
  }

  let switched = 0;
  if (job.offScreen === "delete") {
    const doomed = pieces.filter((piece) => !piece.on);
    switched = doomed.length;
    if (doomed.length > 0) {
      let failure: unknown = null;
      let committed = false;
      // A selection only lives inside its callback, so the whole edit happens there.
      ppro.TrackItemSelection.createEmptySelection((selection) => {
        try {
          for (const piece of doomed) selection.addItem(piece.item, true);
          transact(project, "Multitrack Switcher: remove unused angles", () => [editor.createRemoveItemsAction(selection, false, VIDEO)]);
          committed = true;
        } catch (error) {
          failure = error;
        }
      });
      if (failure || !committed) throw failure ?? new Error("Premiere rejected removing the unused angles.");
    }
  } else {
    switched = transact(project, "Multitrack Switcher: switch cameras", () =>
      pieces.filter((piece) => piece.disabled === piece.on).map((piece) => piece.item.createSetDisabledAction(!piece.on)),
    );
  }
  return { cuts, switched, sequenceName: sequence.name };
}

/* ------------------------------------------------------------------ */
/* Markers                                                              */
/* ------------------------------------------------------------------ */

export interface MarkersJob {
  project: Project;
  summary: SequenceSummary;
  shots: FrameShot[];
  /** Frame of the sequence at which shot frame 0 sits. */
  offsetTicks: bigint;
  cameraLabel: Map<string, string>;
}

export async function applyMarkers(job: MarkersJob): Promise<number> {
  const { project, summary, shots } = job;
  const markers = await ppro.Markers.getMarkers(summary.sequence);
  const type = ppro.Marker.MARKER_TYPE_COMMENT;
  const zero = ppro.TickTime.TIME_ZERO;
  return transact(project, "Multitrack Switcher: cut markers", () =>
    shots.map((shot) => {
      const at = job.offsetTicks + BigInt(shot.startFrame) * summary.ticksPerFrame;
      const label = job.cameraLabel.get(shot.camera) ?? shot.camera;
      const length = timecode(shot.endFrame - shot.startFrame, summary.framesPerSecond);
      return markers.createAddMarkerAction(label, type, tickTime(at), zero, `Multitrack Switcher · ${shot.reason} · ${length}`);
    }),
  );
}
