/**
 * The language of the panel.
 *
 * `msg` holds every sentence in the language in use. It is a live binding:
 * code reads `msg.something` at the moment it shows the text, so a change of
 * language takes effect on the next sentence without anything being rebuilt.
 *
 * To add a language: copy en.ts, translate it, type it as `Messages` and list
 * it in LANGUAGES. The compiler names every sentence that is still missing.
 */

import { be } from "./be.ts";
import { en, type Messages } from "./en.ts";

export type { Messages };

/** Each language under its own name, in the order of the dropdown. */
export const LANGUAGES = [
  { code: "en", name: "English", messages: en },
  { code: "be", name: "Беларуская", messages: be },
] as const satisfies ReadonlyArray<{ code: string; name: string; messages: Messages }>;

export type Language = (typeof LANGUAGES)[number]["code"];

/** English, whatever the language of Premiere or of the computer is. */
export const DEFAULT_LANGUAGE: Language = "en";

let current: Language = DEFAULT_LANGUAGE;

export let msg: Messages = en;

export const language = (): Language => current;

/** Whatever was stored, as a language the panel has. */
export function sanitizeLanguage(raw: unknown): Language {
  return LANGUAGES.find((entry) => entry.code === raw)?.code ?? DEFAULT_LANGUAGE;
}

export function setLanguage(next: Language): void {
  const entry = LANGUAGES.find((candidate) => candidate.code === next) ?? LANGUAGES[0];
  current = entry.code;
  msg = entry.messages;
}
