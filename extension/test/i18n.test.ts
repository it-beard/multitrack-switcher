/**
 * The languages of the panel.
 *
 * The compiler already refuses a translation with a missing sentence. These
 * tests cover what it cannot see: that the page and the English dictionary say
 * the same thing, that no element with words on it is left out of the
 * translation, that a sentence still carries the names and numbers it is
 * given, and that the Belarusian text is Belarusian.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { be, plural } from "../src/i18n/be.ts";
import { en } from "../src/i18n/en.ts";
import { DEFAULT_LANGUAGE, LANGUAGES, language, msg, sanitizeLanguage, setLanguage } from "../src/i18n/index.ts";
import { choices, labels, titles } from "../src/ui/labels.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const page = readFileSync(join(root, "plugin/index.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "");

type Entry = string | ((...args: never[]) => string) | { [key: string]: Entry };

/** Every sentence of a dictionary under its path, functions called with recognisable arguments. */
function sentences(dictionary: { [key: string]: Entry }, prefix = ""): Map<string, { text: string; args: string[] }> {
  const found = new Map<string, { text: string; args: string[] }>();
  for (const [key, entry] of Object.entries(dictionary)) {
    const path = prefix + key;
    if (typeof entry === "string") found.set(path, { text: entry, args: [] });
    else if (typeof entry === "function") {
      // Numbers that survive any plural rule and any decimal sign, and a word no sentence contains.
      const args = SAMPLES[path] ?? Array.from({ length: entry.length }, (_, i) => `ARG${i}`);
      found.set(path, { text: (entry as (...args: unknown[]) => string)(...args), args: args.map(String) });
    } else for (const [inner, value] of sentences(entry, `${path}.`)) found.set(inner, value);
  }
  return found;
}

/** Arguments for the sentences that take numbers. */
const SAMPLES: Record<string, unknown[]> = {
  decimal: [7],
  sequenceLog: ["NAME", "25.000", 3, 4, 5],
  planReady: [7],
  stats: [7, 8, 9],
  cameraLane: [61, 7],
  speakerLane: [61],
  stepOf: ["WORDS", 3, 4],
  wavEncoding: [85],
  wavBitDepth: [12, true],
  doneMulticam: [7, "NAME"],
  doneMulticamFile: [7, "FILE"],
  doneTracks: [7, 9, "NAME"],
  markersAdded: [7, "NAME"],
  cuttingMulticam: [7],
  cutEmpty: [7],
  gapBeforeCut: [7],
  identicalClips: [7],
  gitHubStatus: [503],
  downloadFailed: [503],
};

test("English is the default, and an unknown language falls back to it", () => {
  assert.equal(DEFAULT_LANGUAGE, "en");
  assert.equal(language(), "en");
  assert.equal(msg, en);
  assert.equal(sanitizeLanguage("be"), "be");
  for (const junk of [null, undefined, "", "ru", "BE", 7, {}]) assert.equal(sanitizeLanguage(junk), "en");

  setLanguage("be");
  assert.equal(language(), "be");
  assert.equal(msg, be);
  assert.equal(msg.analyze, "Аналізаваць");
  setLanguage("en");
  assert.equal(msg.analyze, "Analyze");
  assert.deepEqual(LANGUAGES.map((entry) => [entry.code, entry.name]), [["en", "English"], ["be", "Беларуская"]]);
});

