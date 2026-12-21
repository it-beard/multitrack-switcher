/** The panel: reads the sequence, shows the plan, starts the cut. */

import type { Project } from "@adobe/premierepro";

import { PANEL_ID, UPDATE_CHECK_INTERVAL_HOURS } from "../config.ts";
import { detectActivity } from "../core/activity.ts";
import { planFromActivity, type CutPlan } from "../core/plan.ts";
import { TICKS_PER_SECOND, type Envelope, type SpeakerActivity } from "../core/types.ts";
import type { UpdateInfo } from "../core/update.ts";
import { applyMarkers, applyMulticam, applyTracks, razorAvailable } from "../host/apply.ts";
import { CancelledError, exportPresets, measureAudioTrack, measureWavFile, type MeasureHooks } from "../host/audio.ts";
import { errorText, fs, joinPath, splitPath, uxp } from "../host/env.ts";
import { dataFolder } from "../host/files.ts";
import { activeSequence, findNestedClips, summarize, timecode, type NestedClip, type SequenceSummary } from "../host/sequence.ts";
import { checkForUpdate, currentVersion, installUpdate } from "../host/updater.ts";
import { cameraDefs, cameraId, defaultMapping, drawable, mappingProblem, micId, micRole, sanitizeMapping, setMic, sliceEnvelope, type Mapping } from "./layout.ts";
import { DEFAULT_SETTINGS, matchingPace, sanitizeSettings, toDetection, toDirector, withPace, type Pace, type Settings } from "./settings.ts";

type Mode = "multicam" | "tracks";

interface Source {
  project: Project;
  /** The open sequence. */
  main: SequenceSummary;
  nested: NestedClip[];
  mode: Mode;
  clipIndex: number;
  /** The sequence whose tracks are the cameras and microphones. */
  layout: SequenceSummary;
  mapping: Mapping;
  canRazor: boolean;
}

const COLORS = ["#4c9aff", "#f5a623", "#7ed321", "#bd10e0", "#50e3c2", "#ff6b6b", "#f8e71c", "#9b9b9b"];
const SETTINGS_KEY = "mts.settings.v1";
const UPDATE_KEY = "mts.updateCheckedAt";

let source: Source | null = null;
let settings: Settings = DEFAULT_SETTINGS;
let plan: CutPlan | null = null;
let activity: SpeakerActivity[] | null = null;
let busy = false;
let cancelRequested = false;
let pendingUpdate: UpdateInfo | null = null;
const envelopes = new Map<string, Envelope>();
const wavFiles = new Map<string, string>();
const logLines: string[] = [];

/* ----------------------------- small helpers ----------------------------- */

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

function visible(id: string, on: boolean): void {
  const element = $(id);
  if (on) element.classList.remove("hidden");
  else element.classList.add("hidden");
}

function element(tag: string, className = "", text = ""): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function add(parent: HTMLElement, ...children: HTMLElement[]): void {
  for (const child of children) parent.appendChild(child);
}

/** Fills a dropdown. The chosen option is marked too: a fresh list may not take `value` yet. */
function fillSelect(select: HTMLSelectElement, options: Array<[value: string, text: string]>, chosen: string): void {
  select.innerHTML = "";
  for (const [value, text] of options) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = text;
    if (value === chosen) option.selected = true;
    select.appendChild(option);
  }
  select.value = chosen;
}

function log(text: string): void {
  logLines.push(`${new Date().toTimeString().slice(0, 8)}  ${text}`);
  if (logLines.length > 300) logLines.splice(0, logLines.length - 300);
  const box = $("log");
  box.textContent = logLines.join("\n");
  box.scrollTop = box.scrollHeight;
}

function status(text: string, kind: "" | "error" | "warning" | "ok" = ""): void {
  const box = $("status");
  box.textContent = text;
  box.className = `status ${kind}`;
  if (text) log(text);
}

function progress(fraction: number | null): void {
  visible("progress", fraction !== null);
  if (fraction !== null) $("progress-bar").style.width = `${Math.round(Math.min(1, Math.max(0, fraction)) * 100)}%`;
}

