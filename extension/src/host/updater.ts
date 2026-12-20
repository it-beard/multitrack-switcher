/**
 * Self update.
 *
 * A UXP plugin cannot overwrite its own files, but it can fetch the new
 * package and hand it to Creative Cloud, which installs it over the old one.
 * The user confirms the installation in Creative Cloud and restarts Premiere.
 */

import { UPDATE_REPOSITORY } from "../config.ts";
import { findUpdate, type Release, type UpdateInfo } from "../core/update.ts";
import { errorText, joinPath, uxp } from "./env.ts";
import { dataFolder, writeBytes } from "./files.ts";

export function currentVersion(): string {
  return String(uxp.versions.plugin);
}

export async function checkForUpdate(): Promise<UpdateInfo | null> {
  const response = await fetch(`https://api.github.com/repos/${UPDATE_REPOSITORY}/releases?per_page=20`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!response.ok) throw new Error(`GitHub answered with status ${response.status}.`);
  return findUpdate((await response.json()) as Release[], currentVersion());
}

/**
 * Downloads the package and opens it with Creative Cloud. Returns a sentence
 * that tells the user what happens next.
 */
export async function installUpdate(update: UpdateInfo, status: (text: string) => void): Promise<string> {
  status(`Downloading version ${update.version}…`);
  const response = await fetch(update.downloadUrl);
  if (!response.ok) throw new Error(`The download failed with status ${response.status}.`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  // A .ccx is a zip archive; refuse anything else (an error page, a truncated file).
  if (bytes.length < 1000 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error("The downloaded file is not a plugin package.");

  // Not the temp folder: it disappears when the plugin is unloaded for the update.
  const path = joinPath(await dataFolder(), update.assetName);
  await writeBytes(path, bytes);

  status("Opening the installer…");
  try {
    const problem = await uxp.shell.openPath(path, "Install the new version of Multitrack Switcher");
    if (problem) throw new Error(problem);
    return "Creative Cloud is installing the update. Confirm it there, then restart Premiere Pro.";
  } catch (error) {
    // Opening files can be refused by the user or by policy: fall back to the browser.
    if (update.pageUrl) {
      await uxp.shell.openExternal(update.pageUrl, "Open the download page of Multitrack Switcher");
      return `Could not start the installer (${errorText(error)}). The download page was opened instead; the package is also saved at ${path}.`;
    }
    throw error;
  }
}
