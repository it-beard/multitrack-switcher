/**
 * Every sentence the panel can show, in Belarusian written in the Latin
 * alphabet (łacinka).
 *
 * Nothing is translated here: the sentences are the Cyrillic ones of be.ts,
 * turned into łacinka by rule (lacinka.ts). So a change in be.ts needs no
 * second edit, and the two alphabets can never say different things. Only the
 * sentences where the letters alone would say the wrong thing are written out.
 */

import { be } from "./be.ts";
import type { Messages } from "./en.ts";
import { latinMessages } from "./lacinka.ts";

export const beLatn: Messages = latinMessages(be, {
  // «Мова: беларуская» letter for letter would not say which alphabet.
  languageChosen: "Mova: biełaruskaja łacinkaj",
});
