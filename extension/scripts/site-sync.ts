/**
 * Keeps the machine-readable copies of the website in step with what a
 * visitor reads. The page itself, ../docs/index.html, is the only place
 * where the text is edited; from it this script derives
 *
 *   - ../docs/sitemap.xml, dated from the page footer,
 *   - the FAQPage and HowTo structured data inside the page,
 *   - ../docs/llms-full.txt, the whole page as Markdown for language models,
 *   - the version number on the page and in ../docs/llms.txt (from package.json).
 *
 * The same is done for every translation of the page (LOCALES below), which
 * lives in a folder of its own: ../docs/be/index.html and ../docs/be/llms-full.txt.
 * What every page shares is written here once and put into each of them: the
 * list of languages for search engines, the language switcher of the top bar
 * and the language links of the footer. The main page also gets the script
 * that opens the visitor's own language (autoLanguage below).
 *
 * Belarusian in the Latin alphabet (be-Latn, "łacinka") is not written by hand
 * at all: its page and ../README.be-latn.md are made from the Cyrillic ones
 * by the rules in src/i18n/lacinka.ts.
 *
 *   node scripts/site-sync.ts           rewrite the files
 *   node scripts/site-sync.ts --check   change nothing, fail if they are out of date
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { lacinka } from "../src/i18n/lacinka.ts";

export const SITE = "https://it-beard.github.io/multitrack-switcher/";
const RESOLVE_SITE = "https://it-beard.github.io/multitrack-switcher-davinci/";

/** One language of the website. */
export interface Locale {
  /** The language tag, as in <html lang>. */
  lang: string;
  /** The page's folder inside docs, with a trailing slash; empty for the main page. */
  dir: string;
  /** The short code on the language switcher. */
  code: string;
  /** The language's own name. */
  name: string;
  /** The word "language" in this language, for the switcher's label. */
  word: string;
  /** What Open Graph calls this language. */
  og: string;
  /** The words of the HowTo data that are not on the page itself. */
  howTo: { name: string; description: string; tools: string[] };
  /** The first line of llms-full.txt. */
  preface: (url: string) => string;
  /** Set when the page is not written by hand but made from this other language's page. */
  from?: string;
}

const BELARUSIAN: Locale = {
  lang: "be",
  dir: "be/",
  code: "BE",
  name: "Беларуская",
  word: "Мова",
  og: "be_BY",
  howTo: {
    name: "Як аўтаматычна змантаваць шматкамерны падкаст у Adobe Premiere Pro",
    description: "Мантаж шматкамернага падкаста або інтэрв'ю паводле таго, хто гаворыць, з дапамогай бясплатнай панэлі Multitrack Switcher для Adobe Premiere Pro.",
    tools: ["Adobe Premiere Pro 27.0 або навейшы", "Multitrack Switcher"],
  },
  preface: (url) => `Поўны тэкст старонкі ${url} у фармаце Markdown, згенераваны з самой старонкі.`,
};

/** In the order of the language switcher. */
export const LOCALES: Locale[] = [
  {
    lang: "en",
    dir: "",
    code: "EN",
    name: "English",
    word: "Language",
    og: "en_US",
    howTo: {
      name: "How to edit a multicam podcast automatically in Adobe Premiere Pro",
      description: "Cutting a multi-camera podcast or interview by who is speaking, with the free Multitrack Switcher panel for Adobe Premiere Pro.",
      tools: ["Adobe Premiere Pro 27.0 or newer", "Multitrack Switcher"],
    },
    preface: (url) => `The full text of ${url} as Markdown, generated from the page.`,
  },
  BELARUSIAN,
  {
    lang: "be-Latn",
    dir: "be-latn/",
    code: "ŁA",
    name: "Łacinka",
    word: lacinka(BELARUSIAN.word),
    og: BELARUSIAN.og,
    howTo: { name: lacinka(BELARUSIAN.howTo.name), description: lacinka(BELARUSIAN.howTo.description), tools: BELARUSIAN.howTo.tools.map(lacinka) },
    preface: (url) => lacinka(BELARUSIAN.preface(url)),
    from: "be",
  },
  {
    lang: "pl",
    dir: "pl/",
    code: "PL",
    name: "Polski",
    word: "Język",
    og: "pl_PL",
    howTo: {
      name: "Jak automatycznie zmontować wielokamerowy podcast w Adobe Premiere Pro",
      description: "Montaż wielokamerowego podcastu lub wywiadu według tego, kto mówi, za pomocą darmowego panelu Multitrack Switcher dla Adobe Premiere Pro.",
      tools: ["Adobe Premiere Pro 27.0 lub nowszy", "Multitrack Switcher"],
    },
    preface: (url) => `Pełny tekst strony ${url} w formacie Markdown, wygenerowany z samej strony.`,
  },
];

