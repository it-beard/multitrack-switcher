<h1 align="center">Multitrack Switcher<br><sub>Free, open-source AutoPod alternative for Adobe Premiere Pro</sub></h1>

<p align="center">
  <img src="docs/images/premiere.svg" alt="Current editor — Premiere Pro">
  <a href="https://github.com/it-beard/multitrack-switcher-davinci"><img src="docs/images/resolve.svg" alt="Multitrack Switcher · DaVinci Resolve ↗"></a>
</p>

<p align="center"><b>English</b> · <a href="README.be.md">Беларуская</a> · <a href="README.be-latn.md">Łacinka</a> · <a href="README.pl.md">Polski</a></p>

<p align="center">
  <b>Automatic multicam editing for podcasts and interviews.</b><br>
  It listens to every microphone and cuts to whoever is talking. No subscription, no licence key, and every decision is yours to tune.
</p>

<p align="center">
  <a href="https://github.com/it-beard/multitrack-switcher/releases/latest"><img src="https://img.shields.io/github/v/release/it-beard/multitrack-switcher?label=download&color=2ea44f" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/it-beard/multitrack-switcher" alt="Apache-2.0 license"></a>
  <img src="https://img.shields.io/badge/Premiere%20Pro-27.0%2B-9999ff" alt="Premiere Pro 27.0 or newer">
  <img src="https://img.shields.io/badge/price-free-brightgreen" alt="Free">
  <a href="https://github.com/it-beard/multitrack-switcher/stargazers"><img src="https://img.shields.io/github/stars/it-beard/multitrack-switcher?style=flat&color=e3b341" alt="GitHub stars"></a>
</p>

<p align="center">
  <img src="docs/images/hero.png" width="880" alt="Multitrack Switcher: a free, open-source Premiere Pro plugin that listens to every microphone and cuts a multicam podcast to whoever is talking">
</p>

Multitrack Switcher is a free, open-source plugin for Adobe Premiere Pro that automatically edits multi-camera podcasts and interviews. It measures each speaker's microphone, works out who is talking when, and cuts the cameras to match: the speaker's camera while they talk, the wide shot when people talk over each other, and a short cutaway when one person talks for more than 35 seconds.