function enable(id: string, on: boolean): void {
  if (on) $(id).removeAttribute("disabled");
  else $(id).setAttribute("disabled", "");
}

function stored<T>(key: string): T | null {
  try {
    const text = localStorage.getItem(key);
    return text ? (JSON.parse(text) as T) : null;
  } catch {
    return null;
  }
}

function store(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Settings simply do not persist.
  }
}

async function saveDiagnostics(name: string, text: string): Promise<void> {
  try {
    await fs.writeFile(joinPath(await dataFolder(), name), text, { encoding: "utf-8" });
  } catch {
    // Diagnostics are best effort.
  }
}

/** A note about the surroundings, kept next to the log for troubleshooting. Holds no project data. */
async function describeEnvironment(state: string, razor: boolean | null): Promise<void> {
  let presets: string[] = [];
  try {
    presets = await exportPresets();
  } catch (error) {
    presets = [`failed: ${errorText(error)}`];
  }
  const facts = { plugin: currentVersion(), uxp: uxp.versions.uxp, host: uxp.host.name, hostVersion: uxp.host.version, state, razor, exportPresets: presets, checked: new Date().toISOString() };
  await saveDiagnostics("environment.json", JSON.stringify(facts, null, 2));
}

/** Runs one long action at a time and reports failures in the panel. */
async function run(work: () => Promise<void>): Promise<void> {
  if (busy) return;
  busy = true;
  cancelRequested = false;
  for (const id of ["analyze", "apply", "markers", "refresh", "remeasure"]) enable(id, false);
  try {
    await work();
  } catch (error) {
    if (error instanceof CancelledError || /^Cancelled/.test(errorText(error))) status("Cancelled.", "warning");
    else status(errorText(error), "error");
  } finally {
    busy = false;
    progress(null);
    visible("cancel", false);
    for (const id of ["analyze", "apply", "markers", "refresh", "remeasure"]) enable(id, true);
    updateApplyControls();
    void saveDiagnostics("last-session.log", logLines.join("\n"));
  }
}

/* ------------------------------ the sequence ------------------------------ */

const envelopeKey = (layout: SequenceSummary, audioIndex: number) => `${layout.id}:${audioIndex}`;

function currentClip(): NestedClip | null {
  return source && source.mode === "multicam" ? (source.nested[source.clipIndex] ?? null) : null;
}

/** The stretch of the layout sequence that is being cut, and its frame grid. */
function analysisWindow(src: Source): { startSec: number; totalFrames: number; framesPerSecond: number } {
  const perFrame = src.main.ticksPerFrame;
  const clip = currentClip();
  if (clip) {
    const frames = (clip.end - clip.start + perFrame / 2n) / perFrame;
    return { startSec: Number(clip.sourceIn) / TICKS_PER_SECOND, totalFrames: Number(frames), framesPerSecond: src.main.framesPerSecond };
  }
  return { startSec: 0, totalFrames: Number((src.main.endTicks + perFrame - 1n) / perFrame), framesPerSecond: src.main.framesPerSecond };
}

async function chooseLayout(src: Omit<Source, "layout" | "mapping">): Promise<Source> {
  const clip = src.mode === "multicam" ? src.nested[src.clipIndex] : null;
  const layout = clip ? await summarize(clip.nested) : src.main;
  const mapping = sanitizeMapping(stored(`mts.mapping.${layout.id}`), layout.video, layout.audio) ?? defaultMapping(layout.video, layout.audio);
  return { ...src, layout, mapping };
}

