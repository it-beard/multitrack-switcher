/**
 * The languages of the panel.
 *
 * The compiler already refuses a translation with a missing sentence. These
 * tests cover what it cannot see: that the page and the English dictionary say
 * the same thing, that no element with words on it is left out of the
 * translation, that a sentence still carries the names and numbers it is
 * given, and that each language is written in its own letters.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { beLatn } from "../src/i18n/be-latn.ts";
import { be, plural } from "../src/i18n/be.ts";
import { en, type Messages } from "../src/i18n/en.ts";
import { DEFAULT_LANGUAGE, LANGUAGES, language, msg, sanitizeLanguage, setLanguage } from "../src/i18n/index.ts";
import { lacinka } from "../src/i18n/lacinka.ts";
import { pl, plural as polishPlural } from "../src/i18n/pl.ts";
import { choices, labels, titles } from "../src/ui/labels.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const page = readFileSync(join(root, "plugin/index.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "");

type Entry = string | ((...args: never[]) => string) | { [key: string]: Entry };

/** Every sentence of a dictionary under its path, functions called with recognisable arguments. */
function sentences(dictionary: { [key: string]: Entry }, original: { [key: string]: Entry } = en, prefix = ""): Map<string, { text: string; args: string[] }> {
  const found = new Map<string, { text: string; args: string[] }>();
  for (const [key, entry] of Object.entries(dictionary)) {
    const path = prefix + key;
    if (typeof entry === "string") found.set(path, { text: entry, args: [] });
    else if (typeof entry === "function") {
      // Numbers that survive any plural rule and any decimal sign, and a word no sentence contains.
      // How many arguments a sentence takes is read off the English one: a generated sentence does not say.
      const args = SAMPLES[path] ?? Array.from({ length: (original[key] as (...args: never[]) => string).length }, (_, i) => `ARG${i}`);
      found.set(path, { text: (entry as (...args: unknown[]) => string)(...args), args: args.map(String) });
    } else for (const [inner, value] of sentences(entry, original[key] as { [key: string]: Entry }, `${path}.`)) found.set(inner, value);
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
  // Each language under its own name; the codes are language tags, "be-Latn" being Belarusian in Latin letters.
  assert.deepEqual(LANGUAGES.map((entry) => [entry.code, entry.name]), [["en", "English"], ["be", "Беларуская"], ["be-Latn", "Łacinka"], ["pl", "Polski"]]);
  for (const entry of LANGUAGES) {
    setLanguage(entry.code);
    assert.equal(msg, entry.messages);
    assert.equal(sanitizeLanguage(entry.code), entry.code);
  }
  setLanguage("en");
  // The language field of the page offers exactly these.
  const field = /<select id="language">([\s\S]*?)<\/select>/.exec(page)?.[1] ?? "";
  assert.deepEqual([...field.matchAll(/<option value="([^"]*)">([^<]*)<\/option>/g)].map((m) => [m[1], m[2]]), LANGUAGES.map((entry) => [entry.code, entry.name]));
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
  const fixed = new Set(["Multitrack Switcher", "Language · Мова · Język", ...LANGUAGES.map((entry) => entry.name)]);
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

const CYRILLIC = /[\u0400-\u04ff]/;

/** What a translation is checked against: its letters, and the sentences that are the same word in English. */
const TRANSLATIONS: Array<{ name: string; messages: Messages; letters: RegExp; cyrillic: boolean; same: string[] }> = [
  { name: "Belarusian", messages: be, letters: /[а-яёіў]/i, cyrillic: true, same: [] },
  // Seconds, milliseconds and decibels are written "s", "ms" and "dB" in Latin letters whatever the language.
  { name: "Belarusian in Latin letters", messages: beLatn, letters: /[a-zćčłńśšŭźž]/i, cyrillic: false, same: ["unitSeconds", "unitMilliseconds", "unitDecibels"] },
  { name: "Polish", messages: pl, letters: /[a-ząćęłńóśźż]/i, cyrillic: false, same: ["unitSeconds", "unitMilliseconds", "unitDecibels", "plan"] },
];

for (const { name, messages, letters, cyrillic, same } of TRANSLATIONS) {
  test(`${name}: every sentence is translated and keeps the names and numbers it is given`, () => {
    const english = sentences(en);
    const translated = sentences(messages);
    assert.deepEqual([...translated.keys()], [...english.keys()], "same sentences, same order");
    assert.ok(english.size > 150);

    // Not a sentence: a number is a number in every language.
    const unchanged = new Set(["decimal", ...same]);
    for (const [path, { text, args }] of translated) {
      const original = english.get(path)!;
      assert.ok(text.trim().length > 0, `${path} is empty`);
      assert.ok(!/undefined|NaN|\[object/.test(text), `${path}: ${text}`);
      if (unchanged.has(path)) assert.equal(text, original.text, `${path} is listed as the same in English`);
      else {
        assert.notEqual(text, original.text, `${path} is not translated`);
        assert.match(text, letters, `${path} has no words of this language: ${text}`);
      }
      assert.equal(CYRILLIC.test(text), cyrillic && path !== "decimal", `${path} is in the wrong alphabet: ${text}`);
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
}

test("Belarusian in Latin letters is the Cyrillic text by rule, with the names it is given left alone", () => {
  const cyrillic = sentences(be);
  for (const [path, { text }] of sentences(beLatn)) {
    if (path === "languageChosen") continue;
    assert.equal(text, lacinka(cyrillic.get(path)!.text), path);
  }
  assert.equal(beLatn.languageChosen, "Mova: biełaruskaja łacinkaj");
  assert.equal(beLatn.analyze, "Analizavać");
  assert.equal(beLatn.planReady(84), "Płan hatovy: 84 sklejki. Kali treba, padpraŭcie styl, a potym naciśnicie «Zmantavać».");
  // A sequence, a track or a file keeps the name it has in the project, whatever its alphabet.
  assert.equal(beLatn.doneMulticam(21, "Падкаст - multicam cut"), "Hatova: 21 płan u novaj siekviencyi «Падкаст - multicam cut».");
  assert.equal(beLatn.speakerOn("A1 · Вядоўца"), "Udzielnik na A1 · Вядоўца");
  assert.equal(beLatn.sequenceInfo("Выпуск 12", "29.97", "02:25:00:00"), "Выпуск 12 · 29,97 kadr/s · 02:25:00:00");
});

test("Polish counts things the Polish way", () => {
  const forms = (count: number) => polishPlural(count, "ujęcie", "ujęcia", "ujęć");
  assert.deepEqual([0, 1, 2, 3, 4, 5, 10, 11, 12, 14, 15].map(forms), ["ujęć", "ujęcie", "ujęcia", "ujęcia", "ujęcia", "ujęć", "ujęć", "ujęć", "ujęć", "ujęć", "ujęć"]);
  // Unlike Belarusian, 21 does not count as one.
  assert.deepEqual([21, 22, 24, 25, 101, 102, 112, 122].map(forms), ["ujęć", "ujęcia", "ujęcia", "ujęć", "ujęć", "ujęcia", "ujęć", "ujęcia"]);
  assert.equal(pl.planReady(1).split(".")[0], "Plan gotowy: 1 cięcie");
  assert.equal(pl.planReady(84).split(".")[0], "Plan gotowy: 84 cięcia");
  assert.equal(pl.planReady(480).split(".")[0], "Plan gotowy: 480 cięć");
  assert.equal(pl.stats(480, 18.04, 97.6), "480 cięć · średnie ujęcie 18,0 s · najdłuższe 98 s");
  assert.equal(pl.doneTracks(960, 481, "Podcast - cut"), "Gotowe w „Podcast - cut”: 960 cięć, przełączone klipy: 481.");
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
