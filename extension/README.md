# Multitrack Switcher: developer notes

This folder holds the Premiere Pro panel. What the panel does and how to use it is described in the [main README](../README.md); this page is for building, testing and releasing it.

The panel is a UXP plugin written in TypeScript. Node 24 runs the TypeScript directly, esbuild bundles it.

## Build and install

```sh
npm install
npm run package          # builds release/multitrack-switcher-<version>.ccx
npm run plugin:install   # installs it with Adobe's plugin installer
npm run plugin:remove    # uninstalls it again
```

A running Premiere loads the plugin when it is installed for the first time, and after `plugin:remove` followed by `plugin:install`. Installing the same version over itself does not reload it.

`npm run watch` rebuilds `dist/` on every change, for loading with the UXP Developer Tool.

## Layout

| Path | Contents |
| --- | --- |
| `src/core/` | Pure logic with no Premiere dependency: WAV reading, speech detection, the director, frame planning, the project-file rewrite, version comparison. |
| `src/host/` | Everything that talks to Premiere and the UXP runtime: sequences, audio export, applying a plan, updates. |
| `src/ui/` | The panel. |
| `src/dev/selftest.ts` | A self-test that runs inside Premiere (see below). |
| `plugin/` | Manifest, markup, styles, icons and the audio export preset. |
| `scripts/` | Build, package, install, release, README pictures. |
| `test/` | Unit tests, plus an end-to-end test that runs the bundled panel against a stand-in for Premiere. |

## Tests

```sh
npm test            # all tests
npm run typecheck
npm run selftest    # see below
```

`npm run selftest` checks the plugin in the Premiere Pro that is running on your machine. It generates three short test videos with ffmpeg, installs a self-test build, and that build creates a throwaway project, runs the real audio export, speech detection, markers and multicam cut, exports a frame from every shot, and closes the project again. It refuses to start while any project is open. Afterwards the normal build is installed again.

The panel keeps a log of its last session and a note about its environment in the plugin's data folder (macOS: `~/Library/Application Support/Adobe/UXP/PluginsStorage/PPRO/<version>/External/com.itbeard.multitrackswitcher/PluginData/`; Premiere Pro Beta uses `PPROBETA`). **Copy** in the panel's log section puts the same log on the clipboard.

### What has been verified

- The test suite, including the end-to-end run against the stand-in for Premiere.
- The project-file rewrite on real project files of up to 67 MB (project format versions 41, 45 and 46; 46 is what Premiere Pro 27.0 writes): well-formed result, no duplicate object ids, no dangling references.
- In Premiere Pro 27.0.1: installing and removing the package, loading the panel, reading the project state, file access, the update check, and rendering and measuring the microphones of a 2 h 25 min sequence with the bundled export preset.
- In Premiere Pro (Beta) 27.2.0: the same, and cutting the camera tracks of that sequence: 960 razor cuts and 481 switched clips in under a second.
- Not yet run in a real Premiere session: importing the cut multi-camera sequence (`importSequences`). `npm run selftest` covers exactly this.
- Windows: the code handles Windows paths, but nobody has run it there yet.

## How the cut is applied

Premiere has no scripting call for switching the angle of a multi-camera clip, so for that layout the panel edits a copy of the project file, just as the v1 app did, and imports the result. Project objects are located through an index of the file rather than by text search, clip effects are copied to every piece, and anything the panel does not understand is left byte for byte as Premiere wrote it.

Camera tracks are cut with the razor API (`createRazorTrackAction`, Premiere Pro 27.1 and newer) in one transaction, and switched off or deleted in a second one: one undo step each.

## Releasing

The panel looks at the [releases of the repository](https://github.com/it-beard/multitrack-switcher/releases) for a higher version that carries a `.ccx` file. To publish one:

```sh
npm version 2.1.0 --no-git-tag-version      # also becomes the plugin's version
git commit -am "Multitrack Switcher 2.1.0" && git push
npm run release -- --notes "What changed"   # tests, builds, creates the GitHub release with the .ccx
```

`npm run release -- --dry-run` shows what would be published. The repository that is checked for updates is set in `src/config.ts`.

## Website

[it-beard.github.io/multitrack-switcher](https://it-beard.github.io/multitrack-switcher/) is the single file `../docs/index.html`, served by GitHub Pages from the `docs/` folder of `main`. There is no build step: edit the file and push. It repeats the comparison table and the FAQ of the main README, so change them in both places, and keep the version in its `SoftwareApplication` data in step with releases.

## Pictures in the main README and on the website

```sh
npm run readme:images    # needs Google Chrome and ffmpeg
```

This writes `../docs/images/hero.png`, `social-preview.png`, `cut-diagram.png`, `panel-settings.png` and `panel-demo.gif`. The panel pictures are the real panel: the bundle from `dist/`, run in headless Chrome against a stand-in for Premiere (`scripts/readme/host.ts`) that supplies a made-up twenty minute conversation. Only the widgets that UXP draws itself (buttons, dropdowns) are approximated with CSS, so run the script again after changing the panel.

`../docs/images/premiere-timeline.png` is a screenshot from Premiere and is not generated.

`social-preview.png` is the picture that link previews show. GitHub has no API for it: upload it by hand under **Settings > General > Social preview** of the repository whenever it changes.
