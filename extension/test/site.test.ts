/**
 * The website (../docs) says the same thing in three forms: the page a
 * visitor reads, structured data for search engines, and Markdown for
 * language models. These tests fail when the forms drift apart, when the
 * page still names an old version, or when it points at something that is
 * not there. They run for every language of the page, and then compare the
 * translation with the English page, so that a section, a question or a
 * table row added to one is not forgotten in the other.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { LOCALES, faqOf, markdown, parse, readSite, stepsOf, sync, text, urlOf } from "../scripts/site-sync.ts";

const docs = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "docs");

/** What each language's page has to say, in its own words. */
const EXPECTED: Record<string, { definition: RegExp; facts: string[] }> = {
  en: {
    definition: /Multitrack Switcher is a free, open-source plugin for Adobe Premiere Pro/,
    facts: ["$29 per month", "$313.20", "90 seconds", "960 razor cuts", "Apache-2.0", "Premiere Pro 27.0", "## Frequently asked questions"],
  },
  be: {
    definition: /Multitrack Switcher — гэта бясплатны плагін з адкрытым зыходным кодам для Adobe Premiere Pro/,
    facts: ["$29 у месяц", "$313,20", "90 секунд", "960 разрэзаў", "Apache-2.0", "Premiere Pro 27.0", "## Частыя пытанні"],
  },
};

const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

for (const locale of LOCALES) {
  const { files, version } = readSite(locale);
  const name = `docs/${locale.dir}index.html`;
  const main = locale.dir === "";

  test(`${name}: the structured data and the llms files match the page (npm run site:sync)`, () => {
    const wanted = sync(files, version, locale);
    assert.equal(files.html, wanted.html, `${name} is out of date: run "npm run site:sync"`);
    assert.equal(files.llmsFull, wanted.llmsFull, `docs/${locale.dir}llms-full.txt is out of date: run "npm run site:sync"`);
    assert.equal(files.llms, wanted.llms, 'docs/llms.txt names another version: run "npm run site:sync"');
  });

  test(`${name}: the page names the current version everywhere`, () => {
    const marked = [...files.html.matchAll(/<span data-version>([^<]*)<\/span>/g)].map((m) => m[1]);
    assert.ok(marked.length >= 2, "the page shows its version");
    assert.deepEqual([...new Set(marked)], [version]);
    assert.match(files.html, new RegExp(`"softwareVersion": "${escaped(version)}"`));
    if (main) assert.ok(files.llms.includes(`version ${version}`), "llms.txt names the version");
  });

  test(`${name}: every block of structured data is valid JSON and has content`, () => {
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
    assert.equal(app.url, urlOf(locale));
    assert.equal((app.offers as { price: string }).price, "0");
    assert.equal(app.aggregateRating, undefined, "no ratings are claimed");
  });

  test(`${name}: the page has what search engines read first`, () => {
    const title = /<title>([^<]*)<\/title>/.exec(files.html)?.[1] ?? "";
    const description = /<meta name="description" content="([^"]*)"/.exec(files.html)?.[1] ?? "";
    assert.ok(title.length >= 30 && title.length <= 65, `title length ${title.length}`);
    assert.ok(description.length >= 110 && description.length <= 180, `description length ${description.length}`);
    assert.ok(files.html.includes(`<html lang="${locale.lang}">`), "the page names its language");
    assert.ok(files.html.includes(`<link rel="canonical" href="${urlOf(locale)}">`), "the page names its own address");
    // Every language lists all of them, itself included, so search engines can pair them up.
    for (const other of LOCALES) assert.ok(files.html.includes(`<link rel="alternate" hreflang="${other.lang}" href="${urlOf(other)}">`), `points at the ${other.lang} page`);
    assert.ok(files.html.includes(`<link rel="alternate" hreflang="x-default" href="${urlOf(LOCALES[0])}">`), "names the default language");
    assert.equal([...files.html.matchAll(/<h1[\s>]/g)].length, 1, "exactly one main heading");
    // The content is in the markup itself, not written by a script.
    const page = parse(files.html.replace(/<script[\s\S]*?<\/script>/g, ""));
    assert.match(text(page), EXPECTED[locale.lang].definition);
  });

  test(`${name}: links inside the page lead somewhere`, () => {
    const ids = new Set([...files.html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const m of files.html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(m[1]), `#${m[1]} exists`);
    for (const m of files.html.matchAll(/(?:src|href)="([^"#:]+)"/g)) assert.ok(existsSync(join(docs, locale.dir, m[1])), `docs/${locale.dir}${m[1]} exists`);
    for (const file of ["llms.txt", "llms-full.txt", "sitemap.xml", ".nojekyll", "site.css", "site.js", `${locale.dir}llms-full.txt`]) assert.ok(existsSync(join(docs, file)), `docs/${file} exists`);
  });

  test(`${name}: the Markdown version carries the facts of the page`, () => {
    const full = markdown(parse(files.html), locale);
    for (const fact of EXPECTED[locale.lang].facts) assert.ok(full.includes(fact), `llms-full.txt mentions ${fact}`);
    assert.ok(!/<[a-z][^>]*>/i.test(full), "no markup is left in the Markdown");
  });
}

/** What must be the same in every language: the skeleton of the page and its numbers. */
function shape(html: string) {
  const page = parse(html);
  const count = (pattern: RegExp) => [...html.matchAll(pattern)].length;
  return {
    ids: [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]),
    questions: faqOf(page).length,
    steps: stepsOf(page).length,
    headings: [1, 2, 3].map((level) => count(new RegExp(`<h${level}[\\s>]`, "g"))),
    rows: count(/<tr[\s>]/g),
    cards: count(/class="card"/g),
    rules: count(/<li><b>/g),
    pictures: count(/<img /g),
    // Prices, versions, dates of the comparison: the figures a reader would quote.
    figures: [...new Set(html.replace(/<script[\s\S]*?<\/script>/g, "").match(/\$\d+(?:[.,]\d+)?|\b27\.\d\b|\b\d{4}-\d{2}-\d{2}\b/g) ?? [])].map((figure) => figure.replace(",", ".")).sort(),
  };
}

test("every translation has the same sections, questions, tables and figures as the English page", () => {
  const english = shape(readSite(LOCALES[0]).files.html);
  for (const locale of LOCALES.slice(1)) assert.deepEqual(shape(readSite(locale).files.html), english, `docs/${locale.dir}index.html has drifted from docs/index.html`);
});

test("the sitemap lists every language of the page", () => {
  const sitemap = readFileSync(join(docs, "sitemap.xml"), "utf8");
  for (const locale of LOCALES) assert.ok(sitemap.includes(`<loc>${urlOf(locale)}</loc>`), `sitemap.xml lists ${urlOf(locale)}`);
});
