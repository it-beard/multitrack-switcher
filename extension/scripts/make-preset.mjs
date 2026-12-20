// Derives the export preset the panel uses to measure audio from Premiere's
// own "WAV 48 kHz 16-bit" preset: same exporter, but mono and 16 kHz, so an
// hour of sequence becomes ~115 MB instead of ~690 MB.
//
// Only needed when Premiere changes its preset format. Usage:
//   node scripts/make-preset.mjs ["/path/to/Waveform Audio 48kHz 16-bit.epr"]

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fallback =
  process.platform === "win32"
    ? "C:\\Program Files\\Adobe\\Adobe Premiere Pro 2027\\MediaIO\\systempresets\\3F3F3F3F_57415645\\Waveform Audio 48kHz 16-bit.epr"
    : "/Applications/Adobe Premiere Pro 2027/Adobe Premiere Pro 2027.app/Contents/MediaIO/systempresets/3F3F3F3F_57415645/Waveform Audio 48kHz 16-bit.epr";
const source = process.argv[2] ?? fallback;

let xml = readFileSync(source, "utf8");

function setParam(identifier, value) {
  const pattern = new RegExp(`(<ParamIdentifier>${identifier}</ParamIdentifier>[\\s\\S]*?<ParamValue>)[^<]*(</ParamValue>)`);
  if (!pattern.test(xml)) throw new Error(`Parameter ${identifier} not found in ${source}`);
  xml = xml.replace(pattern, `$1${value}$2`);
}
function setTag(tag, value) {
  const pattern = new RegExp(`<${tag}>[^<]*</${tag}>`);
  if (!pattern.test(xml)) throw new Error(`<${tag}> not found in ${source}`);
  xml = xml.replace(pattern, `<${tag}>${value}</${tag}>`);
}

setParam("ADBEAudioRatePerSecond", 16000);
setParam("ADBEAudioNumChannels", 1);
setTag("PresetID", "6d747377-6176-4d31-9a6b-316b6d6f6e6f");
setTag("PresetName", "Multitrack Switcher analysis (WAV 16 kHz mono)");
setTag("FolderDisplayPath", "Multitrack Switcher");

const target = join(root, "plugin", "assets", "analysis-wav.epr");
writeFileSync(target, xml);
console.log(`Wrote ${target} (${xml.length} bytes)`);
