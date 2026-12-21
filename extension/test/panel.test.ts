/**
 * The whole panel, bundled exactly as it ships, driven through a stand-in
 * for Premiere: fake sequences and tracks, a fake exporter that writes real
 * WAV files, and a real (miniature) project file on disk.
 *
 * This cannot prove that Premiere behaves like the stand-in, but it does
 * exercise every line between a button press and the project file.
 */

import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import * as nodeFs from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";

import { build } from "esbuild";

import { TICKS_PER_SECOND } from "../src/core/types.ts";
import { project as projectXml, SEQ_MAIN } from "./project-fixture.ts";
import { encodeWav, synthMicrophones } from "./synth.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const DURATION = 60;
const END = BigInt(DURATION) * BigInt(TICKS_PER_SECOND);
const TICKS_PER_FRAME = BigInt(TICKS_PER_SECOND / 25);

/* ------------------------------- a tiny DOM ------------------------------- */

type Listener = (event: { target: FakeElement }) => void;

class FakeElement {
  id = "";
  tagName: string;
  children: FakeElement[] = [];
  textContent = "";
  className = "";
  value = "";
  checked = false;
  type = "";
  scrollTop = 0;
  scrollHeight = 0;
  style: Record<string, string> = {};
  private attributes = new Map<string, string>();
  private listeners = new Map<string, Listener[]>();

  constructor(tagName: string) {
    this.tagName = tagName;
  }
  get classList() {
    const names = () => this.className.split(/\s+/).filter(Boolean);
    return {
      add: (name: string) => void (this.className = [...new Set([...names(), name])].join(" ")),
      remove: (name: string) => void (this.className = names().filter((n) => n !== name).join(" ")),
      contains: (name: string) => names().includes(name),
    };
  }
  get firstChild() {
    return this.children[0] ?? null;
  }
  set innerHTML(_: string) {
    this.children = [];
  }
  appendChild(child: FakeElement) {
    this.children.push(child);
    return child;
  }
  append(...nodes: FakeElement[]) {
    this.children.push(...nodes);
  }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
  }
  hasAttribute(name: string) {
    return this.attributes.has(name);
  }
  addEventListener(type: string, listener: Listener) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  fire(type: string) {
    for (const listener of this.listeners.get(type) ?? []) listener({ target: this });
  }
  get hidden() {
    return this.classList.contains("hidden");
  }
  /** All text below this element. */
  get text(): string {
    return [this.textContent, ...this.children.map((child) => child.text)].join(" ");
  }
}

/** Elements with an id, exactly as the real panel markup declares them. */
function documentFromMarkup(html: string) {
  const byId = new Map<string, FakeElement>();
  for (const m of html.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/g)) {
    const id = /\bid="([^"]+)"/.exec(m[2])?.[1];
    if (!id) continue;
    const element = new FakeElement(m[1]);
    element.id = id;
    element.className = /\bclass="([^"]*)"/.exec(m[2])?.[1] ?? "";
    element.type = /\btype="([^"]*)"/.exec(m[2])?.[1] ?? "";
    byId.set(id, element);
  }
  return {
    byId,
    getElementById: (id: string) => byId.get(id) ?? null,
    createElement: (tag: string) => new FakeElement(tag),
  };
}

/* ---------------------------- a stand-in Premiere ---------------------------- */

const tick = (value: bigint) => ({ ticks: value.toString() });

interface HostOptions {
  /** Premiere 27.1 and later can razor tracks. */
  razor?: boolean;
  /** The open sequence holds a multicam clip. */
  multicam?: boolean;
  /** GitHub has a newer release. */
  newerRelease?: boolean;
}

