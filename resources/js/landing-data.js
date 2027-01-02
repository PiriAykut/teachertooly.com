// What the landing page (resources/views/landing.blade.php) shows. scripts/seo-data.mjs
// turns it, with the texts of i18n.jsx, into resources/seo/landing.json.
import { PiFileDocDuotone, PiFileXlsDuotone,
  PiCalendarDuotone,
  PiCalendarCheckDuotone,
  PiChartBarDuotone,
  PiClockDuotone,
  PiCloudCheckDuotone,
  PiDiceFiveDuotone,
  PiFilePdfDuotone, PiPresentationDuotone, PiFunctionDuotone,
  PiGiftDuotone,
  PiGlobeDuotone,
  PiHandPointingDuotone,
  PiHourglassMediumDuotone,
  PiImageDuotone,
  PiLinkDuotone,
  PiMicrophoneDuotone,
  PiPaletteDuotone,
  PiPencilSimpleLineDuotone,
  PiQrCodeDuotone,
  PiShieldCheckDuotone,
  PiSmileyDuotone,
  PiSpinnerBallDuotone,
  PiSpotifyLogoDuotone,
  PiTextTDuotone,
  PiTimerDuotone,
  PiTrafficSignalDuotone,
  PiTranslateDuotone,
  PiUsersThreeDuotone,
  PiWaveformDuotone,
  PiYoutubeLogoDuotone,
  PiWebcamDuotone,
  PiTableDuotone,
  PiSpeakerHighDuotone,
  PiCalculatorDuotone,
  PiDeskDuotone,
  PiPuzzlePieceDuotone,
  PiGridFourDuotone,
  PiEyeClosedDuotone,
  PiFlashlightDuotone,
  PiRulerDuotone,
  PiAngleDuotone,
  PiMetronomeDuotone,
  PiBinocularsDuotone,
  PiPersonSimpleDuotone,
  PiCardsDuotone,
  PiArrowsLeftRightDuotone,
  PiGridNineDuotone,
  PiPokerChipDuotone,
  PiFilmStripDuotone,
  PiShapesDuotone,
  PiNoteBlankDuotone,
  PiCalendarDotsDuotone,
  PiUserCheckDuotone,
  PiListChecksDuotone,
  PiFishDuotone,
  PiMedalDuotone,
  PiListBulletsDuotone,
  PiImageSquareDuotone,
  PiFlowerLotusDuotone,
  PiChalkboardTeacherDuotone,
  PiPlayCircleDuotone,
  PiSquaresFourDuotone,
  PiFlaskDuotone,
  PiArrowsOutCardinalDuotone,
  PiMagicWandDuotone,
  PiLightningDuotone, PiTestTubeDuotone, PiLeafDuotone, PiPlanetDuotone, PiMapTrifoldDuotone, PiBookOpenTextDuotone,
  PiRobotDuotone, PiPianoKeysDuotone, PiTreeStructureDuotone,
} from "react-icons/pi";
import { moduleTools } from "./modules/registry";

// The tools made for the modules are described in the registry; they are listed from there.
const ofModule = (module) => moduleTools.filter((tool) => tool.module === module && tool.ready).map(({ id, Icon }) => ({ id, Icon, tool: true, module }));

// Each group of tools has its own icon and colour (a hue), so the long list reads as four
// short ones.
export const groupLook = {
  classroom: { Icon: PiChalkboardTeacherDuotone, hue: 217 },
  media: { Icon: PiPlayCircleDuotone, hue: 345 },
  board: { Icon: PiPencilSimpleLineDuotone, hue: 28 },
  games: { Icon: PiPuzzlePieceDuotone, hue: 265 },
  lab: { Icon: PiFlaskDuotone, hue: 165 },
  studio: { Icon: PiMagicWandDuotone, hue: 285 },
};
// "Hello" in each language, for the language cards.
export const greetings = {
  en: "Hello", tr: "Merhaba", es: "Hola", de: "Hallo", fr: "Bonjour", pt: "Olá", ru: "Привет",
  ar: "مرحبا", hi: "नमस्ते", bn: "হ্যালো", id: "Halo", ur: "سلام", ja: "こんにちは",
  it: "Ciao",
  nl: "Hallo",
};
export const previewDock = [PiPaletteDuotone, PiPencilSimpleLineDuotone, PiTextTDuotone, PiImageDuotone, PiSmileyDuotone, PiSquaresFourDuotone];

