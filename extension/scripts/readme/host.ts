/**
 * A stand-in for Premiere that runs in a browser, so that the panel bundle,
 * exactly as it ships, can be rendered for the pictures in the README:
 * a made-up twenty minute conversation, two microphones, three cameras.
 *
 * The state to show is chosen in the query string:
 *   stage=setup          stop before analyzing
 *   hang=1 | hang=2      stop while that microphone is being rendered
 *   pace=, cutaways=     pick a style once the plan is there
 *   tuning               open "Fine tuning"
 *   nolog                leave the log section out
 *   lang=be              show the panel in that language (English without it)
 *   scroll=<element id>  scroll that section to the top
 */
import { encodeWav, mulberry32, synthMicrophones } from "../../test/synth.ts";

const TICKS_PER_SECOND = 254016000000;
const TICKS_PER_FRAME = BigInt(TICKS_PER_SECOND / 25);
const DURATION = 20 * 60;
const RATE = 8000;
const END = BigInt(DURATION) * BigInt(TICKS_PER_SECOND);
const tick = (value: bigint) => ({ ticks: value.toString() });

/* A believable conversation: turns, pauses, short remarks, some crosstalk, a few monologues. */
const random = mulberry32(49);
const talk: Array<Array<{ start: number; end: number }>> = [[], []];
let t = 1.5;
let who = 0;
while (t < DURATION - 8) {
  const kind = random();
  const length = kind < 0.12 ? 55 + random() * 60 : kind < 0.45 ? 14 + random() * 22 : 4 + random() * 9;
  const end = Math.min(DURATION - 2, t + length);
  talk[who].push({ start: t, end });
  const other = 1 - who;
  // "Yeah", "mhm" from the listener.
  if (length > 12 && random() < 0.55) {
    const at = t + 4 + random() * (length - 8);
    talk[other].push({ start: at, end: at + 0.35 + random() * 0.4 });
  }
  // Now and then both talk at once for a few seconds.
  const overlap = random() < 0.16 ? 2.5 + random() * 3 : 0;
  t = overlap ? end - overlap : end + 0.25 + random() * 1.1;
  who = other;
}
for (const list of talk) list.sort((a, b) => a.start - b.start);

let microphones: Float32Array[] | null = null;
const audio = () => (microphones ??= synthMicrophones({ durationSec: DURATION, sampleRate: RATE, bleedDb: 14, speakers: [{ talk: talk[0] }, { talk: talk[1], level: 0.2 }], seed: 7 }));

const params = new URLSearchParams(location.search);

// Every picture of a run is taken in the same browser profile: start each one from an empty storage,
// so that neither a style nor a language is carried over from the picture before.
localStorage.clear();
if (params.get("lang")) localStorage.setItem("mts.language", JSON.stringify(params.get("lang")));

/* An in-memory file system. */
const files = new Map<string, Uint8Array>();
files.set("/demo/plugin/assets/analysis-wav.epr", new Uint8Array(16));
const handles = new Map<number, string>();
let nextHandle = 3;
const need = (path: string) => {
  const data = files.get(path);
  if (!data) throw new Error(`ENOENT ${path}`);
  return data;
};
const fs = {
  readFile: async (path: string, options?: { encoding?: string }) => {
    const data = need(path);
    return options?.encoding ? new TextDecoder().decode(data) : data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
  },
  writeFile: async (path: string, data: string | ArrayBuffer | ArrayBufferView) => {
    files.set(path, typeof data === "string" ? new TextEncoder().encode(data) : data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data.buffer));
    return 0;
  },
  open: async (path: string) => {
    need(path);
    handles.set(nextHandle, path);
    return nextHandle++;
  },
  close: async (fd: number) => (handles.delete(fd), 0),
  read: async (fd: number, buffer: ArrayBuffer, offset: number, length: number, position: number) => {
    const data = need(handles.get(fd)!);
    const piece = data.subarray(position, Math.min(data.length, position + length));
    new Uint8Array(buffer).set(piece, offset);
    return { bytesRead: piece.length };
  },
  lstat: async (path: string) => ({ size: need(path).length, isFile: () => true, isDirectory: () => false }),
  unlink: async (path: string) => (files.delete(path), 0),
  rename: async (from: string, to: string) => (files.set(to, need(from)), files.delete(from), 0),
};

