/**
 * Keeps the machine-readable copies of the website in step with what a
 * visitor reads. The page itself, ../docs/index.html, is the only place
 * where the text is edited; from it this script derives
 *
 *   - the FAQPage and HowTo structured data inside the page,
 *   - ../docs/llms-full.txt, the whole page as Markdown for language models,
 *   - the version number on the page and in ../docs/llms.txt (from package.json).
 *
 * The same is done for every translation of the page (LOCALES below), which
 * lives in a folder of its own: ../docs/be/index.html and ../docs/be/llms-full.txt.
 *
 *   node scripts/site-sync.ts           rewrite the files
 *   node scripts/site-sync.ts --check   change nothing, fail if they are out of date
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const SITE = "https://it-beard.github.io/multitrack-switcher/";

/** One language of the website. */
export interface Locale {
  /** The language code, as in <html lang>. */
  lang: string;
  /** The page's folder inside docs, with a trailing slash; empty for the main page. */
  dir: string;
  /** The words of the HowTo data that are not on the page itself. */
  howTo: { name: string; description: string; tools: string[] };
  /** The first line of llms-full.txt. */
  preface: (url: string) => string;
}

export const LOCALES: Locale[] = [
  {
    lang: "en",
    dir: "",
    howTo: {
      name: "How to edit a multicam podcast automatically in Adobe Premiere Pro",
      description: "Cutting a multi-camera podcast or interview by who is speaking, with the free Multitrack Switcher panel for Adobe Premiere Pro.",
      tools: ["Adobe Premiere Pro 27.0 or newer", "Multitrack Switcher"],
    },
    preface: (url) => `The full text of ${url} as Markdown, generated from the page.`,
  },
  {
    lang: "be",
    dir: "be/",
    howTo: {
      name: "Як аўтаматычна змантаваць шматкамерны падкаст у Adobe Premiere Pro",
      description: "Мантаж шматкамернага падкаста або інтэрв'ю паводле таго, хто гаворыць, з дапамогай бясплатнай панэлі Multitrack Switcher для Adobe Premiere Pro.",
      tools: ["Adobe Premiere Pro 27.0 або навейшы", "Multitrack Switcher"],
    },
    preface: (url) => `Поўны тэкст старонкі ${url} у фармаце Markdown, згенераваны з самой старонкі.`,
  },
];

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
const SKIPPED = ["chips", "cta", "eyebrow", "lane", "dot", "n", "closing"];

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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const stale: string[] = [];
  for (const locale of LOCALES) {
    const paths = pathsOf(locale);
    const { files, version } = readSite(locale);
    const wanted = sync(files, version, locale);
    for (const key of Object.keys(paths) as Array<keyof SiteFiles>) {
      if (wanted[key] === files[key]) continue;
      stale.push(paths[key]!);
      if (!check) writeFileSync(paths[key]!, wanted[key]);
    }
  }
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
