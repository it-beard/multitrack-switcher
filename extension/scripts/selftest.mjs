// Tests the plugin inside the Premiere Pro that is running on this machine.
//
//   node scripts/selftest.mjs [--dir <work folder>]
//
// What happens:
//   1. Three short test videos are generated with ffmpeg: a red and a blue
//      "camera" with one speaker each, and a green wide shot.
//   2. A self-test build of the plugin is installed. Premiere loads it at
//      once; it creates a throwaway project in the work folder, runs the real
//      audio export, speech detection, markers and multicam cut, and closes
//      the project again. It refuses to run while any project is open.
//   3. The frames it exported are checked: red while speaker A talks, blue
//      while speaker B talks.
//   4. The normal build of the plugin is installed again.
//
// Needs ffmpeg, and Premiere Pro running with no project open.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { encodeWav, synthMicrophones } from "../test/synth.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dirAt = process.argv.indexOf("--dir");
const workDir = dirAt >= 0 ? process.argv[dirAt + 1] : join(tmpdir(), `multitrack-switcher-selftest-${Date.now().toString(36)}`);
mkdirSync(workDir, { recursive: true });

const DURATION = 40;
const TALK = [
  [{ start: 1, end: 9 }, { start: 17, end: 24 }, { start: 32, end: 36 }],
  [{ start: 10, end: 16 }, { start: 25, end: 31 }, { start: 37, end: 39.5 }],
];
const COLOURS = ["red", "blue", "green"];

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", ...options });
  if (result.error) throw new Error(`${command} could not be started: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} failed:\n${result.stderr || result.stdout}`);
  return result.stdout;
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 1. Test media.
console.log(`Work folder: ${workDir}`);
const microphones = synthMicrophones({ durationSec: DURATION, sampleRate: 16000, bleedDb: 14, speakers: TALK.map((talk) => ({ talk })) });
const cameras = COLOURS.map((colour, i) => {
  const video = join(workDir, `camera-${colour}.mp4`);
  const picture = ["-f", "lavfi", "-i", `color=c=${colour}:s=640x360:r=25:d=${DURATION}`];
  const encode = ["-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-t", String(DURATION)];
  if (microphones[i]) {
    const wav = join(workDir, `microphone-${i + 1}.wav`);
    writeFileSync(wav, encodeWav(microphones[i], { sampleRate: 16000 }));
    run("ffmpeg", ["-y", "-loglevel", "error", ...picture, "-i", wav, ...encode, "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", video]);
  } else {
    run("ffmpeg", ["-y", "-loglevel", "error", ...picture, ...encode, "-an", video]);
  }
  return video;
});
console.log(`Generated ${cameras.length} test videos.`);

const resultPath = join(workDir, "selftest-result.json");
const report = () => (existsSync(resultPath) ? JSON.parse(readFileSync(resultPath, "utf8")) : { done: false, steps: [] });
let failed = 1;

try {
  // 2. The self-test build.
  run("node", ["scripts/build.mjs", "--entry", "src/dev/selftest.ts"]);
  writeFileSync(join(root, "dist", "assets", "selftest.json"), JSON.stringify({ workDir, cameras, talk: TALK, durationSec: DURATION }, null, 2));
  const pack = join(workDir, "selftest.ccx");
  run("node", ["scripts/package.mjs", "--out", pack]);
  spawnSync("node", ["scripts/install.mjs", "--remove"], { cwd: root });
  run("node", ["scripts/install.mjs", "--file", pack]);
  console.log("Self-test build installed; waiting for Premiere Pro to run it (start Premiere if it is not running)…");

  let shown = 0;
  const deadline = Date.now() + 10 * 60 * 1000;
  for (;;) {
    let current = { done: false, steps: [] };
    try {
      current = report();
    } catch {
      // The file is being written.
    }
    for (const step of current.steps.slice(shown)) {
      console.log(`${step.ok ? "  ok  " : "  FAIL"}  ${step.name} (${step.ms} ms)${step.error ? `\n        ${step.error}` : ""}`);
    }
    shown = current.steps.length;
    if (current.done) break;
    if (Date.now() > deadline) throw new Error("Timed out waiting for Premiere Pro.");
    await sleep(1000);
  }

  // 3. What is on screen in each shot?
  const final = report();
  failed = final.steps.filter((step) => !step.ok).length;
  const frames = final.steps.find((step) => step.name.startsWith("export a frame"))?.detail?.frames ?? [];
  for (const frame of frames) {
    let seen = "no file";
    if (existsSync(frame.file)) {
      const pixel = spawnSync("ffmpeg", ["-loglevel", "error", "-i", frame.file, "-vf", "scale=1:1", "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"]).stdout;
      const [r, g, b] = pixel;
      seen = r > g && r > b ? "red" : b > r && b > g ? "blue" : "green";
    }
    const wanted = COLOURS[Number(frame.camera.slice(1))];
    const ok = seen === wanted;
    if (!ok) failed++;
    console.log(`${ok ? "  ok  " : "  FAIL"}  frame ${frame.frame}: expected ${wanted} (${frame.camera}), on screen: ${seen}`);
  }
  if (frames.length === 0) console.log("  (no frames were exported, so the picture was not checked)");
  console.log(failed === 0 ? "\nSelf-test passed." : `\nSelf-test: ${failed} problem(s). Details: ${resultPath}`);
} finally {
  // 4. Back to the normal build.
  run("node", ["scripts/build.mjs"]);
  run("node", ["scripts/package.mjs"]);
  spawnSync("node", ["scripts/install.mjs", "--remove"], { cwd: root });
  run("node", ["scripts/install.mjs"]);
  console.log("The normal build of the plugin is installed again.");
}
process.exit(failed === 0 ? 0 : 1);
