/**
 * The main README (../../README.md) is what most people read first, and
 * README.be.md is the same text in Belarusian. These tests fail when one of
 * them still names an old version, when a link to one of its own sections
 * leads nowhere, when a picture or file it points at is gone, or when a
 * section, a question or a table row exists in one language only.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const { version } = JSON.parse(readFileSync(join(root, "extension", "package.json"), "utf8")) as { version: string };

/** Each language, and the name of the "Current version" row of its "At a glance" table. */
const READMES = [
  { file: "README.md", versionRow: "Current version" },
  { file: "README.be.md", versionRow: "Бягучая версія" },
];

/** The id GitHub gives a heading: lower case, punctuation dropped, spaces turned into hyphens. */
const slug = (heading: string) =>
  heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N} _-]/gu, "")
    .replace(/ /g, "-");

const headingsOf = (text: string) =>
  text
    .split("\n")
    .filter((line) => /^#{1,6} /.test(line))
    .map((line) => line.replace(/^#+ /, ""));

for (const { file, versionRow } of READMES) {
  const readme = readFileSync(join(root, file), "utf8");
  const headings = headingsOf(readme);

  test(`${file} names the current version`, () => {
    assert.ok(readme.includes(`| ${versionRow} | ${version},`), `the "${versionRow}" row says version ${version}`);
  });

  test(`${file}: links to its own sections lead to a heading`, () => {
    const ids = new Set(headings.map(slug));
    const links = [...readme.matchAll(/\]\(#([^)]+)\)|href="#([^"]+)"/g)].map((m) => m[1] ?? m[2]);
    assert.ok(links.length >= 5, "the README links to its own sections");
    for (const id of links) assert.ok(ids.has(id), `#${id} is a heading`);
  });

  test(`${file}: no two headings share an id`, () => {
    const ids = headings.map(slug);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  });

  test(`${file}: pictures and files it points at exist`, () => {
    const targets = [...readme.matchAll(/\]\(([^)#\s]+)\)|(?:src|href)="([^"#]+)"/g)]
      .map((m) => m[1] ?? m[2])
      .filter((target) => !/^[a-z]+:/i.test(target));
    assert.ok(targets.length >= 5, "the README has local pictures and links");
    for (const target of targets) assert.ok(existsSync(join(root, target)), `${target} exists`);
  });

  test(`${file} offers the other languages`, () => {
    for (const other of READMES) if (other.file !== file) assert.ok(readme.includes(`href="${other.file}"`), `links to ${other.file}`);
  });
}

/** What must be the same in every language: the outline, the tables, the pictures and the figures. */
function shape(text: string) {
  const lines = text.split("\n");
  const count = (pattern: RegExp) => lines.filter((line) => pattern.test(line)).length;
  return {
    headings: [1, 2, 3].map((level) => count(new RegExp(`^#{${level}} `))),
    tableRows: count(/^\|/),
    bullets: count(/^- /),
    steps: count(/^\d+\. /),
    pictures: [...text.matchAll(/<img /g)].length,
    // Prices, versions and the dates of the measurements: the figures a reader would quote.
    figures: [...new Set(text.match(/\$\d+(?:[.,]\d+)?|\b27\.\d\b|\b2\.0\.\d\b/g) ?? [])].map((figure) => figure.replace(",", ".")).sort(),
  };
}

test("the translated README has the same outline, tables and figures as the English one", () => {
  const [english, ...translations] = READMES.map(({ file }) => ({ file, shape: shape(readFileSync(join(root, file), "utf8")) }));
  for (const translation of translations) assert.deepEqual(translation.shape, english.shape, `${translation.file} has drifted from ${english.file}`);
});
