/**
 * Every sentence the panel can show, in Belarusian (the official orthography
 * of 2008). A translation of en.ts, in the same order.
 *
 * Names that belong to Premiere stay as Premiere shows them, since it has no
 * Belarusian interface: "Multi-Camera > Enable", "Undo".
 */

import type { Messages } from "./en.ts";

/** Belarusian has three plural forms: 1 план, 2 планы, 5 планаў (and 21 план, 22 планы, 11 планаў). */
export function plural(count: number, one: string, few: string, many: string): string {
  const last = Math.abs(count) % 10;
  const lastTwo = Math.abs(count) % 100;
  if (last === 1 && lastTwo !== 11) return one;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return few;
  return many;
}

const decimal = (value: number | string) => String(value).replace(".", ",");
const cuts = (count: number) => `${count} ${plural(count, "склейка", "склейкі", "склеек")}`;
const shots = (count: number) => `${count} ${plural(count, "план", "планы", "планаў")}`;
const razorCuts = (count: number) => `${count} ${plural(count, "разрэз", "разрэзы", "разрэзаў")}`;

export const be: Messages = {
  /* ------------------------- the fixed labels of the panel ------------------------- */

  updates: "Абнаўленні",
  updatesTitle: "Праверыць абнаўленні",
  installUpdate: "Усталяваць абнаўленне",
  whatIsNew: "Што новага",

  sequence: "Секвенцыя",
  refresh: "Абнавіць",
  refreshTitle: "Нанова прачытаць адкрытую секвенцыю",
  openSequence: "Адкрыйце секвенцыю і націсніце «Абнавіць».",
  cutWhat: "Што рэзаць",
  multicamClip: "Шматкамерны кліп",

  microphones: "Мікрафоны",
  microphonesHint: "Адзначце кожную аўдыядарожку, на якой запісаны мікрафон аднаго чалавека.",
  cameras: "Камеры",
  camerasHint: "Пакажыце, хто ў кадры кожнай камеры.",

  style: "Стыль",
  pace: "Тэмп",
  paces: { calm: "Спакойны", balanced: "Ураўнаважаны", lively: "Жвавы", custom: "Свой" },
  cutaways: "Перабіўкі",
  cutawaySources: { off: "Выключаны", mixed: "Суразмоўца і агульны план", listener: "Суразмоўца", wide: "Агульны план" },
  fineTuning: "Тонкія налады",
  minShot: "Найкарацейшы план",
  minTalk: "Не зважаць на рэплікі, карацейшыя за",
  cutLead: "Склейка раней за першае слова на",
  overlapMin: "Агульны план, калі гавораць адначасова даўжэй за",
  maxShot: "Перабіўка, калі план даўжэйшы за",
  cutawayLength: "Даўжыня перабіўкі",
  sensitivity: "Адчувальнасць да маўлення",
  bleedMargin: "Адсячэнне чужога голасу",
  unitSeconds: "с",
  unitMilliseconds: "мс",
  unitSecondsOrNever: "с (0 = ніколі)",
  unitDecibelsOrAutomatic: "дБ (0 = аўтаматычна)",
  unitDecibels: "дБ",
  resetSettings: "Скінуць налады",

  analyze: "Аналізаваць",
  cancel: "Скасаваць",
  remeasure: "Вымераць гук нанова",
  remeasureTitle: "Нанова адрэндэрыць і вымераць гук",

  plan: "План",
  result: "Вынік",
  multicamOutputs: { import: "Секвенцыя ў праекце", file: "Асобны файл праекта" },
  offScreen: "Камеры па-за кадрам",
  offScreenChoices: { disable: "Адключаць", delete: "Выдаляць" },
  duplicate: "Працаваць з копіяй секвенцыі",
  cutIt: "Змантаваць",
  markersOnly: "Толькі маркеры",

  log: "Журнал",
  copy: "Капіраваць",

  /* ------------------------------- numbers and units ------------------------------- */

  decimal,

  /* --------------------------------- the sequence --------------------------------- */

  noSequence: "Ніводная секвенцыя не адкрыта. Адкрыйце секвенцыю на таймлайне і націсніце «Абнавіць».",
  noSequenceLog: "Ніводная секвенцыя не адкрыта.",
  noProject: "Праект не адкрыты.",
  sequenceInfo: (name, framesPerSecond, length) => `${name} · ${decimal(framesPerSecond)} кадр/с · ${length}`,
  sequenceLog: (name, framesPerSecond, video, audio, nested) =>
    `Секвенцыя «${name}»: ${decimal(framesPerSecond)} кадр/с, відэадарожак: ${video}, аўдыядарожак: ${audio}, укладзеных кліпаў: ${nested}.`,
  modeTracks: "Дарожкі камер гэтай секвенцыі",
  modeMulticam: "Шматкамерны кліп",
  hintMulticam:
    "Пераключае камеру шматкамернага кліпа, план за планам. Вынік — новая секвенцыя; гэтая застаецца такой, як была. Для звычайнай укладзенай секвенцыі спачатку трэба ўключыць Multi-Camera > Enable (пстрыкніце па кліпе правай кнопкай).",
  hintTracks: "Рэжа дарожкі камер гэтай секвенцыі і адключае ўсё, чаго няма ў кадры.",
  hintNoRazor: (hostVersion) =>
    `Каб рэзаць дарожкі камер, патрэбны Premiere Pro 27.1 або навейшы (у вас ${hostVersion}). У гэтай версіі можна паставіць маркеры на кожнай склейцы або скласці камеры ў шматкамерны кліп і рэзаць яго.`,

  /* ---------------------------- microphones and cameras ---------------------------- */

  useWav: "Узяць WAV…",
  useTrack: "Узяць дарожку",
  useWavTitle: "Вымераць гатовы WAV-файл гэтага ўдзельніка замест дарожкі",
  noAudioClips: "У гэтай секвенцыі няма аўдыякліпаў.",
  noVideoClips: "У гэтай секвенцыі няма відэакліпаў.",
  speakerOn: (track) => `Удзельнік на ${track}`,
  wideShotEveryone: "Агульны план (усе)",
  notACamera: "Не камера",
  needMicrophone: "Адзначце хаця б адну дарожку мікрафона.",
  needTwoCameras: "Патрэбны прынамсі дзве камеры, каб было паміж чым пераключацца.",
  needSpeakerCamera: "Прызначце хаця б адну камеру ўдзельніку.",
  noMicrophoneHasCamera: "Ні ў аднаго мікрафона няма камеры.",

  /* ------------------------------------ the plan ------------------------------------ */

  planReady: (count) => `План гатовы: ${cuts(count)}. Калі трэба, падпраўце стыль, а потым націсніце «Змантаваць».`,
  stats: (count, averageShotSec, longestShotSec) => `${cuts(count)} · сярэдні план ${decimal(averageShotSec.toFixed(1))} с · найдаўжэйшы ${longestShotSec.toFixed(0)} с`,
  cameraLane: (percent, count) => `${percent} % · ${shots(count)}`,
  speakerLane: (percent) => `гаворыць ${percent} %`,
  noSpeech: (tracks) => `Маўлення не знойдзена на ${tracks}. Праверце, ці адзначаны патрэбныя дарожкі, або павялічце адчувальнасць да маўлення ў тонкіх наладах.`,
  applyHintMulticam: "Спачатку праект захоўваецца. Мантаж робіцца ў копіі файла праекта, таму ў вашай секвенцыі нічога не мяняецца.",
  applyHintTracks: "Адзін крок адмены для разрэзаў, адзін — для пераключэння камер.",
  applyHintNoRazor: "У гэтай версіі Premiere «Змантаваць» для дарожак камер недаступна; «Толькі маркеры» даступна.",

  /* ---------------------------------- measuring ---------------------------------- */

  speedChange: "У шматкамернага кліпа зменена хуткасць. Прыбярыце гэтую змену перад мантажом.",
  stepOf: (words, step, steps) => `${words} (${step} з ${steps})`,
  rendering: (what) => `Рэндэрынг ${what}…`,
  listening: (what) => `Праслухоўванне ${what}…`,
  cancelling: "Скасаванне…",
  cancelled: "Скасавана.",
  presetSkipped: (why) => `Прэсет экспарту прапушчаны. ${why}`,
  presetWroteNothing: (preset) => `${preset}: файл не запісаны`,
  exportFailed: (sequence, details) => `Premiere не змог экспартаваць гук секвенцыі «${sequence}».\n${details}`,
  noExportPreset: "Не знойдзена ніводнага прэсета экспарту.",
  unequalResolution: "Усе мікрафоны мусяць быць вымераны з аднолькавым крокам па часе.",
  cannotRead: (path) => `Не ўдалося прачытаць ${path}`,
  noFrameRate: "Не ўдалося прачытаць частату кадраў секвенцыі.",

  /* ----------------------------------- WAV files ----------------------------------- */

  wavTooShort: "Файл занадта кароткі, каб быць WAV-файлам.",
  wavNoHeader: "Гэта не WAV-файл (няма загалоўка RIFF/WAVE).",
  wavEncoding: (formatTag) => `Кадаванне WAV не падтрымліваецца (тэг фармату ${formatTag}). Патрэбны WAV у PCM або float.`,
  wavDamaged: "Загаловак WAV пашкоджаны (нуль каналаў, частаты або разраднасці).",
  wavBitDepth: (bits, float) => `Разраднасць WAV не падтрымліваецца: ${bits}${float ? " float" : ""}.`,
  wavDataBeforeFormat: "У WAV-файле аўдыяданыя ідуць раней за апісанне фармату.",
  wavNoData: "У WAV-файле няма аўдыяданых.",

  /* ------------------------------------- cutting ------------------------------------- */

  doneMulticam: (count, sequence) => `Гатова: ${shots(count)} у новай секвенцыі «${sequence}».`,
  doneMulticamFile: (count, file) => `Гатова: ${shots(count)}. Каб убачыць мантаж, адкрыйце гэты праект: ${file}`,
  doneTracks: (count, switched, sequence) => `Гатова ў «${sequence}»: ${razorCuts(count)}, пераключана кліпаў: ${switched}.`,
  markersAdded: (count, sequence) => `У «${sequence}» дададзена маркераў: ${count}. Адна адмена (Undo) іх прыбірае.`,
  reasons: { speech: "гаворыць", overlap: "гавораць разам", cutaway: "перабіўка", hold: "цішыня" },

  editRejected: (name) => `Premiere адхіліў змену «${name}».`,
  saveProjectFirst: "Спачатку захавайце праект: мантаж робіцца ў копіі файла праекта.",
  noAngle: (camera) => `Для «${camera}» няма камеры ў шматкамерным кліпе.`,
  savingProject: "Захаванне праекта…",
  couldNotSave: "Premiere не змог захаваць праект.",
  readingProject: "Чытанне файла праекта…",
  cuttingMulticam: (count) => `Нарэзка шматкамернага кліпа на ${shots(count)}…`,
  wroteFile: (file) => `Запісана: ${file}`,
  importingSequence: "Імпарт змантаванай секвенцыі…",
  notImported: "Premiere не імпартаваў секвенцыю.",
  couldNotRenameSequence: (why) => `Не ўдалося перайменаваць новую секвенцыю: ${why}`,
  importFailedSavedAside: (why) => `Імпарт у адкрыты праект не ўдаўся (${why}). Замест гэтага мантаж захаваны як асобны праект.`,
  notDuplicated: "Premiere не зрабіў копію секвенцыі.",
  couldNotRenameDuplicate: (why) => `Не ўдалося перайменаваць копію: ${why}`,
  needRazor: "Каб рэзаць дарожкі камер, патрэбны Premiere Pro 27.1 або навейшы. У гэтай версіі карыстайцеся шматкамерным рэжымам або маркерамі.",
  cuttingTracks: "Нарэзка дарожак камер…",
  switchingCameras: "Пераключэнне камер…",
  removalRejected: "Premiere адхіліў выдаленне камер па-за кадрам.",

  undo: {
    renameSequence: "Перайменаванне змантаванай секвенцыі",
    duplicateSequence: "Копія секвенцыі",
    cutCameras: "Multitrack Switcher: нарэзка камер",
    removeAngles: "Multitrack Switcher: выдаленне камер па-за кадрам",
    switchCameras: "Multitrack Switcher: пераключэнне камер",
    markers: "Multitrack Switcher: маркеры склеек",
  },

  /* ------------------------------- the project file ------------------------------- */

  notAProject: "Гэта не падобна на файл праекта Premiere.",
  projectLayout: "Нечаканая будова файла праекта: аб'екты не стаяць на асобных радках. Захавайце праект у Premiere і паспрабуйце яшчэ раз.",
  tagNotClosed: (tag) => `Нечаканая структура праекта: <${tag}> не закрыты.`,
  noParent: (parent, tag) => `Нечаканая структура праекта: няма </${parent}>, куды можна ўставіць <${tag}>.`,
  noObjectRef: (tag) => `Нечаканая структура праекта: не знойдзены <${tag} ObjectRef>.`,
  objectMissing: (id) => `Нечаканая структура праекта: на аб'ект ${id} ёсць спасылка, але самога аб'екта няма.`,
  noCuts: "Няма склеек, якія можна ўжыць.",
  cutsDoNotCover: "Склейкі не пакрываюць шматкамерны кліп ад першага да апошняга кадра.",
  cutEmpty: (cut) => `Кавалак ${cut} пусты.`,
  gapBeforeCut: (cut) => `Перад кавалкам ${cut} ёсць разрыў.`,
  clipInAnotherSequence: "Шматкамерны кліп знойдзены, але не ў адкрытай секвенцыі.",
  clipNotMulticam:
    "Кліп — гэта ўкладзеная секвенцыя, але шматкамерны рэжым для яе не ўключаны. Пстрыкніце па кліпе на таймлайне правай кнопкай, выберыце Multi-Camera > Enable і паспрабуйце яшчэ раз.",
  clipNotFound: "Шматкамерны кліп не знойдзены ў захаваным файле праекта. Праверце, ці не быў кліп разрэзаны або перасунуты пасля аналізу.",
  identicalClips: (count) => `У адным месцы ляжаць аднолькавыя шматкамерныя кліпы (${count}); немагчыма вызначыць, які з іх рэзаць.`,
  noComponentChain: "Нечаканая структура праекта: у шматкамернага кліпа няма ланцужка кампанентаў.",
  effectsPointBack: "Нечаканая структура праекта: эфекты шматкамернага кліпа спасылаюцца на сам кліп.",
  clipInTwoTracks: "Нечаканая структура праекта: шматкамерны кліп запісаны ў дзвюх дарожках.",
  clipInNoTrack: "Нечаканая структура праекта: шматкамерны кліп не запісаны ні ў адной відэадарожцы.",
  objectsOverlap: "Нечаканая структура праекта: аб'екты шматкамернага кліпа перакрываюцца.",

  /* ------------------------------------ updates ------------------------------------ */

  lookingForUpdate: "Пошук новай версіі…",
  updateBanner: (version, current) => `Даступна версія ${version} (у вас ${current}).`,
  updateAvailable: (version) => `Даступна версія ${version}.`,
  newestVersion: (current) => `У вас найноўшая версія (${current}).`,
  newestVersionLog: "Праверка абнаўленняў: гэта найноўшая версія.",
  couldNotCheck: (why) => `Не ўдалося праверыць абнаўленні: ${why}`,
  updateCheckFailed: (why) => `Праверка абнаўленняў не ўдалася: ${why}`,
  releaseNotes: (version, notes) => `Што новага ў ${version}:\n${notes || "(без апісання)"}`,
  openReleaseNotes: "Адкрыць апісанне рэліза Multitrack Switcher",
  gitHubStatus: (status) => `GitHub адказаў са статусам ${status}.`,
  notAVersion: (value) => `Гэта не версія: ${value}`,
  downloading: (version) => `Спампоўванне версіі ${version}…`,
  downloadFailed: (status) => `Спампоўванне не ўдалося: статус ${status}.`,
  notAPackage: "Спампаваны файл не з'яўляецца пакетам плагіна.",
  openingInstaller: "Запуск усталёўшчыка…",
  installNewVersion: "Усталяваць новую версію Multitrack Switcher",
  installing: "Creative Cloud усталёўвае абнаўленне. Пацвердзіце яго там, а потым перазапусціце Premiere Pro.",
  openDownloadPage: "Адкрыць старонку спампоўвання Multitrack Switcher",
  installerFailed: (why, path) => `Не ўдалося запусціць усталёўшчык (${why}). Замест гэтага адкрыта старонка спампоўвання; пакет таксама захаваны ў ${path}.`,

  /* ----------------------------------- language ----------------------------------- */

  languageChosen: "Мова: беларуская",
};
