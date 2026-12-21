/**
 * Decides whether a newer build of the panel has been published.
 *
 * Releases live on GitHub. A release counts as an update when its tag is a
 * higher version than the running panel and it carries the installable
 * plugin package (a `.ccx` file) as an asset.
 */

import { msg } from "../i18n/index.ts";

export interface ReleaseAsset {
  name: string;
  browser_download_url: string;
  size?: number;
}

export interface Release {
  tag_name: string;
  name?: string | null;
  body?: string | null;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: ReleaseAsset[];
}

export interface UpdateInfo {
  version: string;
  notes: string;
  downloadUrl: string;
  assetName: string;
  pageUrl: string;
  sizeBytes: number;
}

/** "v2.1.0", "2.1" and "2" are versions; anything else is not. */
export function parseVersion(text: string): [number, number, number] | null {
  const match = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(text.trim());
  if (!match) return null;
  return [Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0)];
}

export function compareVersions(a: string, b: string): number {
  const left = parseVersion(a);
  const right = parseVersion(b);
  if (!left || !right) throw new Error(msg.notAVersion(left ? b : a));
  for (let i = 0; i < 3; i++) {
    if (left[i] !== right[i]) return left[i] < right[i] ? -1 : 1;
  }
  return 0;
}

export function findUpdate(releases: Release[], currentVersion: string, options: { includePrereleases?: boolean } = {}): UpdateInfo | null {
  let best: UpdateInfo | null = null;
  for (const release of releases) {
    if (release.draft || (release.prerelease && !options.includePrereleases)) continue;
    const version = parseVersion(release.tag_name);
    if (!version) continue;
    const text = version.join(".");
    if (compareVersions(text, currentVersion) <= 0) continue;
    const asset = (release.assets ?? []).find((a) => a.name.toLowerCase().endsWith(".ccx"));
    if (!asset) continue;
    if (best && compareVersions(text, best.version) <= 0) continue;
    best = {
      version: text,
      notes: (release.body ?? "").trim(),
      downloadUrl: asset.browser_download_url,
      assetName: asset.name,
      pageUrl: release.html_url ?? "",
      sizeBytes: asset.size ?? 0,
    };
  }
  return best;
}
