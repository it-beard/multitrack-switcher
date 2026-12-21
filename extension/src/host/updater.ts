/**
 * Self update.
 *
 * A UXP plugin cannot overwrite its own files, but it can fetch the new
 * package and hand it to Creative Cloud, which installs it over the old one.
 * The user confirms the installation in Creative Cloud and restarts Premiere.
 */

import { UPDATE_REPOSITORY } from "../config.ts";
import { findUpdate, type Release, type UpdateInfo } from "../core/update.ts";
import { msg } from "../i18n/index.ts";
import { errorText, joinPath, uxp } from "./env.ts";
import { dataFolder, writeBytes } from "./files.ts";

export function currentVersion(): string {
  return String(uxp.versions.plugin);
}

export async function checkForUpdate(): Promise<UpdateInfo | null> {
  const response = await fetch(`https://api.github.com/repos/${UPDATE_REPOSITORY}/releases?per_page=20`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!response.ok) throw new Error(msg.gitHubStatus(response.status));
  return findUpdate((await response.json()) as Release[], currentVersion());
}

/**
 * Downloads the package and opens it with Creative Cloud. Returns a sentence
 * that tells the user what happens next.
 */
export async function installUpdate(update: UpdateInfo, status: (text: string) => void): Promise<string> {
  status(msg.downloading(update.version));
  const response = await fetch(update.downloadUrl);
  if (!response.ok) throw new Error(msg.downloadFailed(response.status));
  const bytes = new Uint8Array(await response.arrayBuffer());
  // A .ccx is a zip archive; refuse anything else (an error page, a truncated file).
  if (bytes.length < 1000 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error(msg.notAPackage);

  // Not the temp folder: it disappears when the plugin is unloaded for the update.
  const path = joinPath(await dataFolder(), update.assetName);
  await writeBytes(path, bytes);

  status(msg.openingInstaller);
  try {
    const problem = await uxp.shell.openPath(path, msg.installNewVersion);
    if (problem) throw new Error(problem);
    return msg.installing;
  } catch (error) {
    // Opening files can be refused by the user or by policy: fall back to the browser.
    if (update.pageUrl) {
      await uxp.shell.openExternal(update.pageUrl, msg.openDownloadPage);
      return msg.installerFailed(errorText(error), path);
    }
    throw error;
  }
}
