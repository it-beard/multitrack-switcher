/** What the user can tune, and how it maps onto the engine. */

import { DEFAULT_DETECTION, DEFAULT_DIRECTOR, type DetectionSettings, type DirectorSettings } from "../core/types.ts";

export type Pace = "calm" | "balanced" | "lively" | "custom";

export interface Settings {
  pace: Pace;
  minShotSec: number;
  minTalkSec: number;
  cutLeadMs: number;
  /** 0 means: never go to the wide shot for crosstalk. */
  overlapMinSec: number;
  maxShotSec: number;
  cutawaySec: number;
  cutawaySource: "off" | "mixed" | "listener" | "wide";
  sensitivityDb: number;
  bleedMarginDb: number;
  multicamOutput: "import" | "file";
  offScreen: "disable" | "delete";
  duplicate: boolean;
}

type PaceValues = Pick<Settings, "minShotSec" | "minTalkSec" | "maxShotSec" | "cutawaySec">;

export const PACES: Record<Exclude<Pace, "custom">, PaceValues> = {
  calm: { minShotSec: 3.5, minTalkSec: 1.8, maxShotSec: 50, cutawaySec: 4.5 },
  balanced: { minShotSec: 2, minTalkSec: 1, maxShotSec: 35, cutawaySec: 3.5 },
  lively: { minShotSec: 1.2, minTalkSec: 0.6, maxShotSec: 20, cutawaySec: 2.5 },
};

export const DEFAULT_SETTINGS: Settings = {
  pace: "balanced",
  ...PACES.balanced,
  cutLeadMs: DEFAULT_DIRECTOR.cutLeadSec * 1000,
  overlapMinSec: DEFAULT_DIRECTOR.overlapMinSec,
  cutawaySource: "mixed",
  sensitivityDb: 0,
  bleedMarginDb: DEFAULT_DETECTION.bleedMarginDb,
  multicamOutput: "import",
  offScreen: "disable",
  duplicate: true,
};

const LIMITS: Partial<Record<keyof Settings, [number, number]>> = {
  minShotSec: [0.5, 20],
  minTalkSec: [0.2, 10],
  cutLeadMs: [0, 1000],
  overlapMinSec: [0, 20],
  maxShotSec: [5, 600],
  cutawaySec: [1, 40],
  sensitivityDb: [-20, 20],
  bleedMarginDb: [0, 20],
};

const CHOICES: Partial<Record<keyof Settings, readonly string[]>> = {
  pace: ["calm", "balanced", "lively", "custom"],
  cutawaySource: ["off", "mixed", "listener", "wide"],
  multicamOutput: ["import", "file"],
  offScreen: ["disable", "delete"],
};

/** Accepts anything (old versions, hand edited storage) and returns valid settings. */
export function sanitizeSettings(raw: unknown): Settings {
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS) as Array<keyof Settings>) {
    const value = input[key];
    const limits = LIMITS[key];
    const choices = CHOICES[key];
    if (limits) {
      const number = typeof value === "string" ? Number(value.replace(",", ".")) : value;
      if (typeof number === "number" && Number.isFinite(number)) out[key] = Math.min(limits[1], Math.max(limits[0], number));
    } else if (choices) {
      if (typeof value === "string" && choices.includes(value)) out[key] = value;
    } else if (typeof value === "boolean") {
      out[key] = value;
    }
  }
  return out as unknown as Settings;
}

/** Applies a pace preset; "custom" keeps the numbers as they are. */
export function withPace(settings: Settings, pace: Pace): Settings {
  return pace === "custom" ? { ...settings, pace } : { ...settings, ...PACES[pace], pace };
}

/** The pace whose numbers match, or "custom". */
export function matchingPace(settings: Settings): Pace {
  for (const pace of Object.keys(PACES) as Array<keyof typeof PACES>) {
    const values = PACES[pace];
    if ((Object.keys(values) as Array<keyof PaceValues>).every((key) => Math.abs(values[key] - settings[key]) < 1e-9)) return pace;
  }
  return "custom";
}

export function toDetection(settings: Settings): DetectionSettings {
  return { ...DEFAULT_DETECTION, sensitivityDb: settings.sensitivityDb, bleedMarginDb: settings.bleedMarginDb };
}

export function toDirector(settings: Settings): DirectorSettings {
  return {
    ...DEFAULT_DIRECTOR,
    minShotSec: settings.minShotSec,
    minTalkSec: settings.minTalkSec,
    cutLeadSec: settings.cutLeadMs / 1000,
    overlapToWide: settings.overlapMinSec > 0,
    overlapMinSec: settings.overlapMinSec,
    maxShotSec: settings.cutawaySource === "off" ? 0 : settings.maxShotSec,
    cutawaySec: settings.cutawaySec,
    cutawaySource: settings.cutawaySource === "off" ? "mixed" : settings.cutawaySource,
  };
}