async function refresh(): Promise<void> {
  plan = null;
  activity = null;
  const active = await activeSequence();
  if (!active || !active.sequence) {
    source = null;
    $("sequence-info").textContent = active ? "No sequence is open. Open one in the timeline and press Refresh." : "No project is open.";
    for (const id of ["mode-row", "clip-row", "mode-hint", "mapping", "style", "run", "preview"]) visible(id, false);
    log(active ? "No sequence is open." : "No project is open.");
    void describeEnvironment(active ? "no sequence" : "no project", null);
    return;
  }
  const main = await summarize(active.sequence);
  const nested = await findNestedClips(main);
  const canRazor = razorAvailable(active.sequence);
  const mode: Mode = nested.length > 0 ? "multicam" : "tracks";
  source = await chooseLayout({ project: active.project, main, nested, mode, clipIndex: 0, canRazor });
  log(`Sequence "${main.name}": ${main.framesPerSecond.toFixed(3)} fps, ${main.video.length} video / ${main.audio.length} audio tracks, ${nested.length} nested clip(s).`);
  void describeEnvironment("sequence", canRazor);
  renderSource();
  replan();
}

function renderSource(): void {
  if (!source) return;
  const { main, nested, mode } = source;
  const length = timecode(Number(main.endTicks / main.ticksPerFrame), main.framesPerSecond);
  $("sequence-info").textContent = `${main.name} · ${Number(main.framesPerSecond.toFixed(3))} fps · ${length}`;

  const modes: Array<[string, string]> = [["tracks", "The camera tracks of this sequence"]];
  if (nested.length > 0) modes.unshift(["multicam", "A multi-camera clip"]);
  fillSelect($<HTMLSelectElement>("mode"), modes, mode);
  visible("mode-row", true);

  const clips = nested.map((clip, i): [string, string] => {
    const at = timecode(Number(clip.start / main.ticksPerFrame), main.framesPerSecond);
    return [String(i), `${clip.name} · V${clip.trackIndex + 1} · ${at}`];
  });
  fillSelect($<HTMLSelectElement>("clip"), clips, String(source.clipIndex));
  visible("clip-row", mode === "multicam" && nested.length > 0);

  const hint = $("mode-hint");
  if (mode === "multicam") {
    hint.textContent =
      "Switches the camera angle of the multi-camera clip, shot by shot. The result is a new sequence; this one stays as it is. A plain nested sequence needs Multi-Camera > Enable first (right-click the clip).";
  } else if (source.canRazor) {
    hint.textContent = "Cuts the camera tracks of this sequence and switches off whatever is not on screen.";
  } else {
    hint.textContent = `Cutting camera tracks needs Premiere Pro 27.1 or newer (this is ${uxp.host.version}). In this version you can drop markers on every cut here, or put the cameras into a multi-camera clip and cut that.`;
  }
  visible("mode-hint", true);

  renderMapping();
  for (const id of ["mapping", "style", "run"]) visible(id, true);
  updateApplyControls();
}

function renderMapping(): void {
  if (!source) return;
  const { layout, mapping } = source;

  const microphones = $("microphones");
  microphones.innerHTML = "";
  for (const track of layout.audio.filter((t) => t.clips > 0)) {
    const row = element("div", "item");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = mapping.mics.includes(track.index);
    box.addEventListener("change", () => changeMapping(setMic(source!.mapping, track.index, box.checked)));
    const file = wavFiles.get(envelopeKey(layout, track.index));
    const name = element("span", "name", file ? `${track.label} · ${splitPath(file).base}` : track.label);
    const wav = element("sp-action-button", "wav", file ? "Use track" : "Use WAV…");
    wav.setAttribute("quiet", "");
    wav.setAttribute("title", "Measure a rendered WAV of this speaker instead of the track");
    wav.addEventListener("click", () => void pickWav(track.index));
    add(row, box, name, wav);
    microphones.appendChild(row);
  }
  if (!microphones.firstChild) microphones.appendChild(element("div", "warning", "This sequence has no audio clips."));

  const cameras = $("cameras");
  cameras.innerHTML = "";
  layout.video
    .filter((t) => t.clips > 0)
    .forEach((track, i) => {
      const row = element("div", "item");
      const swatch = element("div", "swatch");
      swatch.style.backgroundColor = COLORS[i % COLORS.length];
      const select = document.createElement("select");
      const options: Array<[string, string]> = mapping.mics.map((mic) => [micRole(mic), `Speaker on ${layout.audio[mic]?.label ?? `A${mic + 1}`}`]);
      options.push(["wide", "Wide shot (everyone)"], ["none", "Not a camera"]);
      fillSelect(select, options, mapping.roles[track.index] ?? "none");
      select.addEventListener("change", () => changeMapping({ ...source!.mapping, roles: { ...source!.mapping.roles, [track.index]: select.value } }));
      add(row, swatch, element("span", "name", track.label), select);
      cameras.appendChild(row);
    });
  if (!cameras.firstChild) cameras.appendChild(element("div", "warning", "This sequence has no video clips."));
}

