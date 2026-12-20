// Installs or removes the plugin with Adobe's own installer (the tool that
// Creative Cloud uses when you double-click a .ccx file).
//
//   node scripts/install.mjs            install release/multitrack-switcher-<version>.ccx
//   node scripts/install.mjs --file x.ccx   install another package
//   node scripts/install.mjs --remove   remove the plugin
//   node scripts/install.mjs --list     show what is installed
//
// Premiere Pro picks up the change the next time it starts.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "plugin", "manifest.json"), "utf8"));
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const agents = {
  darwin: "/Library/Application Support/Adobe/Adobe Desktop Common/RemoteComponents/UPI/UnifiedPluginInstallerAgent/UnifiedPluginInstallerAgent.app/Contents/MacOS/UnifiedPluginInstallerAgent",
  win32: "C:\\Program Files\\Common Files\\Adobe\\Adobe Desktop Common\\RemoteComponents\\UPI\\UnifiedPluginInstallerAgent\\UnifiedPluginInstallerAgent.exe",
};
const agent = agents[process.platform];
if (!agent || !existsSync(agent)) {
  console.error("Adobe's plugin installer was not found. Install the Creative Cloud desktop app, or double-click the .ccx file instead.");
  process.exit(1);
}

// On Windows the agent wants a slash before each option, elsewhere two dashes.
const option = (name) => (process.platform === "win32" ? `/${name}` : `--${name}`);
const run = (args) => spawnSync(agent, args, { stdio: "inherit" }).status ?? 1;

if (process.argv.includes("--list")) {
  process.exit(run([option("list"), "all"]));
}
if (process.argv.includes("--remove")) {
  process.exit(run([option("remove"), manifest.name]));
}

const fileAt = process.argv.indexOf("--file");
const pack = fileAt >= 0 ? process.argv[fileAt + 1] : join(root, "release", `multitrack-switcher-${version}.ccx`);
if (!existsSync(pack)) {
  console.error(`${pack} does not exist. Run "npm run package" first.`);
  process.exit(1);
}
const status = run([option("install"), pack]);
if (status === 0) console.log("\nInstalled. Restart Premiere Pro, then open Window > UXP Plugins > Multitrack Switcher.");
process.exit(status);