function fakeHost(dir: string, options: HostOptions) {
  for (const folder of ["temp", "data", "plugin/assets"]) mkdirSync(join(dir, folder), { recursive: true });
  writeFileSync(join(dir, "plugin/assets/analysis-wav.epr"), "<preset/>");
  const projectPath = join(dir, "Podcast.prproj");
  writeFileSync(projectPath, gzipSync(projectXml({ end: END })));

  // Two speakers who take turns, each bleeding into the other's microphone.
  const microphones = synthMicrophones({
    durationSec: DURATION,
    sampleRate: 16000,
    bleedDb: 12,
    speakers: [
      { talk: [{ start: 1, end: 19 }, { start: 40, end: 49 }] },
      { talk: [{ start: 20, end: 39 }, { start: 50, end: 59 }] },
    ],
  });

  const log = {
    exports: [] as number[],
    transactions: [] as Array<{ name: string; actions: Array<Record<string, unknown>> }>,
    saves: 0,
    opened: [] as string[],
    openedPaths: [] as string[],
    openedUrls: [] as string[],
    importedXml: "",
    muteChanges: 0,
    fetched: [] as string[],
  };

  const videoItem = (start: bigint, end: bigint, projectItem: unknown, name: string) => {
    const item = {
      disabled: false,
      start,
      end,
      getProjectItem: async () => projectItem,
      getName: async () => name,
      getStartTime: async () => tick(item.start),
      getEndTime: async () => tick(item.end),
      getInPoint: async () => tick(0n),
      getSpeed: async () => 1,
      isDisabled: async () => item.disabled,
      createSetDisabledAction: (disabled: boolean) => ({ kind: "disable", item, disabled }),
    };
    return item;
  };
  type Item = ReturnType<typeof videoItem>;

  const sequence = (guid: string, name: string, video: Item[][], audioTracks: number) => {
    const muted = Array.from({ length: audioTracks }, () => false);
    const self = {
      guid: { toString: () => guid },
      name,
      muted,
      video,
      getSettings: async () => ({ getVideoFrameRate: () => ({ ticksPerFrame: Number(TICKS_PER_FRAME), value: 25 }) }),
      getTimebase: async () => TICKS_PER_FRAME.toString(),
      getEndTime: async () => tick(END),
      getVideoTrackCount: async () => video.length,
      getVideoTrack: async (index: number) => ({ name: `Video ${index + 1}`, getTrackItems: () => [...video[index]].sort((a, b) => Number(a.start - b.start)) }),
      getAudioTrackCount: async () => audioTracks,
      getAudioTrack: async (index: number) => ({
        name: index === 0 ? "Host" : `Audio ${index + 1}`,
        getTrackItems: () => [{}],
        isMuted: async () => muted[index],
        setMute: async (value: boolean) => {
          muted[index] = value;
          log.muteChanges++;
          return true;
        },
      }),
      getProjectItem: async () => ({ createSetNameAction: (newName: string) => ({ kind: "rename", sequence: self, name: newName }) }),
      createCloneAction: () => ({ kind: "clone", sequence: self }),
    };
    return self;
  };
  type FakeSequence = ReturnType<typeof sequence>;

  const media = { isMulticamClip: async () => false, isSequence: async () => false, getSequence: async () => null };
  const cameras = sequence("22222222-bbbb-4bbb-8bbb-000000000001", "Cameras", [[videoItem(0n, END, media, "cam A")], [videoItem(0n, END, media, "cam B")], [videoItem(0n, END, media, "cam wide")]], 2);
  const nestedItem = { isMulticamClip: async () => true, isSequence: async () => true, getSequence: async () => cameras };
  const main = options.multicam
    ? sequence(SEQ_MAIN, "Podcast", [[videoItem(0n, END, nestedItem, "Nested Sequence 01"), videoItem(END, END + 1000n, media, "outro")]], 1)
    : cameras;
  const sequences: FakeSequence[] = options.multicam ? [main, cameras] : [cameras];

  const runAction = (action: Record<string, unknown>) => {
    if (action.kind === "disable") (action.item as Item).disabled = action.disabled as boolean;
    if (action.kind === "rename") (action.sequence as FakeSequence).name = action.name as string;
    if (action.kind === "clone") {
      const original = action.sequence as FakeSequence;
      const copy = sequence(`copy-${sequences.length}`, `${original.name} Copy`, original.video.map((track) => track.map((item) => videoItem(item.start, item.end, media, "copy"))), original.muted.length);
      sequences.push(copy);
    }
    if (action.kind === "razor") {
      // Split the clip under the cut, as the razor tool does.
      const track = (action.sequence as FakeSequence).video[action.track as number];
      const at = BigInt(action.at as string);
      const hit = track.find((item) => item.start < at && at < item.end);
      if (!hit) throw new Error("razor outside a clip");
      track.push(videoItem(at, hit.end, media, "piece"));
      hit.end = at;
    }
    if (action.kind === "remove") {
      for (const item of action.items as Item[]) for (const s of sequences) for (const track of s.video) if (track.includes(item)) track.splice(track.indexOf(item), 1);
    }
  };

  const project = {
    path: projectPath,
    save: async () => (log.saves++, true),
    getActiveSequence: async () => main,
    getSequences: async () => [...sequences],
    importSequences: async (path: string, guids: unknown[]) => {
      assert.equal(String(guids[0]), SEQ_MAIN);
      log.importedXml = gunzipSync(readFileSync(path)).toString("utf8");
      sequences.push(sequence("33333333-cccc-4ccc-8ccc-000000000001", "Podcast", [[]], 1));
      return true;
    },
    openSequence: async (opened: FakeSequence) => (log.opened.push(opened.name), true),
    lockedAccess: (callback: () => void) => callback(),
    executeTransaction: (callback: (compound: { addAction(action: Record<string, unknown>): void }) => void, name: string) => {
      const actions: Array<Record<string, unknown>> = [];
      callback({ addAction: (action) => void actions.push(action) });
      actions.forEach(runAction);
      log.transactions.push({ name, actions });
      return true;
    },
  };

  const ppro = {
    Project: { getActiveProject: async () => project },
    ClipProjectItem: { cast: (item: unknown) => item },
    Constants: { TrackItemType: { CLIP: 1 }, MediaType: { VIDEO: 1 }, ExportType: { IMMEDIATELY: 2 } },
    TickTime: { TIME_ZERO: tick(0n), createWithTicks: (text: string) => ({ ticks: text }) },
    Marker: { MARKER_TYPE_COMMENT: "Comment" },
    Markers: {
      getMarkers: async () => ({
        createAddMarkerAction: (name: string, type: string, start: { ticks: string }, _duration: unknown, comments: string) => ({ kind: "marker", name, type, at: start.ticks, comments }),
      }),
    },
    EncoderManager: {
      getManager: () => ({
        exportSequence: async (exported: FakeSequence, type: number, output: string, preset: string, full: boolean) => {
          assert.equal(type, 2);
          assert.equal(full, true);
          assert.ok(existsSync(preset), "the export preset must exist");
          const audible = exported.muted.flatMap((isMuted, i) => (isMuted ? [] : [i]));
          assert.equal(audible.length, 1, "exactly one track may be audible while a microphone is rendered");
          log.exports.push(audible[0]);
          writeFileSync(output, encodeWav(microphones[audible[0]], { sampleRate: 16000 }));
          return true;
        },
      }),
    },
    SequenceEditor: {
      getEditor: (edited: FakeSequence) => ({
        ...(options.razor
          ? { createRazorTrackAction: (_media: number, track: number, at: { ticks: string }) => ({ kind: "razor", sequence: edited, track, at: at.ticks }) }
          : {}),
        createRemoveItemsAction: (selection: { items: Item[] }) => ({ kind: "remove", items: [...selection.items] }),
      }),
    },
    TrackItemSelection: {
      createEmptySelection: (callback: (selection: { items: Item[]; addItem(item: Item): void }) => void) => {
        const items: Item[] = [];
        callback({ items, addItem: (item) => void items.push(item) });
      },
    },
  };

  const entry = (path: string) => ({ nativePath: join(dir, path), name: path, isFile: false, isFolder: true });
  const uxp = {
    storage: {
      localFileSystem: {
        getTemporaryFolder: async () => entry("temp"),
        getDataFolder: async () => entry("data"),
        getPluginFolder: async () => entry("plugin"),
        getFileForOpening: async () => null,
      },
    },
    shell: {
      openPath: async (path: string) => (log.openedPaths.push(path), ""),
      openExternal: async (url: string) => (log.openedUrls.push(url), ""),
    },
    versions: { plugin: "2.0.0", uxp: "uxp-9.4.0" },
    host: { name: "premierepro", version: options.razor ? "27.1.0" : "27.0.1", uiLocale: "en_US" },
    entrypoints: { setup: () => undefined },
  };

  const handles = new Map<number, nodeFs.FileHandle>();
  const fs = {
    readFile: async (path: string, readOptions?: { encoding?: string }) => {
      const data = await nodeFs.readFile(path);
      return readOptions?.encoding ? data.toString("utf8") : data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    },
    writeFile: async (path: string, data: string | ArrayBuffer) => (await nodeFs.writeFile(path, typeof data === "string" ? data : new Uint8Array(data)), 0),
    open: async (path: string, flag = "r") => {
      const handle = await nodeFs.open(path, flag);
      handles.set(handle.fd, handle);
      return handle.fd;
    },
    close: async (fd: number) => (await handles.get(fd)!.close(), handles.delete(fd), 0),
    read: async (fd: number, buffer: ArrayBuffer, offset: number, length: number, position: number) => handles.get(fd)!.read(new Uint8Array(buffer), offset, length, position),
    lstat: (path: string) => nodeFs.lstat(path),
    unlink: async (path: string) => (await nodeFs.unlink(path), 0),
    rename: async (from: string, to: string) => (await nodeFs.rename(from, to), 0),
  };

  const packageBytes = new Uint8Array(2000);
  packageBytes.set([0x50, 0x4b, 3, 4]);
  const fetch = async (url: string) => {
    log.fetched.push(url);
    if (url.startsWith("https://api.github.com/repos/")) {
      const releases = options.newerRelease
        ? [{ tag_name: "v2.1.0", body: "Better cuts.", html_url: "https://github.com/x/y/releases/tag/v2.1.0", assets: [{ name: "multitrack-switcher-2.1.0.ccx", browser_download_url: "https://github.com/x/y/releases/download/v2.1.0/multitrack-switcher-2.1.0.ccx", size: 2000 }] }]
        : [{ tag_name: "v1.2", assets: [] }];
      return { ok: true, status: 200, json: async () => releases };
    }
    return { ok: true, status: 200, arrayBuffer: async () => packageBytes.buffer };
  };

  return { modules: { premierepro: ppro, uxp, fs, os: { platform: () => "darwin" } } as Record<string, unknown>, fetch, log, sequences, cameras, projectPath, openHandles: handles };
}