function changeMapping(mapping: Mapping): void {
  if (!source) return;
  source.mapping = mapping;
  store(`mts.mapping.${source.layout.id}`, mapping);
  activity = null;
  renderMapping();
  replan();
}

async function pickWav(audioIndex: number): Promise<void> {
  if (!source || busy) return;
  const key = envelopeKey(source.layout, audioIndex);
  if (wavFiles.has(key)) wavFiles.delete(key);
  else {
    const file = await uxp.storage.localFileSystem.getFileForOpening({ types: ["wav"] });
    if (!file) return;
    wavFiles.set(key, file.nativePath);
  }
  envelopes.delete(key);
  activity = null;
  renderMapping();
  replan();
}

/* ------------------------------- the settings ------------------------------- */

const NUMBER_FIELDS = ["minShotSec", "minTalkSec", "cutLeadMs", "overlapMinSec", "maxShotSec", "cutawaySec", "sensitivityDb", "bleedMarginDb"] as const;
const SELECT_FIELDS = ["cutawaySource", "multicamOutput", "offScreen"] as const;

function renderSettings(): void {
  for (const key of NUMBER_FIELDS) $<HTMLInputElement>(key).value = String(settings[key]);
  for (const key of SELECT_FIELDS) $<HTMLSelectElement>(key).value = settings[key];
  $<HTMLSelectElement>("pace").value = settings.pace;
  $<HTMLInputElement>("duplicate").checked = settings.duplicate;
}

function readSettings(): void {
  const raw: Record<string, unknown> = { ...settings, duplicate: $<HTMLInputElement>("duplicate").checked };
  for (const key of NUMBER_FIELDS) raw[key] = $<HTMLInputElement>(key).value;
  for (const key of SELECT_FIELDS) raw[key] = $<HTMLSelectElement>(key).value;
  const next = sanitizeSettings(raw);
  const detectionChanged = next.sensitivityDb !== settings.sensitivityDb || next.bleedMarginDb !== settings.bleedMarginDb;
  settings = { ...next, pace: matchingPace(next) };
  store(SETTINGS_KEY, settings);
  renderSettings();
  if (detectionChanged) activity = null;
  replan();
}

/* --------------------------------- the plan --------------------------------- */

/** Builds the plan from audio that is already measured; clears it otherwise. */
function replan(): void {
  plan = null;
  if (source && !mappingProblem(source.mapping)) {
    const src = source;
    const window = analysisWindow(src);
    const measured = src.mapping.mics.map((mic) => ({ mic, envelope: envelopes.get(envelopeKey(src.layout, mic)) }));
    if (measured.every((m) => m.envelope)) {
      try {
        const durationSec = window.totalFrames / window.framesPerSecond;
        activity ??= detectActivity(
          measured.map((m) => ({ id: micId(m.mic), envelope: sliceEnvelope(m.envelope!, window.startSec, durationSec) })),
          toDetection(settings),
        );
        plan = planFromActivity(activity, {
          cameras: cameraDefs(src.mapping),
          director: toDirector(settings),
          framesPerSecond: window.framesPerSecond,
          totalFrames: window.totalFrames,
        });
      } catch (error) {
        status(errorText(error), "error");
      }
    }
  }
  renderPlan();
}

