# Premiere Pro Multitrack Switcher

Automatic camera switching for podcasts and interviews, as a panel inside Adobe Premiere Pro.

The panel listens to every speaker's microphone, works out who is talking when, and cuts your multi-camera clip accordingly: the speaker's camera while they talk, the wide shot when people talk over each other, and a cutaway now and then so a long monologue does not sit on one shot.

- [Install](#install)
- [Use](#use)
- [Updates](#updates)
- [How it decides](#how-it-decides)
- [Development](#development)
- [Legacy desktop app (v1)](#legacy-desktop-app-v1)

## Install

You need Premiere Pro 27.0 (2027) or newer and the Creative Cloud desktop app.

1. Download `multitrack-switcher-<version>.ccx` from the [latest release](https://github.com/it-beard/multitrack-switcher/releases/latest).
2. Double-click the file. Creative Cloud asks for confirmation and installs it.
3. In Premiere Pro open **Window > UXP Plugins > Multitrack Switcher**. If the entry is missing, restart Premiere.

To build and install it from this repository instead:

```sh
cd extension
npm install
npm run package          # builds release/multitrack-switcher-<version>.ccx
npm run plugin:install   # installs it with Adobe's plugin installer
```

`npm run plugin:remove` uninstalls it again.

## Use

### Prepare the timeline

The same setup as for cutting a multi-camera clip by hand:

- A **multi-camera source sequence** with one camera per video track (`V1`, `V2`, ...) and each speaker's microphone on an audio track of its own (`A1`, `A2`, ...).
- That sequence placed in your main sequence as a **multi-camera clip** (for a plain nested sequence: right-click the clip, **Multi-Camera > Enable**).

Any frame rate works. The clip may start anywhere in the main sequence and may be trimmed. A clip with a speed change is not supported.

### Cut

1. Open the main sequence and press **Refresh** in the panel.
2. Under **Microphones**, tick the audio tracks that carry one person's microphone. Under **Cameras**, say who is in each picture: a speaker, the wide shot, or not a camera at all. The panel guesses `V1`/`A1`, `V2`/`A2` and so on, with leftover cameras as wide shots.
3. Press **Analyze**. Premiere renders each microphone track on its own (the other tracks are muted for a moment and restored afterwards); the panel measures the audio and shows the planned cut as a timeline.
4. Adjust **Style** if you like. The plan updates at once, without rendering audio again.
5. Press **Cut it**. The project is saved, and a new sequence called `<your sequence> - multicam cut` appears with the multi-camera clip cut shot by shot. Your original sequence is not changed.

**Markers only** drops a marker on every planned cut instead, which is a quick way to check a plan on the real timeline. One undo removes them.

Good to know:

- The new sequence is brought in from a copy of the project file, so Premiere also adds a copy of the multi-camera source sequence next to it.
- If importing fails, or if you choose **Result > Separate project file**, the cut is written to `<project> - multicam cut.prproj` next to your project.
- **Use WAV...** next to a microphone lets you measure a rendered WAV file instead of the track. It must start where the multi-camera source sequence starts.

### Camera tracks without a multi-camera clip

If the open sequence has the cameras stacked directly on its video tracks, the panel can razor those tracks and disable (or delete) whatever is off screen. This needs the razor API of Premiere Pro 27.1 or newer; in 27.0 the panel offers markers for this layout and explains why.

### Settings

| Setting | What it does |
| --- | --- |
| Pace | Calm, balanced or lively: presets for the four numbers below. |
| Cutaways | What to show during a long shot: the listener, the wide shot, both in turn, or nothing. |
| Shortest shot | No shot is shorter than this. |
| Ignore remarks shorter than | A "yeah" or a laugh does not earn a cut. |
| Cut ahead of the first word | Cuts land slightly before the speaker starts. |
| Wide shot when people talk over each other for | Crosstalk longer than this goes to the wide shot; `0` switches that off. |
| Cutaway when a shot is longer than / Cutaway length | When and for how long to cut away from a monologue. |
| Speech sensitivity | Raise it if quiet speech is missed, lower it if noise is taken for speech. `0` is automatic. |
| Microphone bleed rejection | How much louder a voice must be on its own microphone than on the others. |

## Updates

The panel looks at the [releases of this repository](https://github.com/it-beard/multitrack-switcher/releases) when it starts (at most every 12 hours) and when you press **Updates**. If a release with a higher version carries a `.ccx` file, a banner appears. **Install update** downloads the package and hands it to Creative Cloud, which installs it over the old version; restart Premiere afterwards.

Publishing a new version (maintainers):

```sh
cd extension
npm version 2.1.0 --no-git-tag-version      # also becomes the plugin's version
git commit -am "Multitrack Switcher 2.1.0" && git push
npm run release -- --notes "What changed"   # tests, builds, creates the GitHub release with the .ccx
```

`npm run release -- --dry-run` shows what would be published. The repository that is checked for updates is set in `extension/src/config.ts`.

## How it decides

- **Who is speaking.** Loudness is measured in 10 ms steps with low rumble filtered out. Each microphone gets its own threshold from its own noise floor and speech level, so gain differences between microphones do not matter. A voice that is merely picked up by the neighbour's microphone is recognised by comparing the levels between microphones and is not counted as speech there.
- **Which camera.** Short pauses are bridged into turns, and remarks that are too short are ignored. One speaker gets their camera, lasting crosstalk gets the wide shot, silence keeps the current shot. Shots that would be too short are merged, and long shots get a cutaway that starts at the end of a phrase.
- **The cut itself.** Premiere has no scripting call for switching the angle of a multi-camera clip, so the panel edits a copy of the project file, just as the v1 app did, and imports the result. Project objects are located through an index of the file rather than by text search, clip effects are copied to every piece, and anything the panel does not understand is left byte for byte as Premiere wrote it.

The same input always gives the same cut: nothing is random.

## Development

Everything lives in [`extension/`](extension/) and is written in TypeScript.

| Path | Contents |
| --- | --- |
| `src/core/` | Pure logic with no Premiere dependency: WAV reading, speech detection, the director, frame planning, the project-file rewrite, version comparison. |
| `src/host/` | Everything that talks to Premiere and the UXP runtime: sequences, audio export, applying a plan, updates. |
| `src/ui/` | The panel. |
| `src/dev/selftest.ts` | A self-test that runs inside Premiere (see below). |
| `plugin/` | Manifest, markup, styles, icons and the audio export preset. |
| `scripts/` | Build, package, install, release. |
| `test/` | Unit tests, plus an end-to-end test that runs the bundled panel against a stand-in for Premiere. |

```sh
npm test            # all tests (Node 24 runs the TypeScript directly)
npm run typecheck
npm run watch       # rebuild dist/ on change, for loading with the UXP Developer Tool
npm run selftest    # see below
```

`npm run selftest` checks the plugin in the Premiere Pro that is running on your machine. It generates three short test videos with ffmpeg, installs a self-test build, and that build creates a throwaway project, runs the real audio export, speech detection, markers and multicam cut, exports a frame from every shot, and closes the project again. It refuses to start while any project is open. Afterwards the normal build is installed again.

The panel keeps a log of its last session and a note about its environment in the plugin's data folder (macOS: `~/Library/Application Support/Adobe/UXP/PluginsStorage/PPRO/<version>/External/com.itbeard.multitrackswitcher/PluginData/`). **Copy** in the panel's log section puts the same log on the clipboard.

### What has been verified

- The test suite, including the end-to-end run against the stand-in for Premiere.
- The project-file rewrite on real project files of up to 67 MB (project format versions 41, 45 and 46; 46 is what Premiere Pro 27.0 writes): well-formed result, no duplicate object ids, no dangling references.
- In Premiere Pro 27.0.1: installing and removing the package, loading the panel, reading the project state, file access and the update check.
- Not yet run in a real Premiere session: the audio export with the bundled preset, and importing the cut sequence. `npm run selftest` covers exactly these.

## Legacy desktop app (v1)

The original version is a stand-alone .NET app that works on a `.prproj` file and two rendered WAV files. It is still in this repository (`PRProjMulticamCreator/`, `Published/`) and described below; the panel above replaces it.

Multi-cam track switcher for Premier Pro. Helps you switch video tracks for podcasts and two-person interviews shot with two or three cameras.

Technologies used: `Avalonia UI` & `.NET 7`

<img src="https://user-images.githubusercontent.com/45439635/232473909-b7f01408-d5b2-4672-b5be-2e3e24d88b36.png" width="500" />

#### How it works
The program analyzes your `.prproj` file and the two audio tracks (from the primary and secondary recording participants). Then, based on this information, the program generates the resulting `.prproj` file with multiple cameras switching in multi-cam sequence.

Basically, the program switches on the camera from track `V1`, if the primary speaker speaks, and the camera from the track `V2`, if the secondary speaker speaks. If the speakers speak together, the program switches on camera 1 and camera 2 in turn (if the `three cameras` mode is selected, the camera from track `V3` is switched on). Also, the program knows how to split long frames (more than 45 seconds) with plans from other cameras.


### How to start
#### Prerequisite
* The sequence is `25 frames per second`. This is necessary for proper synchronization. The program does not currently support other frame rates.

![image](https://user-images.githubusercontent.com/45439635/232479330-0fb90ad2-7ceb-4bcc-a91e-30b4e66f8cb6.png)

* The nested multi-camera sequence is located on track `V1`.

![image](https://user-images.githubusercontent.com/45439635/231892845-914c03f9-c2c0-4132-964a-94847b95c356.png)

* Inside the nested multi-cam sequence:
  * Track `V1` - primary speaker video 
  * Track `V2` - secondary speaker video
  * Track `V3` - master-plan video (for `three-camera mode`)
  ![image](https://user-images.githubusercontent.com/45439635/232479131-2d1ba356-0edf-4c4d-862c-91f77ac34fc4.png)
* Render the full sound track for the primary speaker (`.wav`, `48000 Hz`)
* Render the full sound track for the secondary speaker (`.wav`, `48000 Hz`)
   * Both tracks must have the same duration as the nested multi-camera sequence
![image](https://user-images.githubusercontent.com/45439635/231892845-914c03f9-c2c0-4132-964a-94847b95c356.png)
   * You do not need to include these tracks in your `.prprog` as in the picture above - the picture simply illustrates the same duration of the nested tracks and the audio tracks.

#### Two-camera workflow (good for podcasters)
* Select your `.prproj` file, `.wav` tracks for primary and secondary speaker. Click to `"Let's CUT IT!"` button. 
* After a while (10 - 100 seconds) the program will prompt you to save the result to the `.prproj` file. Save it in the `.prproj` folder of the original file. Then open this new `.prproj` file in Premier Pro and have fun! 😎

The result multi-cam will be shown smtg like this:
![image](https://user-images.githubusercontent.com/45439635/231901602-985dc43a-13d4-4591-843f-42d0810d8580.png)

#### Three-camera workflow (good for interviews)
* Select your `.prproj` file, `.wav` tracks for primary and secondary speakers. Click to `"Let's CUT IT!"` button.
* Set the `three-camera mode` by pressing the `Three (with master plan)` radio button.

   <img src="https://user-images.githubusercontent.com/45439635/232481189-6257cb08-eb1c-4d32-8c13-8ab9ba90c504.png" width="150" />
* Select preferred dilute mode
   * `TwoCameras` - using the plans of one of the speakers to dilute
   * `ThreeCameras` - using master-plans to dilute
   * `Random` - using random plans to dilute
   
   <img src="https://user-images.githubusercontent.com/45439635/232481481-366c98e3-7c1a-4840-aa71-08c83086c934.png" width="150" />
* After a while (10 - 100 seconds) the program will prompt you to save the result to the `.prproj` file. Save it in the `.prproj` folder of the original file. Then open this new `.prproj` file in Premier Pro and have fun! 😎


#### Tune settings
* You can change the `detection sensitivity` for the primary and secondary speakers. The value should be between 1 and 0. A higher number means higher sensitivity. We suggest starting with the default value. The value can be fractional (e.g. `0.065`).
* You can change the `number of dilution iterations`. A dilution iteration is needed to dilute long frames with other plans. A long frame is any frame longer than 45 seconds. At each iteration, the long frames are split in half and diluted with a frame from another camera. Accordingly, it may take several iterations to divide a long monologue. We recommend that you start with value 3.
   * `Zero` means that you have disabled the dilution process.
* You can change the `duration` of the `dilution frame` (from 1 to 40 seconds).



### How to run
#### On Mac
* Go to the `multitrack-switcher/Published/Mac/` folder and just run `PRProjMulticamCreator` - this is the compiled Mac version of the program.
  * Allow apps not from the App Store to open on your Mac ([how to](https://macpaw.com/how-to/unidentified-developer-mac)).
  * You may need to install [.NET 7 runtime](https://dotnet.microsoft.com/en-us/download/dotnet/7.0 ) on your computer.
* Compile final program from source files (you will need [.NET 7 environment](https://dotnet.microsoft.com/en-us/download/dotnet/7.0))

#### On Windows or Linux
* Compile final program from source files (you will need [.NET 7 environment](https://dotnet.microsoft.com/en-us/download/dotnet/7.0))
