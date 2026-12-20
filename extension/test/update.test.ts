import assert from "node:assert/strict";
import { test } from "node:test";

import { compareVersions, findUpdate, parseVersion, type Release } from "../src/core/update.ts";

const release = (tag: string, extra: Partial<Release> = {}): Release => ({
  tag_name: tag,
  body: `Notes for ${tag}\n`,
  html_url: `https://github.com/owner/repo/releases/tag/${tag}`,
  assets: [{ name: `multitrack-switcher-${tag}.ccx`, browser_download_url: `https://github.com/owner/repo/releases/download/${tag}/plugin.ccx`, size: 1234 }],
  ...extra,
});

test("reads version tags with and without a prefix", () => {
  assert.deepEqual(parseVersion("v2.1.3"), [2, 1, 3]);
  assert.deepEqual(parseVersion("1.2"), [1, 2, 0]);
  assert.deepEqual(parseVersion(" v1 "), [1, 0, 0]);
  assert.equal(parseVersion("latest"), null);
  assert.equal(parseVersion("2.0.0-beta.1"), null);
});

test("compares versions by number, not by text", () => {
  assert.equal(compareVersions("2.10.0", "2.9.9"), 1);
  assert.equal(compareVersions("v2.0", "2.0.0"), 0);
  assert.equal(compareVersions("1.2", "2.0.0"), -1);
  assert.throws(() => compareVersions("abc", "1.0.0"), /Not a version: abc/);
});

test("offers the highest newer release that carries a plugin package", () => {
  const releases = [
    release("v1.2", { assets: [] }),
    release("v2.0.0"),
    release("v2.1.0"),
    release("v2.3.0", { assets: [{ name: "Source code.zip", browser_download_url: "https://example.com/src.zip" }] }),
    release("v2.2.0"),
    release("v3.0.0", { draft: true }),
    release("v2.5.0", { prerelease: true }),
    release("nightly"),
  ];
  const update = findUpdate(releases, "2.0.0");
  assert.ok(update);
  assert.equal(update.version, "2.2.0");
  assert.equal(update.notes, "Notes for v2.2.0");
  assert.equal(update.assetName, "multitrack-switcher-v2.2.0.ccx");
  assert.equal(update.downloadUrl, "https://github.com/owner/repo/releases/download/v2.2.0/plugin.ccx");
  assert.equal(update.sizeBytes, 1234);

  assert.equal(findUpdate(releases, "2.0.0", { includePrereleases: true })?.version, "2.5.0");
});

test("stays quiet when there is nothing newer", () => {
  assert.equal(findUpdate([release("v1"), release("v1.1"), release("v2.0.0")], "2.0.0"), null);
  assert.equal(findUpdate([], "2.0.0"), null);
  // The old releases of this repository have no plugin package at all.
  assert.equal(findUpdate([release("v9.0.0", { assets: undefined })], "2.0.0"), null);
});
