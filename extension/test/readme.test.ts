/**
 * The main README (../../README.md) is what most people read first. These
 * tests fail when it still names an old version, when a link to one of its
 * own sections leads nowhere, or when a picture or file it points at is gone.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const readme = readFileSync(join(root, "README.md"), "utf8");
const { version } = JSON.parse(readFileSync(join(root, "extension", "package.json"), "utf8")) as { version: string };

/** The id GitHub gives a heading: lower case, punctuation dropped, spaces turned into hyphens. */
const slug = (heading: string) =>
  heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N} _-]/gu, "")
    .replace(/ /g, "-");

const headings = readme
  .split("\n")
  .filter((line) => /^#{1,6} /.test(line))
  .map((line) => line.replace(/^#+ /, ""));

test("the README names the current version", () => {
  assert.ok(readme.includes(`| Current version | ${version},`), `the "At a glance" table says version ${version}`);
});

test("links to sections of the README lead to a heading", () => {
  const ids = new Set(headings.map(slug));
  const links = [...readme.matchAll(/\]\(#([^)]+)\)|href="#([^"]+)"/g)].map((m) => m[1] ?? m[2]);
  assert.ok(links.length >= 5, "the README links to its own sections");
  for (const id of links) assert.ok(ids.has(id), `#${id} is a heading`);
});

test("no two headings of the README share an id", () => {
  const ids = headings.map(slug);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test("pictures and files the README points at exist", () => {
  const targets = [...readme.matchAll(/\]\(([^)#\s]+)\)|(?:src|href)="([^"#]+)"/g)]
    .map((m) => m[1] ?? m[2])
    .filter((target) => !/^[a-z]+:/i.test(target));
  assert.ok(targets.length >= 5, "the README has local pictures and links");
  for (const target of targets) assert.ok(existsSync(join(root, target)), `${target} exists`);
});
