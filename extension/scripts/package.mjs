// Packs dist/ into an installable .ccx (a zip archive with the manifest at
// its root). Run `npm run package`, which builds first.
// `--out <file>` writes the package somewhere else.

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { zipSync } from "fflate";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

async function collect(dir, files = {}) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.name.startsWith(".")) continue;
    if (entry.isDirectory()) await collect(path, files);
    else files[relative(dist, path).split(sep).join("/")] = new Uint8Array(await readFile(path));
  }
  return files;
}

const manifest = JSON.parse(await readFile(join(dist, "manifest.json"), "utf8"));
const files = await collect(dist);
for (const required of ["manifest.json", "index.html", "index.js"]) {
  if (!files[required]) throw new Error(`dist/${required} is missing. Run the build first.`);
}

const outAt = process.argv.indexOf("--out");
const out = outAt >= 0 ? process.argv[outAt + 1] : join(root, "release", `multitrack-switcher-${manifest.version}.ccx`);
await mkdir(dirname(out), { recursive: true });
await writeFile(out, zipSync(files, { level: 9 }));
console.log(`Packed ${Object.keys(files).length} files into ${out}`);