Multitrack Switcher runs as a panel inside Premiere Pro 27.0 or newer, on your own computer. It does the same core job as the paid plugin [AutoPod](https://www.autopod.fm/), the multi-camera edit, but it costs nothing, publishes its source code under the Apache-2.0 license, and needs no account or licence key.

**[Download the latest version](https://github.com/it-beard/multitrack-switcher/releases/latest)** · [Website](https://it-beard.github.io/multitrack-switcher/) · [Install](#how-do-i-install-multitrack-switcher) · [Quick start](#quick-start-how-do-i-cut-an-episode) · [Settings](#what-can-you-adjust-in-multitrack-switcher) · [Compared with AutoPod](#how-does-multitrack-switcher-compare-with-autopod) · [Speed](#how-fast-is-multitrack-switcher) · [FAQ](#frequently-asked-questions)

| At a glance | |
| --- | --- |
| Price | Free ($0) |
| License | [Apache-2.0](LICENSE), open source |
| Current version | 2.2.1, released 21 December 2026 |
| Works with | Adobe Premiere Pro 27.0 (2027) or newer |
| Platforms | macOS (tested), Windows (not yet tested) |
| Kind of plugin | [UXP](https://developer.adobe.com/premiere-pro/uxp/) panel, under **Window > UXP Plugins** |
| Speed | 90 s to analyse a 2 h 25 min episode, about 1 s to cut it ([measured](#how-fast-is-multitrack-switcher)) |
| Controls | 3 pace presets and 9 settings, with a preview of the cut |
| Languages | English, Belarusian (Cyrillic or Latin script) and Polish, switched inside the panel |
| Internet | Only to check for updates; your audio stays on your computer |

## Why use Multitrack Switcher?

<img src="docs/images/panel-demo.gif" align="right" width="350" alt="The Multitrack Switcher panel in action: choosing microphones and cameras, analysing the audio, and trying the Balanced, Lively and Calm styles on the planned cut">

Multitrack Switcher takes over the slowest part of a multi-camera edit, switching angles by hand, and leaves the decisions to you.

- **Free.** No subscription, no trial that runs out, no licence key, no account. Install it on every computer you edit on.
- **Open source.** Apache-2.0. You can read how it decides, change it, and build your own version.
- **Fast.** A 2 h 25 min two-camera episode takes 90 seconds to analyse and about a second to cut. [How that was measured](#how-fast-is-multitrack-switcher).
- **Tunable.** A pace preset for a quick start, and nine settings behind it: shortest shot, cutaways, crosstalk, speech sensitivity, microphone bleed and more.
- **You see the cut before it is made.** The panel draws the planned cut as a timeline with numbers. Change the style and the plan updates at once, without rendering the audio again.
- **Your edit stays safe.** The cut goes into a new sequence, and the one you had stays as it was.
- **Predictable.** The same audio and settings always give the same cut. Nothing is random.
- **Private.** Everything runs on your computer. Your audio never leaves it; the only thing the panel asks the internet is whether GitHub has a newer version.
- **Updates from inside the panel.** When a new version is out, a banner offers to install it.

<sub>The animation shows the real panel with a made-up conversation, rendered outside Premiere. Buttons and dropdowns look slightly different in the app.</sub>

<br clear="right">

## How does Multitrack Switcher work?

You open a synced sequence, tell the panel which microphone belongs to which camera, and press two buttons. Multitrack Switcher does the rest in five steps.

1. **Open your sequence.** The panel reads its camera and microphone tracks.
2. **Say who is where.** Tick the audio tracks that are microphones, and tell the panel which speaker each camera shows, or that it is the wide shot. It guesses `V1`/`A1`, `V2`/`A2` and so on, so often there is nothing to change.
3. **Press Analyze.** Premiere renders each microphone on its own, the panel measures it and draws the plan: one lane per camera, one per speaker, with the number of cuts and the average shot length.
4. **Pick a style.** Calm, Balanced or Lively, with or without cutaways. The plan redraws immediately, so you can compare before anything is cut.
5. **Press Cut it.** A new sequence appears, cut shot by shot.

Not sure yet? **Markers only** drops a marker on every planned cut instead, so you can check the plan on the real timeline. One undo removes them.

<p align="center">
  <img src="docs/images/premiere-timeline.png" width="880" alt="Premiere Pro timeline of a podcast episode after Multitrack Switcher cut it: two camera tracks razored at every change of speaker, the camera that is off screen disabled">
</p>
<p align="center"><sub>A real 2 h 25 min episode in Premiere Pro right after <b>Cut it</b>: both camera tracks are razored at every change of shot, and the camera that is off screen is disabled.</sub></p>

## What is Multitrack Switcher for?

Multitrack Switcher is made for recordings in which every speaker has a microphone track of their own:

- **Video podcasts** with a camera on each host and guest, with or without a wide shot.
- **Interviews** and conversations shot on two or three cameras.
- **Round tables and panel discussions** with several speakers, each on a microphone of their own.
- **Remote recordings** where every participant arrives as a separate video and audio track.
- **Long episodes.** Two and a half hours are analysed in a minute and a half.

You choose the pace, check the plan before anything is cut, and can still change any single cut afterwards, as in any other sequence.

## How do I install Multitrack Switcher?

Download the `.ccx` file, double-click it, and open the panel from the **Window** menu of Premiere Pro. You need Adobe Premiere Pro 27.0 (2027) or newer and the Creative Cloud desktop app.

1. Download `multitrack-switcher-<version>.ccx` from the [latest release](https://github.com/it-beard/multitrack-switcher/releases/latest).
2. Double-click the file. Creative Cloud asks for confirmation and installs it.
3. In Premiere Pro, open a project and choose **Window > UXP Plugins > Multitrack Switcher**. If the entry is missing, restart Premiere.

The panel docks like any other Premiere panel: drag it by its tab.

Multitrack Switcher is developed and tested on macOS. It is written to run on Windows as well, but has not been tested there yet.

## Quick start: how do I cut an episode?

Sync the cameras and microphones in a sequence, tell the panel who is where, press **Analyze** and then **Cut it**.

### 1. Prepare the timeline

Sync your cameras and microphones as you would for editing by hand. Each speaker needs a microphone on an audio track of their own, because that is how the panel tells who is talking. Any frame rate works.

The panel can cut two kinds of timeline. Choose between them under **Cut** at the top of the panel.

| Your timeline | Choose under **Cut** | Premiere Pro | What you get |
| --- | --- | --- | --- |
| The cameras are stacked on the video tracks of the sequence (`V1`, `V2`, ...), as clips or as nested sequences | The camera tracks of this sequence | 27.1 or newer | A copy of the sequence, named `<your sequence> - cut`, razored at every cut, with the cameras that are off screen disabled or deleted |
| The sequence holds a multi-camera clip | A multi-camera clip | 27.0 or newer | A new sequence, named `<your sequence> - multicam cut`, in which the multi-camera clip changes angle at every cut |

Cutting camera tracks uses the razor command that Premiere Pro gained in version 27.1. In an older Premiere the panel says so and offers markers for that layout; Premiere Pro (Beta) already has the command.

For a multi-camera clip, the multi-camera source sequence holds one camera per video track and one microphone per audio track. A plain nested sequence works too once you right-click it and choose **Multi-Camera > Enable**. The clip may start anywhere in the sequence and may be trimmed, but it must not have a speed change.

### 2. Cut

1. Open the sequence and press **Refresh** in the panel.
2. Under **Microphones**, tick the audio tracks that carry one person's microphone. Under **Cameras**, say who is in each picture: a speaker, the wide shot, or not a camera at all.
3. Press **Analyze**. For a moment the other audio tracks are muted while each microphone is rendered; the mute buttons are put back afterwards.
4. Adjust **Style** until the plan looks right.
5. Press **Cut it**, or **Markers only**.

Good to know:

- **Use WAV...** next to a microphone measures a WAV file you rendered yourself instead of the track. It must start where the sequence with the cameras starts.
- For a multi-camera clip, the new sequence is brought in from a copy of the project file, so Premiere also adds a copy of the multi-camera source sequence next to it. With **Result > Separate project file**, or if the import fails, the cut is saved as `<project> - multicam cut.prproj` next to your project.
- The panel speaks English, Belarusian (in Cyrillic or in Latin script, łacinka) and Polish. It opens in English; to switch, choose a language in the **Language · Мова · Język** field at the bottom of the panel. The choice is remembered.
- Cutting camera tracks is the mode used on real episodes so far. Cutting a multi-camera clip is covered by automated tests on real project files but has seen less use in real sessions. If something goes wrong there, please [open an issue](https://github.com/it-beard/multitrack-switcher/issues).

## What can you adjust in Multitrack Switcher?

Multitrack Switcher has three pace presets, Calm, Balanced and Lively, nine settings behind them, and three options for how the result is delivered. Changing a style setting redraws the plan at once, without rendering the audio again.

<p align="center">
  <img src="docs/images/panel-settings.png" width="430" alt="The fine tuning controls of Multitrack Switcher: shortest shot, ignored remarks, cut lead, wide shot on crosstalk, cutaway timing and length, speech sensitivity and microphone bleed rejection">
</p>

Settings are remembered between sessions. **Reset to defaults** brings back the values below.

| Setting | Default | What it does |
| --- | --- | --- |
| Pace | Balanced | Calm, Balanced or Lively. Sets the four timing values in the table below it in one go. |
| Cutaways | Other speaker and wide shot | What to show when one person talks for a long time: the other speaker (the one who is listening), the wide shot, both in turn, or nothing. |
| Shortest shot | 2 s | No shot is shorter than this. |
| Ignore remarks shorter than | 1 s | A "yeah" or a laugh does not earn a cut. |
| Cut ahead of the first word | 150 ms | Cuts land slightly before the speaker starts, as an editor would place them. |
| Wide shot when people talk over each other for | 1.5 s | Crosstalk longer than this goes to the wide shot. `0` switches that off. |
| Cutaway when a shot is longer than | 35 s | How long one shot may last before a cutaway. |
| Cutaway length | 3.5 s | How long the cutaway stays before returning to the speaker. |
| Speech sensitivity | 0 dB (automatic) | Raise it if quiet speech is missed, lower it if noise is taken for speech. |
| Microphone bleed rejection | 6 dB | How much louder a voice must be on its own microphone than on the others to count as that person speaking. |
| Result (multi-camera clip) | New sequence in this project | Or a separate project file. |
| Unused angles (camera tracks) | Disable | Or delete the clips that are off screen. |
| Work on a copy of the sequence (camera tracks) | On | Leaves your sequence as it was. |

What the pace presets set:

| Pace | Shortest shot | Ignore remarks shorter than | Cutaway after | Cutaway length |
| --- | --- | --- | --- | --- |
| Calm | 3.5 s | 1.8 s | 50 s | 4.5 s |
| Balanced | 2 s | 1 s | 35 s | 3.5 s |
| Lively | 1.2 s | 0.6 s | 20 s | 2.5 s |

## How does Multitrack Switcher compare with AutoPod?

Multitrack Switcher is free and open source; [AutoPod](https://www.autopod.fm/), a well-known paid plugin for automatic multicam podcast editing, costs $29 per month. Both edit multi-camera podcasts automatically inside Premiere Pro. AutoPod also covers older Premiere Pro versions, DaVinci Resolve, social clips and jump cuts; Multitrack Switcher does the multi-camera edit only.

| | Multitrack Switcher | AutoPod |
| --- | --- | --- |
| Price | Free | $29 per month, or $313.20 per year; 30-day trial on the monthly plan |
| Cost over a year | $0 | $348 on the monthly plan, $313.20 on the yearly plan |
| Source code | Open, Apache-2.0 | Closed |
| Licence | None: no key, no account, any number of computers | A licence key, one computer per licence |
| Controls for the cut | Pace preset, cutaway source, shortest shot, ignored remarks, cut lead, crosstalk to wide shot, cutaway timing and length, speech sensitivity, microphone bleed rejection | Its site lists the editing method, the frequency of wide shots and saved presets |
| How the cut is applied | New multicam sequence; or razor and disable or delete; or markers only | Standard cutting, multicam, or enable/disable |
| Speed | 2 h 25 min episode: 90 s to analyse, about 1 s to cut ([measured](#how-fast-is-multitrack-switcher)) | No published figures |
| Camera set-ups | Any number of cameras and microphones; each camera is one speaker's shot or a wide shot | Up to 10 cameras and 10 microphones; solo, two-, three- and four-shots and wide shots |
| Premiere Pro versions | 27.0 (2027) and newer | 2023 and newer |
| Other editors | [DaVinci Resolve](https://github.com/it-beard/multitrack-switcher-davinci) | DaVinci Resolve |
| Other tools | None: it does the multicam edit and nothing else | Social Clip Creator, Jump Cut Editor |
| Kind of plugin | UXP panel (**Window > UXP Plugins**) | Extension panel (**Window > Extensions**) |

Choose Multitrack Switcher if you want the multicam edit without a subscription, want to see and tune how the cut is decided, or want to be able to change the tool itself. AutoPod is the better fit if you are on an older Premiere Pro, if you need its social-clip and jump-cut tools, or if your cameras frame two or three people at once and you want a camera role for that.

<sub>Sources: the AutoPod column is taken from AutoPod's <a href="https://www.autopod.fm/pricing">pricing page</a>, <a href="https://www.autopod.fm/">home page</a> and <a href="https://autopod.lemonsqueezy.com/">store</a> as they were on 21 December 2026; $348 is twelve monthly payments of $29. If something there has changed, please open an issue. Multitrack Switcher is an independent project and is not affiliated with AutoPod.</sub>

## How fast is Multitrack Switcher?

Multitrack Switcher analysed a 2 hour 25 minute two-camera podcast episode in 90 seconds and applied the cut in about 1 second.

| Step | Time |
| --- | --- |
| Premiere renders the two microphones | 43 s each |
| The panel measures each microphone | 2 s each |
| Planning the 480 changes of camera | Instant |
| **From pressing Analyze to a finished plan** | **90 s** |
| Trying another pace or cutaway style | Instant; no audio is rendered again |
| **Cut it**: 960 razor cuts on two camera tracks, 481 clips switched | **About 1 s** |

How this was measured: on 21 December 2026, with Multitrack Switcher 2.0.0 in Premiere Pro 27.2 (beta) on an M3 Max MacBook Pro. The episode is a real one, not a demo: 2 h 25 min, 25 fps, two cameras, two microphones. The times are taken from the panel's own log.

Almost all of the waiting is Premiere rendering audio. That is why the panel asks for a small 16 kHz mono file per microphone and nothing else. AutoPod publishes no timings to set against this. The author of this project has used both and finds Multitrack Switcher faster; both are free to try, so you can time them on your own footage.

## How does Multitrack Switcher decide which camera to show?

Multitrack Switcher decides by measuring loudness on each microphone and applying fixed editing rules. No AI model is involved and nothing is random: the same audio and settings always give the same cut. The numbers below are the defaults of the Balanced preset, and each of them can be changed.

- **10 ms steps.** Loudness is measured every 10 milliseconds, with rumble below 110 Hz filtered out.
- **A threshold per microphone.** Each microphone gets its own threshold from its own noise floor and speech level, so it does not matter if one microphone is set louder than another.
- **6 dB bleed rejection.** A voice counts as someone's speech only where it is at least 6 dB louder on their own microphone than on the others. A voice that is merely picked up by the neighbour's microphone is not counted as speech there.
- **1 second pauses and remarks.** Pauses shorter than 1 second are bridged into one turn, and remarks shorter than 1 second do not earn a cut.
- **2 second shortest shot.** No shot is shorter than 2 seconds; shots that would be shorter are merged.
- **1.5 seconds of crosstalk.** One speaker gets their camera. When people talk over each other for longer than 1.5 seconds, the wide shot is shown. Silence keeps the current shot.
- **35 second takes.** A shot longer than 35 seconds gets a 3.5 second cutaway that starts at the end of a phrase.
- **150 ms ahead, on a frame.** Every cut is placed 150 ms ahead of the first word and snapped to a frame of your sequence.

## Frequently asked questions

### Is there a free alternative to AutoPod?

Yes, for the multi-camera edit. Multitrack Switcher is a free, open-source plugin that cuts multicam podcasts automatically inside Adobe Premiere Pro 27.0 or newer.

### Is Multitrack Switcher really free? What is the catch?

Yes. Multitrack Switcher is licensed under Apache-2.0 and has no paid tier, no account and no licence key. The catch is its scope: it does the multicam edit only, and it needs Premiere Pro 27.0 or newer.

### What is the difference between Multitrack Switcher and AutoPod?

Multitrack Switcher is free, open source and does one thing, the automatic multi-camera edit, with nine adjustable settings and a preview of the cut. AutoPod is a paid plugin at $29 per month that also works in older Premiere Pro versions and in DaVinci Resolve, and adds a Social Clip Creator and a Jump Cut Editor. The [comparison table](#how-does-multitrack-switcher-compare-with-autopod) has the details.

### Can Multitrack Switcher replace AutoPod?

Multitrack Switcher replaces AutoPod's Multi-Camera Editor. It has no counterpart to AutoPod's Social Clip Creator or Jump Cut Editor.

### How much does AutoPod cost compared with Multitrack Switcher?

AutoPod costs $29 per month, which is $348 over a year, or $313.20 with yearly billing, according to its [pricing page](https://www.autopod.fm/pricing) on 21 December 2026. Multitrack Switcher costs nothing.

### How do I switch cameras automatically in Premiere Pro?

Install the Multitrack Switcher panel, open your synced multi-camera sequence, tick the microphone tracks, press **Analyze** and then **Cut it**. The panel cuts to the camera of whoever is speaking; the [quick start](#quick-start-how-do-i-cut-an-episode) has the details.

### How long does it take to edit a two-hour multicam podcast automatically?

About a minute and a half with Multitrack Switcher. A 2 hour 25 minute episode with two cameras and two microphones took 90 seconds to analyse and about 1 second to cut on an M3 Max MacBook Pro. [How that was measured](#how-fast-is-multitrack-switcher).

### Which versions of Premiere Pro does Multitrack Switcher work with?

Multitrack Switcher works with Premiere Pro 27.0 (2027) and newer. Cutting camera tracks directly needs Premiere Pro 27.1 or newer; cutting a multi-camera clip and placing markers work in 27.0. For older versions there is the [legacy desktop app](docs/legacy-desktop-app.md), which is far more limited.

### Does Multitrack Switcher work with DaVinci Resolve, Final Cut Pro or CapCut?

For [DaVinci Resolve](https://github.com/it-beard/multitrack-switcher-davinci), use the web app with the free edition or the plugin with Resolve Studio. Multitrack Switcher does not support Final Cut Pro or CapCut.

### Does Multitrack Switcher work on Windows?

Multitrack Switcher is written for macOS and Windows, but so far it has been tested on macOS only. If something does not work on Windows, please open an issue.

### How many cameras and speakers can Multitrack Switcher handle?

Multitrack Switcher has no fixed limit. Every microphone track can be a speaker and every video track can be a camera. Several cameras can show the same speaker, and a speaker does not need a camera of their own.

### Can a camera show two people?

In Multitrack Switcher a camera is either one speaker's shot or a wide shot of everyone. A two-shot of some of the speakers has no role of its own yet; mark it as the wide shot or as one speaker's camera.

### Do I need one microphone per person?

Yes. Multitrack Switcher decides by comparing the microphones, so people who share one microphone, or a single mixed track, cannot be told apart. Microphones that pick up each other's voices are fine; that is what the bleed rejection is for.

### Does Multitrack Switcher work with remote recordings?

Yes, as long as every participant is a separate video and audio track in your sequence. Multitrack Switcher needs one microphone track per person.

### Does Multitrack Switcher change my original sequence?

No. Multitrack Switcher makes the cut in a new sequence, unless you untick **Work on a copy of the sequence** when cutting camera tracks. Markers are added to the open sequence, and one undo removes them.

### Is my audio uploaded anywhere?

No. Premiere Pro renders each microphone to a temporary file on your disk, Multitrack Switcher measures it and deletes it. The only network request is the check for a new version on GitHub.

### Does Multitrack Switcher use AI or a cloud service?

No. Multitrack Switcher measures how loud each microphone is and applies editing rules, all on your own computer. That is why it is fast, works offline, and gives the same cut every time.

### Does Multitrack Switcher need to be online?

No. Without a connection Multitrack Switcher only skips the check for a new version.

## Troubleshooting

- **The panel is not in the menu.** Restart Premiere and look under **Window > UXP Plugins**. If it is still missing, install the `.ccx` again.
- **"No speech found on ..."** Check that the right audio tracks are ticked, or raise **Speech sensitivity** under **Fine tuning**.
- **It cuts to the wrong person.** Check under **Cameras** that each camera is assigned to the right microphone. If one microphone picks up a lot of the other voice, raise **Microphone bleed rejection**.
- **Too many cuts, or too few.** Try another **Pace**, or change **Shortest shot** and **Ignore remarks shorter than**.
- **"Cut it" is greyed out for camera tracks.** Your Premiere is older than 27.1. Use **Markers only**, or put the cameras into a multi-camera clip and cut that.
- **A nested sequence is not accepted as a multi-camera clip.** Right-click the clip in the timeline and choose **Multi-Camera > Enable**.
- **Anything else.** Press **Copy** in the panel's log section and paste the log into a [new issue](https://github.com/it-beard/multitrack-switcher/issues).

## How do I update or remove Multitrack Switcher?

Multitrack Switcher updates from inside its own panel, and is removed in the Creative Cloud desktop app.

The panel looks for a new version when it starts, at most every 12 hours, and when you press **Updates**. If there is one, a banner appears; **Install update** downloads the package and hands it to Creative Cloud. Restart Premiere afterwards.

To remove the panel, open the Creative Cloud desktop app, go to **Plugins > Manage plugins** and uninstall it there.

## For developers

The panel is written in TypeScript and lives in [`extension/`](extension/). Building, testing and releasing are described in [extension/README.md](extension/README.md). Bug reports and pull requests are welcome.

The first version of this project, a stand-alone .NET app that works on project files, is no longer on the main branch. It is kept at the [`v1.2` tag](https://github.com/it-beard/multitrack-switcher/tree/v1.2) and described in [docs/legacy-desktop-app.md](docs/legacy-desktop-app.md).

## Help others find it

If Multitrack Switcher saved you an evening of switching angles by hand, [give the repository a star](https://github.com/it-beard/multitrack-switcher/stargazers): that is how other editors come across it. Ideas and problems are welcome in the [issues](https://github.com/it-beard/multitrack-switcher/issues).

## License

[Apache-2.0](LICENSE).

Adobe and Premiere Pro are trademarks of Adobe Inc. AutoPod is a trademark of its owner. This project is not affiliated with, sponsored by or endorsed by either of them.
