/**
 * Self-test that runs inside Premiere Pro (development builds only, see
 * scripts/selftest.mjs). It replaces the panel script, builds a throwaway
 * project from generated test videos and drives the real Premiere APIs
 * through the same code the panel uses: audio export, speech detection,
 * markers, the multicam cut and the import of its result.
 *
 * It refuses to start while any project is open, so it can never touch
 * real work. Every step is written to selftest-result.json as it finishes.
 */

import type { ClipProjectItem, Project, ProjectItem, Sequence } from "@adobe/premierepro";
import { gunzipSync, strFromU8 } from "fflate";

import { PANEL_ID } from "../config.ts";
import { detectActivity } from "../core/activity.ts";
import { planFromActivity } from "../core/plan.ts";
import { DEFAULT_DETECTION, DEFAULT_DIRECTOR, TICKS_PER_SECOND, type Interval } from "../core/types.ts";
import { applyMarkers, applyMulticam, razorAvailable, transact } from "../host/apply.ts";
import { exportPresets, measureAudioTrack } from "../host/audio.ts";
import { errorText, fs, joinPath, ppro, splitPath, uxp } from "../host/env.ts";
import { pluginFolder, readBytes } from "../host/files.ts";
import { findNestedClips, summarize, tickTime, ticks } from "../host/sequence.ts";
import { cameraDefs, defaultMapping, micId, sliceEnvelope } from "../ui/layout.ts";

interface Job {
  workDir: string;
  /** One video file per camera; the first ones carry a speaker's microphone. */
  cameras: string[];
  /** When each speaker talks, in seconds. */
  talk: Interval[][];
  durationSec: number;
}

interface Step {
  name: string;
  ok: boolean;
  ms: number;
  detail?: unknown;
  error?: string;
}

const steps: Step[] = [];
let resultPath = "";

async function flush(done: boolean): Promise<void> {
  await fs.writeFile(resultPath, JSON.stringify({ done, steps }, null, 2), { encoding: "utf-8" });
}

/** Runs one step; `note` attaches facts worth reading in the report. */
async function step<T>(name: string, work: (note: (detail: unknown) => void) => Promise<T>): Promise<T> {
  const started = Date.now();
  let detail: unknown;
  try {
    const value = await work((facts) => void (detail = facts));
    steps.push({ name, ok: true, ms: Date.now() - started, detail });
    await flush(false);
    return value;
  } catch (error) {
    steps.push({ name, ok: false, ms: Date.now() - started, detail, error: errorText(error) });
    await flush(false);
    throw error;
  }
}

/** Seconds on which two sets of intervals disagree. */
function mismatchSec(a: Interval[], b: Interval[], durationSec: number): number {
  const inside = (list: Interval[], t: number) => list.some((i) => i.start <= t && t < i.end);
  let wrong = 0;
  for (let t = 0.005; t < durationSec; t += 0.01) if (inside(a, t) !== inside(b, t)) wrong++;
  return wrong / 100;
}

