/**
 * The main README (../../README.md) is what most people read first;
 * README.be.md and README.pl.md are the same text in Belarusian and in
 * Polish, and README.be-latn.md is the Belarusian one in Latin script, made
 * by rule and not by hand. These tests fail when one of them still names an
 * old version, when a link to one of its own sections leads nowhere, when a
 * picture or file it points at is gone, when a section, a question or a
 * table row is missing in one of the languages, or when the generated file
 * is no longer what the rules make of README.be.md.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { README_LATIN_NOTE, auditReadme, slug } from "../scripts/site-sync.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const { version } = JSON.parse(readFileSync(join(root, "extension", "package.json"), "utf8")) as { version: string };

/** Each language, and the name of the "Current version" row of its "At a glance" table. */
const READMES = [
  { file: "README.md", versionRow: "Current version" },
  { file: "README.be.md", versionRow: "Бягучая версія" },
  { file: "README.be-latn.md", versionRow: "Biahučaja viersija" },
  { file: "README.pl.md", versionRow: "Aktualna wersja" },
];

const headingsOf = (text: string) =>
  text
    .split("\n")
    .filter((line) => /^#{1,6} /.test(line))
    .map((line) => line.replace(/^#+ /, ""));

for (const { file, versionRow } of READMES) {
  const readme = readFileSync(join(root, file), "utf8");
  const headings = headingsOf(readme);

  test(`${file}: the other editor opens the corresponding README`, () => {
    const repo = "https://github.com/it-beard/multitrack-switcher-davinci";
    const target = file === "README.md" ? repo : `${repo}/blob/main/${file}`;
    assert.ok(readme.includes(`href="${target}"><img src="docs/images/resolve.svg"`));
  });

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

test("README.be-latn.md is README.be.md in Latin script (npm run site:sync)", () => {
  const { text, wanted } = auditReadme();
  assert.equal(text, wanted, 'README.be-latn.md is out of date: run "npm run site:sync"');
  assert.ok(text.startsWith(README_LATIN_NOTE), "the file says it is generated");
  // Latin letters throughout: what is left in Cyrillic is the name of the Cyrillic version and the word on the panel's language field.
  assert.deepEqual([...new Set(text.match(/[\u0400-\u04ff]+/g) ?? [])].sort(), ["Беларуская", "Мова"]);
  assert.ok(text.includes("**Łacinka** ŭ poli **Language · Мова · Język**"), "it names the entry to choose in the panel");
  for (const picture of ["hero.be-latn.png", "panel-demo.be-latn.gif", "panel-settings.be-latn.png"]) assert.ok(text.includes(`docs/images/${picture}`), `shows ${picture}`);
});

test("each README marks its own language in the line that offers the others", () => {
  const names: Record<string, string> = { "README.md": "English", "README.be.md": "Беларуская", "README.be-latn.md": "Łacinka", "README.pl.md": "Polski" };
  for (const { file } of READMES) {
    const line = readFileSync(join(root, file), "utf8").split("\n").find((candidate) => candidate.includes('<p align="center">') && candidate.includes("English")) ?? "";
    assert.deepEqual([...line.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => m[1]), [names[file]], `${file} marks ${names[file]}`);
    assert.deepEqual([...line.matchAll(/>([^<>·]+)<\/(?:a|b)>/g)].map((m) => m[1]), Object.values(names), `${file} lists the languages in the same order`);
  }
});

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

test("every translated README has the same outline, tables and figures as the English one", () => {
  const [english, ...translations] = READMES.map(({ file }) => ({ file, shape: shape(readFileSync(join(root, file), "utf8")) }));
  for (const translation of translations) assert.deepEqual(translation.shape, english.shape, `${translation.file} has drifted from ${english.file}`);
});