/* Sequences. */
const videoItem = (start: bigint, end: bigint, projectItem: unknown, name: string) => ({
  getProjectItem: async () => projectItem,
  getName: async () => name,
  getStartTime: async () => tick(start),
  getEndTime: async () => tick(end),
  getInPoint: async () => tick(0n),
  getSpeed: async () => 1,
  isDisabled: async () => false,
});
type Item = ReturnType<typeof videoItem>;
const sequence = (guid: string, name: string, video: Array<{ name: string; items: Item[] }>, audioNames: string[]) => {
  const muted = audioNames.map(() => false);
  return {
    guid: { toString: () => guid },
    name,
    muted,
    getSettings: async () => ({ getVideoFrameRate: () => ({ ticksPerFrame: Number(TICKS_PER_FRAME), value: 25 }) }),
    getTimebase: async () => TICKS_PER_FRAME.toString(),
    getEndTime: async () => tick(END),
    getVideoTrackCount: async () => video.length,
    getVideoTrack: async (index: number) => ({ name: video[index].name, getTrackItems: () => video[index].items }),
    getAudioTrackCount: async () => audioNames.length,
    getAudioTrack: async (index: number) => ({
      name: audioNames[index],
      getTrackItems: () => [{}],
      isMuted: async () => muted[index],
      setMute: async (value: boolean) => ((muted[index] = value), true),
    }),
  };
};
type FakeSequence = ReturnType<typeof sequence>;
const media = { isMulticamClip: async () => false, isSequence: async () => false, getSequence: async () => null };
const cameras = sequence(
  "22222222-bbbb-4bbb-8bbb-000000000001",
  "Cameras",
  [
    { name: "Host", items: [videoItem(0n, END, media, "host.mp4")] },
    { name: "Guest", items: [videoItem(0n, END, media, "guest.mp4")] },
    { name: "Wide", items: [videoItem(0n, END, media, "wide.mp4")] },
  ],
  ["Host", "Guest"],
);
const nestedItem = { isMulticamClip: async () => true, isSequence: async () => true, getSequence: async () => cameras };
const main = sequence("11111111-aaaa-4aaa-8aaa-000000000001", "Episode 12", [{ name: "Video 1", items: [videoItem(0n, END, nestedItem, "Cameras")] }], ["Audio 1"]);

const project = {
  path: "/demo/Podcast.prproj",
  save: async () => true,
  getActiveSequence: async () => main,
  getSequences: async () => [main, cameras],
  lockedAccess: (callback: () => void) => callback(),
  executeTransaction: () => true,
};

const ppro = {
  Project: { getActiveProject: async () => project },
  ClipProjectItem: { cast: (item: unknown) => item },
  Constants: { TrackItemType: { CLIP: 1 }, MediaType: { VIDEO: 1 }, ExportType: { IMMEDIATELY: 2 } },
  TickTime: { TIME_ZERO: tick(0n), createWithTicks: (text: string) => ({ ticks: text }) },
  EncoderManager: {
    getManager: () => ({
      exportSequence: async (exported: FakeSequence, _type: number, output: string) => {
        const audible = exported.muted.flatMap((isMuted, i) => (isMuted ? [] : [i]));
        if (params.get("hang") === String(audible[0] + 1)) await new Promise(() => {});
        files.set(output, encodeWav(audio()[audible[0]], { sampleRate: RATE }));
        return true;
      },
    }),
  },
  SequenceEditor: { getEditor: () => ({}) },
};

const entry = (path: string) => ({ nativePath: `/demo/${path}`, name: path, isFile: false, isFolder: true });
// Set by scripts/readme-images.mjs from package.json, so the pictures carry the version they were made for.
declare const __PLUGIN_VERSION__: string;

const uxp = {
  storage: { localFileSystem: { getTemporaryFolder: async () => entry("temp"), getDataFolder: async () => entry("data"), getPluginFolder: async () => entry("plugin"), getFileForOpening: async () => null } },
  shell: { openPath: async () => "", openExternal: async () => "" },
  versions: { plugin: __PLUGIN_VERSION__, uxp: "uxp-9.4.0" },
  host: { name: "premierepro", version: "27.0.1", uiLocale: "en_US" },
  entrypoints: { setup: () => undefined },
};

const modules: Record<string, unknown> = { premierepro: ppro, uxp, fs, os: { platform: () => "darwin" } };
const scope = window as unknown as Record<string, unknown>;
scope.require = (name: string) => modules[name] ?? (() => { throw new Error(`unexpected module ${name}`); })();
scope.module = { exports: {} };
scope.exports = {};
scope.fetch = async () => ({ ok: true, status: 200, json: async () => [{ tag_name: "v2.0.0", assets: [] }] });

/* Drive the panel into the state the picture needs. */
const shown = (id: string) => !document.getElementById(id)!.classList.contains("hidden");
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
window.addEventListener("load", async () => {
  if (params.has("nolog")) document.documentElement.classList.add("nolog");
  // Chrome would print decimals in the system locale; the panel in Premiere shows a point.
  document.querySelectorAll('input[type="number"]').forEach((input) => ((input as HTMLInputElement).type = "text"));
  for (let i = 0; i < 400 && !shown("run"); i++) await wait(25);
  if (params.has("tuning")) document.getElementById("advanced-toggle")!.click();
  if (params.get("stage") !== "setup") {
    document.getElementById("analyze")!.click();
    if (!params.has("hang")) for (let i = 0; i < 4000 && !shown("preview"); i++) await wait(25);
    else await wait(7000);
    for (const [id, value] of [["pace", params.get("pace")], ["cutawaySource", params.get("cutaways")]] as const) {
      if (!value) continue;
      const select = document.getElementById(id) as HTMLSelectElement;
      select.value = value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
  const scroll = params.get("scroll");
  if (scroll) {
    const main = document.querySelector("main")!;
    main.scrollTop = document.getElementById(scroll)!.offsetTop - main.offsetTop;
  }
  document.title = "ready";
});
