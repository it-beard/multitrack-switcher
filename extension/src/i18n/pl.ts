/**
 * Every sentence the panel can show, in Polish. A translation of en.ts, in
 * the same order.
 *
 * Names that belong to Premiere stay as its English interface shows them
 * ("Multi-Camera > Enable", "Undo"): the panel cannot know which language
 * Premiere itself runs in.
 */

import type { Messages } from "./en.ts";

/** Polish has three plural forms: 1 ujęcie, 2 ujęcia, 5 ujęć (and 22 ujęcia, 12 ujęć, 21 ujęć). */
export function plural(count: number, one: string, few: string, many: string): string {
  const last = Math.abs(count) % 10;
  const lastTwo = Math.abs(count) % 100;
  if (Math.abs(count) === 1) return one;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return few;
  return many;
}

const decimal = (value: number | string) => String(value).replace(".", ",");
const cuts = (count: number) => `${count} ${plural(count, "cięcie", "cięcia", "cięć")}`;
const shots = (count: number) => `${count} ${plural(count, "ujęcie", "ujęcia", "ujęć")}`;

export const pl: Messages = {
  /* ------------------------- the fixed labels of the panel ------------------------- */

  updates: "Aktualizacje",
  updatesTitle: "Sprawdź aktualizacje",
  installUpdate: "Zainstaluj aktualizację",
  whatIsNew: "Co nowego",

  sequence: "Sekwencja",
  refresh: "Odśwież",
  refreshTitle: "Wczytaj otwartą sekwencję ponownie",
  openSequence: "Otwórz sekwencję i naciśnij „Odśwież”.",
  cutWhat: "Co ciąć",
  multicamClip: "Klip wielokamerowy",

  microphones: "Mikrofony",
  microphonesHint: "Zaznacz każdą ścieżkę audio, na której nagrany jest mikrofon jednej osoby.",
  cameras: "Kamery",
  camerasHint: "Wskaż, kogo widać w każdej kamerze.",

  style: "Styl",
  pace: "Tempo",
  paces: { calm: "Spokojne", balanced: "Zrównoważone", lively: "Żywe", custom: "Własne" },
  cutaways: "Przebitki",
  cutawaySources: { off: "Wyłączone", mixed: "Inny rozmówca i plan ogólny", listener: "Inny rozmówca", wide: "Plan ogólny" },
  fineTuning: "Dostrajanie",
  minShot: "Najkrótsze ujęcie",
  minTalk: "Pomijaj wtrącenia krótsze niż",
  cutLead: "Cięcie przed pierwszym słowem o",
  overlapMin: "Plan ogólny, gdy mówią jednocześnie dłużej niż",
  maxShot: "Przebitka, gdy ujęcie trwa dłużej niż",
  cutawayLength: "Długość przebitki",
  sensitivity: "Czułość na mowę",
  bleedMargin: "Tłumienie cudzego głosu",
  unitSeconds: "s",
  unitMilliseconds: "ms",
  unitSecondsOrNever: "s (0 = nigdy)",
  unitDecibelsOrAutomatic: "dB (0 = automatycznie)",
  unitDecibels: "dB",
  resetSettings: "Przywróć domyślne",

  analyze: "Analizuj",
  cancel: "Anuluj",
  remeasure: "Zmierz dźwięk ponownie",
  remeasureTitle: "Wyrenderuj i zmierz dźwięk ponownie",

  plan: "Plan",
  result: "Wynik",
  multicamOutputs: { import: "Nowa sekwencja w projekcie", file: "Osobny plik projektu" },
  offScreen: "Kamery poza kadrem",
  offScreenChoices: { disable: "Wyłączaj", delete: "Usuwaj" },
  duplicate: "Pracuj na kopii sekwencji",
  cutIt: "Zmontuj",
  markersOnly: "Tylko znaczniki",

  log: "Dziennik",
  copy: "Kopiuj",

  /* ------------------------------- numbers and units ------------------------------- */

  decimal,

  /* --------------------------------- the sequence --------------------------------- */

  noSequence: "Żadna sekwencja nie jest otwarta. Otwórz sekwencję na osi czasu i naciśnij „Odśwież”.",
  noSequenceLog: "Żadna sekwencja nie jest otwarta.",
  noProject: "Żaden projekt nie jest otwarty.",
  sequenceInfo: (name, framesPerSecond, length) => `${name} · ${decimal(framesPerSecond)} kl./s · ${length}`,
  sequenceLog: (name, framesPerSecond, video, audio, nested) =>
    `Sekwencja „${name}”: ${decimal(framesPerSecond)} kl./s, ścieżki wideo: ${video}, ścieżki audio: ${audio}, klipy zagnieżdżone: ${nested}.`,
  modeTracks: "Ścieżki kamer tej sekwencji",
  modeMulticam: "Klip wielokamerowy",
  hintMulticam:
    "Przełącza kamerę klipu wielokamerowego, ujęcie po ujęciu. Wynikiem jest nowa sekwencja; ta pozostaje bez zmian. Zwykła sekwencja zagnieżdżona wymaga najpierw włączenia Multi-Camera > Enable (kliknij klip prawym przyciskiem).",
  hintTracks: "Tnie ścieżki kamer tej sekwencji i wyłącza wszystko, czego nie ma w kadrze.",
  hintNoRazor: (hostVersion) =>
    `Cięcie ścieżek kamer wymaga Premiere Pro 27.1 lub nowszego (masz ${hostVersion}). W tej wersji możesz postawić znaczniki na każdym cięciu albo złożyć kamery w klip wielokamerowy i ciąć ten klip.`,

  /* ---------------------------- microphones and cameras ---------------------------- */

  useWav: "Użyj WAV…",
  useTrack: "Użyj ścieżki",
  useWavTitle: "Zmierz gotowy plik WAV tej osoby zamiast ścieżki",
  noAudioClips: "W tej sekwencji nie ma klipów audio.",
  noVideoClips: "W tej sekwencji nie ma klipów wideo.",
  speakerOn: (track) => `Rozmówca na ${track}`,
  wideShotEveryone: "Plan ogólny (wszyscy)",
  notACamera: "To nie kamera",
  needMicrophone: "Zaznacz przynajmniej jedną ścieżkę mikrofonu.",
  needTwoCameras: "Potrzebne są co najmniej dwie kamery, żeby było między czym przełączać.",
  needSpeakerCamera: "Przypisz przynajmniej jedną kamerę do rozmówcy.",
  noMicrophoneHasCamera: "Żaden mikrofon nie ma kamery.",

  /* ------------------------------------ the plan ------------------------------------ */

  planReady: (count) => `Plan gotowy: ${cuts(count)}. W razie potrzeby popraw styl, a potem naciśnij „Zmontuj”.`,
  stats: (count, averageShotSec, longestShotSec) => `${cuts(count)} · średnie ujęcie ${decimal(averageShotSec.toFixed(1))} s · najdłuższe ${longestShotSec.toFixed(0)} s`,
  cameraLane: (percent, count) => `${percent}% · ${shots(count)}`,
  speakerLane: (percent) => `mówi ${percent}%`,
  noSpeech: (tracks) => `Nie znaleziono mowy na ${tracks}. Sprawdź, czy zaznaczone są właściwe ścieżki, albo zwiększ czułość na mowę w sekcji „Dostrajanie”.`,
  applyHintMulticam: "Najpierw projekt zostaje zapisany. Montaż powstaje w kopii pliku projektu, więc w twojej sekwencji nic się nie zmienia.",
  applyHintTracks: "Jeden krok cofania dla cięć, jeden dla przełączenia kamer.",
  applyHintNoRazor: "W tej wersji Premiere „Zmontuj” nie działa dla ścieżek kamer; „Tylko znaczniki” działa.",

  /* ---------------------------------- measuring ---------------------------------- */

  speedChange: "Klip wielokamerowy ma zmienioną prędkość. Usuń tę zmianę przed montażem.",
  stepOf: (words, step, steps) => `${words} (${step} z ${steps})`,
  rendering: (what) => `Renderowanie ${what}…`,
  listening: (what) => `Odsłuchiwanie ${what}…`,
  cancelling: "Anulowanie…",
  cancelled: "Anulowano.",
  presetSkipped: (why) => `Pominięto ustawienie eksportu. ${why}`,
  presetWroteNothing: (preset) => `${preset}: nie zapisano pliku`,
  exportFailed: (sequence, details) => `Premiere nie mógł wyeksportować dźwięku sekwencji „${sequence}”.\n${details}`,
  noExportPreset: "Nie znaleziono żadnego ustawienia eksportu.",
  unequalResolution: "Wszystkie mikrofony muszą być zmierzone z tą samą rozdzielczością czasową.",
  cannotRead: (path) => `Nie można odczytać ${path}`,
  noFrameRate: "Nie udało się odczytać liczby klatek na sekundę sekwencji.",

  /* ----------------------------------- WAV files ----------------------------------- */

  wavTooShort: "Plik jest za krótki, żeby być plikiem WAV.",
  wavNoHeader: "To nie jest plik WAV (brak nagłówka RIFF/WAVE).",
  wavEncoding: (formatTag) => `Nieobsługiwane kodowanie WAV (znacznik formatu ${formatTag}). Użyj pliku WAV w formacie PCM lub float.`,
  wavDamaged: "Nagłówek WAV jest uszkodzony (zero kanałów, częstotliwości lub głębi bitowej).",
  wavBitDepth: (bits, float) => `Nieobsługiwana głębia bitowa WAV: ${bits}${float ? " float" : ""}.`,
  wavDataBeforeFormat: "W pliku WAV dane audio znajdują się przed opisem formatu.",
  wavNoData: "Plik WAV nie zawiera danych audio.",

  /* ------------------------------------- cutting ------------------------------------- */

  doneMulticam: (count, sequence) => `Gotowe: ${shots(count)} w nowej sekwencji „${sequence}”.`,
  doneMulticamFile: (count, file) => `Gotowe: ${shots(count)}. Aby zobaczyć montaż, otwórz ten projekt: ${file}`,
  doneTracks: (count, switched, sequence) => `Gotowe w „${sequence}”: ${cuts(count)}, przełączone klipy: ${switched}.`,
  markersAdded: (count, sequence) => `Znaczniki dodane w „${sequence}”: ${count}. Jedno cofnięcie (Undo) je usuwa.`,
  reasons: { speech: "mówi", overlap: "mówią razem", cutaway: "przebitka", hold: "cisza" },

  editRejected: (name) => `Premiere odrzucił zmianę „${name}”.`,
  saveProjectFirst: "Najpierw zapisz projekt: montaż powstaje w kopii pliku projektu.",
  noAngle: (camera) => `W klipie wielokamerowym nie ma kamery dla „${camera}”.`,
  savingProject: "Zapisywanie projektu…",
  couldNotSave: "Premiere nie mógł zapisać projektu.",
  readingProject: "Odczytywanie pliku projektu…",
  cuttingMulticam: (count) => `Cięcie klipu wielokamerowego na ${shots(count)}…`,
  wroteFile: (file) => `Zapisano: ${file}`,
  importingSequence: "Importowanie zmontowanej sekwencji…",
  notImported: "Premiere nie zaimportował sekwencji.",
  couldNotRenameSequence: (why) => `Nie udało się zmienić nazwy nowej sekwencji: ${why}`,
  importFailedSavedAside: (why) => `Import do otwartego projektu nie powiódł się (${why}). Montaż zapisano zamiast tego jako osobny projekt.`,
  notDuplicated: "Premiere nie utworzył kopii sekwencji.",
  couldNotRenameDuplicate: (why) => `Nie udało się zmienić nazwy kopii: ${why}`,
  needRazor: "Cięcie ścieżek kamer wymaga Premiere Pro 27.1 lub nowszego. W tej wersji użyj trybu wielokamerowego albo znaczników.",
  cuttingTracks: "Cięcie ścieżek kamer…",
  switchingCameras: "Przełączanie kamer…",
  removalRejected: "Premiere odrzucił usunięcie kamer poza kadrem.",

  undo: {
    renameSequence: "Zmiana nazwy zmontowanej sekwencji",
    duplicateSequence: "Kopia sekwencji",
    cutCameras: "Multitrack Switcher: cięcie kamer",
    removeAngles: "Multitrack Switcher: usunięcie kamer poza kadrem",
    switchCameras: "Multitrack Switcher: przełączenie kamer",
    markers: "Multitrack Switcher: znaczniki cięć",
  },

  /* ------------------------------- the project file ------------------------------- */

  notAProject: "To nie wygląda na plik projektu Premiere.",
  projectLayout: "Nieoczekiwany układ pliku projektu: obiekty nie stoją w osobnych wierszach. Zapisz projekt w Premiere i spróbuj ponownie.",
  tagNotClosed: (tag) => `Nieoczekiwana struktura projektu: <${tag}> nie jest zamknięty.`,
  noParent: (parent, tag) => `Nieoczekiwana struktura projektu: brak </${parent}>, w którym można umieścić <${tag}>.`,
  noObjectRef: (tag) => `Nieoczekiwana struktura projektu: nie znaleziono <${tag} ObjectRef>.`,
  objectMissing: (id) => `Nieoczekiwana struktura projektu: jest odwołanie do obiektu ${id}, ale samego obiektu brak.`,
  noCuts: "Nie ma cięć do zastosowania.",
  cutsDoNotCover: "Cięcia nie pokrywają klipu wielokamerowego od pierwszej do ostatniej klatki.",
  cutEmpty: (cut) => `Fragment ${cut} jest pusty.`,
  gapBeforeCut: (cut) => `Przed fragmentem ${cut} jest przerwa.`,
  clipInAnotherSequence: "Klip wielokamerowy znaleziono, ale nie w otwartej sekwencji.",
  clipNotMulticam:
    "Klip jest sekwencją zagnieżdżoną, ale tryb wielokamerowy nie jest dla niego włączony. Kliknij klip na osi czasu prawym przyciskiem, wybierz Multi-Camera > Enable i spróbuj ponownie.",
  clipNotFound: "Nie znaleziono klipu wielokamerowego w zapisanym pliku projektu. Sprawdź, czy klip nie został pocięty lub przesunięty po analizie.",
  identicalClips: (count) => `W jednym miejscu leżą identyczne klipy wielokamerowe (${count}); nie można ustalić, który z nich ciąć.`,
  noComponentChain: "Nieoczekiwana struktura projektu: klip wielokamerowy nie ma łańcucha komponentów.",
  effectsPointBack: "Nieoczekiwana struktura projektu: efekty klipu wielokamerowego odwołują się do samego klipu.",
  clipInTwoTracks: "Nieoczekiwana struktura projektu: klip wielokamerowy jest zapisany na dwóch ścieżkach.",
  clipInNoTrack: "Nieoczekiwana struktura projektu: klip wielokamerowy nie jest zapisany na żadnej ścieżce wideo.",
  objectsOverlap: "Nieoczekiwana struktura projektu: obiekty klipu wielokamerowego nakładają się na siebie.",

  /* ------------------------------------ updates ------------------------------------ */

  lookingForUpdate: "Szukanie nowej wersji…",
  updateBanner: (version, current) => `Dostępna jest wersja ${version} (masz ${current}).`,
  updateAvailable: (version) => `Dostępna jest wersja ${version}.`,
  newestVersion: (current) => `Masz najnowszą wersję (${current}).`,
  newestVersionLog: "Sprawdzanie aktualizacji: to najnowsza wersja.",
  couldNotCheck: (why) => `Nie udało się sprawdzić aktualizacji: ${why}`,
  updateCheckFailed: (why) => `Sprawdzanie aktualizacji nie powiodło się: ${why}`,
  releaseNotes: (version, notes) => `Co nowego w ${version}:\n${notes || "(bez opisu)"}`,
  openReleaseNotes: "Otwórz opis wydania Multitrack Switcher",
  gitHubStatus: (status) => `GitHub odpowiedział statusem ${status}.`,
  notAVersion: (value) => `To nie jest wersja: ${value}`,
  downloading: (version) => `Pobieranie wersji ${version}…`,
  downloadFailed: (status) => `Pobieranie nie powiodło się: status ${status}.`,
  notAPackage: "Pobrany plik nie jest pakietem wtyczki.",
  openingInstaller: "Uruchamianie instalatora…",
  installNewVersion: "Zainstaluj nową wersję Multitrack Switcher",
  installing: "Creative Cloud instaluje aktualizację. Potwierdź ją tam, a potem uruchom Premiere Pro ponownie.",
  openDownloadPage: "Otwórz stronę pobierania Multitrack Switcher",
  installerFailed: (why, path) => `Nie udało się uruchomić instalatora (${why}). Zamiast tego otwarto stronę pobierania; pakiet zapisano także w ${path}.`,

  /* ----------------------------------- language ----------------------------------- */

  languageChosen: "Język: polski",
};