const planReady = (ready: CutPlan) => `Plan ready: ${ready.stats.cuts} cuts. Adjust the style if you like, then press “Cut it”.`;

function renderPlan(): void {
  visible("preview", plan !== null && source !== null);
  // The line under the buttons follows the plan when the style changes.
  const line = $("status");
  if ((line.textContent ?? "").startsWith("Plan ready:")) line.textContent = plan ? planReady(plan) : "";
  visible("remeasure", source !== null && source.mapping.mics.some((mic) => envelopes.has(envelopeKey(source!.layout, mic))));
  if (!plan || !source || !activity) return;
  const { layout, mapping } = source;
  const total = plan.totalFrames;
  const seconds = total / plan.framesPerSecond;

  const { stats } = plan;
  $("stats").textContent = `${stats.cuts} cuts · average shot ${stats.averageShotSec.toFixed(1)} s · longest ${stats.longestShotSec.toFixed(0)} s`;

  const timeline = $("timeline");
  timeline.innerHTML = "";
  const lane = (name: string, color: string, blocks: Array<{ start: number; end: number }>, scale: number, thin: boolean, note: string) => {
    const row = element("div", "lane");
    const bar = element("div", thin ? "bar thin" : "bar");
    for (const block of blocks) {
      const piece = document.createElement("div");
      piece.style.left = `${((block.start / scale) * 100).toFixed(3)}%`;
      piece.style.width = `${Math.max(0.15, ((block.end - block.start) / scale) * 100).toFixed(3)}%`;
      piece.style.backgroundColor = color;
      bar.appendChild(piece);
    }
    add(row, element("div", "lane-name", name), bar, element("div", "unit", note));
    timeline.appendChild(row);
  };

  const cameraTracks = layout.video.filter((t) => t.clips > 0);
  cameraTracks.forEach((track, i) => {
    const id = cameraId(track.index);
    if ((mapping.roles[track.index] ?? "none") === "none") return;
    const shots = plan!.shots.filter((s) => s.camera === id).map((s) => ({ start: s.startFrame, end: s.endFrame }));
    lane(track.label, COLORS[i % COLORS.length], shots, total, false, `${Math.round((stats.share[id] ?? 0) * 100)} % · ${shots.length} shots`);
  });
  const silent: string[] = [];
  for (const speaker of activity) {
    const index = Number(speaker.id.slice(1));
    const label = layout.audio[index]?.label ?? speaker.id;
    const share = seconds > 0 ? speaker.talkSec / seconds : 0;
    if (speaker.talkSec < 1) silent.push(label);
    lane(label, "#9a9a9a", drawable(speaker.phrases, seconds), seconds, true, `speaks ${Math.round(share * 100)} %`);
  }

  const speakers = $("speakers");
  speakers.className = silent.length ? "warning" : "muted";
  speakers.textContent = silent.length
    ? `No speech found on ${silent.join(", ")}. Check that the right tracks are ticked, or raise the speech sensitivity under Fine tuning.`
    : "";
  updateApplyControls();
}

function updateApplyControls(): void {
  if (!source) return;
  const multicam = source.mode === "multicam";
  visible("output-multicam", multicam);
  visible("output-tracks", !multicam && source.canRazor);
  const canCut = multicam || source.canRazor;
  enable("apply", canCut && !busy);
  $("apply-hint").textContent = multicam
    ? "The project is saved first. The cut is built in a copy of the project file, so nothing in your sequence changes."
    : source.canRazor
      ? "One undo step for the cuts, one for switching the cameras."
      : "“Cut it” is not available for camera tracks in this Premiere version; “Markers only” is.";
}

/* --------------------------------- actions --------------------------------- */

