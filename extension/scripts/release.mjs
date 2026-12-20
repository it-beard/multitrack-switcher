// Publishes the current version as a GitHub release with the .ccx attached.
// Installed copies of the plugin find it there and offer the update.
//
//   npm version 2.1.0 --no-git-tag-version   set the new version (in extension/)
//   git commit -am "Multitrack Switcher 2.1.0" && git push
//   npm run release -- --notes "What changed"
//
// Needs the GitHub CLI (gh), logged in with access to the repository.
// Add --dry-run to see what would happen, --prerelease for a test release.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const repository = /UPDATE_REPOSITORY\s*=\s*"([^"]+)"/.exec(readFileSync(join(root, "src", "config.ts"), "utf8"))?.[1];
if (!repository) throw new Error("UPDATE_REPOSITORY was not found in src/config.ts.");

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);
const dryRun = flag("dry-run");

function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, { cwd: root, encoding: "utf8", ...options });
  if (result.error) throw new Error(`${command} could not be started: ${result.error.message}`);
  return result;
}

const tag = `v${version}`;
const pack = join(root, "release", `multitrack-switcher-${version}.ccx`);

// The tests must pass and the package must be fresh.
for (const script of ["typecheck", "test", "package"]) {
  console.log(`> npm run ${script}`);
  const result = run("npm", ["run", "--silent", script], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
if (!existsSync(pack)) throw new Error(`${pack} was not built.`);

const dirty = run("git", ["status", "--porcelain", "--", "."]).stdout.trim();
if (dirty) {
  console.error(`\nThere are uncommitted changes in extension/. Commit and push them first, so the release matches the code:\n${dirty}`);
  if (!dryRun) process.exit(1);
}
if (run("gh", ["release", "view", tag, "--repo", repository]).status === 0) {
  console.error(`\nRelease ${tag} already exists. Raise the version first: npm version <new version> --no-git-tag-version`);
  if (!dryRun) process.exit(1);
}

// The tag must point at the code the package was built from, and GitHub must have that commit.
const commit = run("git", ["rev-parse", "HEAD"]).stdout.trim();
if (!run("git", ["branch", "-r", "--contains", commit]).stdout.trim()) {
  console.error(`\nCommit ${commit.slice(0, 7)} is not on GitHub yet. Push it first.`);
  if (!dryRun) process.exit(1);
}

const create = ["release", "create", tag, pack, "--repo", repository, "--target", commit, "--title", `Multitrack Switcher ${version}`];
const notes = value("notes");
if (notes) create.push("--notes", notes);
else create.push("--generate-notes");
if (flag("prerelease")) create.push("--prerelease");

console.log(`\n> gh ${create.map((part) => (/\s/.test(part) ? JSON.stringify(part) : part)).join(" ")}`);
if (dryRun) {
  console.log("Dry run: nothing was published.");
} else {
  const result = run("gh", create, { stdio: "inherit" });
  process.exit(result.status ?? 1);
}
