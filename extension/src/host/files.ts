/** File access inside Premiere. */

import type { ByteSource } from "../core/wav.ts";
import { msg } from "../i18n/index.ts";
import { fs, uxp } from "./env.ts";

export async function fileSize(path: string): Promise<number | null> {
  try {
    return (await fs.lstat(path)).size;
  } catch {
    return null;
  }
}

export async function removeFile(path: string): Promise<void> {
  try {
    await fs.unlink(path);
  } catch {
    // Already gone, or still locked by the exporter; the temp folder is cleaned by UXP.
  }
}

export async function readBytes(path: string): Promise<Uint8Array> {
  return new Uint8Array((await fs.readFile(path)) as ArrayBuffer);
}

export async function writeBytes(path: string, bytes: Uint8Array): Promise<void> {
  const exact = bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength ? bytes.buffer : bytes.slice().buffer;
  await fs.writeFile(path, exact as ArrayBuffer);
}

/** Opens a file for reading piece by piece. Close it when done. */
export async function openSource(path: string): Promise<ByteSource & { close(): Promise<void> }> {
  const size = await fileSize(path);
  if (size === null) throw new Error(msg.cannotRead(path));
  const fd = await fs.open(path, "r");
  return {
    size,
    async read(position, length) {
      const buffer = new ArrayBuffer(Math.max(0, Math.min(length, size - position)));
      let total = 0;
      while (total < buffer.byteLength) {
        const { bytesRead } = await fs.read(fd, buffer, total, buffer.byteLength - total, position + total);
        if (!bytesRead) break;
        total += bytesRead;
      }
      return new Uint8Array(buffer, 0, total);
    },
    async close() {
      try {
        await fs.close(fd);
      } catch {
        // Nothing useful to do about a failed close.
      }
    },
  };
}

export async function tempFolder(): Promise<string> {
  return (await uxp.storage.localFileSystem.getTemporaryFolder()).nativePath;
}

export async function dataFolder(): Promise<string> {
  return (await uxp.storage.localFileSystem.getDataFolder()).nativePath;
}

export async function pluginFolder(): Promise<string> {
  return (await uxp.storage.localFileSystem.getPluginFolder()).nativePath;
}