async function analyze(forceMeasure: boolean): Promise<void> {
  if (!source) return;
  const src = source;
  const problem = mappingProblem(src.mapping);
  if (problem) {
    status(problem, "warning");
    return;
  }
  const clip = currentClip();
  if (clip && Math.abs(clip.speed - 1) > 1e-6) throw new Error("The multicam clip has a speed change. Remove it before cutting.");

  visible("cancel", true);
  const mics = src.mapping.mics;
  for (let i = 0; i < mics.length; i++) {
    const key = envelopeKey(src.layout, mics[i]);
    if (envelopes.has(key) && !forceMeasure) continue;
    const label = src.layout.audio[mics[i]]?.label ?? `A${mics[i] + 1}`;
    const hooks: MeasureHooks = {
      status: (text) => status(`${text} (${i + 1} of ${mics.length})`),
      progress: (fraction) => progress((i + fraction) / mics.length),
      cancelled: () => cancelRequested,
      note: log,
    };
    progress(i / mics.length);
    const file = wavFiles.get(key);
    if (file) hooks.status(`Listening to ${splitPath(file).base}…`);
    envelopes.set(key, file ? await measureWavFile(file, hooks) : await measureAudioTrack(src.layout.sequence, mics[i], label, hooks));
  }
  activity = null;
  replan();
  if (plan) status(planReady(plan), "ok");
}

async function cut(): Promise<void> {
  if (!source || !plan) return;
  const src = source;
  if (src.mode === "multicam") {
    const clip = currentClip();
    if (!clip) return;
    const angleOf = new Map(cameraDefs(src.mapping).map((camera) => [camera.id, Number(camera.id.slice(1))]));
    const result = await applyMulticam({ project: src.project, summary: src.main, clip, shots: plan.shots, angleOf, output: settings.multicamOutput }, log);
    if (result.note) log(result.note);
    if (result.sequenceName) status(`Done: ${result.pieces} shots in the new sequence “${result.sequenceName}”.`, "ok");
    else status(`Done: ${result.pieces} shots. Open this project to see the cut: ${result.projectFile}`, result.note ? "warning" : "ok");
    return;
  }
  const trackOf = new Map(cameraDefs(src.mapping).map((camera) => [camera.id, Number(camera.id.slice(1))]));
  const result = await applyTracks({ project: src.project, summary: src.main, shots: plan.shots, trackOf, offScreen: settings.offScreen, duplicate: settings.duplicate }, log);
  status(`Done: ${result.cuts} cuts, ${result.switched} clips switched in “${result.sequenceName}”.`, "ok");
}

async function markers(): Promise<void> {
  if (!source || !plan) return;
  const src = source;
  const labels = new Map(cameraDefs(src.mapping).map((camera) => [camera.id, src.layout.video[Number(camera.id.slice(1))]?.label ?? camera.id]));
  const count = await applyMarkers({ project: src.project, summary: src.main, shots: plan.shots, offsetTicks: currentClip()?.start ?? 0n, cameraLabel: labels });
  status(`Added ${count} markers to “${src.main.name}”. One undo removes them.`, "ok");
}

/* --------------------------------- updates --------------------------------- */

async function lookForUpdate(manual: boolean): Promise<void> {
  try {
    if (manual) status("Looking for a new version…");
    store(UPDATE_KEY, Date.now());
    pendingUpdate = await checkForUpdate();
    if (pendingUpdate) {
      $("update-text").textContent = `Version ${pendingUpdate.version} is available (you have ${currentVersion()}).`;
      visible("update-banner", true);
      if (manual) status(`Version ${pendingUpdate.version} is available.`, "ok");
      else log(`Version ${pendingUpdate.version} is available.`);
    } else if (manual) {
      status(`You have the newest version (${currentVersion()}).`, "ok");
    } else {
      log("Update check: this is the newest version.");
    }
  } catch (error) {
    if (manual) status(`Could not check for updates: ${errorText(error)}`, "warning");
    else log(`Update check failed: ${errorText(error)}`);
  }
  void saveDiagnostics("last-session.log", logLines.join("\n"));
}

/* ---------------------------------- start ---------------------------------- */

