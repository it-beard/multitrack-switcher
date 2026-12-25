/**
 * The website (../docs) says the same thing in three forms: the page a
 * visitor reads, structured data for search engines, and Markdown for
 * language models. These tests fail when the forms drift apart, when the
 * page still names an old version, or when it points at something that is
 * not there. They run for every language of the page, and then compare the
 * translations with the English page, so that a section, a question or a
 * table row added to one is not forgotten in the others.
 *
 * The page in Belarusian Latin script (docs/be-latn) is not written by hand:
 * it has to be exactly what the rules make of the Cyrillic page.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import { LANGUAGE_KEY, LOCALES, audit, auditSitemap, autoLanguage, faqOf, markdown, parse, readSite, stepsOf, text, urlOf } from "../scripts/site-sync.ts";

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
  "be-Latn": {
    definition: /Multitrack Switcher — heta biaspłatny płahin z adkrytym zychodnym kodam dla Adobe Premiere Pro/,
    facts: ["$29 u miesiac", "$313,20", "90 siekund", "960 razrezaŭ", "Apache-2.0", "Premiere Pro 27.0", "## Častyja pytańni"],
  },
  pl: {
    definition: /Multitrack Switcher to darmowa wtyczka open source do Adobe Premiere Pro/,
    facts: ["$29 miesięcznie", "$313,20", "90 sekund", "960 cięć", "Apache-2.0", "Premiere Pro 27.0", "## Najczęstsze pytania"],
  },
};

const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

for (const locale of LOCALES) {
  const { version } = readSite(locale);
  // What is on disk, and what the generator would write there now.
  const { files, wanted } = audit(locale);
  const name = `docs/${locale.dir}index.html`;
  const main = locale.dir === "";

  test(`${name}: the generated parts and the llms files match the page (npm run site:sync)`, () => {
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

  test(`${name}: switching editors keeps the page language`, () => {
    const editors = /<nav class="editors"[\s\S]*?<\/nav>/.exec(files.html)?.[0] ?? "";
    assert.ok(editors.includes('aria-current="page">Premiere Pro</span>'));
    assert.ok(editors.includes(`href="https://it-beard.github.io/multitrack-switcher-davinci/${locale.dir}">DaVinci Resolve</a>`));
  });

  test(`${name}: the language switcher offers every language and marks this one`, () => {
    const list = /<ul id="lang-list"[\s\S]*?<\/ul>/.exec(files.html)?.[0] ?? "";
    const items = [...list.matchAll(/<a href="([^"]+)" lang="([^"]+)" hreflang="[^"]+"( aria-current="true")?><span class="lang-code" aria-hidden="true">([^<]+)<\/span>([^<]+)<\/a>/g)];
    assert.deepEqual(items.map((m) => m[2]), LOCALES.map((other) => other.lang), "every language, in the same order on every page");
    assert.deepEqual(items.map((m) => `${m[4]} ${m[5]}`), LOCALES.map((other) => `${other.code} ${other.name}`));
    assert.deepEqual(items.filter((m) => m[3]).map((m) => m[2]), [locale.lang], "only this page is marked as the current one");
    // Each entry leads to that language's page, from wherever this page is.
    for (const m of items) assert.equal(new URL(m[1], urlOf(locale)).href, urlOf(LOCALES.find((other) => other.lang === m[2])!), `the ${m[2]} entry`);
    // The button shows this language and opens that very list.
    const button = /<button class="lang-btn"[^>]*aria-controls="([^"]+)"[^>]*>[\s\S]*?<\/button>/.exec(files.html);
    assert.equal(button?.[1], "lang-list");
    assert.ok(button![0].includes(`<span class="lang-code">${locale.code}</span>`), "the button shows the code of this language");
    // The same choice as plain links in the footer, for a reader without a pointer or without scripts.
    const footer = /<!-- language-links -->([\s\S]*?)<!-- \/language-links -->/.exec(files.html)?.[1] ?? "";
    assert.deepEqual([...footer.matchAll(/ lang="([^"]+)"/g)].map((m) => m[1]), LOCALES.filter((other) => other !== locale).map((other) => other.lang));
    // The list is not a <details>: every <details> of the page is read as a question.
    assert.ok(!/<details[^>]*class="lang/.test(files.html));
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

/**
 * Runs the script of the main page for one visitor and tells where it sends
 * them: the folder of a language, or "" when it leaves them on the English page.
 * `browser` is the list of languages the browser asks for (or the single one
 * an old browser knows); `chosen` is what the visitor picked on the site before.
 */
function opened(browser: string[] | string, chosen?: string | Error, address = { search: "", hash: "" }): string {
  let target = "";
  const navigator = typeof browser === "string" ? { language: browser } : { languages: browser, language: browser[0] };
  const localStorage = {
    getItem(key: string) {
      if (chosen instanceof Error) throw chosen;
      return key === LANGUAGE_KEY ? (chosen ?? null) : null;
    },
  };
  vm.runInNewContext(autoLanguage(), { navigator, localStorage, location: { ...address, replace: (to: string) => (target = to) } });
  return target;
}