async function run(job: Job): Promise<void> {
  const CLIP = ppro.Constants.TrackItemType.CLIP;
  const round = (value: number) => Math.round(value * 100) / 100;

  await step("no project is open", async (note) => {
    const open = await ppro.Project.getActiveProject();
    note({ host: `${uxp.host.name} ${uxp.host.version}`, uxp: uxp.versions.uxp, presets: await exportPresets() });
    if (open) throw new Error("A project is open in Premiere. The self-test only runs when none is, so that it can never touch real work.");
  });

  const project: Project = await step("create a project", async (note) => {
    const created = await ppro.Project.createProject(joinPath(job.workDir, "selftest.prproj"));
    note({ path: created.path, name: created.name });
    return created;
  });

  try {
    const media = await step("import the camera files", async (note) => {
      const accepted = await project.importFiles(job.cameras, true);
      const items = await (await project.getRootItem()).getItems();
      note({ accepted, items: items.map((item) => item.name) });
      return job.cameras.map((path) => {
        const item = items.find((candidate) => candidate.name === splitPath(path).base || candidate.name === splitPath(path).stem);
        if (!item) throw new Error(`${splitPath(path).base} did not arrive in the project.`);
        return { item, clip: ppro.ClipProjectItem.cast(item) as ClipProjectItem };
      });
    });

    const cameras = await step("stack the cameras in one sequence", async (note) => {
      const sequence = await project.createSequenceFromMedia("Cameras", [media[0].clip]);
      const editor = ppro.SequenceEditor.getEditor(sequence);
      transact(project, "Self-test: stack cameras", () =>
        media.slice(1).map((camera, i) => editor.createOverwriteItemAction(camera.item as ProjectItem, ppro.TickTime.TIME_ZERO, i + 1, i + 1)),
      );
      const summary = await summarize(sequence);
      note({ fps: summary.framesPerSecond, ticksPerFrame: summary.ticksPerFrame.toString(), seconds: round(Number(summary.endTicks) / TICKS_PER_SECOND), video: summary.video, audio: summary.audio, razor: razorAvailable(sequence) });
      if (summary.video.filter((track) => track.clips > 0).length !== media.length) throw new Error("Not every camera got its own video track.");
      return summary;
    });

    const mapping = defaultMapping(cameras.video, cameras.audio);

    const envelopes = await step("render each microphone and measure it", async (note) => {
      const notes: string[] = [];
      const facts: unknown[] = [];
      const out = [];
      for (const mic of mapping.mics) {
        const started = Date.now();
        const envelope = await measureAudioTrack(cameras.sequence, mic, `A${mic + 1}`, { status: (text) => void notes.push(text), progress: () => {}, cancelled: () => false, note: (text) => void notes.push(text) });
        let peak = -200;
        for (const value of envelope.db) peak = Math.max(peak, value);
        facts.push({ mic, seconds: round(envelope.db.length * envelope.hopSec), peakDb: round(peak), ms: Date.now() - started });
        out.push(envelope);
      }
      const muted: boolean[] = [];
      for (const track of cameras.audio) muted.push(await (await cameras.sequence.getAudioTrack(track.index)).isMuted());
      note({ microphones: facts, notes, mutedAfterwards: muted });
      if (muted.some(Boolean)) throw new Error("A track was left muted.");
      return out;
    });

    const activity = await step("find who speaks when", async (note) => {
      const found = detectActivity(
        envelopes.map((envelope, i) => ({ id: micId(mapping.mics[i]), envelope: sliceEnvelope(envelope, 0, job.durationSec) })),
        DEFAULT_DETECTION,
      );
      const report = found.map((speaker, i) => ({
        id: speaker.id,
        thresholdDb: round(speaker.thresholdDb),
        phrases: speaker.phrases.map((phrase) => [round(phrase.start), round(phrase.end)]),
        expected: job.talk[i].map((phrase) => [phrase.start, phrase.end]),
        mismatchSec: mismatchSec(speaker.phrases, job.talk[i], job.durationSec),
      }));
      note(report);
      const worst = Math.max(...report.map((speaker) => speaker.mismatchSec));
      if (worst > 1.5) throw new Error(`Detected speech is ${worst} s off the truth.`);
      return found;
    });

    const main = await step("nest the cameras in a main sequence", async (note) => {
      const nestItem = await cameras.sequence.getProjectItem();
      let how = "createSequenceFromMedia";
      let sequence: Sequence;
      try {
        sequence = await project.createSequenceFromMedia("Main", [ppro.ClipProjectItem.cast(nestItem)]);
        if ((await findNestedClips(await summarize(sequence))).length === 0) throw new Error("no nested clip");
      } catch (error) {
        how = `createSequence + insert (createSequenceFromMedia: ${errorText(error)})`;
        sequence = await project.createSequence("Main 2");
        const editor = ppro.SequenceEditor.getEditor(sequence);
        transact(project, "Self-test: nest", () => [editor.createInsertProjectItemAction(nestItem, ppro.TickTime.TIME_ZERO, 0, 0, false)]);
      }
      const summary = await summarize(sequence);
      const nested = await findNestedClips(summary);
      note({
        how,
        fps: summary.framesPerSecond,
        video: summary.video,
        audio: summary.audio,
        nested: nested.map((clip) => ({ name: clip.name, track: clip.trackIndex, start: clip.start.toString(), end: clip.end.toString(), sourceIn: clip.sourceIn.toString(), speed: clip.speed, flaggedMulticam: clip.flaggedMulticam, source: clip.nested.name })),
      });
      if (nested.length !== 1) throw new Error(`Expected one nested clip, found ${nested.length}.`);
      return { summary, clip: nested[0] };
    });

    const perFrame = main.summary.ticksPerFrame;
    const plan = await step("plan the cut", async (note) => {
      const totalFrames = Number((main.clip.end - main.clip.start + perFrame / 2n) / perFrame);
      const made = planFromActivity(activity, { cameras: cameraDefs(mapping), director: DEFAULT_DIRECTOR, framesPerSecond: main.summary.framesPerSecond, totalFrames });
      note({ mapping, totalFrames, stats: made.stats, shots: made.shots.map((shot) => `${shot.startFrame}-${shot.endFrame} ${shot.camera} ${shot.reason}`) });
      return made;
    });

    await step("put a marker on every cut", async (note) => {
      const count = await applyMarkers({ project, summary: main.summary, shots: plan.shots, offsetTicks: main.clip.start, cameraLabel: new Map() });
      note({ markers: count });
      if (count !== plan.shots.length) throw new Error("Not every shot got a marker.");
    });

    const result = await step("cut the multicam clip and import the result", async (note) => {
      const lines: string[] = [];
      const angleOf = new Map(cameraDefs(mapping).map((camera) => [camera.id, Number(camera.id.slice(1))]));
      const outcome = await applyMulticam({ project, summary: main.summary, clip: main.clip, shots: plan.shots, angleOf, output: "import", enableMulticam: true }, (text) => void lines.push(text));
      note({ outcome, log: lines });
      if (!outcome.sequenceName) throw new Error(outcome.note ?? "The result was not imported.");
      return outcome;
    });

    const cut = await step("the new sequence has one clip per shot", async (note) => {
      const sequences = await project.getSequences();
      const sequence = sequences.find((candidate) => candidate.name === result.sequenceName);
      if (!sequence) throw new Error(`No sequence called "${result.sequenceName}": ${sequences.map((s) => s.name).join(", ")}`);
      const items = (await sequence.getVideoTrack(main.clip.trackIndex)).getTrackItems(CLIP, false);
      const frames: number[][] = [];
      for (const item of items) frames.push([Number((ticks(await item.getStartTime()) - main.clip.start) / perFrame), Number((ticks(await item.getEndTime()) - main.clip.start) / perFrame)]);
      frames.sort((a, b) => a[0] - b[0]);
      const expected = plan.shots.map((shot) => [shot.startFrame, shot.endFrame]);
      note({ sequences: sequences.map((s) => s.name), sameIdAsOriginal: sequence.guid.toString() === main.summary.id, clips: frames.length, shots: expected.length, clipFrames: frames });
      if (JSON.stringify(frames) !== JSON.stringify(expected)) throw new Error("The clips of the new sequence do not match the planned shots.");
      return sequence;
    });

    await step("export a frame from the middle of every shot", async (note) => {
      const frames: unknown[] = [];
      for (const shot of plan.shots.slice(0, 12)) {
        const frame = Math.floor((shot.startFrame + shot.endFrame) / 2);
        const name = `shot-${frame}.png`;
        const accepted = await ppro.Exporter.exportSequenceFrame(cut, tickTime(main.clip.start + BigInt(frame) * perFrame), name, job.workDir, 320, 180);
        frames.push({ frame, camera: shot.camera, file: joinPath(job.workDir, name), accepted });
      }
      note({ frames });
    });

    await step("Premiere keeps the camera angles when it saves", async (note) => {
      const saved = await project.save();
      const xml = strFromU8(gunzipSync(await readBytes(project.path)));
      const angles = Array.from(xml.matchAll(/<SelectedTrackIndex>(\d+)<\/SelectedTrackIndex>/g), (m) => Number(m[1]));
      const wanted = plan.shots.map((shot) => Number(shot.camera.slice(1)));
      note({ saved, megabytes: round(xml.length / 1e6), multicamClips: (xml.match(/<IsMulticam>true<\/IsMulticam>/g) ?? []).length, angles, wanted });
      const count = (list: number[], value: number) => list.filter((x) => x === value).length;
      for (const angle of new Set(wanted)) if (count(angles, angle) < count(wanted, angle)) throw new Error(`Camera angle ${angle} was not kept for every shot.`);
    });
  } finally {
    await step("close the test project", async (note) => {
      const saved = await project.save();
      note({ saved, closed: await project.close() });
    }).catch(() => undefined);
  }
}

async function main(): Promise<void> {
  let job: Job;
  try {
    job = JSON.parse((await fs.readFile(joinPath(await pluginFolder(), "assets", "selftest.json"), { encoding: "utf-8" })) as string) as Job;
  } catch (error) {
    console.log(`Self-test: no job description (${errorText(error)})`);
    return;
  }
  resultPath = joinPath(job.workDir, "selftest-result.json");
  const status = document.getElementById("sequence-info");
  if (status) status.textContent = "Self-test build: running the self-test, see selftest-result.json.";
  try {
    await run(job);
  } catch {
    // The failed step is in the report.
  }
  await flush(true);
  if (status) status.textContent = `Self-test finished: ${steps.filter((s) => !s.ok).length} failed of ${steps.length}.`;
}

try {
  (uxp as unknown as { entrypoints: { setup(config: unknown): void } }).entrypoints.setup({ panels: { [PANEL_ID]: { show() {} } } });
} catch (error) {
  console.log(`entrypoints.setup: ${errorText(error)}`);
}

window.addEventListener("load", () => void main());
