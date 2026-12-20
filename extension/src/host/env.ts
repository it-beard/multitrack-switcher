/**
 * The modules Premiere's UXP runtime provides, with just enough typing for
 * what this panel uses. Only files under `host/` and `ui/` may import this:
 * it cannot be loaded outside Premiere.
 */

import type { premierepro } from "@adobe/premierepro";

export interface UxpEntry {
  nativePath: string;
  name: string;
  isFile: boolean;
  isFolder: boolean;
}

export interface UxpFileSystem {
  getTemporaryFolder(): Promise<UxpEntry>;
  getDataFolder(): Promise<UxpEntry>;
  getPluginFolder(): Promise<UxpEntry>;
  getFileForOpening(options?: { types?: string[]; allowMultiple?: boolean }): Promise<UxpEntry | null>;
}

export interface UxpModule {
  storage: { localFileSystem: UxpFileSystem };
  shell: {
    openPath(path: string, reason?: string): Promise<string>;
    openExternal(url: string, reason?: string): Promise<string>;
  };
  versions: { plugin: string; uxp: string };
  host: { name: string; version: string; uiLocale: string };
}

/** UXP's Node flavoured file API. Paths without a scheme are native paths. */
export interface UxpFs {
  readFile(path: string, options?: { encoding?: string }): Promise<ArrayBuffer | string>;
  writeFile(path: string, data: string | ArrayBuffer | ArrayBufferView, options?: { encoding?: string }): Promise<number>;
  open(path: string, flag?: string): Promise<number>;
  close(fd: number): Promise<number>;
  read(fd: number, buffer: ArrayBuffer, offset: number, length: number, position: number): Promise<{ bytesRead: number }>;
  lstat(path: string): Promise<{ size: number; isFile(): boolean; isDirectory(): boolean }>;
  unlink(path: string): Promise<number>;
  rename(oldPath: string, newPath: string): Promise<number>;
}

declare const require: (id: string) => unknown;

export const ppro = require("premierepro") as premierepro;
export const uxp = require("uxp") as UxpModule;
export const fs = require("fs") as UxpFs;
export const platform: string = (require("os") as { platform(): string }).platform();

export const isWindows = platform.startsWith("win");
export const pathSeparator = isWindows ? "\\" : "/";

export function joinPath(...parts: string[]): string {
  return parts
    .map((part, i) => (i === 0 ? part.replace(/[\\/]+$/, "") : part.replace(/^[\\/]+|[\\/]+$/g, "")))
    .filter((part, i) => part.length > 0 || i === 0)
    .join(pathSeparator);
}

export function splitPath(path: string): { dir: string; base: string; stem: string; ext: string } {
  const at = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));
  const base = path.slice(at + 1);
  const dot = base.lastIndexOf(".");
  return {
    dir: at >= 0 ? path.slice(0, at) : "",
    base,
    stem: dot > 0 ? base.slice(0, dot) : base,
    ext: dot > 0 ? base.slice(dot) : "",
  };
}

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Human readable text for anything that was thrown. */
export function errorText(error: unknown): string {
  if (error instanceof Error) return error.message || error.name;
  return typeof error === "string" ? error : JSON.stringify(error);
}