test("the page of the panel says what the English dictionary says", () => {
  const textOf = (id: string) => {
    const match = new RegExp(`<([a-z][a-z0-9-]*)\\b[^>]*\\bid="${id}"[^>]*>([^<]*)</\\1>`).exec(page);
    assert.ok(match, `#${id} is not in the page, or holds more than text`);
    return match[2].trim();
  };
  for (const [id, text] of Object.entries(labels(en))) assert.equal(textOf(id), text, `#${id}`);
  for (const [id, title] of Object.entries(titles(en))) {
    assert.equal(new RegExp(`\\bid="${id}"[^>]*\\btitle="([^"]*)"`).exec(page)?.[1], title, `title of #${id}`);
  }
  for (const [id, options] of Object.entries(choices(en))) {
    const select = new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`).exec(page)?.[1] ?? assert.fail(`no dropdown #${id}`);
    assert.deepEqual([...select.matchAll(/<option value="([^"]*)">([^<]*)<\/option>/g)].map((m) => [m[1], m[2]]), options, `options of #${id}`);
  }
  assert.equal(textOf("sequence-info"), en.openSequence);
  assert.equal(textOf("advanced-toggle"), `▸ ${en.fineTuning}`);
});

test("no element with words on it is left out of the translation", () => {
  // Written by the panel itself whenever the language changes.
  const dynamic = new Set(["sequence-info", "advanced-toggle"]);
  // The same in every language: the product name, and the language field, which names each language in that language.
  const fixed = new Set(["Multitrack Switcher", "Language · Мова", ...LANGUAGES.map((entry) => entry.name)]);
  const covered = new Set([...Object.keys(labels(en)), ...dynamic]);
  const dropdowns = new Set(Object.keys(choices(en)));

  const body = page.slice(page.indexOf("<body"));
  let select = "";
  let words = 0;
  for (const m of body.matchAll(/<(\/?)([a-z][a-z0-9-]*)\b([^>]*)>([^<]*)/g)) {
    const [, closing, tag, attributes, after] = m;
    if (tag === "select") select = closing ? "" : (/\bid="([^"]+)"/.exec(attributes)?.[1] ?? "");
    const text = after.trim();
    if (!text) continue;
    words++;
    if (fixed.has(text)) continue;
    assert.ok(!closing, `"${text}" stands loose after </${tag}>: give it an element of its own`);
    if (tag === "option") assert.ok(dropdowns.has(select), `the options of #${select} ("${text}") are not in choices()`);
    else assert.ok(covered.has(/\bid="([^"]+)"/.exec(attributes)?.[1] ?? ""), `<${tag}> "${text}" has no id that labels() knows`);
  }
  assert.ok(words > 40, "the page was read");

  // Tooltips are words too.
  const withTitle = [...body.matchAll(/<[a-z][a-z0-9-]*\b[^>]*\btitle="[^"]*"[^>]*>/g)].map((m) => /\bid="([^"]+)"/.exec(m[0])?.[1] ?? "");
  assert.deepEqual(withTitle.sort(), Object.keys(titles(en)).sort());

  // And every id the translation names is on the page.
  for (const id of [...Object.keys(labels(en)), ...Object.keys(titles(en)), ...dropdowns]) assert.ok(page.includes(`id="${id}"`), `#${id} is not in the page`);
});

test("every sentence is translated and keeps the names and numbers it is given", () => {
  const english = sentences(en);
  const belarusian = sentences(be);
  assert.deepEqual([...belarusian.keys()], [...english.keys()], "same sentences, same order");
  assert.ok(english.size > 150);

  // Not sentences: a number is a number in both languages.
  const same = new Set(["decimal"]);
  for (const [path, { text, args }] of belarusian) {
    const original = english.get(path)!;
    assert.ok(text.trim().length > 0, `${path} is empty`);
    assert.ok(!/undefined|NaN|\[object/.test(text), `${path}: ${text}`);
    if (!same.has(path)) {
      assert.notEqual(text, original.text, `${path} is not translated`);
      assert.match(text, /[а-яёіў]/i, `${path} has no Belarusian words: ${text}`);
    }
    // A number may be printed with a comma; a name must come through as it is.
    for (const arg of args) {
      if (arg === "true" || arg === "false") continue;
      assert.ok(text.includes(arg) || text.includes(arg.replace(".", ",")), `${path} lost "${arg}": ${text}`);
    }
    for (const arg of original.args) if (arg !== "true" && arg !== "false") assert.ok(original.text.includes(arg), `en ${path} lost "${arg}"`);
    // What ends with an ellipsis, a full stop or a colon in one language does so in the other.
    const ending = (value: string) => /(…|\.|:)$/.exec(value.trim())?.[1] ?? "";
    assert.equal(ending(text), ending(original.text), `${path} ends differently: "${text}" / "${original.text}"`);
  }
});

test("Belarusian counts things the Belarusian way", () => {
  const forms = (count: number) => plural(count, "план", "планы", "планаў");
  assert.deepEqual([0, 1, 2, 3, 4, 5, 9, 10].map(forms), ["планаў", "план", "планы", "планы", "планы", "планаў", "планаў", "планаў"]);
  assert.deepEqual([11, 12, 13, 14, 15, 19, 20].map(forms), ["планаў", "планаў", "планаў", "планаў", "планаў", "планаў", "планаў"]);
  assert.deepEqual([21, 22, 24, 25, 101, 102, 111, 112, 121, 1001].map(forms), ["план", "планы", "планы", "планаў", "план", "планы", "планаў", "планаў", "план", "план"]);

  assert.equal(be.planReady(1).split(".")[0], "План гатовы: 1 склейка");
  assert.equal(be.planReady(3).split(".")[0], "План гатовы: 3 склейкі");
  assert.equal(be.planReady(480).split(".")[0], "План гатовы: 480 склеек");
  assert.equal(be.cameraLane(61, 22), "61 % · 22 планы");
  assert.equal(be.doneTracks(960, 481, "Падкаст - cut"), "Гатова ў «Падкаст - cut»: 960 разрэзаў, пераключана кліпаў: 481.");
  assert.equal(be.stats(480, 18.04, 97.6), "480 склеек · сярэдні план 18,0 с · найдаўжэйшы 98 с");
  assert.equal(be.sequenceInfo("Падкаст", "29.97", "02:25:00:00"), "Падкаст · 29,97 кадр/с · 02:25:00:00");
  // English is left exactly as it was before the panel had languages.
  assert.equal(en.stats(480, 18.04, 97.6), "480 cuts · average shot 18.0 s · longest 98 s");
  assert.equal(en.sequenceInfo("Podcast", "29.97", "02:25:00:00"), "Podcast · 29.97 fps · 02:25:00:00");
});

test("the Belarusian text is spelled as Belarusian", () => {
  for (const [path, { text }] of sentences(be)) {
    // Letters that Russian has and Belarusian does not.
    assert.ok(!/[иИщЩъЪ]/.test(text), `${path} has a letter Belarusian does not use: ${text}`);
    // A word is in one alphabet (file and product names are the arguments, in capitals).
    for (const word of text.split(/[^\p{L}\p{N}'’]+/u)) {
      assert.ok(!(/[a-z]/i.test(word) && /[а-яёіў]/i.test(word)), `${path} mixes alphabets in "${word}"`);
    }
    // «у» after a vowel becomes «ў» inside a sentence: "не ўдалося", "у копіі ўсё".
    assert.ok(!/[аеёіоуыэюя] у(?=[\s\p{L}])/u.test(text.replace(/[.!?:;,—(«]\s+у/g, "")), `${path}: «у» after a vowel should be «ў»: ${text}`);
    assert.ok(!/[бвгджзйклмнпрстфхцчш]ў/i.test(text), `${path}: «ў» after a consonant: ${text}`);
    assert.ok(!/(^|[\s«(])ў/.test(text) || /[аеёіоуыэюя]['’»"]? ў/i.test(text), `${path}: «ў» with no vowel before it: ${text}`);
    // Quotation marks are «…», never the English or the typewriter ones.
    assert.ok(!/[“”"]/.test(text.replace(/"ARG\d"|"NAME"|"FILE"/g, "")), `${path} uses foreign quotation marks: ${text}`);
  }
});
