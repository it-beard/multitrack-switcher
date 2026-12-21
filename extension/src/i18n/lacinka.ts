/**
 * Belarusian in the Latin alphabet (łacinka), made from the Cyrillic text.
 *
 * The traditional łacinka, not a letter-for-letter romanisation: «л» is `ł`
 * or `l`, a soft consonant gets its own letter (`ś`, `ź`, `ć`, `ń`), and the
 * softness that the official Cyrillic spelling leaves unwritten is restored
 * from the consonant that follows, so «снег» becomes `śnieh` and «пытанне»
 * `pytańnie`. The rules are those of the converter in the author's
 * belarus-science-portal project.
 *
 * Whatever is not Cyrillic passes through untouched, so a whole page or a
 * sentence with a file name in it can be given to `lacinka()` as it is.
 */

const PLAIN: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", ж: "ž", з: "z", й: "j", к: "k", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ў: "ŭ", ф: "f", х: "ch", ц: "c",
  ч: "č", ш: "š", ы: "y", э: "e", і: "i",
  // Not Belarusian letters, but they turn up in names and quotations.
  и: "i", щ: "šč", ъ: "", ї: "ji",
}; // prettier-ignore

const SOFT: Record<string, string> = { з: "ź", с: "ś", ц: "ć", н: "ń" };
const IOTATED: Record<string, string> = { е: "e", ё: "o", ю: "u", я: "a", є: "e" };

const VOWELS = new Set("аеёіоуыэюяиїє");
const SOFTENERS = new Set("еёіюяьиїє");
/** Labials pass no softness on, but soften a «з» or «с» in front of them: «свет», «змена». */
const LABIALS = new Set("бвмпф");
/** Prepositions that soften before a soft start of the next word: «з імі» is `ź imi`. */
const SOFT_PREPOSITIONS = new Set(["з", "без", "бяз", "праз", "цераз"]);
/** After a prefix, «д» before «дз» stays hard: «аддзел» is `addzieł`, but «суддзя» is `sudździa`. */
const D_PREFIX = /^(?:не|ня|па|вы|за|на|пры|пера|раз|рас|у|ў|без|бес|бяз|бяс|ад|над|пад)*(?:ад|над|пад|перад|прад)$/;
const APOSTROPHES = new Set(["'", "’", "ʼ", "‘", "`"]);
const CYRILLIC = /[\u0400-\u04ff]/;
const STRESS = "\u0301";

const isCyrillic = (c: string | undefined): c is string => c !== undefined && CYRILLIC.test(c);
const lower = (c: string | undefined) => (c === undefined ? "" : c.toLowerCase());
const isUpper = (c: string | undefined) => c !== undefined && c !== c.toLowerCase();

/** The nearest character to the left or right, stress marks skipped. */
function neighbour(text: string, i: number, step: 1 | -1): string | undefined {
  let j = i + step;
  while (text[j] === STRESS) j += step;
  return text[j];
}

/** Index of the next letter, stress marks skipped. */
function after(text: string, i: number): number {
  let j = i + 1;
  while (text[j] === STRESS) j++;
  return j;
}

/** Is the consonant at `i` soft: marked by a vowel or «ь», or taken over from the next consonant. */
function isSoft(text: string, i: number, depth = 0): boolean {
  if (SOFTENERS.has(lower(text[after(text, i)]))) return true;
  return depth < 4 && softensBefore(text, i, depth + 1);
}

/** «дз» starting at `i`: is this affricate soft. */
function isSoftDz(text: string, i: number, depth: number): boolean {
  const z = after(text, i);
  return lower(text[z]) === "з" && isSoft(text, z, depth);
}

/**
 * Assimilated softness: the consonant at `i` is soft because the next one is.
 * The classical spelling writes a soft sign here («сьнег», «пытаньне»), the
 * official one does not («снег», «пытанне»); łacinka always shows it. There
 * is none before г, к, х: «скінуць» is `skinuć`.
 */
function softensBefore(text: string, i: number, depth = 0): boolean {
  const c = lower(text[i]);
  const j = after(text, i);
  const next = lower(text[j]);
  if (c === "н" || c === "л") return next === c && isSoft(text, j, depth);
  if (c === "ц") {
    if (next === "в") return SOFTENERS.has(lower(text[after(text, j)]));
    return next === "ц" && isSoft(text, j, depth);
  }
  if (c === "д") return next === "д" && isSoftDz(text, j, depth) && !endsPrefix(text, i);
  if (c !== "з" && c !== "с") return false;
  if (LABIALS.has(next)) return SOFTENERS.has(lower(text[after(text, j)]));
  if (next === "н" || next === "л" || next === "с" || next === "з" || next === "ц") return isSoft(text, j, depth);
  if (next === "д") return isSoftDz(text, j, depth);
  // «з'ява», «раз'езд»: the apostrophe stands where the classical spelling has a soft sign.
  if (isSeparatingApostrophe(text, j)) return lower(text[j + 1]) in IOTATED;
  return c === "з" && softensNextWord(text, i);
}

/** Where the word around `i` starts; -1 when it is longer than `max` letters and so no prefix or preposition. */
function wordStart(text: string, i: number, max: number): number {
  let start = i;
  while (isCyrillic(text[start - 1]) || (text[start - 1] === STRESS && isCyrillic(text[start - 2]))) {
    start--;
    if (i - start > max) return -1;
  }
  return start;
}

/** Does a prefix end at `i` («ад», «пад», «неад»): then the «дз» after it starts the root. */
function endsPrefix(text: string, i: number): boolean {
  const start = wordStart(text, i, 24);
  return start >= 0 && D_PREFIX.test(text.slice(start, i + 1).toLowerCase());
}

