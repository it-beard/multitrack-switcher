<h1 align="center">Multitrack Switcher<br><sub>Free, open-source AutoPod alternative for Adobe Premiere Pro</sub></h1>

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

Multitrack Switcher is a panel inside Adobe Premiere Pro that edits multi-camera podcasts and interviews for you. It listens to every speaker's microphone, works out who is talking when, and cuts the cameras to match: the speaker's camera while they talk, the wide shot when people talk over each other, and a short cutaway to the listener when a monologue runs long.

**[Download the latest version](https://github.com/it-beard/multitrack-switcher/releases/latest)** · [Website](https://it-beard.github.io/multitrack-switcher/) · [How it works](#how-it-works) · [What it is for](#what-it-is-for) · [Install](#install) · [Quick start](#quick-start) · [Settings](#settings) · [Compared with AutoPod](#multitrack-switcher-vs-autopod) · [FAQ](#faq)

## Why use it

<img src="docs/images/panel-demo.gif" align="right" width="350" alt="The Multitrack Switcher panel in action: choosing microphones and cameras, analysing the audio, and trying the Balanced, Lively and Calm styles on the planned cut">

- **Free.** No subscription, no trial that runs out, no licence key, no account. Install it on every computer you edit on.
- **Open source.** Apache-2.0. You can read how it decides, change it, and build your own version.
- **Fast.** A 2 h 25 min two-camera episode takes 90 seconds to analyse and about a second to cut. [How that was measured](#how-fast-is-it).
- **Tunable.** A pace preset for a quick start, and nine controls behind it: shortest shot, cutaways, crosstalk, speech sensitivity, microphone bleed and more.
- **You see the cut before it is made.** The panel draws the planned cut as a timeline with numbers. Change the style and the plan updates at once, without rendering the audio again.
- **Your edit stays safe.** The cut goes into a new sequence, and the one you had stays as it was.
- **Predictable.** The same audio and settings always give the same cut. Nothing is random.
- **Private.** Everything runs on your computer. Your audio never leaves it; the only thing the panel asks the internet is whether GitHub has a newer version.
- **Updates from inside the panel.** When a new version is out, a banner offers to install it.

<sub>The animation shows the real panel with a made-up conversation, rendered outside Premiere. Buttons and dropdowns look slightly different in the app.</sub>

<br clear="right">

## How it works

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

## What it is for

- **Video podcasts** with a camera on each host and guest, with or without a wide shot.
- **Interviews** and conversations shot on two or three cameras.
- **Round tables and panel discussions** with several speakers, each on a microphone of their own.
- **Remote recordings** where every participant arrives as a separate video and audio track.
- **Long episodes.** Two and a half hours are analysed in a minute and a half.

It takes over the slowest part of a multi-camera edit, switching angles by hand, and leaves the decisions to you. You choose the pace, check the plan before anything is cut, and can still change any single cut afterwards, as in any other sequence.

## Install

You need Adobe Premiere Pro 27.0 (2027) or newer and the Creative Cloud desktop app. It is developed and tested on macOS. It is written to run on Windows as well, but has not been tested there yet.

1. Download `multitrack-switcher-<version>.ccx` from the [latest release](https://github.com/it-beard/multitrack-switcher/releases/latest).
2. Double-click the file. Creative Cloud asks for confirmation and installs it.
3. In Premiere Pro, open a project and choose **Window > UXP Plugins > Multitrack Switcher**. If the entry is missing, restart Premiere.

The panel docks like any other Premiere panel: drag it by its tab.

## Quick start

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
- Cutting camera tracks is the mode used on real episodes so far. Cutting a multi-camera clip is covered by automated tests on real project files but has seen less use in real sessions. If something goes wrong there, please [open an issue](https://github.com/it-beard/multitrack-switcher/issues).

## Settings

<p align="center">
  <img src="docs/images/panel-settings.png" width="430" alt="The fine tuning controls of Multitrack Switcher: shortest shot, ignored remarks, cut lead, wide shot on crosstalk, cutaway timing and length, speech sensitivity and microphone bleed rejection">
</p>

Settings are remembered between sessions. **Reset to defaults** brings back the values below.

| Setting | Default | What it does |
| --- | --- | --- |
| Pace | Balanced | Calm, Balanced or Lively. Sets the four timing values in the table below it in one go. |
| Cutaways | Listener and wide shot | What to show when one person talks for a long time: the listener, the wide shot, both in turn, or nothing. |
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

## Multitrack Switcher vs AutoPod

[AutoPod](https://www.autopod.fm/) is a well-known paid plugin for automatic multicam podcast editing. Multitrack Switcher does the same core job, the multi-camera edit, as a free and open-source project. This is how they compare.

| | Multitrack Switcher | AutoPod |
| --- | --- | --- |
| Price | Free | $29 per month, or $313.20 per year; 30-day trial on the monthly plan |
| Source code | Open, Apache-2.0 | Closed |
| Licence | None: no key, no account, any number of computers | A licence key, one computer per licence |
| Controls for the cut | Pace preset, cutaway source, shortest shot, ignored remarks, cut lead, crosstalk to wide shot, cutaway timing and length, speech sensitivity, microphone bleed rejection | Its site lists the editing method, the frequency of wide shots and saved presets |
| How the cut is applied | New multicam sequence; or razor and disable or delete; or markers only | Standard cutting, multicam, or enable/disable |
| Speed | 2 h 25 min episode: 90 s to analyse, about 1 s to cut ([measured](#how-fast-is-it)) | No published figures |
| Camera set-ups | Any number of cameras and microphones; each camera is one speaker's shot or a wide shot | Up to 10 cameras and 10 microphones; solo, two-, three- and four-shots and wide shots |
| Premiere Pro versions | 27.0 (2027) and newer | 2023 and newer |
| Other editors | None | DaVinci Resolve |
| Other tools | None: it does the multicam edit and nothing else | Social Clip Creator, Jump Cut Editor |
| Kind of plugin | UXP panel (**Window > UXP Plugins**) | Extension panel (**Window > Extensions**) |

In short, choose Multitrack Switcher if you want the multicam edit without a subscription, want to see and tune how the cut is decided, or want to be able to change the tool itself. AutoPod is the better fit if you are on an older Premiere Pro or on DaVinci Resolve, if you need its social-clip and jump-cut tools, or if your cameras frame two or three people at once and you want a camera role for that.

<sub>The AutoPod column is taken from autopod.fm and its store page as they were on 21 December 2026. If something there has changed, please open an issue. Multitrack Switcher is an independent project and is not affiliated with AutoPod.</sub>

### How fast is it

Measured on a real episode, not a demo: 2 hours 25 minutes, 25 fps, two cameras and two microphones, on an M3 Max MacBook Pro.

| Step | Time |
| --- | --- |
| Premiere renders the two microphones | 43 s each |
| The panel measures each microphone | 2 s each |
| Planning the 480 changes of camera | Instant |
| **From pressing Analyze to a finished plan** | **90 s** |
| Trying another pace or cutaway style | Instant; no audio is rendered again |
| **Cut it**: 960 razor cuts on two camera tracks, 481 clips switched | **About 1 s** |

Almost all of the waiting is Premiere rendering audio. That is why the panel asks for a small 16 kHz mono file per microphone and nothing else. AutoPod publishes no timings to set against this. The author of this project has used both and finds Multitrack Switcher faster; both are free to try, so you can time them on your own footage.

## How it decides

- **Who is speaking.** Loudness is measured in 10 ms steps with low rumble filtered out. Each microphone gets its own threshold from its own noise floor and speech level, so it does not matter if one microphone is set louder than another. A voice that is merely picked up by the neighbour's microphone is recognised by comparing the levels between microphones, and is not counted as speech there.
- **Which camera.** Short pauses are bridged into turns, and remarks that are too short are ignored. One speaker gets their camera, lasting crosstalk gets the wide shot, and silence keeps the current shot. Shots that would be too short are merged, and long shots get a cutaway that starts at the end of a phrase.
- **Where the cut lands.** Every cut is snapped to a frame of your sequence and placed a little ahead of the first word.

## FAQ

**Is there a free alternative to AutoPod?**
Yes, for the multi-camera edit: that is what this project is. It is free, open source, and runs as a panel inside Premiere Pro 27.0 or newer.

**How do I switch cameras automatically in Premiere Pro?**
Install the panel, open your synced multi-camera sequence, tick the microphone tracks, press **Analyze** and then **Cut it**. The panel cuts to the camera of whoever is speaking; the [quick start](#quick-start) has the details.

**Is it really free? What is the catch?**
It is free and licensed under Apache-2.0. There is no paid tier, no account and no licence key. The catch is its scope: it does the multicam edit only, and it needs a recent Premiere Pro.

**Can it replace AutoPod?**
It replaces AutoPod's Multi-Camera Editor. It has no counterpart to the Social Clip Creator or the Jump Cut Editor.

**Which versions of Premiere Pro does it work with?**
Premiere Pro 27.0 (2027) and newer. Cutting camera tracks directly needs 27.1 or newer; cutting a multi-camera clip and placing markers work in 27.0. For older versions there is the [legacy desktop app](docs/legacy-desktop-app.md), which is far more limited.

**Does it work with DaVinci Resolve, Final Cut Pro or CapCut?**
No, only with Adobe Premiere Pro.

**Does it work on Windows?**
It is written for macOS and Windows and is tested on macOS. If something does not work on Windows, please open an issue.

**How many cameras and speakers can it handle?**
There is no fixed limit. Every microphone track can be a speaker and every video track can be a camera. Several cameras can show the same speaker, and a speaker does not need a camera of their own.

**Can a camera show two people?**
A camera is either one speaker's shot or a wide shot of everyone. A two-shot of some of the speakers has no role of its own yet; mark it as the wide shot or as one speaker's camera.

**Do I need one microphone per person?**
Yes. The panel decides by comparing the microphones, so everyone on one shared microphone, or a single mixed track, cannot be told apart. Microphones that pick up each other's voices are fine; that is what the bleed rejection is for. Remote recordings with one clean track per person work as well.

**Does it change my original sequence?**
No. The cut is made in a new sequence, unless you untick **Work on a copy of the sequence** when cutting camera tracks. Markers are added to the open sequence, and one undo removes them.

**Does my audio leave my computer?**
No. Premiere renders each microphone to a temporary file on your disk, the panel measures it and deletes it. The only network request is the check for a new version on GitHub.

**Does it use AI or a cloud service?**
No. It measures how loud each microphone is and applies editing rules, all on your own computer. That is why it is fast, works offline, and gives the same cut every time.

**Does it need to be online?**
No. Without a connection only the update check is skipped.

## Troubleshooting

- **The panel is not in the menu.** Restart Premiere and look under **Window > UXP Plugins**. If it is still missing, install the `.ccx` again.
- **"No speech found on ..."** Check that the right audio tracks are ticked, or raise **Speech sensitivity** under **Fine tuning**.
- **It cuts to the wrong person.** Check under **Cameras** that each camera is assigned to the right microphone. If one microphone picks up a lot of the other voice, raise **Microphone bleed rejection**.
- **Too many cuts, or too few.** Try another **Pace**, or change **Shortest shot** and **Ignore remarks shorter than**.
- **"Cut it" is greyed out for camera tracks.** Your Premiere is older than 27.1. Use **Markers only**, or put the cameras into a multi-camera clip and cut that.
- **A nested sequence is not accepted as a multi-camera clip.** Right-click the clip in the timeline and choose **Multi-Camera > Enable**.
- **Anything else.** Press **Copy** in the panel's log section and paste the log into a [new issue](https://github.com/it-beard/multitrack-switcher/issues).

## Updating and removing

The panel looks for a new version when it starts, at most every 12 hours, and when you press **Updates**. If there is one, a banner appears; **Install update** downloads the package and hands it to Creative Cloud. Restart Premiere afterwards.

To remove the panel, open the Creative Cloud desktop app, go to **Plugins > Manage plugins** and uninstall it there.

## For developers

The panel is written in TypeScript and lives in [`extension/`](extension/). Building, testing and releasing are described in [extension/README.md](extension/README.md). Bug reports and pull requests are welcome.

The first version of this project, a stand-alone .NET app that works on project files, is still in the repository: see [docs/legacy-desktop-app.md](docs/legacy-desktop-app.md).

## Help others find it

If Multitrack Switcher saved you an evening of switching angles by hand, [give the repository a star](https://github.com/it-beard/multitrack-switcher/stargazers): that is how other editors come across it. Ideas and problems are welcome in the [issues](https://github.com/it-beard/multitrack-switcher/issues).

## License

[Apache-2.0](LICENSE).

Adobe and Premiere Pro are trademarks of Adobe Inc. AutoPod is a trademark of its owner. This project is not affiliated with, sponsored by or endorsed by either of them.