/* ------------------------------ running the panel ------------------------------ */

let bundle: Promise<string> | null = null;
function panelCode(): Promise<string> {
  bundle ??= build({
    entryPoints: [join(root, "src/ui/main.ts")],
    bundle: true,
    write: false,
    format: "cjs",
    platform: "browser",
    target: "es2022",
    external: ["premierepro", "uxp", "fs", "os", "path"],
    logLevel: "silent",
  }).then((result) => result.outputFiles[0].text);
  return bundle;
}

/** `remembered` is what an earlier session of the panel left in its storage. */
async function startPanel(options: HostOptions, remembered: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), "mts-panel-"));
  const host = fakeHost(dir, options);
  const document = documentFromMarkup(readFileSync(join(root, "plugin/index.html"), "utf8"));
  const storage = new Map<string, string>(Object.entries(remembered));
  const localStorage = { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => void storage.set(key, value) };
  const copied: string[] = [];
  const navigator = { clipboard: { setContent: async (data: Record<string, string>) => void copied.push(data["text/plain"]) } };
  let onLoad = () => {};
  const window = { addEventListener: (type: string, listener: () => void) => void (type === "load" && (onLoad = listener)) };
  const require = (name: string) => host.modules[name] ?? assert.fail(`unexpected module ${name}`);

  new Function("require", "window", "document", "localStorage", "navigator", "fetch", "module", "exports", await panelCode())(require, window, document, localStorage, navigator, host.fetch, { exports: {} }, {});
  onLoad();

  const $ = (id: string) => document.byId.get(id) ?? assert.fail(`no element #${id}`);
  /** Waits until the panel has finished what a click started. */
  const idle = async () => {
    for (let i = 0; i < 2000; i++) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (!$("analyze").hasAttribute("disabled")) return;
    }
    assert.fail(`the panel never became idle: ${$("status").textContent}`);
  };
  const click = async (id: string) => {
    $(id).fire("click");
    await idle();
  };
  const choose = async (id: string, value: string) => {
    $(id).value = value;
    $(id).fire("change");
    await idle();
  };
  await idle();
  return { ...host, dir, $, click, choose, idle, copied, storage, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

const cutsOf = (text: string) => Number(/(\d+) cuts/.exec(text)?.[1] ?? Number.NaN);

/* ----------------------------------- tests ----------------------------------- */

test("multicam: from a button press to a cut project that Premiere imports", async () => {
  const panel = await startPanel({ multicam: true });
  try {
    const { $, click, log } = panel;
    assert.match($("sequence-info").textContent, /Podcast · 25 fps · 00:01:00:00/);
    assert.equal($("mode").value, "multicam");
    assert.ok(!$("mapping").hidden && $("preview").hidden);
    // The cameras and microphones of the nested sequence are offered, not those of the outer one.
    assert.equal($("cameras").children.length, 3);
    assert.equal($("microphones").children.length, 2);
    assert.match($("microphones").text, /A1 · Host/);

    await click("analyze");
    assert.match($("status").textContent, /Plan ready: \d+ cuts/);
    assert.deepEqual(log.exports, [0, 1], "each microphone is rendered on its own");
    assert.deepEqual(panel.cameras.muted, [false, false], "the mute buttons are put back");
    assert.deepEqual(readdirSync(join(panel.dir, "temp")), [], "the rendered audio is deleted again");
    assert.equal(panel.openHandles.size, 0, "no file is left open");
    assert.ok(!$("preview").hidden);
    const cuts = cutsOf($("stats").textContent);
    assert.ok(cuts >= 3 && cuts <= 12, `a 60 second talk with four turns, got ${cuts} cuts`);
    assert.equal($("speakers").textContent, "");

    // Changing the style re-plans at once, without rendering audio again.
    await panel.choose("pace", "lively");
    assert.equal($("minShotSec").value, "1.2");
    assert.deepEqual(log.exports, [0, 1]);
    // The line under the buttons must not keep announcing the old plan.
    await panel.choose("minShotSec", "20");
    assert.notEqual(cutsOf($("stats").textContent), cuts, "a much longer shortest shot changes the plan");
    assert.equal(cutsOf($("status").textContent), cutsOf($("stats").textContent), "the status line follows the plan");
    await panel.choose("pace", "balanced");

    await click("apply");
    assert.match($("status").textContent, /Done: \d+ shots in the new sequence “Podcast - multicam cut”/);
    assert.equal(log.saves, 1, "the project is saved before its file is read");
    assert.deepEqual(log.opened, ["Podcast - multicam cut"]);
    assert.equal(panel.sequences.at(-1)!.name, "Podcast - multicam cut");

    // What Premiere was given to import: the clip in pieces, gapless, speaker A first.
    const xml = log.importedXml;
    const pieces = [...xml.matchAll(/<TrackItem Version="3">\s*<Start>(\d+)<\/Start>\s*<End>(\d+)<\/End>/g)].map((m) => [BigInt(m[1]), BigInt(m[2])]);
    const multicamPieces = pieces.filter(([start]) => start < END);
    assert.equal(multicamPieces.length, cuts + 1);
    assert.equal(multicamPieces[0][0], 0n);
    assert.equal(multicamPieces.at(-1)![1], END);
    multicamPieces.slice(1).forEach(([start], i) => {
      assert.equal(start, multicamPieces[i][1], "pieces must touch");
      assert.equal(start % TICKS_PER_FRAME, 0n, "cuts sit on frames");
    });
    const angles = [...xml.matchAll(/<SelectedTrackIndex>(\d)<\/SelectedTrackIndex>/g)].map((m) => Number(m[1]));
    assert.equal(angles.length, cuts + 1);
    assert.ok(angles.includes(0) && angles.includes(1), "both speakers get their camera");
    // Speaker A (camera 0) talks from 1 s to 19 s, speaker B (camera 1) from 20 s to 39 s.
    const angleAt = (second: number) => angles[multicamPieces.findIndex(([start, end]) => start <= BigInt(second * TICKS_PER_SECOND) && BigInt(second * TICKS_PER_SECOND) < end)];
    assert.equal(angleAt(10), 0);
    assert.equal(angleAt(30), 1);
    assert.equal(angleAt(45), 0);
    assert.equal(angleAt(55), 1);

    // The original project file is untouched and no stray copy is left behind.
    assert.equal(gunzipSync(readFileSync(panel.projectPath)).toString("utf8"), projectXml({ end: END }));
    assert.deepEqual(readdirSync(panel.dir).sort(), ["Podcast.prproj", "data", "plugin", "temp"]);

    // Markers go onto the outer sequence, one per shot.
    await click("markers");
    const markers = log.transactions.at(-1)!;
    assert.equal(markers.name, "Multitrack Switcher: cut markers");
    assert.equal(markers.actions.length, cuts + 1);
    assert.equal(markers.actions[1].at, multicamPieces[1][0].toString());

    $("copy-log").fire("click");
    assert.match(panel.copied[0], /Plan ready/);
  } finally {
    panel.cleanup();
  }
});

test("multicam: the result can be left as a separate project file", async () => {
  const panel = await startPanel({ multicam: true });
  try {
    await panel.click("analyze");
    await panel.choose("multicamOutput", "file");
    await panel.click("apply");
    const written = join(panel.dir, "Podcast - multicam cut.prproj");
    assert.ok(panel.$("status").textContent.includes(written));
    assert.ok(gunzipSync(readFileSync(written)).toString("utf8").includes("<SelectedTrackIndex>1</SelectedTrackIndex>"));
    assert.equal(panel.log.importedXml, "");
  } finally {
    panel.cleanup();
  }
});

test("camera tracks on Premiere 27.0: markers work, cutting is switched off with an explanation", async () => {
  const panel = await startPanel({});
  try {
    const { $ } = panel;
    assert.equal($("mode").value, "tracks");
    assert.match($("mode-hint").textContent, /needs Premiere Pro 27\.1 or newer \(this is 27\.0\.1\)/);
    await panel.click("analyze");
    assert.ok($("apply").hasAttribute("disabled"));
    await panel.click("markers");
    assert.match($("status").textContent, /Added \d+ markers/);
    assert.equal(panel.log.transactions.length, 1);
  } finally {
    panel.cleanup();
  }
});

test("camera tracks on Premiere 27.1: razors a duplicate and leaves one camera on at any time", async () => {
  const panel = await startPanel({ razor: true });
  try {
    const { $, log } = panel;
    await panel.click("analyze");
    const cuts = cutsOf($("stats").textContent);
    assert.ok(!$("apply").hasAttribute("disabled"));
    await panel.click("apply");
    assert.match($("status").textContent, /Done: \d+ cuts, \d+ clips switched in “Cameras - cut”/);
    assert.deepEqual(log.transactions.map((t) => t.name), ["Duplicate sequence", "Rename cut sequence", "Multitrack Switcher: cut cameras", "Multitrack Switcher: switch cameras"]);

    // The original is untouched; in the copy exactly one camera is on at every moment.
    assert.ok(panel.cameras.video.every((track) => track.length === 1 && !track[0].disabled));
    const copy = panel.sequences.at(-1)!;
    const pieces = copy.video.flat();
    assert.ok(pieces.length > 3);
    let changes = 0;
    let previous = -1;
    for (let frame = 0; frame < DURATION * 25; frame++) {
      const at = BigInt(frame) * TICKS_PER_FRAME;
      const on = copy.video.flatMap((track, index) => (track.some((item) => !item.disabled && item.start <= at && at < item.end) ? [index] : []));
      assert.equal(on.length, 1, `frame ${frame}: cameras on: ${on.join(",")}`);
      if (previous >= 0 && on[0] !== previous) changes++;
      previous = on[0];
    }
    assert.equal(changes, cuts);

    // "Delete" instead of "disable" removes the off-screen pieces.
    await panel.choose("offScreen", "delete");
    await panel.click("apply");
    const second = panel.sequences.at(-1)!;
    assert.notEqual(second, copy);
    assert.ok(second.video.flat().every((item) => !item.disabled));
    assert.equal(second.video.flat().length, cuts + 1);
  } finally {
    panel.cleanup();
  }
});

test("updates: finds the newer release, downloads the package and hands it to the installer", async () => {
  const panel = await startPanel({ multicam: true, newerRelease: true });
  try {
    const { $, log } = panel;
    assert.equal($("version").textContent, "v2.0.0");
    assert.ok(!$("update-banner").hidden);
    assert.match($("update-text").textContent, /Version 2\.1\.0 is available \(you have 2\.0\.0\)/);
    assert.ok(log.fetched[0].startsWith("https://api.github.com/repos/it-beard/multitrack-switcher/releases"));

    await panel.click("update-install");
    const saved = join(panel.dir, "data", "multitrack-switcher-2.1.0.ccx");
    assert.deepEqual(log.openedPaths, [saved]);
    assert.equal(readFileSync(saved).length, 2000);
    assert.match($("status").textContent, /Creative Cloud is installing the update/);
  } finally {
    panel.cleanup();
  }
});

test("updates: no banner when the published releases are not newer", async () => {
  const panel = await startPanel({ multicam: true });
  try {
    assert.ok(panel.$("update-banner").hidden);
    await panel.click("check-update");
    assert.match(panel.$("status").textContent, /You have the newest version \(2\.0\.0\)/);
  } finally {
    panel.cleanup();
  }
});

/* --------------------------------- languages --------------------------------- */

const CYRILLIC = /[а-яёіўА-ЯЁІЎ]/;

test("language: English until Belarusian is chosen, then every word of the panel changes at once", async () => {
  const panel = await startPanel({ multicam: true, newerRelease: true });
  try {
    const { $, log } = panel;
    assert.equal($("language").value, "en");
    assert.equal(panel.storage.get("mts.language"), undefined, "nothing is stored until the user chooses");
    await panel.click("analyze");
    const cuts = cutsOf($("stats").textContent);
    assert.match($("status").textContent, /Plan ready: \d+ cuts/);

    await panel.choose("language", "be");
    assert.equal(panel.storage.get("mts.language"), '"be"');

    // The fixed labels, tooltips and dropdowns.
    assert.equal($("analyze").textContent, "Аналізаваць");
    assert.equal($("apply").textContent, "Змантаваць");
    assert.equal($("markers").textContent, "Толькі маркеры");
    assert.equal($("t-microphones").textContent, "Мікрафоны");
    assert.equal($("u-overlapMinSec").textContent, "с (0 = ніколі)");
    assert.equal($("advanced-toggle").textContent, "▸ Тонкія налады");
    assert.ok($("check-update").hasAttribute("title"));
    assert.deepEqual($("pace").children.map((option) => [option.value, option.textContent]), [["calm", "Спакойны"], ["balanced", "Ураўнаважаны"], ["lively", "Жвавы"], ["custom", "Свой"]]);
    assert.equal($("pace").value, "balanced", "the dropdowns keep what was chosen");
    assert.equal($("cutawaySource").value, "mixed");
    assert.equal($("multicamOutput").value, "import");

    // What depends on the sequence and on the plan is written again too.
    assert.match($("sequence-info").textContent, /Podcast · 25 кадр\/с · 00:01:00:00/);
    assert.deepEqual($("mode").children.map((option) => option.textContent), ["Шматкамерны кліп", "Дарожкі камер гэтай секвенцыі"]);
    assert.equal($("mode").value, "multicam");
    assert.match($("mode-hint").textContent, /Multi-Camera > Enable/);
    assert.match($("cameras").children[0].children[2].children[0].textContent, /^Удзельнік на A1/);
    assert.match($("stats").textContent, new RegExp(`^${cuts} склей`));
    assert.match($("status").textContent, new RegExp(`^План гатовы: ${cuts} склей`), "the line under the buttons follows the language");
    assert.match($("timeline").text, /гаворыць \d+ %/);
    assert.match($("update-text").textContent, /Даступна версія 2\.1\.0 \(у вас 2\.0\.0\)/);
    assert.match($("apply-hint").textContent, CYRILLIC);

    // Nothing was measured again, and the plan is the same plan.
    assert.deepEqual(log.exports, [0, 1]);

    // The cut is reported, named in the undo history and noted in the markers in Belarusian.
    await panel.click("apply");
    assert.match($("status").textContent, /^Гатова: \d+ план\S* у новай секвенцыі «Podcast - multicam cut»\.$/);
    await panel.click("markers");
    const markers = log.transactions.at(-1)!;
    assert.equal(markers.name, "Multitrack Switcher: маркеры склеек");
    assert.match(String(markers.actions[0].comments), /^Multitrack Switcher · (гаворыць|гавораць разам|перабіўка|цішыня) · /);
    assert.match($("status").textContent, new RegExp(`дададзена маркераў: ${cuts + 1}`));

    // And back: English is exactly what it was.
    await panel.choose("language", "en");
    assert.equal(panel.storage.get("mts.language"), '"en"');
    assert.equal($("analyze").textContent, "Analyze");
    assert.equal($("advanced-toggle").textContent, "▸ Fine tuning");
    assert.match($("sequence-info").textContent, /Podcast · 25 fps · 00:01:00:00/);
    assert.equal(cutsOf($("stats").textContent), cuts);
    assert.match($("update-text").textContent, /Version 2\.1\.0 is available \(you have 2\.0\.0\)/);
  } finally {
    panel.cleanup();
  }
});

test("language: the choice is remembered, and the panel opens in it", async () => {
  const panel = await startPanel({}, { "mts.language": '"be"' });
  try {
    const { $ } = panel;
    assert.equal($("language").value, "be");
    assert.equal($("analyze").textContent, "Аналізаваць");
    assert.equal($("refresh").textContent, "Абнавіць");
    assert.match($("sequence-info").textContent, /Cameras · 25 кадр\/с/);
    assert.match($("mode-hint").textContent, /патрэбны Premiere Pro 27\.1 або навейшы \(у вас 27\.0\.1\)/);
    await panel.click("analyze");
    assert.match($("status").textContent, /^План гатовы: \d+ склей/);
    // Resetting the style is about the cut: the language stays.
    $("reset-settings").fire("click");
    assert.equal(panel.storage.get("mts.language"), '"be"');
    assert.equal($("analyze").textContent, "Аналізаваць");
    await panel.click("check-update");
    assert.match($("status").textContent, /У вас найноўшая версія \(2\.0\.0\)/);
  } finally {
    panel.cleanup();
  }
});

test("language: something unknown in the storage falls back to English", async () => {
  const panel = await startPanel({}, { "mts.language": '"xx"' });
  try {
    assert.equal(panel.$("language").value, "en");
    assert.equal(panel.$("analyze").textContent, "");
    assert.match(panel.$("sequence-info").textContent, /Cameras · 25 fps/);
  } finally {
    panel.cleanup();
  }
});

test("language: Polish and Belarusian in Latin letters open from the storage like the others", async () => {
  const cases = [
    { code: "pl", analyze: "Analizuj", info: /Cameras · 25 kl\.\/s/, ready: /^Plan gotowy: \d+ cię/, markers: /^Znaczniki dodane w „Cameras”: \d+\./ },
    { code: "be-Latn", analyze: "Analizavać", info: /Cameras · 25 kadr\/s/, ready: /^Płan hatovy: \d+ sklej/, markers: /^U «Cameras» dadadziena markieraŭ: \d+\./ },
  ];
  for (const wanted of cases) {
    const panel = await startPanel({}, { "mts.language": JSON.stringify(wanted.code) });
    try {
      const { $ } = panel;
      assert.equal($("language").value, wanted.code);
      assert.equal($("content").className, `lang-${wanted.code}`);
      assert.equal($("analyze").textContent, wanted.analyze);
      assert.match($("sequence-info").textContent, wanted.info);
      await panel.click("analyze");
      assert.match($("status").textContent, wanted.ready);
      await panel.click("markers");
      assert.match($("status").textContent, wanted.markers);
      assert.ok(!/[\u0400-\u04ff]/.test($("status").textContent + $("stats").textContent + $("mode-hint").textContent), "no Cyrillic in a Latin language");
    } finally {
      panel.cleanup();
    }
  }
});