export const localeOf = (lang: string): Locale => LOCALES.find((locale) => locale.lang === lang) ?? LOCALES[0];

/** The address of a language's page. */
export const urlOf = (locale: Locale) => `${SITE}${locale.dir}`;

/* ------------------------------ a small HTML reader ------------------------------ */

export interface Element {
  tag: string;
  attrs: Record<string, string>;
  children: Array<Element | string>;
}

const VOID = new Set(["img", "br", "hr", "meta", "link", "input"]);

function decode(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

/** Reads well-formed markup such as the page's own; not a general HTML parser. */
export function parse(html: string): Element {
  const root: Element = { tag: "root", attrs: {}, children: [] };
  const stack: Element[] = [root];
  const token = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|[^>"])*)>|([^<]+)/g;
  for (const m of html.matchAll(token)) {
    const top = stack[stack.length - 1];
    if (m[4] !== undefined) {
      top.children.push(m[4]);
      continue;
    }
    if (!m[2]) continue;
    const tag = m[2].toLowerCase();
    if (m[1]) {
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const a of m[3].matchAll(/([a-zA-Z:-]+)(?:="([^"]*)")?/g)) attrs[a[1]] = decode(a[2] ?? "");
    const node: Element = { tag, attrs, children: [] };
    top.children.push(node);
    if (!VOID.has(tag)) stack.push(node);
  }
  return root;
}

const isElement = (node: Element | string): node is Element => typeof node !== "string";
const classes = (node: Element) => (node.attrs.class ?? "").split(/\s+/).filter(Boolean);
const hasClass = (node: Element, name: string) => classes(node).includes(name);

function* walk(node: Element): Generator<Element> {
  for (const child of node.children) {
    if (!isElement(child)) continue;
    yield child;
    yield* walk(child);
  }
}

function find(node: Element, test: (candidate: Element) => boolean): Element[] {
  return [...walk(node)].filter(test);
}

const child = (node: Element, tag: string) => node.children.find((c): c is Element => isElement(c) && c.tag === tag);

/** The words of an element, without any markup. */
export function text(node: Element | string): string {
  const raw = (n: Element | string): string => (isElement(n) ? n.children.map(raw).join("") : decode(n));
  return raw(node).replace(/\s+/g, " ").trim();
}

/* ------------------------------- structured data ------------------------------- */

export function faqOf(page: Element): Array<{ question: string; answer: string }> {
  return find(page, (n) => n.tag === "details").map((item) => ({
    question: text(child(item, "summary") ?? ""),
    answer: item.children.filter((c): c is Element => isElement(c) && c.tag === "p").map(text).join(" "),
  }));
}

export function stepsOf(page: Element): Array<{ name: string; text: string }> {
  const list = find(page, (n) => n.tag === "ol" && hasClass(n, "steps"))[0];
  if (!list) return [];
  return list.children.filter((c): c is Element => isElement(c) && c.tag === "li").map((item) => ({ name: text(child(item, "h3") ?? ""), text: text(child(item, "p") ?? "") }));
}

function structuredData(page: Element, locale: Locale): Record<string, unknown> {
  return {
    "ld-faq": {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqOf(page).map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
    },
    "ld-howto": {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: locale.howTo.name,
      description: locale.howTo.description,
      tool: locale.howTo.tools.map((name) => ({ "@type": "HowToTool", name })),
      step: stepsOf(page).map((step, i) => ({ "@type": "HowToStep", position: i + 1, name: step.name, text: step.text, url: `${urlOf(locale)}#how` })),
    },
  };
}

/* ---------------------------------- Markdown ---------------------------------- */

/** The address of the page being turned into Markdown; its relative links are resolved against it. */
let pageUrl = SITE;

function absolute(href: string): string {
  return /^[a-z]+:/i.test(href) ? href : new URL(href, pageUrl).href;
}

function inline(node: Element | string): string {
  if (!isElement(node)) return decode(node).replace(/\s+/g, " ");
  const inner = node.children.map(inline).join("");
  switch (node.tag) {
    case "a": {
      const href = node.attrs.href ?? "";
      return href.startsWith("#") ? inner : `[${inner.trim()}](${absolute(href)})`;
    }
    case "b":
    case "strong":
      return `**${inner.trim()}**`;
    case "code":
    case "kbd":
      return `\`${inner.trim()}\``;
    case "br":
      return " ";
    case "img":
      return "";
    default:
      return inner;
  }
}

const line = (node: Element | string) => inline(node).replace(/\s+/g, " ").trim();
/** "Heading" and "Sentence." read as one item: "**Heading.** Sentence." */
const titled = (title: string, body: string) => `**${title}${/[.?!]$/.test(title) ? "" : "."}** ${body}`;

function table(node: Element, out: string[]): void {
  const caption = child(node, "caption");
  if (caption) out.push(`**${line(caption)}**`);
  const rows = find(node, (n) => n.tag === "tr").map((row) => row.children.filter((c): c is Element => isElement(c) && (c.tag === "td" || c.tag === "th")).map((cell) => line(cell).replace(/\|/g, "\\|")));
  if (rows.length === 0) return;
  const hasHead = child(node, "thead") !== undefined;
  const head = hasHead ? rows[0] : rows[0].map(() => "");
  const body = hasHead ? rows.slice(1) : rows;
  const row = (cells: string[]) => `| ${cells.join(" | ")} |`;
  out.push([row(head), row(head.map(() => "---")), ...body.map(row)].join("\n"));
}

/** Things that are decoration or navigation, not content. */
const SKIPPED = ["editors", "cta", "eyebrow", "lane", "dot", "n", "closing"];

function block(node: Element | string, out: string[]): void {
  if (!isElement(node)) return;
  if (SKIPPED.some((name) => hasClass(node, name))) return;
  const heading = /^h([1-6])$/.exec(node.tag);
  if (heading) {
    out.push(`${"#".repeat(Number(heading[1]))} ${line(node)}`);
  } else if (node.tag === "p") {
    out.push(line(node));
  } else if (node.tag === "ul" || node.tag === "ol") {
    const items = node.children.filter((c): c is Element => isElement(c) && c.tag === "li");
    out.push(
      items
        .map((item, i) => {
          const title = child(item, "h3");
          const body = title ? titled(line(title), line(child(item, "p") ?? "")) : line(item);
          return `${node.tag === "ol" ? `${i + 1}.` : "-"} ${body}`;
        })
        .join("\n"),
    );
  } else if (node.tag === "table") {
    table(node, out);
  } else if (node.tag === "details") {
    out.push(`### ${line(child(node, "summary") ?? "")}`);
    for (const c of node.children) if (isElement(c) && c.tag === "p") out.push(line(c));
  } else if (node.tag === "figure") {
    const caption = child(node, "figcaption");
    if (caption) out.push(`*${line(caption)}*`);
  } else if (hasClass(node, "card")) {
    out.push(`- ${titled(line(child(node, "h3") ?? ""), line(child(node, "p") ?? ""))}`);
  } else if (hasClass(node, "number")) {
    out.push(`- **${text(child(node, "strong") ?? "")}** ${line(child(node, "span") ?? "")}`);
  } else {
    for (const c of node.children) block(c, out);
  }
}

/** The page as one Markdown document. */
export function markdown(page: Element, locale: Locale = LOCALES[0]): string {
  pageUrl = urlOf(locale);
  const out: string[] = [];
  for (const part of ["main", "footer"]) {
    const node = find(page, (n) => n.tag === part)[0];
    if (node) block(node, out);
  }
  const isItem = (text: string) => /^(-|\d+\.) /.test(text) && !text.includes("\n");
  let result = `> ${locale.preface(pageUrl)}\n`;
  out.forEach((piece, i) => {
    // Cards and numbers come one by one; keep them together as one list.
    result += i > 0 && isItem(piece) && isItem(out[i - 1]) ? `\n${piece}` : `\n\n${piece}`;
  });
  return `${result.replace(/\n{3,}/g, "\n\n").trim()}\n`;
}

/* ------------------------- what every page has in common ------------------------- */

/** The way from one language's folder to another's, as a link inside the page. */
function linkTo(from: Locale, to: Locale): string {
  if (from === to) return "./";
  return `${from.dir ? "../" : ""}${to.dir}` || "./";
}

/** Puts `content` between the comments <!-- name --> and <!-- /name --> of the page. */
function between(html: string, name: string, content: string, where: string): string {
  const slot = new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(<!-- /${name} -->)`);
  if (!slot.test(html)) throw new Error(`${where} has no <!-- ${name} --> … <!-- /${name} -->.`);
  return html.replace(slot, (_, open: string, close: string) => `${open}${content}${close}`);
}

/** For search engines: every language of the page, itself included, and the one to fall back on. */
function alternates(locale: Locale): string {
  const links = LOCALES.map((other) => `<link rel="alternate" hreflang="${other.lang}" href="${urlOf(other)}">`);
  links.push(`<link rel="alternate" hreflang="x-default" href="${urlOf(LOCALES[0])}">`);
  const others = [...new Set(LOCALES.map((other) => other.og))].filter((og) => og !== locale.og);
  const og = [`<meta property="og:locale" content="${locale.og}">`, ...others.map((other) => `<meta property="og:locale:alternate" content="${other}">`)];
  return `\n${[...links, ...og].join("\n")}\n`;
}

const GLOBE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/></svg>';

/** The language switcher of the top bar: a globe with the code of this language, and the list under it. */
function switcher(locale: Locale): string {
  const items = LOCALES.map((other) => {
    const current = other === locale ? ' aria-current="true"' : "";
    return `          <li><a href="${linkTo(locale, other)}" lang="${other.lang}" hreflang="${other.lang}"${current}><span class="lang-code" aria-hidden="true">${other.code}</span>${other.name}</a></li>`;
  });
  return `
      <div class="lang">
        <button class="lang-btn" type="button" aria-expanded="false" aria-controls="lang-list">${GLOBE}<span class="sr-only">${locale.word}: ${locale.name},</span> <span class="lang-code">${locale.code}</span></button>
        <ul id="lang-list" class="lang-list" aria-label="${locale.word}">
${items.join("\n")}
        </ul>
      </div>
      `;
}

/** The same choice once more in the footer, as plain links: it needs no script and no pointer. */
function languageLinks(locale: Locale): string {
  return LOCALES.filter((other) => other !== locale)
    .map((other) => `<a href="${linkTo(locale, other)}" lang="${other.lang}" hreflang="${other.lang}">${other.name}</a>`)
    .join(" · ");
}

/* --------------------------- the visitor's own language --------------------------- */

/** Where the website keeps the language a visitor chose by hand. docs/site.js writes it, the main page reads it. */
export const LANGUAGE_KEY = "mts.site.language";

/**
 * The script in the <head> of the main page. It sends the visitor on to the
 * page in their language: the one they chose on this site before, or else the
 * first of the browser's languages that the page is written in. A language
 * with two alphabets opens in the plain one (be, Cyrillic) unless the browser
 * names the other (be-Latn).
 *
 * Only the main page does this. A page in a given language is an address of
 * its own: whoever opens it gets that language, a search engine included.
 */
export function autoLanguage(): string {
  const pages = JSON.stringify(Object.fromEntries(LOCALES.map((locale) => [locale.lang, locale.dir])));
  // No "<" in the script: the small HTML reader above would take it for a tag.
  return `(function () {
  var pages = ${pages};
  function match(tag) {
    var parts = String(tag).toLowerCase().split("-");
    var plain = "";
    var exact = "";
    Object.keys(pages).forEach(function (code) {
      var own = code.toLowerCase().split("-");
      if (own[0] !== parts[0]) return;
      if (own.length === 1) plain = plain || code;
      else if (parts.indexOf(own[1], 1) !== -1) exact = exact || code;
    });
    return exact || plain;
  }
  var lang = "";
  try {
    lang = localStorage.getItem(${JSON.stringify(LANGUAGE_KEY)}) || "";
  } catch (error) {}
  if (!Object.prototype.hasOwnProperty.call(pages, lang)) {
    lang = "";
    var wanted = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    for (var i = 0; i !== wanted.length && !lang; i++) lang = match(wanted[i]);
  }
  if (lang && pages[lang]) location.replace(pages[lang] + location.search + location.hash);
})();`;
}

/* ------------------------------ the Latin alphabet ------------------------------ */

/**
 * A Cyrillic document in łacinka. `swaps` are the pieces that are not to be
 * converted letter by letter: each is replaced by its second half as it is.
 */
function latin(text: string, swaps: Array<[from: string, to: string]>): string {
  // Private-use characters stand in for the pieces while the rest is converted.
  const mark = (index: number) => `\ue000${index}\ue001`;
  let marked = text;
  swaps.forEach(([from], i) => (marked = marked.split(from).join(mark(i))));
  let made = lacinka(marked);
  swaps.forEach(([, to], i) => (made = made.split(mark(i)).join(to)));
  return made;
}

/** What stays as it is in any alphabet: the label of the panel's language field. */
const PANEL_LANGUAGE_FIELD = "Language · Мова · Język";

/** The Belarusian page in łacinka. The parts every page shares are put in afterwards, by sync(). */
export function latinPage(html: string, locale: Locale): string {
  const source = localeOf(locale.from ?? "");
  const made = latin(html, [
    [PANEL_LANGUAGE_FIELD, PANEL_LANGUAGE_FIELD],
    [`<html lang="${source.lang}">`, `<html lang="${locale.lang}">`],
    [`"inLanguage": "${source.lang}"`, `"inLanguage": "${locale.lang}"`],
    [urlOf(source), urlOf(locale)],
    [`${RESOLVE_SITE}${source.dir}`, `${RESOLVE_SITE}${locale.dir}`],
    // The pictures with words in them, and the README, exist in this alphabet too.
    [".be.png", ".be-latn.png"],
    [".be.gif", ".be-latn.gif"],
    ["README.be.md", "README.be-latn.md"],
  ]);
  const note = `<!-- Made from ../${source.dir}index.html by extension/scripts/site-sync.ts. Edit that page, then run "npm run site:sync". -->`;
  return made.replace(/^(<!DOCTYPE html>\n)/i, `$1${note}\n`);
}

/** The id GitHub gives a heading: lower case, punctuation dropped, spaces turned into hyphens. */
export const slug = (heading: string) =>
  heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N} _-]/gu, "")
    .replace(/ /g, "-");

export const README_LATIN_NOTE = '<!-- Made from README.be.md by extension/scripts/site-sync.ts. Edit that file, then run "npm run site:sync" in extension/. -->';

/** README.be.md in łacinka. */
export function latinReadme(readme: string): string {
  const made = latin(readme, [
    ["/blob/main/README.be.md", "/blob/main/README.be-latn.md"],
    // The line that offers the other languages: this one is now the current one.
    ['<a href="README.md">English</a> · <b>Беларуская</b> · <a href="README.be-latn.md">Łacinka</a>', '<a href="README.md">English</a> · <a href="README.be.md">Беларуская</a> · <b>Łacinka</b>'],
    [PANEL_LANGUAGE_FIELD, PANEL_LANGUAGE_FIELD],
    // The entry to choose in that field.
    ["**Беларуская** ў полі", "**Łacinka** ŭ poli"],
    [urlOf(localeOf("be")), urlOf(localeOf("be-Latn"))],
    [".be.png", ".be-latn.png"],
    [".be.gif", ".be-latn.gif"],
  ]);
  // A link to a section was converted letter by letter; the heading it means may have come out differently
  // (a preposition softens before a space, not before a hyphen), so point it at the id the heading really has.
  let fixed = made;
  for (const line of readme.split("\n")) {
    if (!/^#{1,6} /.test(line)) continue;
    const heading = line.replace(/^#+ /, "");
    const guessed = lacinka(slug(heading));
    const real = slug(lacinka(heading));
    if (guessed !== real) fixed = fixed.split(`(#${guessed})`).join(`(#${real})`);
  }
  return `${README_LATIN_NOTE}\n${fixed}`;
}

/* ----------------------------------- the sitemap ----------------------------------- */

/** The day the page says it was last updated: the last date of its footer. */
function updatedOn(html: string): string {
  const footer = /<footer>[\s\S]*<\/footer>/.exec(html)?.[0] ?? "";
  const date = [...footer.matchAll(/<time datetime="(\d{4}-\d{2}-\d{2})">/g)].pop()?.[1];
  if (!date) throw new Error("Missing update date in the page footer");
  return date;
}

/** Every address of the website: the page in each language, each naming all the others. */
function sitemap(): string {
  const alternates = [...LOCALES.map((other) => `    <xhtml:link rel="alternate" hreflang="${other.lang}" href="${urlOf(other)}"/>`), `    <xhtml:link rel="alternate" hreflang="x-default" href="${urlOf(LOCALES[0])}"/>`].join("\n");
  const entries = LOCALES.map((locale) => `  <url>\n    <loc>${urlOf(locale)}</loc>\n    <lastmod>${updatedOn(audit(locale).wanted.html)}</lastmod>\n${alternates}\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join("\n")}\n</urlset>\n`;
}

/* ----------------------------------- syncing ----------------------------------- */

export interface SiteFiles {
  html: string;
  llms: string;
  llmsFull: string;
}

/** What the files should contain, given the page's own text and the plugin version. */
export function sync(files: SiteFiles, version: string, locale: Locale = LOCALES[0]): SiteFiles {
  // The version, wherever the page marks it.
  let html = files.html.replace(/(<span data-version>)[^<]*(<\/span>)/g, `$1${version}$2`).replace(/("softwareVersion": ")[^"]*(")/, `$1${version}$2`);

  // What every page shares.
  const where = `docs/${locale.dir}index.html`;
  html = between(html, "alternates", alternates(locale), where);
  html = between(html, "languages", switcher(locale), where);
  html = between(html, "language-links", languageLinks(locale), where);
  if (locale === LOCALES[0]) html = between(html, "auto-language", `\n<script>\n${autoLanguage()}\n</script>\n`, where);

  const data = structuredData(parse(html), locale);
  for (const [id, value] of Object.entries(data)) {
    const json = JSON.stringify(value, null, 2).replace(/<\//g, "<\\/");
    const slot = new RegExp(`(<script type="application/ld\\+json" id="${id}">)[\\s\\S]*?(</script>)`);
    if (!slot.test(html)) throw new Error(`docs/${locale.dir}index.html has no <script type="application/ld+json" id="${id}">.`);
    html = html.replace(slot, (_, open: string, close: string) => `${open}\n${json}\n${close}`);
  }

  return {
    html,
    llms: files.llms.replace(/version \d+\.\d+\.\d+/, `version ${version}`),
    llmsFull: markdown(parse(html), locale),
  };
}

const docs = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "docs");

/** Where a language's files are. Only the main page has an llms.txt; the translations share it. */
function pathsOf(locale: Locale): Partial<Record<keyof SiteFiles, string>> {
  const own = { html: join(docs, locale.dir, "index.html"), llmsFull: join(docs, locale.dir, "llms-full.txt") };
  return locale.dir === "" ? { ...own, llms: join(docs, "llms.txt") } : own;
}

export function readSite(locale: Locale = LOCALES[0]): { files: SiteFiles; version: string } {
  const read = (path: string | undefined) => {
    if (!path) return "";
    try {
      return readFileSync(path, "utf8");
    } catch {
      return "";
    }
  };
  const paths = pathsOf(locale);
  const { version } = JSON.parse(readFileSync(join(docs, "..", "extension", "package.json"), "utf8")) as { version: string };
  return { files: { html: read(paths.html), llms: read(paths.llms), llmsFull: read(paths.llmsFull) }, version };
}

/** What is on disk for a language, and what should be there. */
export function audit(locale: Locale): { paths: Partial<Record<keyof SiteFiles, string>>; files: SiteFiles; wanted: SiteFiles } {
  const { files, version } = readSite(locale);
  // A page made from another language's page starts from that page as it should be, not from its own file.
  const source = locale.from ? { ...files, html: latinPage(audit(localeOf(locale.from)).wanted.html, locale) } : files;
  return { paths: pathsOf(locale), files, wanted: sync(source, version, locale) };
}

/** The same for the README in łacinka. */
export function auditReadme(): { path: string; text: string; wanted: string } {
  const root = join(docs, "..");
  const path = join(root, "README.be-latn.md");
  let onDisk = "";
  try {
    onDisk = readFileSync(path, "utf8");
  } catch {
    // Not made yet.
  }
  return { path, text: onDisk, wanted: latinReadme(readFileSync(join(root, "README.be.md"), "utf8")) };
}

/** The same for the sitemap. */
export function auditSitemap(): { path: string; text: string; wanted: string } {
  const path = join(docs, "sitemap.xml");
  let onDisk = "";
  try {
    onDisk = readFileSync(path, "utf8");
  } catch {
    // Not made yet.
  }
  return { path, text: onDisk, wanted: sitemap() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const stale: string[] = [];
  const put = (path: string, wanted: string, current: string) => {
    if (wanted === current) return;
    stale.push(path);
    if (!check) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, wanted);
    }
  };
  for (const locale of LOCALES) {
    const { paths, files, wanted } = audit(locale);
    for (const key of Object.keys(paths) as Array<keyof SiteFiles>) put(paths[key]!, wanted[key], files[key]);
  }
  const map = auditSitemap();
  put(map.path, map.wanted, map.text);
  const readme = auditReadme();
  put(readme.path, readme.wanted, readme.text);
  if (check) {
    if (stale.length > 0) {
      console.error(`Out of date: ${stale.join(", ")}\nRun "npm run site:sync" in extension/.`);
      process.exit(1);
    }
    console.log("The website's structured data and llms files are up to date.");
  } else {
    console.log(stale.length > 0 ? `Updated ${stale.join(", ")}` : "Nothing to update.");
  }
}
