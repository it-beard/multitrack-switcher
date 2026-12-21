// Renders the pictures of the README and of the website into ../docs/images/.
//
//   node scripts/readme-images.mjs
//
// The panel pictures are the real panel: the bundle from dist/, run in
// headless Chrome against the stand-in for Premiere in scripts/readme/host.ts.
// Only the widgets that UXP draws itself (buttons, dropdowns) are approximated
// with CSS. Needs Google Chrome and ffmpeg; set CHROME to use another binary.

import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { build } from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "..", "docs", "images");
const work = mkdtempSync(join(tmpdir(), "mts-readme-"));
const chrome = process.env.CHROME ?? (process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "google-chrome");
const PANEL_WIDTH = 430;

/** Screenshot of a page at twice the CSS size. */
function capture(page, query, width, height, file) {
  const url = `${pathToFileURL(join(work, page)).href}${query ? `?${query}` : ""}`;
  const raw = join(work, "raw.png");
  // Chrome will not open a window narrower than 500 px, so the page is cropped afterwards.
  const args = ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", `--user-data-dir=${join(work, "profile")}`, "--force-device-scale-factor=2"];
  execFileSync(chrome, [...args, `--window-size=${Math.max(width, 600)},${height}`, "--virtual-time-budget=40000", `--screenshot=${raw}`, url], { stdio: "ignore" });
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", raw, "-vf", `crop=${width * 2}:${height * 2}:0:0`, file]);
}

mkdirSync(out, { recursive: true });
try {
  // The panel as it ships, plus the stand-in host.
  execFileSync(process.execPath, [join(root, "scripts", "build.mjs")], { stdio: "inherit" });
  for (const name of ["index.js", "styles.css"]) copyFileSync(join(root, "dist", name), join(work, name));
  for (const name of ["demo.css", "hero.html"]) copyFileSync(join(root, "scripts", "readme", name), join(work, name));
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  await build({ entryPoints: [join(root, "scripts", "readme", "host.ts")], outfile: join(work, "host.js"), bundle: true, format: "iife", platform: "browser", target: "es2022", logLevel: "silent", define: { __PLUGIN_VERSION__: JSON.stringify(version) } });
  const markup = readFileSync(join(root, "plugin", "index.html"), "utf8")
    .replace('<link rel="stylesheet" href="./styles.css" />', '<link rel="stylesheet" href="./styles.css" />\n    <link rel="stylesheet" href="./demo.css" />')
    .replace('<script defer src="./index.js"></script>', '<script defer src="./host.js"></script>\n    <script defer src="./index.js"></script>');
  if (!markup.includes("host.js") || !markup.includes("demo.css")) throw new Error("plugin/index.html no longer has the tags this script replaces.");
  writeFileSync(join(work, "panel.html"), markup);

  capture("hero.html", "", 1280, 520, join(out, "hero.png"));
  console.log("hero.png");

  // The card for link previews, at the size GitHub asks for. It is uploaded by hand under Settings > Social preview.
  capture("hero.html", "social", 1280, 640, join(work, "social.png"));
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", join(work, "social.png"), "-vf", "scale=1280:640:flags=lanczos", join(out, "social-preview.png")]);
  console.log("social-preview.png");

  // The diagram alone, for the website in ../docs/index.html.
  capture("hero.html", "art", 588, 360, join(out, "cut-diagram.png"));
  console.log("cut-diagram.png");

  // The banner and the diagram once more, in Belarusian, for README.be.md and docs/be.
  capture("hero.html", "lang=be", 1280, 520, join(out, "hero.be.png"));
  capture("hero.html", "art&lang=be", 588, 360, join(out, "cut-diagram.be.png"));
  console.log("hero.be.png, cut-diagram.be.png");

  // The panel in each of its languages: English for README.md, Belarusian for README.be.md and docs/be.
  // The last value is the height of a frame of the animation: enough for the plan and the line under "Cut it" in that language.
  for (const [lang, suffix, frameHeight] of [["", "", 930], ["lang=be", ".be", 980]]) {
    const state = (query) => [query, lang].filter(Boolean).join("&");

    // The fine tuning, opened.
    capture("panel.html", state("stage=setup&tuning&scroll=style"), PANEL_WIDTH, 494, join(out, `panel-settings${suffix}.png`));
    console.log(`panel-settings${suffix}.png`);

    // From an open sequence to a plan, then three other styles: [state, seconds on screen].
    const frames = [
      ["stage=setup", 1.8],
      ["hang=1", 1.0],
      ["hang=2", 1.0],
      ["", 2.8],
      ["pace=lively", 2.4],
      ["pace=calm", 2.4],
      ["pace=calm&cutaways=off", 2.4],
    ];
    const list = [];
    frames.forEach(([query, seconds], i) => {
      const file = join(work, `frame${suffix}-${i}.png`);
      capture("panel.html", state(`nolog${query ? `&${query}` : ""}`), PANEL_WIDTH, frameHeight, file);
      list.push(`file '${file}'`, `duration ${seconds}`);
    });
    list.push(`file '${join(work, `frame${suffix}-${frames.length - 1}.png`)}'`);
    writeFileSync(join(work, "frames.txt"), `${list.join("\n")}\n`);
    const filter = "scale=iw*3/4:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=full[p];[b][p]paletteuse=dither=none";
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(work, "frames.txt"), "-vf", filter, "-fps_mode", "vfr", "-loop", "0", join(out, `panel-demo${suffix}.gif`)]);
    console.log(`panel-demo${suffix}.gif`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
console.log(`Pictures are in ${out}`);
