/**
 * Getting each microphone's loudness out of Premiere.
 *
 * The plugin runtime cannot decode media, but Premiere can: every audio track
 * that carries a microphone is rendered on its own (all other tracks muted)
 * to a small WAV file, which is measured and deleted again. That way clip
 * offsets, gain, effects and any media format are handled by Premiere itself.
 */

import type { AudioTrack, Sequence } from "@adobe/premierepro";

import type { Envelope } from "../core/types.ts";
import { wavEnvelope } from "../core/wav.ts";
import { errorText, isWindows, joinPath, ppro, sleep, uxp } from "./env.ts";
import { fileSize, openSource, pluginFolder, removeFile, tempFolder } from "./files.ts";

export interface MeasureHooks {
  status(text: string): void;
  progress(fraction: number): void;
  cancelled(): boolean;
  /** Details for the log, such as an export preset that had to be skipped. */
  note?(text: string): void;
}

export class CancelledError extends Error {
  constructor() {
    super("Cancelled.");
  }
}

/** Export presets to try, best first. */
export async function exportPresets(): Promise<string[]> {
  const list = [joinPath(await pluginFolder(), "assets", "analysis-wav.epr")];
  // Premiere's own WAV preset as a fallback, should ours ever be rejected.
  const year = 2000 + Number.parseInt(String(uxp.host.version), 10);
  const preset = joinPath("MediaIO", "systempresets", "3F3F3F3F_57415645", "Waveform Audio 48kHz 16-bit.epr");
  for (const name of [`Adobe Premiere Pro ${year}`, "Adobe Premiere Pro (Beta)", "Adobe Premiere Pro"]) {
    list.push(isWindows ? joinPath("C:\\Program Files\\Adobe", name, preset) : joinPath("/Applications", name, `${name}.app`, "Contents", preset));
  }
  const usable: string[] = [];
  for (const path of list) if ((await fileSize(path)) !== null) usable.push(path);
  return usable;
}

/** Waits until a file exists and has stopped growing. */
async function waitForFile(path: string, hooks: MeasureHooks, appearTimeoutMs: number): Promise<boolean> {
  const started = Date.now();
  let last = -1;
  let stable = 0;
  for (;;) {
    if (hooks.cancelled()) throw new CancelledError();
    const size = await fileSize(path);
    if (size === null || size <= 44) {
      if (Date.now() - started > appearTimeoutMs) return false;
    } else if (size === last) {
      if (++stable >= 3) return true;
    } else {
      stable = 0;
      last = size;
    }
    await sleep(350);
  }
}

async function exportAudio(sequence: Sequence, output: string, hooks: MeasureHooks): Promise<void> {
  const encoder = ppro.EncoderManager.getManager();
  const failures: string[] = [];
  for (const preset of await exportPresets()) {
    await removeFile(output);
    try {
      const accepted = await encoder.exportSequence(sequence, ppro.Constants.ExportType.IMMEDIATELY, output, preset, true);
      // The call may return before the file is complete, so watch the file.
      if (await waitForFile(output, hooks, accepted ? 20000 : 3000)) return;
      failures.push(`${preset}: no file was written`);
    } catch (error) {
      if (error instanceof CancelledError) throw error;
      failures.push(`${preset}: ${errorText(error)}`);
    }
    hooks.note?.(`Export preset skipped. ${failures[failures.length - 1]}`);
  }
  throw new Error(`Premiere could not export the audio of "${sequence.name}".\n${failures.join("\n") || "No export preset was found."}`);
}

/**
 * Loudness envelope of one audio track of `sequence`, on the sequence's own
 * time axis (0 = start of the sequence).
 */
export async function measureAudioTrack(sequence: Sequence, trackIndex: number, label: string, hooks: MeasureHooks): Promise<Envelope> {
  const count = await sequence.getAudioTrackCount();
  const tracks: AudioTrack[] = [];
  for (let i = 0; i < count; i++) tracks.push(await sequence.getAudioTrack(i));
  const wasMuted: boolean[] = [];
  for (const track of tracks) wasMuted.push(await track.isMuted());

  const output = joinPath(await tempFolder(), `mts-${Date.now().toString(36)}-a${trackIndex + 1}.wav`);
  try {
    hooks.status(`Rendering ${label}…`);
    for (let i = 0; i < count; i++) await tracks[i].setMute(i !== trackIndex);
    await exportAudio(sequence, output, hooks);

    hooks.status(`Listening to ${label}…`);
    const source = await openSource(output);
    try {
      const { hopSec, db } = await wavEnvelope(source, { onProgress: hooks.progress, isCancelled: hooks.cancelled });
      return { hopSec, db };
    } finally {
      await source.close();
    }
  } finally {
    // Whatever happened, put the mute buttons back.
    for (let i = 0; i < count; i++) {
      try {
        await tracks[i].setMute(wasMuted[i]);
      } catch {
        // Keep restoring the others.
      }
    }
    await removeFile(output);
  }
}

/** Loudness envelope of a WAV file the user picked. */
export async function measureWavFile(path: string, hooks: MeasureHooks): Promise<Envelope> {
  const source = await openSource(path);
  try {
    const { hopSec, db } = await wavEnvelope(source, { onProgress: hooks.progress, isCancelled: hooks.cancelled });
    return { hopSec, db };
  } finally {
    await source.close();
  }
}
