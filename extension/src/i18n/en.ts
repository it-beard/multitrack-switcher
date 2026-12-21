/**
 * Every sentence the panel can show, in English.
 *
 * This is the original. The other languages (be.ts) are typed against it, so
 * a sentence that is added here does not compile until it is translated. A
 * sentence with a number or a name in it is a function, which lets each
 * language put the words in its own order and pick its own plural.
 */

import type { ShotReason } from "../core/types.ts";

export const en = {
  /* ------------------------- the fixed labels of the panel ------------------------- */

  updates: "Updates",
  updatesTitle: "Check for updates",
  installUpdate: "Install update",
  whatIsNew: "What is new",

  sequence: "Sequence",
  refresh: "Refresh",
  refreshTitle: "Read the open sequence again",
  openSequence: "Open a sequence and press Refresh.",
  cutWhat: "Cut",
  multicamClip: "Multicam clip",

  microphones: "Microphones",
  microphonesHint: "Tick every audio track that carries one person's microphone.",
  cameras: "Cameras",
  camerasHint: "Say who is in each camera's picture.",

  style: "Style",
  pace: "Pace",
  paces: { calm: "Calm", balanced: "Balanced", lively: "Lively", custom: "Custom" },
  cutaways: "Cutaways",
  cutawaySources: { off: "Off", mixed: "Other speaker and wide shot", listener: "Other speaker", wide: "Wide shot" },
  fineTuning: "Fine tuning",
  minShot: "Shortest shot",
  minTalk: "Ignore remarks shorter than",
  cutLead: "Cut ahead of the first word",
  overlapMin: "Wide shot when people talk over each other for",
  maxShot: "Cutaway when a shot is longer than",
  cutawayLength: "Cutaway length",
  sensitivity: "Speech sensitivity",
  bleedMargin: "Microphone bleed rejection",
  unitSeconds: "s",
  unitMilliseconds: "ms",
  unitSecondsOrNever: "s (0 = never)",
  unitDecibelsOrAutomatic: "dB (0 = automatic)",
  unitDecibels: "dB",
  resetSettings: "Reset to defaults",

  analyze: "Analyze",
  cancel: "Cancel",
  remeasure: "Measure audio again",
  remeasureTitle: "Render and measure the audio again",

  plan: "Plan",
  result: "Result",
  multicamOutputs: { import: "New sequence in this project", file: "Separate project file" },
  offScreen: "Unused angles",
  offScreenChoices: { disable: "Disable", delete: "Delete" },
  duplicate: "Work on a copy of the sequence",
  cutIt: "Cut it",
  markersOnly: "Markers only",

  log: "Log",
  copy: "Copy",

  /* ------------------------------- numbers and units ------------------------------- */

  /** A number with decimals, as this language writes it. */
  decimal: (value: number | string) => String(value),

  /* --------------------------------- the sequence --------------------------------- */

  noSequence: "No sequence is open. Open one in the timeline and press Refresh.",
  noSequenceLog: "No sequence is open.",
  noProject: "No project is open.",
  sequenceInfo: (name: string, framesPerSecond: string, length: string) => `${name} · ${framesPerSecond} fps · ${length}`,
  sequenceLog: (name: string, framesPerSecond: string, video: number, audio: number, nested: number) =>
    `Sequence "${name}": ${framesPerSecond} fps, ${video} video / ${audio} audio tracks, ${nested} nested clip(s).`,
  modeTracks: "The camera tracks of this sequence",
  modeMulticam: "A multi-camera clip",
  hintMulticam:
    "Switches the camera angle of the multi-camera clip, shot by shot. The result is a new sequence; this one stays as it is. A plain nested sequence needs Multi-Camera > Enable first (right-click the clip).",
  hintTracks: "Cuts the camera tracks of this sequence and switches off whatever is not on screen.",
  hintNoRazor: (hostVersion: string) =>
    `Cutting camera tracks needs Premiere Pro 27.1 or newer (this is ${hostVersion}). In this version you can drop markers on every cut here, or put the cameras into a multi-camera clip and cut that.`,

  /* ---------------------------- microphones and cameras ---------------------------- */

  useWav: "Use WAV…",
  useTrack: "Use track",
  useWavTitle: "Measure a rendered WAV of this speaker instead of the track",
  noAudioClips: "This sequence has no audio clips.",
  noVideoClips: "This sequence has no video clips.",
  speakerOn: (track: string) => `Speaker on ${track}`,
  wideShotEveryone: "Wide shot (everyone)",
  notACamera: "Not a camera",
  needMicrophone: "Tick at least one microphone track.",
  needTwoCameras: "At least two cameras are needed to have something to cut between.",
  needSpeakerCamera: "Assign at least one camera to a speaker.",
  noMicrophoneHasCamera: "None of the microphones has a camera.",

  /* ------------------------------------ the plan ------------------------------------ */

  planReady: (cuts: number) => `Plan ready: ${cuts} cuts. Adjust the style if you like, then press “Cut it”.`,
  stats: (cuts: number, averageShotSec: number, longestShotSec: number) => `${cuts} cuts · average shot ${averageShotSec.toFixed(1)} s · longest ${longestShotSec.toFixed(0)} s`,
  cameraLane: (percent: number, shots: number) => `${percent} % · ${shots} shots`,
  speakerLane: (percent: number) => `speaks ${percent} %`,
  noSpeech: (tracks: string) => `No speech found on ${tracks}. Check that the right tracks are ticked, or raise the speech sensitivity under Fine tuning.`,
  applyHintMulticam: "The project is saved first. The cut is built in a copy of the project file, so nothing in your sequence changes.",
  applyHintTracks: "One undo step for the cuts, one for switching the cameras.",
  applyHintNoRazor: "“Cut it” is not available for camera tracks in this Premiere version; “Markers only” is.",

  /* ---------------------------------- measuring ---------------------------------- */

  speedChange: "The multicam clip has a speed change. Remove it before cutting.",
  stepOf: (words: string, step: number, steps: number) => `${words} (${step} of ${steps})`,
  rendering: (what: string) => `Rendering ${what}…`,
  listening: (what: string) => `Listening to ${what}…`,
  cancelling: "Cancelling…",
  cancelled: "Cancelled.",
  presetSkipped: (why: string) => `Export preset skipped. ${why}`,
  presetWroteNothing: (preset: string) => `${preset}: no file was written`,
  exportFailed: (sequence: string, details: string) => `Premiere could not export the audio of "${sequence}".\n${details}`,
  noExportPreset: "No export preset was found.",
  unequalResolution: "All microphones must be measured with the same time resolution.",
  cannotRead: (path: string) => `Cannot read ${path}`,
  noFrameRate: "Could not read the frame rate of the sequence.",

  /* ----------------------------------- WAV files ----------------------------------- */

  wavTooShort: "The file is too short to be a WAV file.",
  wavNoHeader: "Not a WAV file (no RIFF/WAVE header).",
  wavEncoding: (formatTag: number) => `Unsupported WAV encoding (format tag ${formatTag}). Use PCM or float WAV.`,
  wavDamaged: "The WAV header is damaged (zero channels, rate or bit depth).",
  wavBitDepth: (bits: number, float: boolean) => `Unsupported WAV bit depth: ${bits}${float ? " float" : ""}.`,
  wavDataBeforeFormat: "The WAV file has audio data before its format description.",
  wavNoData: "The WAV file contains no audio data.",

  /* ------------------------------------- cutting ------------------------------------- */

  doneMulticam: (shots: number, sequence: string) => `Done: ${shots} shots in the new sequence “${sequence}”.`,
  doneMulticamFile: (shots: number, file: string) => `Done: ${shots} shots. Open this project to see the cut: ${file}`,
  doneTracks: (cuts: number, switched: number, sequence: string) => `Done: ${cuts} cuts, ${switched} clips switched in “${sequence}”.`,
  markersAdded: (count: number, sequence: string) => `Added ${count} markers to “${sequence}”. One undo removes them.`,
  /** Why a shot is there, written into the marker that stands for it. */
  reasons: { speech: "speech", overlap: "overlap", cutaway: "cutaway", hold: "hold" } satisfies Record<ShotReason, string>,

  editRejected: (name: string) => `Premiere rejected the edit "${name}".`,
  saveProjectFirst: "Save the project first: the cut is made in a copy of the project file.",
  noAngle: (camera: string) => `No camera angle for "${camera}".`,
  savingProject: "Saving the project…",
  couldNotSave: "Premiere could not save the project.",
  readingProject: "Reading the project file…",
  cuttingMulticam: (shots: number) => `Cutting the multicam clip into ${shots} shots…`,
  wroteFile: (file: string) => `Wrote ${file}`,
  importingSequence: "Importing the cut sequence…",
  notImported: "Premiere did not import the sequence.",
  couldNotRenameSequence: (why: string) => `Could not rename the new sequence: ${why}`,
  importFailedSavedAside: (why: string) => `Importing into the open project failed (${why}). The cut was saved as a separate project instead.`,
  notDuplicated: "Premiere did not duplicate the sequence.",
  couldNotRenameDuplicate: (why: string) => `Could not rename the duplicate: ${why}`,
  needRazor: "Cutting camera tracks needs Premiere Pro 27.1 or newer. Use the multicam mode or markers in this version.",
  cuttingTracks: "Cutting the camera tracks…",
  switchingCameras: "Switching cameras…",
  removalRejected: "Premiere rejected removing the unused angles.",

  /** The names of the steps in Premiere's Edit > Undo menu and History panel. */
  undo: {
    renameSequence: "Rename cut sequence",
    duplicateSequence: "Duplicate sequence",
    cutCameras: "Multitrack Switcher: cut cameras",
    removeAngles: "Multitrack Switcher: remove unused angles",
    switchCameras: "Multitrack Switcher: switch cameras",
    markers: "Multitrack Switcher: cut markers",
  },

  /* ------------------------------- the project file ------------------------------- */

  notAProject: "This does not look like a Premiere project file.",
  projectLayout: "Unexpected project layout: the objects are not on lines of their own. Save the project in Premiere and try again.",
  tagNotClosed: (tag: string) => `Unexpected project structure: <${tag}> is not closed.`,
  noParent: (parent: string, tag: string) => `Unexpected project structure: no </${parent}> to put <${tag}> into.`,
  noObjectRef: (tag: string) => `Unexpected project structure: no <${tag} ObjectRef> found.`,
  objectMissing: (id: string) => `Unexpected project structure: object ${id} is referenced but missing.`,
  noCuts: "There are no cuts to apply.",
  cutsDoNotCover: "The cuts do not cover the multicam clip from its first to its last frame.",
  cutEmpty: (cut: number) => `Cut ${cut} is empty.`,
  gapBeforeCut: (cut: number) => `There is a gap before cut ${cut}.`,
  clipInAnotherSequence: "The multicam clip was found, but not in the open sequence.",
  clipNotMulticam:
    "The clip is a nested sequence, but multi-camera is not switched on for it. Right-click the clip in the timeline, choose Multi-Camera > Enable, and try again.",
  clipNotFound: "The multicam clip was not found in the saved project file. Make sure the clip has not been cut or moved since the analysis.",
  identicalClips: (count: number) => `${count} identical multicam clips sit at the same position; cannot tell which one to cut.`,
  noComponentChain: "Unexpected project structure: the multicam clip has no component chain.",
  effectsPointBack: "Unexpected project structure: the effects of the multicam clip point back at the clip.",
  clipInTwoTracks: "Unexpected project structure: the multicam clip is listed in two tracks.",
  clipInNoTrack: "Unexpected project structure: the multicam clip is not listed in any video track.",
  objectsOverlap: "Unexpected project structure: objects of the multicam clip overlap.",

  /* ------------------------------------ updates ------------------------------------ */

  lookingForUpdate: "Looking for a new version…",
  updateBanner: (version: string, current: string) => `Version ${version} is available (you have ${current}).`,
  updateAvailable: (version: string) => `Version ${version} is available.`,
  newestVersion: (current: string) => `You have the newest version (${current}).`,
  newestVersionLog: "Update check: this is the newest version.",
  couldNotCheck: (why: string) => `Could not check for updates: ${why}`,
  updateCheckFailed: (why: string) => `Update check failed: ${why}`,
  releaseNotes: (version: string, notes: string) => `What is new in ${version}:\n${notes || "(no notes)"}`,
  openReleaseNotes: "Open the release notes of Multitrack Switcher",
  gitHubStatus: (status: number) => `GitHub answered with status ${status}.`,
  notAVersion: (value: string) => `Not a version: ${value}`,
  downloading: (version: string) => `Downloading version ${version}…`,
  downloadFailed: (status: number) => `The download failed with status ${status}.`,
  notAPackage: "The downloaded file is not a plugin package.",
  openingInstaller: "Opening the installer…",
  installNewVersion: "Install the new version of Multitrack Switcher",
  installing: "Creative Cloud is installing the update. Confirm it there, then restart Premiere Pro.",
  openDownloadPage: "Open the download page of Multitrack Switcher",
  installerFailed: (why: string, path: string) => `Could not start the installer (${why}). The download page was opened instead; the package is also saved at ${path}.`,

  /* ----------------------------------- language ----------------------------------- */

  languageChosen: "Language: English",
};

export type Messages = typeof en;
