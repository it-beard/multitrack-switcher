// Builds the plugin into dist/: bundles the TypeScript, copies the static
// files, and stamps the version from package.json into the manifest.
//
//   node scripts/build.mjs           one build
//   node scripts/build.mjs --watch   rebuild on every change (for UXP Developer Tool)
//   node scripts/build.mjs --entry src/dev/selftest.ts   another entry script

import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { watch } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { context } from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const watching = process.argv.includes("--watch");
// The panel, unless another entry is asked for (the self-test build uses this).
const entryAt = process.argv.indexOf("--entry");
const entry = entryAt >= 0 ? process.argv[entryAt + 1] : "src/ui/main.ts";

async function copyStatic() {
  const { version } = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  await cp(join(root, "plugin"), dist, { recursive: true });
  const manifest = JSON.parse(await readFile(join(root, "plugin", "manifest.json"), "utf8"));
  manifest.version = version;
  await writeFile(join(dist, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  return version;
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

const bundler = await context({
  entryPoints: [join(root, entry)],
  outfile: join(dist, "index.js"),
  bundle: true,
  // UXP loads the panel script as CommonJS and provides these modules itself.
  format: "cjs",
  platform: "browser",
  target: "es2022",
  external: ["premierepro", "uxp", "fs", "os", "path"],
  legalComments: "none",
  logLevel: "info",
});

await bundler.rebuild();
const version = await copyStatic();
console.log(`Built Multitrack Switcher ${version} into ${dist}`);

if (watching) {
  await bundler.watch();
  watch(join(root, "plugin"), { recursive: true }, () => void copyStatic().catch((error) => console.error(error.message)));
  console.log("Watching for changes…");
} else {
  await bundler.dispose();
}