test("the main page opens in the first language of the browser that the page is written in", () => {
  assert.equal(opened(["be-BY", "ru"]), "be/");
  assert.equal(opened(["be"]), "be/");
  assert.equal(opened(["pl-PL", "en-US"]), "pl/");
  assert.equal(opened(["ru", "be", "en"]), "be/", "a language the page does not have is passed over");
  assert.equal(opened(["en-US", "be"]), "", "English comes first: the visitor stays");
  assert.equal(opened(["en-GB"]), "");
  assert.equal(opened(["ru-RU", "uk"]), "", "none of the languages: the visitor stays on the English page");
  assert.equal(opened("pl"), "pl/", "a browser that names one language only");
  assert.equal(opened([]), "");
});

test("Belarusian opens in Cyrillic unless the browser asks for the Latin script", () => {
  assert.equal(opened(["be"]), "be/");
  assert.equal(opened(["be-BY"]), "be/");
  assert.equal(opened(["be-Cyrl-BY"]), "be/");
  assert.equal(opened(["be-tarask"]), "be/");
  assert.equal(opened(["be-Latn"]), "be-latn/");
  assert.equal(opened(["be-Latn-BY"]), "be-latn/");
  assert.equal(opened(["BE-LATN"]), "be-latn/", "the case of a language tag does not matter");
});

test("a language the visitor chose by hand wins over the language of the browser", () => {
  assert.equal(opened(["be"], "en"), "", "English was chosen: no more guessing");
  assert.equal(opened(["en-US"], "be-Latn"), "be-latn/");
  assert.equal(opened(["be"], "pl"), "pl/");
  assert.equal(opened(["pl"], "xx"), "pl/", "a stored value that is not a language of the page is ignored");
  assert.equal(opened(["pl"], new Error("storage is blocked")), "pl/", "a browser that refuses storage still gets its language");
  assert.equal(opened(["pl"], "", { search: "?utm_source=x", hash: "#install" }), "pl/?utm_source=x#install", "the rest of the address is kept");
});

test("only the main page sends a visitor on, and the choice is stored where it is read", () => {
  for (const locale of LOCALES) {
    const { html } = readSite(locale).files;
    if (locale === LOCALES[0]) {
      assert.ok(html.includes(`<script>\n${autoLanguage()}\n</script>`), "the main page carries the script");
      assert.ok(html.indexOf("<!-- auto-language -->") < html.indexOf('<link rel="stylesheet"'), "it runs before the page is drawn");
    } else {
      // A page in a given language is an address of its own: a link to it, or a search result, opens that language.
      assert.ok(!html.includes("location.replace") && !html.includes("auto-language"), `docs/${locale.dir}index.html stays where it is`);
    }
  }
  const script = readFileSync(join(docs, "site.js"), "utf8");
  assert.ok(script.includes(`localStorage.setItem("${LANGUAGE_KEY}", link.getAttribute("hreflang"))`), "site.js stores the language of the link that was clicked");
  assert.ok(script.includes(".lang-list a, footer a[hreflang]"), "from the switcher and from the footer");
});

test("the page in Belarusian Latin script is in Latin letters, apart from the names that are not Belarusian words", () => {
  const { files } = audit(LOCALES.find((locale) => locale.lang === "be-Latn")!);
  const cyrillic = [...new Set(files.html.match(/[\u0400-\u04ff]+/g) ?? [])].sort();
  // The name of the Cyrillic version in the switcher, and the word on the panel's language field.
  assert.deepEqual(cyrillic, ["Беларуская", "Мова"]);
  assert.ok(files.html.includes("Language · Мова · Język"), "the panel's language field is named as the panel shows it");
  assert.ok(files.html.startsWith("<!DOCTYPE html>\n<!-- Made from ../be/index.html"), "the page says it is generated");
  for (const picture of ["panel-demo.be-latn.gif", "panel-settings.be-latn.png", "cut-diagram.be-latn.png"]) assert.ok(files.html.includes(picture), `shows ${picture}`);
});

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

test("the sitemap lists every language of the page, each with all its translations", () => {
  const sitemap = readFileSync(join(docs, "sitemap.xml"), "utf8");
  assert.equal(sitemap, auditSitemap().wanted, "run npm run site:sync to update the sitemap");
  const entries = [...sitemap.matchAll(/<url>[\s\S]*?<\/url>/g)].map((m) => m[0]);
  assert.equal(entries.length, LOCALES.length);
  for (const locale of LOCALES) {
    const entry = entries.find((candidate) => candidate.includes(`<loc>${urlOf(locale)}</loc>`));
    assert.ok(entry, `sitemap.xml lists ${urlOf(locale)}`);
    for (const other of LOCALES) assert.ok(entry.includes(`<xhtml:link rel="alternate" hreflang="${other.lang}" href="${urlOf(other)}"/>`), `the ${locale.lang} entry names the ${other.lang} page`);
  }
});

test("llms.txt points at the Markdown copy of every language", () => {
  const llms = readFileSync(join(docs, "llms.txt"), "utf8");
  for (const locale of LOCALES) assert.ok(llms.includes(`(${urlOf(locale)}llms-full.txt)`), `llms.txt links ${urlOf(locale)}llms-full.txt`);
});
