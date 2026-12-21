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

The version is also written in two places that people read: the "At a glance" table of the main README, by hand, and the website, with `npm run site:sync`. Both carry the release date too, and both exist in English and in Belarusian (see [Translations](#translations)). The tests fail until the version matches, so `npm run release` will not publish with an old one.

## Website

[it-beard.github.io/multitrack-switcher](https://it-beard.github.io/multitrack-switcher/) is served by GitHub Pages from the `../docs/` folder of `main`. Pushing to `main` publishes it.

| File | What it is | How it changes |
| --- | --- | --- |
| `docs/index.html` | The page. All of its text is in the markup, so it reads the same with scripts off | By hand |
| `docs/be/index.html` | The same page in Belarusian | By hand, together with the English one |
| `docs/site.css`, `docs/site.js` | The look of the page and its small script, shared by every language | By hand |
| `FAQPage` and `HowTo` data inside each `index.html` | The questions and the five steps again, as Schema.org JSON-LD for search engines | `npm run site:sync` |
| `docs/llms-full.txt`, `docs/be/llms-full.txt` | The whole page as Markdown, for language models, once per language | `npm run site:sync` |
| `docs/llms.txt` | A short summary with links, in the [llms.txt](https://llmstxt.org/) format | By hand; `site:sync` only sets the version |
| `docs/sitemap.xml` | The address of each language's page and the day it last changed | By hand |
| `docs/google3d1a670e8adfb24a.html` | Proof of ownership for Google Search Console | Never: Google checks it again from time to time, and removing it loses the verification |

```sh
npm run site:sync             # after any change to a page (docs/index.html, docs/be/index.html), and after a version bump
npm run site:sync -- --check  # says whether anything is out of date, changes nothing
```

`site:sync` (`scripts/site-sync.ts`) reads each visible page and writes the derived forms from it, so the three cannot say different things. It also puts the version from `package.json` wherever a page shows one. `test/site.test.ts` fails when any of this is out of date, when a link inside a page leads nowhere, or when a file a page uses is missing.

Still by hand, in both `index.html` files, `llms.txt` and `sitemap.xml`: the release date, the "last updated" date, and the speed figures, which are measurements and should be taken again from the panel's log when they are replaced. The comparison with AutoPod says which day its facts were read on; check its site again before changing that date. The main README repeats the comparison and part of the FAQ, so change them in both places.

### Telling search engines about a change

Bing, Yandex and the other engines behind [IndexNow](https://www.indexnow.org/) can be told that the page changed, so they read it again sooner. Google does not take part; it finds changes through `sitemap.xml`, which is submitted once in Google Search Console.

`docs/2d2c730e2f1b648d25f1de7affa39038.txt` is the IndexNow key. It is meant to be public: it proves that whoever sends the request can also put files on the site. After a change is live, send:

```sh
curl -sS -o /dev/null -w '%{http_code}\n' https://api.indexnow.org/indexnow \
  -H 'Content-Type: application/json; charset=utf-8' \
  -d '{"host":"it-beard.github.io","key":"2d2c730e2f1b648d25f1de7affa39038","keyLocation":"https://it-beard.github.io/multitrack-switcher/2d2c730e2f1b648d25f1de7affa39038.txt","urlList":["https://it-beard.github.io/multitrack-switcher/","https://it-beard.github.io/multitrack-switcher/be/"]}'
```

`200` or `202` means it was accepted. Send it only when the page really changed.

## Translations

The main README and the website exist in English and in Belarusian. English is the original; the Belarusian text is a translation of it and is changed in the same commit.

| English | Belarusian |
| --- | --- |
| `README.md` | `README.be.md` |
| `docs/index.html` | `docs/be/index.html` |
| `docs/images/hero.png`, `cut-diagram.png` | `docs/images/hero.be.png`, `cut-diagram.be.png` |
| `docs/images/panel-demo.gif`, `panel-settings.png` | `docs/images/panel-demo.be.gif`, `panel-settings.be.png` |
| `src/i18n/en.ts` (the panel) | `src/i18n/be.ts` |

- The Belarusian text follows the official orthography (the 2008 rules, "наркамаўка"), not the classical one.
- The panel speaks both languages too, so the Belarusian README and page name its buttons and settings as the Belarusian panel shows them. Premiere's own menus stay in English: Premiere has no Belarusian interface.
- Each page lists every language in `<link rel="alternate" hreflang>` and offers the other one in its top bar; each README links to the other at the top. A language is named by its own name there ("Беларуская", "English"), not shown as a flag.
- `test/site.test.ts` and `test/readme.test.ts` compare the translation with the English original and fail when the two no longer have the same sections, questions, table rows, pictures, prices or version numbers. They cannot tell whether the words still mean the same, so read the translated paragraph again when you change the English one.
- To add another language to the README and the website: copy `docs/be/` and `README.be.md`, translate them, add the language to `LOCALES` in `scripts/site-sync.ts`, to `EXPECTED` in `test/site.test.ts` and to `READMES` in `test/readme.test.ts`, list its page in `docs/sitemap.xml`, and add its `hreflang` link to every page.

### The languages of the panel

Every sentence the panel can show lives in `src/i18n/`: `en.ts` is the original, `be.ts` its translation, `index.ts` holds the language in use. Code never writes a sentence itself, it reads `msg.something` at the moment it shows the text.

- The panel opens in English, whatever the language of Premiere or of the computer. The field "Language · Мова" at the bottom of the panel switches it; the choice is kept in `localStorage` under `mts.language`, apart from the settings, so "Reset to defaults" leaves it alone.
- A sentence with a number or a name in it is a function, so each language orders the words and picks the plural its own way (Belarusian has three plural forms, see `plural()` in `be.ts`).
- The fixed words of `plugin/index.html` are English in the page itself; `src/ui/labels.ts` says which element carries which sentence, and they are rewritten only when another language is chosen. An element with words on it needs an `id` and a line in `labels.ts`: `test/i18n.test.ts` fails otherwise.
- Not translated on purpose: the names of the sequences and files the panel creates (`<name> - cut`, `<name> - multicam cut`), so that documentation and scripts find them in any language, and the self-test build.
- To add a language to the panel: copy `en.ts`, translate it, type it as `Messages` (the compiler then names every sentence that is still missing), list it in `LANGUAGES` in `index.ts` and add its `<option>` to the language field in `plugin/index.html`.

## Pictures in the main README and on the website

```sh
npm run readme:images    # needs Google Chrome and ffmpeg
```

This writes `../docs/images/hero.png`, `social-preview.png`, `cut-diagram.png`, `panel-settings.png` and `panel-demo.gif`, and the banner, the diagram and the panel pictures once more in Belarusian (`hero.be.png`, `cut-diagram.be.png`, `panel-settings.be.png`, `panel-demo.be.gif`; the words of the first two are in `scripts/readme/hero.html`, the panel is opened with `?lang=be`). The version shown in the panel comes from `package.json`. The panel pictures are the real panel: the bundle from `dist/`, run in headless Chrome against a stand-in for Premiere (`scripts/readme/host.ts`) that supplies a made-up twenty minute conversation. Only the widgets that UXP draws itself (buttons, dropdowns) are approximated with CSS, so run the script again after changing the panel.

`../docs/images/premiere-timeline.png` is a screenshot from Premiere and is not generated.

`social-preview.png` is the picture that link previews show. GitHub has no API for it: upload it by hand under **Settings > General > Social preview** of the repository whenever it changes.