// Every module on the board, grouped the way a teacher thinks about them.
// `tool` ids open straight on the board via /?tool=…; board items open the board itself.
export const sections = [
  {
    id: "classroom",
    items: [
      { id: "randomnames", Icon: PiSpinnerBallDuotone, tool: true },
      { id: "groupmaker", Icon: PiUsersThreeDuotone, tool: true },
      { id: "classroom", Icon: PiDeskDuotone, tool: true },
      { id: "poll", Icon: PiChartBarDuotone, tool: true },
      { id: "traffic", Icon: PiTrafficSignalDuotone, label: "dock.trafficLight" },
      { id: "volumemeter", Icon: PiWaveformDuotone, tool: true },
      { id: "brainbreak", Icon: PiFlowerLotusDuotone, tool: true },
      { id: "attendance", Icon: PiUserCheckDuotone, tool: true },
      { id: "timetable", Icon: PiCalendarDotsDuotone, tool: true },
      { id: "lessonflow", Icon: PiListChecksDuotone, tool: true },
      { id: "aquarium", Icon: PiFishDuotone, tool: true },
      { id: "badges", Icon: PiMedalDuotone, tool: true },
      ...ofModule("board"),
    ],
  },
  {
    id: "media",
    items: [
      { id: "camera", Icon: PiWebcamDuotone, tool: true },
      { id: "slides", Icon: PiPresentationDuotone, tool: true },
      { id: "word", Icon: PiFileDocDuotone, tool: true },
      { id: "excel", Icon: PiFileXlsDuotone, tool: true },
      { id: "chart", Icon: PiChartBarDuotone, tool: true },
      { id: "mathpad", Icon: PiFunctionDuotone, tool: true },
      { id: "pdfviewer", Icon: PiFilePdfDuotone, tool: true },
      { id: "localmedia", Icon: PiFilmStripDuotone, tool: true },
      { id: "videoplayer", Icon: PiYoutubeLogoDuotone, tool: true },
      { id: "webembed", Icon: PiGlobeDuotone, tool: true },
      { id: "qrcode", Icon: PiQrCodeDuotone, tool: true },
      { id: "musicplayer", Icon: PiSpotifyLogoDuotone, tool: true },
      { id: "soundboard", Icon: PiSpeakerHighDuotone, tool: true },
      { id: "soundrecording", Icon: PiMicrophoneDuotone, tool: true },
      { id: "metronome", Icon: PiMetronomeDuotone, tool: true },
    ],
  },

  {
    id: "board",
    items: [
      { id: "background", Icon: PiPaletteDuotone, label: "dock.background" },
      { id: "draw", Icon: PiPencilSimpleLineDuotone, label: "dock.draw" },
      { id: "text", Icon: PiTextTDuotone, label: "dock.text" },
      { id: "notes", Icon: PiNoteBlankDuotone, label: "dock.notes" },
      { id: "image", Icon: PiImageDuotone, label: "dock.image" },
      { id: "stickers", Icon: PiSmileyDuotone, label: "dock.stickers" },
      { id: "shapes", Icon: PiShapesDuotone, label: "dock.shapes" },
      { id: "link", Icon: PiLinkDuotone, label: "dock.link" },
      { id: "curtain", Icon: PiEyeClosedDuotone, label: "dock.curtain" },
      { id: "spotlight", Icon: PiFlashlightDuotone, label: "dock.spotlight" },
      { id: "table", Icon: PiTableDuotone, tool: true },
      { id: "timer", Icon: PiHourglassMediumDuotone, tool: true },
      { id: "stopwatch", Icon: PiTimerDuotone, tool: true },
      { id: "classclock", Icon: PiClockDuotone, tool: true },
      { id: "dayboard", Icon: PiCalendarCheckDuotone, tool: true },
      { id: "calendar", Icon: PiCalendarDuotone, tool: true },
      { id: "calculator", Icon: PiCalculatorDuotone, tool: true },
      { id: "ruler", Icon: PiRulerDuotone, label: "dock.ruler" },
      { id: "protractor", Icon: PiAngleDuotone, label: "dock.protractor" },
      { id: "dicecoin", Icon: PiDiceFiveDuotone, tool: true },
    ],
  },


  {
    id: "games",
    items: [
      { id: "crossword", Icon: PiPuzzlePieceDuotone, tool: true },
      { id: "wordsearch", Icon: PiBinocularsDuotone, tool: true },
      { id: "hangman", Icon: PiPersonSimpleDuotone, tool: true },
      { id: "flashcards", Icon: PiCardsDuotone, tool: true },
      { id: "matching", Icon: PiArrowsLeftRightDuotone, tool: true },
      { id: "bingo", Icon: PiGridNineDuotone, tool: true },
      { id: "wordwheel", Icon: PiPokerChipDuotone, tool: true },
      { id: "namecity", Icon: PiListBulletsDuotone, tool: true },
      { id: "picturereveal", Icon: PiImageSquareDuotone, tool: true },
      { id: "categoryquiz", Icon: PiSquaresFourDuotone, tool: true },
      { id: "puzzle", Icon: PiGridFourDuotone, tool: true },
    ],
  },
  { id: "lab", items: ofModule("lab") },
  { id: "studio", items: ofModule("studio") },
];

// The Lab's own section: pictures of its tools at work (public/landing/lab-<id>.webp; the first one
// is the large one), and its subjects with the number of tools in each.
export const lab = {
  shown: ["heart", "solarsystem", "volcano", "circuit", "worldmap", "functions", "piano"],
  groups: Object.entries({
    labmath: PiCalculatorDuotone, labgeo: PiShapesDuotone, labphysics: PiLightningDuotone, labchem: PiTestTubeDuotone,
    labbio: PiLeafDuotone, labearth: PiPlanetDuotone, labplaces: PiMapTrifoldDuotone, lablang: PiBookOpenTextDuotone,
    labcoding: PiRobotDuotone, labarts: PiPianoKeysDuotone, labvisual: PiTreeStructureDuotone,
  }).map(([id, Icon]) => ({ id, Icon, count: moduleTools.filter((tool) => tool.group === id && tool.ready).length })),
};

export const highlights = [
  { id: "free", Icon: PiGiftDuotone },
  { id: "private", Icon: PiShieldCheckDuotone },
  { id: "saved", Icon: PiCloudCheckDuotone },
  { id: "touch", Icon: PiHandPointingDuotone },
  { id: "languages", Icon: PiTranslateDuotone },
  { id: "themes", Icon: PiPaletteDuotone },
  { id: "lab", Icon: PiFlaskDuotone },
  { id: "drag", Icon: PiArrowsOutCardinalDuotone },
  { id: "studio", Icon: PiMagicWandDuotone },
];