/** A preposition before a word with a soft start: «з лесу» is `ź lesu`, but «з гары» is `z hary`. */
function softensNextWord(text: string, i: number): boolean {
  if (text[i + 1] !== " " && text[i + 1] !== "\u00a0") return false;
  const start = wordStart(text, i, 10);
  if (start < 0) return false;
  if (APOSTROPHES.has(text[start - 1] ?? "") && isCyrillic(text[start - 2])) return false;
  if (!SOFT_PREPOSITIONS.has(text.slice(start, i + 1).toLowerCase())) return false;
  const j = i + 2;
  const first = lower(text[j]);
  if (!first) return false;
  if (first in IOTATED || first === "і") return true;
  if (LABIALS.has(first)) return SOFTENERS.has(lower(text[after(text, j)]));
  if (first === "н" || first === "л" || first === "с" || first === "з" || first === "ц") return isSoft(text, j);
  return first === "д" && isSoftDz(text, j, 0);
}

/** An apostrophe between a consonant and an iotated vowel: it disappears. */
function isSeparatingApostrophe(text: string, i: number): boolean {
  if (!APOSTROPHES.has(text[i] ?? "")) return false;
  const next = lower(text[i + 1]);
  return isCyrillic(text[i - 1]) && (next in IOTATED || next === "і");
}

function mapLetter(text: string, i: number): string | undefined {
  const c = lower(text[i]);
  const prev = lower(neighbour(text, i, -1));
  const next = lower(neighbour(text, i, 1));

  if (c === "ь") return "";

  if (c === "л") {
    if (SOFTENERS.has(next)) return "l";
    // «вяселле»: the first «л» is soft together with the second.
    if (next === "л" && SOFTENERS.has(lower(text[i + 2]))) return "l";
    return "ł";
  }

  if (c in SOFT && (next === "ь" || softensBefore(text, i))) return SOFT[c];
  // «суддзя», «стагоддзе»: the first «д» is a soft affricate.
  if (c === "д" && softensBefore(text, i)) return "dź";

  if (c in IOTATED) {
    const vowel = IOTATED[c];
    const separate = !isCyrillic(prev) || VOWELS.has(prev) || prev === "ь" || prev === "ъ" || prev === "ў" || prev === "й";
    if (separate) return `j${vowel}`;
    if (prev === "л") return vowel;
    return `i${vowel}`;
  }

  if (c === "і" && (prev === "ь" || (APOSTROPHES.has(prev) && isCyrillic(text[i - 2])))) return "ji";

  return PLAIN[c];
}

function applyCase(out: string, text: string, i: number): string {
  if (!isUpper(text[i]) || out === "") return out;
  if (out.length === 1) return out.toUpperCase();
  const next = neighbour(text, i, 1);
  // An apostrophe does not break a word: in «СЯМ'Я» the case of the last letter shows in the letter before it.
  let j = i - 1;
  while (text[j] === STRESS || isSeparatingApostrophe(text, j)) j--;
  const prev = text[j];
  const allCaps = isCyrillic(next) ? isUpper(next) : isCyrillic(prev) && isUpper(prev);
  return allCaps ? out.toUpperCase() : out[0].toUpperCase() + out.slice(1);
}

/** The text in łacinka. Everything that is not Cyrillic stays as it is. */
export function lacinka(text: string): string {
  let result = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (isSeparatingApostrophe(text, i)) continue;
    if (!isCyrillic(c)) {
      result += c;
      continue;
    }
    const out = mapLetter(text, i);
    result += out === undefined ? c : applyCase(out, text, i);
  }
  return result;
}

export const hasCyrillic = (text: string) => CYRILLIC.test(text);

type Entry = string | ((...args: never[]) => string) | { readonly [key: string]: Entry };
type Overrides<T> = { [K in keyof T]?: T[K] extends string ? string : T[K] extends (...args: never[]) => string ? T[K] : Overrides<T[K]> };

/**
 * A dictionary of the panel in łacinka, made from the Cyrillic one.
 *
 * A sentence that is a function keeps the names it is given as they are: a
 * sequence called «Падкаст» is still «Падкаст» in a Latin sentence, because
 * that is its name in the project. `overrides` holds the few sentences where
 * the letters alone would say the wrong thing.
 */
export function latinMessages<T extends { readonly [key: string]: Entry }>(source: T, overrides: Overrides<T> = {}): T {
  const made: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(source)) {
    const override = (overrides as Record<string, unknown>)[key];
    if (typeof entry === "string") made[key] = typeof override === "string" ? override : lacinka(entry);
    else if (typeof entry === "function") made[key] = typeof override === "function" ? override : latinSentence(entry as (...args: unknown[]) => string);
    else made[key] = latinMessages(entry, (override ?? {}) as Overrides<typeof entry>);
  }
  return made as T;
}

/** Private-use characters: they are in no sentence and no name, and the converter leaves them alone. */
const mark = (index: number) => `\ue000${index}\ue001`;

function latinSentence(sentence: (...args: unknown[]) => string): (...args: unknown[]) => string {
  return (...args) => {
    // Only a name in Cyrillic needs protecting. Numbers go in as they are: the sentence picks its plural by them.
    const kept = args.map((arg, i) => (typeof arg === "string" && hasCyrillic(arg) ? mark(i) : arg));
    let text = lacinka(sentence(...kept));
    args.forEach((arg, i) => {
      if (kept[i] !== arg) text = text.split(mark(i)).join(arg as string);
    });
    return text;
  };
}