function init(): void {
  settings = sanitizeSettings(stored(SETTINGS_KEY));
  renderSettings();
  $("version").textContent = `v${currentVersion()}`;

  $("refresh").addEventListener("click", () => void run(refresh));
  $("analyze").addEventListener("click", () => void run(() => analyze(false)));
  $("remeasure").addEventListener("click", () => void run(() => analyze(true)));
  $("cancel").addEventListener("click", () => {
    cancelRequested = true;
    status("Cancelling…", "warning");
  });
  $("apply").addEventListener("click", () => void run(cut));
  $("markers").addEventListener("click", () => void run(markers));

  $<HTMLSelectElement>("mode").addEventListener("change", (event) => {
    const mode = (event.target as HTMLSelectElement).value as Mode;
    void run(async () => {
      if (!source) return;
      activity = null;
      source = await chooseLayout({ ...source, mode });
      renderSource();
      replan();
    });
  });
  $<HTMLSelectElement>("clip").addEventListener("change", (event) => {
    const clipIndex = Number((event.target as HTMLSelectElement).value);
    void run(async () => {
      if (!source) return;
      activity = null;
      source = await chooseLayout({ ...source, clipIndex });
      renderSource();
      replan();
    });
  });

  $<HTMLSelectElement>("pace").addEventListener("change", (event) => {
    settings = withPace(settings, (event.target as HTMLSelectElement).value as Pace);
    store(SETTINGS_KEY, settings);
    renderSettings();
    replan();
  });
  for (const id of [...NUMBER_FIELDS, ...SELECT_FIELDS, "duplicate"]) $(id).addEventListener("change", readSettings);
  $("reset-settings").addEventListener("click", () => {
    settings = DEFAULT_SETTINGS;
    store(SETTINGS_KEY, settings);
    renderSettings();
    activity = null;
    replan();
  });
  $("advanced-toggle").addEventListener("click", () => {
    const open = $("advanced").classList.contains("hidden");
    visible("advanced", open);
    $("advanced-toggle").textContent = `${open ? "▾" : "▸"} Fine tuning`;
  });

  $("copy-log").addEventListener("click", () => {
    const text = logLines.join("\n");
    const clipboard = navigator.clipboard as unknown as { setContent?: (data: Record<string, string>) => Promise<void>; writeText?: (text: string) => Promise<void> };
    void (clipboard.setContent ? clipboard.setContent({ "text/plain": text }) : clipboard.writeText?.(text));
  });

  $("check-update").addEventListener("click", () => void lookForUpdate(true));
  $("update-install").addEventListener("click", () => {
    if (!pendingUpdate) return;
    const update = pendingUpdate;
    void run(async () => status(await installUpdate(update, (text) => status(text)), "ok"));
  });
  $("update-notes").addEventListener("click", () => {
    if (!pendingUpdate) return;
    log(`What is new in ${pendingUpdate.version}:\n${pendingUpdate.notes || "(no notes)"}`);
    if (pendingUpdate.pageUrl) void uxp.shell.openExternal(pendingUpdate.pageUrl, "Open the release notes of Multitrack Switcher");
  });

  log(`Multitrack Switcher ${currentVersion()} · ${uxp.host.name} ${uxp.host.version} · ${uxp.versions.uxp}`);
  void run(refresh);

  const lastCheck = stored<number>(UPDATE_KEY) ?? 0;
  if (Date.now() - lastCheck > UPDATE_CHECK_INTERVAL_HOURS * 3600 * 1000) void lookForUpdate(false);
}

// Premiere asks every plugin to declare its panel handlers early.
try {
  const entrypoints = (uxp as unknown as { entrypoints: { setup(config: unknown): void } }).entrypoints;
  entrypoints.setup({
    panels: {
      [PANEL_ID]: {
        show() {
          // Follow the user to another sequence, but never throw away a plan they are looking at.
          void (async () => {
            if (busy) return;
            const active = await activeSequence();
            const id = active?.sequence?.guid.toString();
            if (id && id !== source?.main.id && !plan) await run(refresh);
          })();
        },
      },
    },
  });
} catch (error) {
  console.log(`entrypoints.setup: ${errorText(error)}`);
}

window.addEventListener("load", init);
