/**
 * The website (../docs) says the same thing in three forms: the page a
 * visitor reads, structured data for search engines, and Markdown for
 * language models. These tests fail when the forms drift apart, when the
 * page still names an old version, or when it points at something that is
 * not there.
 */

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { faqOf, markdown, parse, readSite, stepsOf, sync, text } from "../scripts/site-sync.ts";

const docs = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "docs");
const { files, version } = readSite();

test("the structured data and the llms files match the page (npm run site:sync)", () => {
  const wanted = sync(files, version);
  assert.equal(files.html, wanted.html, 'docs/index.html is out of date: run "npm run site:sync"');
  assert.equal(files.llmsFull, wanted.llmsFull, 'docs/llms-full.txt is out of date: run "npm run site:sync"');
  assert.equal(files.llms, wanted.llms, 'docs/llms.txt names another version: run "npm run site:sync"');
});

test("the page names the current version everywhere", () => {
  const marked = [...files.html.matchAll(/<span data-version>([^<]*)<\/span>/g)].map((m) => m[1]);
  assert.ok(marked.length >= 2, "the page shows its version");
  assert.deepEqual([...new Set(marked)], [version]);
  assert.match(files.html, new RegExp(`"softwareVersion": "${version.replace(/\./g, "\\.")}"`));
  assert.ok(files.llms.includes(`version ${version}`), "llms.txt names the version");
});

test("every block of structured data is valid JSON and has content", () => {
  const blocks = [...files.html.matchAll(/<script type="application\/ld\+json" id="([^"]+)">([\s\S]*?)<\/script>/g)];
  const byId = new Map(blocks.map((m) => [m[1], JSON.parse(m[2]) as Record<string, unknown>]));
  assert.deepEqual([...byId.keys()].sort(), ["ld-app", "ld-faq", "ld-howto"]);

  const page = parse(files.html);
  const questions = faqOf(page);
  assert.ok(questions.length >= 8);
  for (const item of questions) {
    assert.ok(item.question.endsWith("?"), `a question: ${item.question}`);
    assert.ok(item.answer.length > 20, `an answer to: ${item.question}`);
  }
  assert.equal((byId.get("ld-faq")!.mainEntity as unknown[]).length, questions.length);
  assert.equal((byId.get("ld-howto")!.step as unknown[]).length, stepsOf(page).length);
  assert.equal(stepsOf(page).length, 5);

  const app = byId.get("ld-app")!;
  assert.equal((app.offers as { price: string }).price, "0");
  assert.equal(app.aggregateRating, undefined, "no ratings are claimed");
});

test("the page has what search engines read first", () => {
  const title = /<title>([^<]*)<\/title>/.exec(files.html)?.[1] ?? "";
  const description = /<meta name="description" content="([^"]*)"/.exec(files.html)?.[1] ?? "";
  assert.ok(title.length >= 30 && title.length <= 65, `title length ${title.length}`);
  assert.ok(description.length >= 110 && description.length <= 180, `description length ${description.length}`);
  assert.match(files.html, /<link rel="canonical" href="https:\/\/it-beard\.github\.io\/multitrack-switcher\/">/);
  assert.equal([...files.html.matchAll(/<h1[\s>]/g)].length, 1, "exactly one main heading");
  // The content is in the markup itself, not written by a script.
  const page = parse(files.html.replace(/<script[\s\S]*?<\/script>/g, ""));
  assert.match(text(page), /Multitrack Switcher is a free, open-source plugin for Adobe Premiere Pro/);
});

test("links inside the page lead somewhere", () => {
  const ids = new Set([...files.html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const m of files.html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(m[1]), `#${m[1]} exists`);
  for (const m of files.html.matchAll(/(?:src|href)="([^"#:]+)"/g)) assert.ok(existsSync(join(docs, m[1])), `docs/${m[1]} exists`);
  for (const name of ["llms.txt", "llms-full.txt", "sitemap.xml", ".nojekyll"]) assert.ok(existsSync(join(docs, name)), `docs/${name} exists`);
});

test("the Markdown version carries the facts of the page", () => {
  const full = markdown(parse(files.html));
  for (const fact of ["$29 per month", "$313.20", "90 seconds", "960 razor cuts", "Apache-2.0", "Premiere Pro 27.0", "## Frequently asked questions"]) {
    assert.ok(full.includes(fact), `llms-full.txt mentions ${fact}`);
  }
  assert.ok(!/<[a-z][^>]*>/i.test(full), "no markup is left in the Markdown");
});
