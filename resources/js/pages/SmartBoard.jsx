import StoreBadges from "../components/StoreBadges";
import PropTypes from "prop-types";
import { trackClose, trackOpen } from "../track";
import { remember } from "../history";
import useBoardMirror from "../hooks/useBoardMirror";
import ClassroomPanel from "../components/space/ClassroomPanel";
import DockTip from "../components/DockTip";
import useBringToFront from "../hooks/useBringToFront";
import PairToggle from "../components/space/PairToggle";
import { SoundButton } from "../components/space/SoundOutput";
import ClassClock from "./ClassClock";
import StopWatch from "./StopWatch";
import Timer from "./Timer";
import RandomNames from "./RandomNames";
import { searchKeywords } from "../toolGroups";
import SoundRecording from "./SoundRecording";
import VolumeMeter from "./VolumeMeter";
import VideoPlayer from "./VideoPlayer";
import DiceCoin from "./DiceCoin";
import GroupMaker from "./GroupMaker";
import DayBoard from "./DayBoard";
import MusicPlayer from "./MusicPlayer";
import Poll from "./Poll";
import PdfViewer from "./PdfViewer";
import ChartTool from "./ChartTool";
import MathPad from "./MathPad";
import { ExcelFile, PowerPointFile, WordFile } from "./Documents";
import WebEmbed from "./WebEmbed";
import CalendarTool from "./CalendarTool";
import QrCode from "./QrCode";
import TableTool from "./TableTool";
import SoundBoard from "./SoundBoard";
import Calculator from "./Calculator";
import ClassroomDesigner from "./ClassroomDesigner";
import Crossword from "./Crossword";
import WordSearch from "./WordSearch";
import Hangman from "./Hangman";
import Flashcards from "./Flashcards";
import Matching from "./Matching";
import Bingo from "./Bingo";
import WordWheel from "./WordWheel";
import NameCity from "./NameCity";
import PictureReveal from "./PictureReveal";
import Puzzle from "./Puzzle";
import LocalMedia from "./LocalMedia";
import Timetable from "./Timetable";
import Attendance from "./Attendance";
import LessonFlow from "./LessonFlow";
import Aquarium from "./Aquarium";
import Badges from "./Badges";
import CategoryQuiz from "./CategoryQuiz";
import Metronome from "./Metronome";
import BrainBreak from "./BrainBreak";
import CameraTool, { ADD_IMAGE_EVENT } from "./CameraTool";
import { Helmet } from "react-helmet-async";
import { Fragment, Suspense, useState, useRef, useEffect } from "react";
import toast from "react-hot-toast";
import { FIRST_BOARD, addToLibrary, clearBoard, listLibrary, loadBoard, loadBoardIndex, removeFromLibrary, saveBoard, saveBoardIndex } from "../boardStore";
import Draw from "../components/space/Draw";
import { AccountHost } from "../components/Account";
import { accountsEnabled, avatarOf, freeBackgrounds, initialOf, limitsEnabled, openDialog, useAccount } from "../account";
import { sessionOnly } from "../session";
import Sticker from "../components/space/Sticker";
import Shape, { shapeKinds } from "../components/space/Shape";
import StickyNote, { noteColors } from "../components/space/StickyNote";
import Media from "../components/space/Media";
import Text from "../components/space/Text";
import TrafficLight from "../components/space/TrafficLight";
import LinkCard from "../components/space/LinkCard";
import BoardMedia from "../components/space/BoardMedia";
import CoordinatePlane from "../components/space/CoordinatePlane";
import NumberLine from "../components/space/NumberLine";
import Curtain from "../components/space/Curtain";
import Spotlight from "../components/space/Spotlight";
import { Protractor, Ruler } from "../components/space/Measure";
import ConfirmDialog from "../components/ConfirmDialog";
import WelcomeDialog from "../components/WelcomeDialog";
import { toJpeg, toPng } from "html-to-image";
import { useAlarmRinger } from "../utils/alarms";
import { normalizeUrl, hostOf } from "../utils/url";
import { emojiSrc } from "../utils/emoji";
import { PiFilePptDuotone, PiFileDocDuotone, PiFileXlsDuotone,
  PiGearSixDuotone,
  PiPaletteDuotone, PiDevicesDuotone,
  PiCaretDownBold,
  PiMagnifyingGlassBold,
  PiCaretUpBold,
  PiCaretLeftBold,
  PiCaretRightBold,
  PiArrowUUpLeftDuotone,
  PiArrowUUpRightDuotone,
  PiLockDuotone,
  PiLockOpenDuotone,
  PiClockDuotone,
  PiTimerDuotone,
  PiTextTDuotone,
  PiImageDuotone,
  PiImageBold,
  PiLinkBold,
  PiArrowDownBold,
  PiHandTapDuotone,
  PiTrafficSignalDuotone,
  PiHourglassMediumDuotone,
  PiCrownSimpleFill,
  PiInfoDuotone,
  PiUserCircleDuotone,
  PiCornersInBold,
  PiCornersOutBold,
  PiCornersOutDuotone,
  PiCameraDuotone,
  PiSpinnerGapBold,
  PiCornersInDuotone,
  PiMicrophoneDuotone,
  PiPencilSimpleLineDuotone,
  PiSpinnerBallDuotone,
  PiSmileyDuotone,
  PiWaveformDuotone,
  PiYoutubeLogoDuotone,
  PiDiceFiveDuotone,
  PiUsersThreeDuotone,
  PiCalendarCheckDuotone,
  PiSpotifyLogoDuotone,
  PiChartBarDuotone,
  PiFilePdfDuotone,
  PiLinkDuotone,
  PiGlobeDuotone,
  PiLayoutDuotone, PiFunctionDuotone, PiNotebookDuotone,
  PiSquaresFourDuotone,
  PiPlusBold,
  PiCheckBold,
  PiMinusBold,
  PiPencilSimpleBold,
  PiArrowCounterClockwiseBold,
  PiCalendarDuotone,
  PiQrCodeDuotone,
  PiWebcamDuotone,
  PiXBold,
  PiStackDuotone,
  PiTableDuotone,
  PiSpeakerHighDuotone,
  PiCalculatorDuotone,
  PiDeskDuotone,
  PiPuzzlePieceDuotone,
  PiEyeClosedDuotone,
  PiFlashlightDuotone,
  PiRulerDuotone,
  PiAngleDuotone,
  PiStarBold,
  PiMetronomeDuotone,
  PiBinocularsDuotone,
  PiPersonSimpleDuotone,
  PiCardsDuotone,
  PiArrowsLeftRightDuotone,
  PiGridNineDuotone,
  PiPokerChipDuotone,
  PiFilmStripDuotone,
  PiShapesDuotone,
  PiAlarmDuotone,
  PiBellSlashBold,
  PiNoteBlankDuotone,
  PiCalendarDotsDuotone,
  PiUserCheckDuotone,
  PiListChecksDuotone, PiFishDuotone, PiMedalDuotone,
  PiListBulletsDuotone,
  PiImageSquareDuotone,
  PiGridFourDuotone,
  PiFlowerLotusDuotone,
  PiStarFill,
} from "react-icons/pi";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { languages, useI18n } from "../i18n";
import { setModuleTheme, setTheme, themes, useTheme } from "../theme";
import { hasUnseenUpdate } from "../updates";
import { getPair, isReady, publish, renewShared, serverNow, useShare, onRemote, usePair } from "../pair";
import useLessonPlans from "../hooks/useLessonPlans";
import PlanBar from "../components/space/PlanBar";
import PlanDialog from "../components/space/PlanDialog";
import ProfileMenu from "../components/ProfileMenu";
import { planWords } from "./planWords";
import "../modules/modules.css";
import { defaultDocks, groupsOf, infoOf, MODULES, moduleLook, moduleOf } from "../modules/registry";
import { fitsStage, keepStage, readStage, stages } from "../modules/stages";
import Strip from "../modules/kit/Strip";
import { modulesOn, toolOn, useVisibility } from "../modules/visibility";
import { lazyTools } from "../modules/loaders";
import { Guard, Opening } from "../modules/kit/ui";
import { holdFrames } from "../modules/kit/pace";
import ModuleRail from "../modules/ModuleRail";
import { useBoardSteps } from "../boardSteps";
import { download, fileName, pdfOf } from "../modules/kit/output";
import { LayersButton, useLayers } from "../modules/Layers";

// A tool added to the board starts as new: its contents, settings, size and place from the
// last time are let go, on this device (`ownStore`) and in the pairing (`lastUse`). What is
// not the tool's own stays: class lists, attendance records, aquarium points, badges, the alarms
// that ring with or without the clock.
const ownStore = {
  ...Object.fromEntries(["flashcards", "crossword", "wordsearch", "hangman", "matching", "bingo", "wordwheel", "namecity",
    "categoryquiz", "picturereveal", "table", "lessonflow", "chart", "mathpad", "pdfviewer", "slides", "word", "excel", "metronome",
    "calendar", "classroom", "timetable"].map((id) => [id, [`ftt-${id}`]])),
  dayboard: ["ftt-day", "ftt-weather-place"],
  puzzle: ["ftt-puzzle", "ftt-puzzle-pic"],
  randomnames: ["ftt-randomnames"],
};
// Their records stay; only the class that was chosen is let go.
const chosenClass = { attendance: "ftt-attendance", aquarium: "ftt-aquarium", badges: "ftt-badges" };
const lastUse = {
  ...Object.fromEntries(["flashcards", "crossword", "wordsearch", "hangman", "matching", "bingo", "wordwheel", "namecity",
    "table", "lessonflow", "chart", "mathpad", "pdfviewer", "slides", "word", "excel", "metronome", "timer", "stopwatch", "poll", "calculator"].map((id) => [id, [`tool:${id}`]])),
  categoryquiz: ["tool:quiz"],
  calendar: ["tool:calendar"],
  classroom: ["tool:seating"],
  timetable: ["tool:timetable"],
  picturereveal: ["tool:reveal"],
  puzzle: ["tool:puzzle", "tool:puzzlepic"],
  dayboard: ["tool:day"],
  classclock: ["tool:clock"],
  volumemeter: ["tool:noise"],
  randomnames: ["tool:spin"],
  groupmaker: ["tool:groups"],
  dicecoin: ["tool:dice", "tool:coin", "tool:dicecoin"],
  brainbreak: ["tool:breathe", "tool:move", "tool:break"],
  soundboard: ["tool:sound"],
  videoplayer: ["tool:video", "play:tool"],
  webembed: ["tool:web"],
  qrcode: ["tool:qr"],
  musicplayer: ["tool:music", "play:music"],
};
const forget = (id) => ownStore[id]?.forEach((key) => localStorage.removeItem(key));
const startEmpty = (id) => {
  forget(id);
  try {
    const kept = JSON.parse(localStorage.getItem(chosenClass[id]));
    if (kept) localStorage.setItem(chosenClass[id], JSON.stringify({ ...kept, klass: undefined }));
  } catch {
    // Nothing readable saved.
  }
  lastUse[id]?.forEach((key) => publish(key, null));
};
// These fill whatever room they are given; every other tool is scaled to it.
const fillTools = new Set(["videoplayer", "webembed", "pdfviewer", "camera", "musicplayer", "localmedia", "slides", "word", "excel", "randomnames",
  // Long editors scroll rather than shrink.
  ...lazyTools.filter((tool) => tool.editor).map((tool) => tool.id)]);

const dockSides = ["bottom", "left", "right"];

const boardToolIds = ["background", "draw", "text", "stickers", "image", "link"];

// The toolbar of a teacher who hasn't arranged their own; everything else is in "All tools".
const defaultDock = defaultDocks.board;
// Each module has a toolbar of its own.
const dockKey = (module) => (module === "board" ? "ftt-dock-tools" : `ftt-dock-tools-${module}`);

// Earlier versions saved their default toolbar on every visit, so a saved list that is one of
// those defaults wasn't chosen by the teacher: they get today's default instead.
const sameList = (a, b) => a.length === b.length && a.every((id, i) => id === b[i]);
const oldDefaults = [
  ["timer", "randomnames", "dayboard", ...boardToolIds],
  ["timer", "randomnames", "groupmaker", "classclock", "dayboard", ...boardToolIds],
];
const oldFavoriteDefaults = [[], ["timer", "randomnames", "dayboard"], ["timer", "randomnames", "groupmaker", "classclock", "dayboard"]];
const loadDock = (module) => {
  try {
    const saved = JSON.parse(localStorage.getItem(dockKey(module)));
    if (module !== "board") return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : defaultDocks[module];
    if (Array.isArray(saved)) {
      const list = saved.filter((id) => typeof id === "string");
      if (!oldDefaults.some((old) => sameList(list, old))) return list;
    }
    // Before the toolbar could be arranged, teachers pinned favourites in front of the board's tools.
    const older = JSON.parse(localStorage.getItem("ftt-favorites"));
    if (Array.isArray(older)) {
      const pinned = older.filter((id) => typeof id === "string");
      if (!oldFavoriteDefaults.some((old) => sameList(pinned, old))) {
        return [...pinned, ...defaultDock.filter((id) => !pinned.includes(id))];
      }
    }
  } catch {
    // Unreadable storage: the default toolbar.
  }
  return defaultDocks[module];
};
const recentKey = (module) => `ftt-recent-${module}`;
const loadRecent = (module) => {
  try {
    const saved = JSON.parse(localStorage.getItem(recentKey(module)));
    return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
};
const ofEach = (read) => Object.fromEntries(MODULES.map((module) => [module, read(module)]));

export const classTools = [
  { id: "dayboard", Tool: DayBoard, short: true, Icon: PiCalendarCheckDuotone, width: 440 },
  { id: "calendar", Tool: CalendarTool, short: true, Icon: PiCalendarDuotone, width: 420 },
  { id: "classclock", Tool: ClassClock, Icon: PiClockDuotone, width: 440 },
  { id: "timer", Tool: Timer, Icon: PiHourglassMediumDuotone },
  { id: "stopwatch", Tool: StopWatch, Icon: PiTimerDuotone },
  { id: "randomnames", Tool: RandomNames, short: true, Icon: PiSpinnerBallDuotone, width: 400 },
  { id: "groupmaker", Tool: GroupMaker, short: true, Icon: PiUsersThreeDuotone, width: 520 },
  { id: "classroom", Tool: ClassroomDesigner, short: true, Icon: PiDeskDuotone, width: 780, tall: true },
  { id: "table", Tool: TableTool, short: true, Icon: PiTableDuotone, width: 560 },
  { id: "poll", Tool: Poll, short: true, Icon: PiChartBarDuotone, width: 480 },
  { id: "dicecoin", Tool: DiceCoin, short: true, Icon: PiDiceFiveDuotone },
  { id: "crossword", Tool: Crossword, short: true, Icon: PiPuzzlePieceDuotone, width: 760, tall: true },
  { id: "wordsearch", Tool: WordSearch, short: true, Icon: PiBinocularsDuotone, width: 720, tall: true },
  { id: "hangman", Tool: Hangman, short: true, Icon: PiPersonSimpleDuotone, width: 620, tall: true },
  { id: "flashcards", Tool: Flashcards, short: true, Icon: PiCardsDuotone, width: 520 },
  { id: "matching", Tool: Matching, short: true, Icon: PiArrowsLeftRightDuotone, width: 620, tall: true },
  { id: "bingo", Tool: Bingo, short: true, Icon: PiGridNineDuotone, width: 620, tall: true },
  { id: "wordwheel", Tool: WordWheel, short: true, Icon: PiPokerChipDuotone, width: 860, tall: true },
  { id: "namecity", Tool: NameCity, short: true, Icon: PiListBulletsDuotone, width: 620, tall: true },
  { id: "picturereveal", Tool: PictureReveal, short: true, Icon: PiImageSquareDuotone, width: 680, tall: true },
  { id: "categoryquiz", Tool: CategoryQuiz, short: true, Icon: PiSquaresFourDuotone, width: 860, tall: true },
  { id: "puzzle", Tool: Puzzle, short: true, Icon: PiGridFourDuotone, width: 900, tall: true },
  { id: "brainbreak", Tool: BrainBreak, short: true, Icon: PiFlowerLotusDuotone, width: 460 },
  { id: "attendance", Tool: Attendance, short: true, Icon: PiUserCheckDuotone, width: 680, tall: true },
  { id: "timetable", Tool: Timetable, short: true, Icon: PiCalendarDotsDuotone, width: 760, tall: true },
  { id: "lessonflow", Tool: LessonFlow, short: true, Icon: PiListChecksDuotone, width: 600, tall: true },
  { id: "aquarium", Tool: Aquarium, short: true, Icon: PiFishDuotone, width: 780, tall: true },
  { id: "badges", Tool: Badges, short: true, Icon: PiMedalDuotone, width: 780, tall: true },
  { id: "calculator", Tool: Calculator, short: true, Icon: PiCalculatorDuotone, width: 360 },
  { id: "volumemeter", Tool: VolumeMeter, short: true, Icon: PiWaveformDuotone },
  { id: "soundrecording", Tool: SoundRecording, short: true, Icon: PiMicrophoneDuotone },
  { id: "soundboard", Tool: SoundBoard, short: true, Icon: PiSpeakerHighDuotone, width: 400 },
  { id: "metronome", Tool: Metronome, short: true, Icon: PiMetronomeDuotone, width: 440, tall: true },
  { id: "camera", Tool: CameraTool, short: true, Icon: PiWebcamDuotone, width: 560 },
  { id: "pdfviewer", Tool: PdfViewer, short: true, Icon: PiFilePdfDuotone, width: 560 },
  { id: "slides", Tool: PowerPointFile, short: true, Icon: PiFilePptDuotone, width: 760, tall: true },
  { id: "word", Tool: WordFile, short: true, Icon: PiFileDocDuotone, width: 760, tall: true },
  { id: "excel", Tool: ExcelFile, short: true, Icon: PiFileXlsDuotone, width: 760, tall: true },
  { id: "chart", Tool: ChartTool, short: true, Icon: PiChartBarDuotone, width: 620, tall: true },
  { id: "mathpad", Tool: MathPad, short: true, Icon: PiFunctionDuotone, width: 600, tall: true },
  { id: "videoplayer", Tool: VideoPlayer, Icon: PiYoutubeLogoDuotone, width: 560 },
  { id: "localmedia", Tool: LocalMedia, short: true, Icon: PiFilmStripDuotone, width: 640, tall: true },
  { id: "webembed", Tool: WebEmbed, short: true, Icon: PiGlobeDuotone, width: 640 },
  { id: "qrcode", Tool: QrCode, short: true, Icon: PiQrCodeDuotone, width: 400 },
  { id: "musicplayer", Tool: MusicPlayer, short: true, Icon: PiSpotifyLogoDuotone, width: 440 },
  // The tools of Board, Lab and Studio made with modules/kit, each loaded when first opened.
  ...lazyTools,
];

// Standard emoji, grouped. Each is drawn from its Fluent Emoji picture (see utils/emoji.js).
const emojiGroups = [
  { id: "faces", emoji: "😀 😃 😄 😁 😆 😊 🙂 😉 😍 🥰 😎 🤩 🥳 😇 🤗 🤔 🤓 😮 😲 😴 😢 😭 😡 😱 🤫 🤐 😬 🙄" },
  { id: "hands", emoji: "👍 👎 👏 🙌 👋 ✋ ✌️ 🤞 👌 💪 🙏 ☝️ 👉 👈 👀 🫶" },
  { id: "symbols", emoji: "⭐ 🌟 ✨ 💯 ✅ ❌ ❓ ❗ ⚠️ ❤️ 💙 💚 💛 🔥 🎉 🏆 🥇 🎯 💡 ⏰" },
  { id: "nature", emoji: "☀️ 🌈 ☁️ 🌧️ ❄️ 🌸 🌻 🍀 🍎 🐶 🐱 🐻 🐼 🦁 🐸 🦋" },
  { id: "school", emoji: "📚 📖 ✏️ 📝 📐 📏 🎨 🎵 🔬 🌍 🧮 💻 🎒 🏫 🚌 🧩" },
].map((group) => ({ ...group, emoji: group.emoji.split(" ") }));

// Picture stickers in /public/stickers: [file, English, Turkish].
// Other languages name them under "sticker.name.<file>" in their locale file.
const stickerOptions = [
  ["medal", "Gold medal", "Altın madalya"],
  ["thumbs-up-star", "Well done star", "Aferin yıldızı"],
  ["happy", "Happy face", "Mutlu yüz"],
  ["sad", "Sad face", "Üzgün yüz"],
  ["checklist", "Task done", "Görev tamam"],
  ["dog", "Happy dog", "Neşeli köpek"],
  ["orange-cat", "Orange cat", "Sarman kedi"],
  ["tabby-cat", "Tabby cat", "Tekir kedi"],
  ["panda", "Panda", "Panda"],
  ["owl", "Reading owl", "Kitap okuyan baykuş"],
  ["dragon", "Dragon", "Ejderha"],
  ["ghost", "Ghost", "Hayalet"],
  ["student", "Hand up", "Söz isteyen öğrenci"],
  ["heart", "Heart", "Kalp"],
  ["rainbow", "Rainbow", "Gökkuşağı"],
  ["earth", "Earth", "Dünya"],
  ["moon", "Moon and stars", "Ay ve yıldızlar"],
  ["music", "Music notes", "Müzik notaları"],
  ["teacher", "Teacher", "Öğretmen"],
  ["student-thumbs", "Great job, student", "Aferin öğrenci"],
  ["shh", "Quiet please", "Sessiz olalım"],
  ["thinking", "Thinking", "Düşünen yüz"],
  ["book", "Open book", "Açık kitap"],
  ["astronaut", "Astronaut", "Astronot"],
  ["t-rex", "Little dinosaur", "Minik dinozor"],
  ["balloon", "Hot-air balloon", "Sıcak hava balonu"],
  ["bouquet", "Flowers", "Çiçek buketi"],
  ["heart-plain", "Red heart", "Kırmızı kalp"],
  ["football", "Football", "Futbol topu"],
  ["whistle", "Whistle", "Düdük"],
  ["bear", "Teddy bear", "Ayıcık"],
  ["drum", "Drum", "Davul"],
  ["bell", "Bell", "Zil"],
  ["tree", "Tree", "Ağaç"],
  ["books", "Stack of books", "Kitap kulesi"],
  ["pencil", "Pencil", "Kurşun kalem"],
  ["eraser", "Eraser", "Silgi"],
  ["math", "Maths", "Matematik"],
  ["science", "Science", "Fen bilimleri"],
  ["school-bell", "School bell", "Okul zili"],
  ["chair", "Classroom chair", "Sınıf sandalyesi"],
  ["laptop", "Laptop", "Dizüstü bilgisayar"],
  ["phone", "Phone", "Telefon"],
  ["gamepad", "Game controller", "Oyun kumandası"],
  ["chess", "Chess", "Satranç"],
  ["maze", "Maze", "Labirent"],
  ["crown", "Crown", "Taç"],
  ["angry", "Angry", "Kızgın çocuk"],
  ["daisy", "Daisy", "Papatya"],
  ["cow", "Cow", "İnek"],
  ["apple", "Apple", "Elma"],
  ["strawberry", "Strawberry", "Çilek"],
  ["banana", "Banana", "Muz"],
  ["watermelon", "Watermelon", "Karpuz"],
  ["anchor", "Anchor", "Çapa"],
  ["aquarium", "Aquarium", "Akvaryum"],
  ["coral-reef", "Coral reef", "Mercan resifi"],
  ["seashell", "Seashell", "Deniz kabuğu"],
  ["pearl", "Pearl", "İnci"],
  ["fishing-rod", "Fishing rod", "Olta"],
  ["guitar", "Guitar", "Gitar"],
  ["violin", "Violin", "Keman"],
  ["flute", "Flute", "Flüt"],
  ["piano", "Piano", "Piyano"],
  ["typewriter", "Typewriter", "Daktilo"],
  ["parachute", "Parachute", "Paraşüt"],
  ["bulldozer", "Bulldozer", "Buldozer"],
  ["panda-waving", "Waving panda", "El sallayan panda"],
  ["owl-cute", "Owl", "Baykuş"],
  ["fox", "Fox", "Tilki"],
  ["penguin", "Penguin", "Penguen"],
];

const backgroundColors = [
  { id: "white", value: "#ffffff" },
  { id: "cream", value: "#fff8e7" },
  { id: "mint", value: "#e9f8ef" },
  { id: "blue", value: "#eaf3ff" },
  { id: "lavender", value: "#f3edff" },
  { id: "pink", value: "#fff0f3" },
  { id: "lemon", value: "#fffbd1" },
  { id: "peach", value: "#ffeadb" },
  { id: "sand", value: "#f5ecdc" },
  { id: "sage", value: "#e3ecdf" },
  { id: "aqua", value: "#ddf6f4" },
  { id: "sky", value: "#d9ecfb" },
  { id: "gray", value: "#eef0f3" },
  // Two dark boards, for drawing in white or a bright colour.
  { id: "chalkboard", value: "#2f4a3c" },
  { id: "slate", value: "#26303d" },
];

// A pattern tile drawn as a small SVG, ready to use as a CSS background image.
const svgTile = (width, height, body) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}'>${body}</svg>`)}")`;

// Notebook page: ruled lines 32px apart and one red margin line near the left edge. The tile
// is far wider than any board, so the margin line is drawn only once.
const notebookTile = svgTile(6000, 32, "<path d='M0 31.5H6000' stroke='#b6cdea'/><path d='M96 0V32' stroke='#f87171' stroke-width='2'/>");
const notebookPreview = svgTile(80, 56, "<path d='M0 9.5H80M0 20.5H80M0 31.5H80M0 42.5H80M0 53.5H80' stroke='#b6cdea'/><path d='M16 0V56' stroke='#f87171' stroke-width='1.5'/>");

// Millimetre paper: a 1 cm square (40px, the same unit as the coordinate plane) with a
// line every millimetre, a stronger one every 5 mm and the strongest on the centimetre.
const millimeterTile = svgTile(40, 40,
  `<path d='${[4, 8, 12, 16, 24, 28, 32, 36].map((at) => `M${at}.5 0V40M0 ${at}.5H40`).join("")}' stroke='#fbd5b5' stroke-width='.6'/>`
  + "<path d='M20.5 0V40M0 20.5H40' stroke='#f7b584'/><path d='M.5 0V40M0 .5H40' stroke='#ee9453' stroke-width='1.2'/>");

// Big squares: 1 cm (40px, the same unit as the coordinate plane), one digit per square.
const bigGridImages = ["linear-gradient(to right, #cbd5e1 1.5px, transparent 1.5px)", "linear-gradient(to bottom, #cbd5e1 1.5px, transparent 1.5px)"];

// Isometric dot paper: dots 40px apart on a triangular lattice, in vertical columns so
// cubes are drawn with upright edges. The tile is 40·√3 wide and holds two dots.
const isometricTile = svgTile(69.282, 40, "<g fill='#94a3b8'><circle cx='17.32' cy='10' r='2'/><circle cx='51.961' cy='30' r='2'/></g>");
const isometricPreview = svgTile(27.713, 16, "<g fill='#94a3b8'><circle cx='6.928' cy='4' r='1.1'/><circle cx='20.785' cy='12' r='1.1'/></g>");

// The number line's thumbnail has a viewBox, so it scales to the thumbnail instead of tiling.
const numberLinePreview = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 48'>"
  + "<g stroke='#334155' fill='#334155'><path d='M8 24H72' stroke-width='2'/><path d='M77 24l-7-4v8z' stroke='none'/>"
  + "<path d='M8 19V29M24 19V29M40 19V29M56 19V29' stroke-width='2'/></g></svg>")}")`;

// Board patterns. `size` is the tile size on the board; `preview` overrides the menu
// thumbnail when the board version wouldn't read at thumbnail scale. The coordinate
// plane and the number line are drawn by their own components (`overlay`), since they
// need centered axes and numbers.
const backgroundPatterns = [
  { id: "plain", images: [] },
  { id: "dots", images: ["radial-gradient(circle, #94a3b8 1px, transparent 1px)"] },
  { id: "lines", images: ["linear-gradient(to bottom, transparent 23px, #cbd5e1 24px)"] },
  { id: "grid", images: ["linear-gradient(to right, #cbd5e1 1px, transparent 1px)", "linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)"] },
  { id: "bigGrid", images: bigGridImages, size: "40px 40px", preview: { image: bigGridImages.join(", "), size: "20px 20px" } },
  // Turkish primary-school handwriting guide (dik temel harf): four lines per row,
  // a dashed middle line and a red base line, with a wider gap between rows.
  { id: "handwriting", images: [`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='112'%3E%3Cg stroke-width='1.5'%3E%3Cline x1='0' y1='16' x2='40' y2='16' stroke='%2394a3b8'/%3E%3Cline x1='0' y1='40' x2='40' y2='40' stroke='%2394a3b8' stroke-dasharray='5 5'/%3E%3Cline x1='0' y1='64' x2='40' y2='64' stroke='%23ef4444' stroke-width='2'/%3E%3Cline x1='0' y1='88' x2='40' y2='88' stroke='%2394a3b8'/%3E%3C/g%3E%3C/svg%3E")`], size: "40px 112px", preview: { image: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='28'%3E%3Cg stroke-width='1'%3E%3Cline x1='0' y1='5' x2='40' y2='5' stroke='%2394a3b8'/%3E%3Cline x1='0' y1='11' x2='40' y2='11' stroke='%2394a3b8' stroke-dasharray='3 3'/%3E%3Cline x1='0' y1='17' x2='40' y2='17' stroke='%23ef4444' stroke-width='1.5'/%3E%3Cline x1='0' y1='23' x2='40' y2='23' stroke='%2394a3b8'/%3E%3C/g%3E%3C/svg%3E")`, size: "40px 28px" } },
  // Music staff: five lines 16px apart, with room between staves for notes above and below.
  { id: "staff", images: [`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='160'%3E%3Cg stroke='%2364748b' stroke-width='1.5'%3E%3Cpath d='M0 48H40'/%3E%3Cpath d='M0 64H40'/%3E%3Cpath d='M0 80H40'/%3E%3Cpath d='M0 96H40'/%3E%3Cpath d='M0 112H40'/%3E%3C/g%3E%3C/svg%3E")`], size: "40px 160px", preview: { image: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='28'%3E%3Cg stroke='%2364748b' stroke-width='1'%3E%3Cpath d='M0 6H40'/%3E%3Cpath d='M0 10H40'/%3E%3Cpath d='M0 14H40'/%3E%3Cpath d='M0 18H40'/%3E%3Cpath d='M0 22H40'/%3E%3C/g%3E%3C/svg%3E")`, size: "40px 28px" } },
  { id: "notebook", images: [notebookTile], size: "6000px 32px", preview: { image: notebookPreview, size: "100% 100%" } },
  { id: "millimeter", images: [millimeterTile], size: "40px 40px", preview: { image: millimeterTile, size: "40px 40px" } },
  { id: "isometric", images: [isometricTile], size: "69.282px 40px", preview: { image: isometricPreview, size: "27.713px 16px" } },
  { id: "coordinate", images: [], overlay: CoordinatePlane, preview: { image: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='48'%3E%3Cg stroke='%23cbd5e1'%3E%3Cpath d='M8 0V48M16 0V48M24 0V48M32 0V48M48 0V48M56 0V48M64 0V48M72 0V48M0 8H80M0 16H80M0 32H80M0 40H80'/%3E%3C/g%3E%3Cg stroke='%23334155' stroke-width='2'%3E%3Cpath d='M0 24H80M40 0V48'/%3E%3C/g%3E%3C/svg%3E")`, size: "cover" } },
  { id: "numberLine", images: [], overlay: NumberLine, preview: { image: numberLinePreview, size: "100% 100%" } },
];

// Ready-made pictures in /public/backgrounds (full size) and /thumbs (previews): [file, English, Turkish].
// Other languages name them under "bg.name.<file>" in their locale file.
const backgroundPictures = [
  ["whiteboard-classroom", "Whiteboard classroom", "Beyaz tahtalı sınıf"],
  ["green-chalkboard", "Green chalkboard", "Yeşil kara tahta"],
  ["smartboard", "Smartboard", "Akıllı tahta"],
  ["reading-corner", "Reading corner", "Okuma köşesi"],
  ["music-lesson", "Music lesson", "Müzik dersi"],
  ["music-orchestra", "Orchestra", "Orkestra"],
  ["music-circle", "Music circle", "Müzik çemberi"],
  ["music-workshop", "Music workshop", "Müzik atölyesi"],
  ["sunrise", "Sunrise", "Gün doğumu"],
  ["sunny-day", "Sunny day", "Güneşli gün"],
  ["sunset", "Sunset", "Gün batımı"],
  ["starry-night", "Starry night", "Yıldızlı gece"],
  ["galaxy", "Galaxy", "Galaksi"],
  ["solar-system", "Solar system", "Güneş sistemi"],
  ["moon-astronaut", "Astronaut on the Moon", "Ay'da astronot"],
  ["moon-base", "Moon base", "Ay üssü"],
  ["space-station", "Space station", "Uzay istasyonu"],
  ["science-lab", "Science lab", "Fen laboratuvarı"],
  ["coding", "Coding", "Kodlama"],
  ["robot-workshop", "Robot workshop", "Robot atölyesi"],
  ["school", "School", "Okul"],
  ["library", "Library", "Kütüphane"],
  ["art-studio", "Art studio", "Sanat atölyesi"],
  ["math-garden", "Maths corner", "Matematik köşesi"],
  ["geography", "Geography", "Coğrafya"],
  ["history", "History", "Tarih"],
  ["vegetable-garden", "Vegetable garden", "Sebze bahçesi"],
  ["city-traffic", "Town street", "Trafik ve şehir"],
  ["paper", "Paper", "Kâğıt"],
  ["pastel", "Pastel", "Pastel"],
  ["pastel-circles", "Pastel circles", "Pastel daireler"],
  ["memphis", "Memphis", "Memphis"],
  ["soft-waves", "Soft waves", "Yumuşak dalgalar"],
  ["triangles", "Triangles", "Üçgenler"],
  ["blobs", "Soft shapes", "Organik şekiller"],
  ["bauhaus", "Bauhaus", "Bauhaus"],
  ["confetti", "Confetti", "Konfeti"],
  ["hexagons", "Honeycomb", "Bal peteği"],
  ["paper-layers", "Paper layers", "Kâğıt katmanlar"],
  ["line-art", "Line art", "İnce çizgiler"],
  ["navy-geo", "Navy and gold", "Lacivert ve altın"],
  ["dark-green", "Dark green", "Koyu yeşil"],
  ["purple-shapes", "Purple shapes", "Mor şekiller"],
  ["sunrise-gradient", "Peach and lilac", "Şeftali ve lila"],
  ["ocean-gradient", "Aqua and blue", "Su ve mavi"],
  ["chalkboard", "Chalkboard", "Kara tahta"],
  ["notebook", "Notebook page", "Defter sayfası"],
  ["cork-board", "Cork board", "Mantar pano"],
  ["flag-board", "Flag board", "Bayraklı pano"],
  ["celebration", "Party board", "Kutlama panosu"],
  ["spring-meadow", "Spring meadow", "Bahar çayırı"],
  ["flower-meadow", "Flower meadow", "Çiçekli kır"],
  ["spring-garden", "Spring garden", "Bahar bahçesi"],
  ["farm", "Farm", "Çiftlik"],
  ["safari", "Safari", "Safari"],
  ["dinosaur-valley", "Dinosaur valley", "Dinozor vadisi"],
  ["underwater", "Under the sea", "Deniz altı"],
  ["sunny-valley", "Sunny valley", "Güneşli vadi"],
  ["mountain-lake", "Mountain lake", "Dağ gölü"],
  ["river", "River", "Nehir"],
  ["lighthouse", "Lighthouse", "Deniz feneri"],
  ["autumn", "Autumn", "Sonbahar"],
  ["autumn-forest", "Autumn forest", "Sonbahar ormanı"],
  ["winter", "Winter", "Kış"],
  ["snowman", "Snowman", "Kardan adam"],
  ["winter-play", "Winter play", "Karda oyun"],
  ["snowy-village", "Snowy village", "Karlı köy"],
  ["rainy-day", "Rainy day", "Yağmurlu gün"],
  ["seaside", "Seaside", "Deniz kenarı"],
  ["beach", "Beach", "Kumsal"],
  ["four-seasons", "Four seasons", "Dört mevsim"],
  ["moonlit-camp", "Moonlit camp", "Ay ışığında kamp"],
  ["new-year", "New Year", "Yeni yıl"],
  ["halloween", "Halloween", "Cadılar Bayramı"],
  ["halloween-pumpkins", "Pumpkins", "Balkabakları"],
  ["rainbow", "Rainbow", "Gökkuşağı"],
  ["celebration-stars", "Stars", "Yıldızlar"],
  ["success", "Success", "Başarı"],
  ["april-23", "23 April", "23 Nisan"],
  ["republic-day", "Republic Day", "Cumhuriyet Bayramı"],
  ["may-19", "19 May", "19 Mayıs"],
  ["teachers-day", "Teachers' Day", "Öğretmenler Günü"],
  ["holiday", "Holiday table", "Bayram sofrası"],
];

// `module`: "board", "lab" or "studio". The three share this page, its boards with all that is on
// them, the open tools and the pairing; each has its own tools to choose from and its own toolbar.
const kindOf = (id) => (moduleOf(id) === "board" ? "tools" : moduleOf(id));
const SpaceBoard = ({ active, module }) => {
  const visibility = useVisibility();
  const { room, online } = usePair();
  // Only while the page is in view: the others (sign in, classes) keep the teacher's colours.
  useEffect(() => {
    setModuleTheme(active ? moduleLook[module].theme : null);
    return () => setModuleTheme(null);
  }, [active, module]);
  // A screen that only watches has no buttons of its own.
  const watching = room?.role === "view";
  // Presentation lock: the board can be looked at and its tools used, but nothing is moved,
  // written or opened by a stray touch. It opens by holding the lock (or with the keyboard).
  const [locked, setLocked] = useState(false);
  const holdLock = useRef(null);
  const lockHandlers = locked ? {
    onPointerDown: () => { clearTimeout(holdLock.current); holdLock.current = setTimeout(() => setLocked(false), 800); },
    onPointerUp: () => clearTimeout(holdLock.current),
    onPointerLeave: () => clearTimeout(holdLock.current),
    onPointerCancel: () => clearTimeout(holdLock.current),
    onContextMenu: (event) => event.preventDefault(),
    onClick: (event) => { if (event.detail === 0) setLocked(false); },
  } : { onClick: () => { setTray(null); setShowSettings(false); setShowBoards(false); setShowLayers(false); setShowSpotlight(false); setLocked(true); } };
  const place = useRef({ active, module });
  place.current = { active, module };
  useEffect(() => { holdFrames(!active); return () => holdFrames(false); }, [active]);
  // The module picked here that the room's owner has yet to go to: {id, at}.
  const pickedModule = useRef(null);
  const [backgroundColor, setBackgroundColor] = useState("#ffffff");
  const [backgroundPattern, setBackgroundPattern] = useState("dots");
  const [backgroundImage, setBackgroundImage] = useState(null);
  // A picture the teacher uploaded is kept as a file so it can be saved with the board.
  const [backgroundBlob, setBackgroundBlob] = useState(null);
  // The menu open at the top corner: true for settings, "profile" for the avatar's.
  const [showSettings, setShowSettings] = useState(false);
  // Tool search: find any tool by name or by what it does, in either language's letters.
  // The filter typed into the "All tools" panel; it starts empty each time the panel opens.
  const [launcherQuery, setLauncherQuery] = useState("");
  // Whether the panel has more tools below the fold, so it can say so.
  const launcherRef = useRef(null);
  const [launcherMore, setLauncherMore] = useState(false);
  // All tools over the whole board; closing the window brings it back to its own size.
  const [launcherWide, setLauncherWide] = useState(false);
  const updateLauncherMore = () => {
    const panel = launcherRef.current;
    setLauncherMore(Boolean(panel) && panel.scrollTop + panel.clientHeight < panel.scrollHeight - 24);
  };
  const { lang, setLang, dir, t, has } = useI18n();
  const account = useAccount();
  const [themeOpen, setThemeOpen] = useState(false);
  // On the free plan most of the Background panel is Pro; a locked choice opens the Pro window.
  const bgLimited = limitsEnabled && account.user?.plan !== "pro";
  const proOnly = (free, action) => (bgLimited && !free ? () => openDialog("pro") : action);
  const theme = useTheme();
  // The name of a sticker or background picture ([file, English, Turkish]) in the current language.
  const localName = (item, prefix) => {
    if (lang === "tr") return item[2];
    const key = `${prefix}.${item[0]}`;
    return has(key) ? t(key) : item[1];
  };
  const [showToolbar, setShowToolbar] = useState(true);
  // The toolbar is the teacher's own: which tools are in it and in what order. (Called
  // favourites below; older saves only listed the pinned tools, before the board's own.)
  // Only a toolbar the teacher arranged is kept; until then everyone gets the current default.
  const [docks, setDocks] = useState(() => ofEach(loadDock));
  const favorites = docks[module];
  const setDock = (update) => setDocks((all) => ({ ...all, [module]: typeof update === "function" ? update(all[module]) : update }));
  const [recents, setRecents] = useState(() => ofEach(loadRecent));
  const noteRecent = (id) => setRecents((all) => {
    const list = [id, ...all[module].filter((one) => one !== id)].slice(0, 6);
    try {
      localStorage.setItem(recentKey(module), JSON.stringify(list));
    } catch {
      // Remembered for this visit.
    }
    return { ...all, [module]: list };
  });
  // The one group shown in "All tools", when a group was chosen.
  const [launcherGroup, setLauncherGroup] = useState(null);
  const [stage, setStage] = useState(readStage);
  const pickStage = (next) => { setStage(next); keepStage(next); setLauncherGroup(null); };
  useEffect(() => setLauncherGroup(null), [module]);
  const dockChanged = useRef(false);
  const setFavorites = (update) => {
    dockChanged.current = true;
    setDock(update);
  };
  useEffect(() => {
    if (!dockChanged.current) return;
    try {
      if (sameList(favorites, defaultDocks[module])) localStorage.removeItem(dockKey(module));
      else localStorage.setItem(dockKey(module), JSON.stringify(favorites));
    } catch {
      // Private mode or full storage: the toolbar lasts for this visit only.
    }
  }, [favorites, module]);
  // Edit mode: tools wiggle, can be dragged into a new order or taken off with "−".
  const [editingDock, setEditingDock] = useState(false);
  const [draggingId, setDraggingId] = useState(null);
  // A short note after pinning from the dock, where nothing else shows that it worked.
  const [favoriteNote, setFavoriteNote] = useState(null);
  useEffect(() => {
    if (!favoriteNote) return undefined;
    const timer = setTimeout(() => setFavoriteNote(null), 3200);
    return () => clearTimeout(timer);
  }, [favoriteNote]);
  const toggleFavorite = (item) => {
    setFavorites((list) => (list.includes(item.id) ? list.filter((id) => id !== item.id) : [...list, item.id]));
  };
  // `withNote` shows how arranging works; the "All tools" panel has its own line for that.
  const startEditing = (withNote = true) => {
    setShowToolbar(true);
    setEditingDock(true);
    if (withNote) setFavoriteNote({ key: Date.now(), text: t("dockEdit.hint") });
  };
  // Press and hold a tool (touch) or right-click it (mouse) to start arranging the toolbar.
  const holdRef = useRef({ timer: null, fired: false, x: 0, y: 0 });
  const holdHandlers = () => ({
    onPointerDown: (event) => {
      const hold = holdRef.current;
      hold.fired = false;
      clearTimeout(hold.timer);
      if (event.pointerType === "mouse") return;
      hold.x = event.clientX;
      hold.y = event.clientY;
      hold.timer = setTimeout(() => {
        hold.fired = true;
        navigator.vibrate?.(15);
        startEditing();
      }, 520);
    },
    onPointerMove: (event) => {
      const hold = holdRef.current;
      if (Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > 10) clearTimeout(hold.timer);
    },
    onPointerUp: () => clearTimeout(holdRef.current.timer),
    onPointerLeave: () => clearTimeout(holdRef.current.timer),
    onPointerCancel: () => clearTimeout(holdRef.current.timer),
    onContextMenu: (event) => {
      event.preventDefault();
      // A long touch also fires this on some phones; the hold already did the work.
      if (holdRef.current.fired) return;
      startEditing();
    },
  });
  // Where the dock sits: along the bottom, or as a column on the left (under the name)
  // or right. Phones always get the bottom dock; a side column would eat the screen.
  const [dockChoice, setDockChoice] = useState(() => {
    try {
      const saved = localStorage.getItem("ftt-dock-side");
      if (dockSides.includes(saved)) return saved;
    } catch {
      // Unreadable storage: bottom.
    }
    return "bottom";
  });
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 640px)").matches);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 640px)");
    const update = () => setWide(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const dockSide = wide ? dockChoice : "bottom";
  const vertical = dockSide !== "bottom";
  const chooseDockSide = (side) => {
    setDockChoice(side);
    try {
      localStorage.setItem("ftt-dock-side", side);
    } catch {
      // Kept for this visit only.
    }
  };
  // Sync brought another toolbar from the account: show it without a reload.
  useEffect(() => {
    const synced = (event) => {
      if (MODULES.some((id) => event.detail.includes(dockKey(id)))) {
        dockChanged.current = false;
        setDocks(ofEach(loadDock));
      }
      const side = localStorage.getItem("ftt-dock-side");
      if (event.detail.includes("ftt-dock-side")) setDockChoice(dockSides.includes(side) ? side : "bottom");
    };
    window.addEventListener("ftt-synced", synced);
    return () => window.removeEventListener("ftt-synced", synced);
  }, []);
  // What sits just above the dock: the drawing bar, a picker, or nothing.
  const [tray, setTray] = useState(null);
  const [started, setStarted] = useState(false);
  // How many times the board was reset in this visit; each reset shows the welcome again.
  const [resets, setResets] = useState(0);
  const [showTrafficLight, setShowTrafficLight] = useState(false);
  const [stickerTab, setStickerTab] = useState("pictures");
  const [backgroundTab, setBackgroundTab] = useState("pattern");
  const [texts, setTexts] = useState([]);
  const [stickers, setStickers] = useState([]);
  const [shapes, setShapes] = useState([]);
  const [notes, setNotes] = useState([]);
  const nextNoteId = useRef(0);
  const nextShapeId = useRef(0);
  const [images, setImages] = useState([]);
  // "My pictures": everything added before, ready to add again; [{ id, blob, url }].
  const [library, setLibrary] = useState([]);
  const [libraryDelete, setLibraryDelete] = useState(null);
  const [links, setLinks] = useState([]);
  const [linkDraft, setLinkDraft] = useState({ url: "", title: "", error: false });
  const nextLinkId = useRef(0);
  // Videos, pages and PDFs on the board, added from a paired phone.
  const [media, setMedia] = useState([]);
  const nextMediaId = useRef(0);
  const [trafficStart, setTrafficStart] = useState(null);
  // Single things switched on and off from the dock (curtain, ruler, protractor): null
  // while off, otherwise where and how big they start.
  const [boardTools, setBoardTools] = useState({ curtain: null, ruler: null, protractor: null });
  // The spotlight is only for the moment; it is never saved with the board.
  const [showSpotlight, setShowSpotlight] = useState(false);
  useShare("tool:spot-on", { showSpotlight }, { showSpotlight: setShowSpotlight });
  // Saving: the board loads what was saved on this device, then saves every change.
  const [loaded, setLoaded] = useState(false);
  const [boardKey, setBoardKey] = useState(0);
  const [initialInk, setInitialInk] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  // Boards: several side by side, like desktops, with one in view at a time. `boards`
  // lists them in order, with a small picture of each for the board strip.
  const [boards, setBoards] = useState({ ids: [FIRST_BOARD], active: FIRST_BOARD, thumbs: {} });
  const boardsRef = useRef(boards);
  const activeBoard = useRef(FIRST_BOARD);
  const switching = useRef(false);
  const [showBoards, setShowBoards] = useState(false);
  const [boardDelete, setBoardDelete] = useState(null);
  // The picture taken of the board in view when the strip opened (a promise).
  const freshThumb = useRef(null);
  const stripRef = useRef(null);
  const boardDrag = useRef(null);
  const skipBoardClick = useRef(false);
  const [draggingBoard, setDraggingBoard] = useState(null);
  // Widgets report their latest position/size/text here; reading it does not re-render.
  const live = useRef({ texts: {}, stickers: {}, shapes: {}, notes: {}, images: {}, links: {}, media: {}, traffic: null, curtain: null, ruler: null, protractor: null });
  const drawApi = useRef(null);
  const saveTimer = useRef(null);
  const latest = useRef(null);
  const nextImageId = useRef(0);
  const [panels, setPanels] = useState([]);
  const [layout, setLayout] = useState({ version: 0, tiles: {} });
  const { search } = useLocation();
  const navigate = useNavigate();
  // A tool asked for by the page's address, so pairing does not close it while it starts.
  const linked = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // A dot on the About button while there is an update this browser has not seen.
  const [unseenUpdate] = useState(hasUnseenUpdate);
  const [fullscreenError, setFullscreenError] = useState(false);
  // Alarms set on the clock ring here, whether the clock is open or not.
  const alarm = useAlarmRinger();
  // Saving the board as a picture: null, "busy" or "failed".
  const [snapshot, setSnapshot] = useState(null);
  const boardRef = useRef(null);
  const dockRef = useRef(null);
  const dockFrameRef = useRef(null);
  // Clean board: the name, the top-right buttons and the dock fade out while the mouse
  // rests, and come back with any movement, tap or key press.
  const [headerIdle, setHeaderIdle] = useState(false);
  const keepHeader = useRef(false);
  // Which ends of the dock have tools scrolled out of view; arrows only show for those.
  const [dockOverflow, setDockOverflow] = useState({ left: false, right: false });
  const mediaInputRef = useRef(null);
  const backgroundInputRef = useRef(null);
  const nextTextId = useRef(0);
  const nextStickerId = useRef(0);
  const drawing = tray === "draw";
  // What is on the board by kind, for showing and hiding (modules/Layers.jsx).
  const openTools = panels.filter((id) => toolOn(id, visibility));
  const counts = {
    ink: drawApi.current && !drawApi.current.isEmpty() ? 1 : 0,
    texts: texts.length + notes.length,
    pictures: images.length + stickers.length,
    shapes: shapes.length,
    media: links.length + media.length,
    tools: openTools.filter((id) => kindOf(id) === "tools").length + [showTrafficLight, boardTools.curtain, boardTools.ruler, boardTools.protractor].filter(Boolean).length,
    lab: openTools.filter((id) => kindOf(id) === "lab").length,
    studio: openTools.filter((id) => kindOf(id) === "studio").length,
  };
  const layers = useLayers(counts, `${loaded} ${boards.active} ${boardKey}`);
  const [showLayers, setShowLayers] = useState(false);
  const { show: showLayer } = layers;
  useEffect(() => {
    if (drawing) showLayer("ink");
    // Only when the pen is taken up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawing]);

  const raise = (id) => setPanels((items) => items.at(-1) === id ? items : [...items.filter((item) => item !== id), id]);
  // A tool's content is one per device: while another board has the tool open, it is that board's and stays.
  // The modules' own tools keep what was prepared in them; they have a reset button.
  const addTool = async (id) => {
    if (!infoOf(id)) {
      const index = await loadBoardIndex();
      const others = await Promise.all(index.ids.filter((other) => other !== index.active).map((other) => loadBoard(other)));
      if (!others.some((other) => other?.panels?.includes(id))) startEmpty(id);
    }
    // Its size and place too: the pairing's copy and a tile "arrange tools" gave it.
    publish(`panel:${id}`, null);
    setLayout((current) => (current?.tiles?.[id] ? { ...current, tiles: { ...current.tiles, [id]: undefined } } : current));
    raise(id);
  };
  const bringToFront = (id) => {
    layers.show(kindOf(id));
    return panels.includes(id) ? raise(id) : addTool(id);
  };
  // A tool added from the phone: the phone lets the pairing's copy go, this board its own.
  useEffect(() => onRemote((changes) => {
    for (const { key, value } of changes) {
      if (value === null) Object.keys(ownStore).filter((id) => lastUse[id]?.includes(key)).forEach(forget);
    }
  }), []);

  // Tiles the open tools into an even grid between the header and the dock.
  const arrangePanels = () => {
    const board = boardRef.current;
    if (!board || panels.length < 2) return;
    const gap = 12;
    const top = 84;
    const boardBox = board.getBoundingClientRect();
    const frame = dockRef.current?.closest(".dock-frame");
    const frameBox = frame && !frame.hidden ? frame.getBoundingClientRect() : null;
    // The tiles fill the space the dock leaves free: above it, or beside it.
    const left = dockSide === "left" && frameBox ? frameBox.right - boardBox.left : 0;
    const right = dockSide === "right" && frameBox ? boardBox.right - frameBox.left : 0;
    const bottom = dockSide === "bottom" ? (frameBox ? boardBox.bottom - frameBox.top : 100) : 0;
    const width = board.clientWidth - left - right;
    const height = Math.max(240, board.clientHeight - bottom - top - gap);
    const count = panels.length;
    const columns = Math.max(1, Math.min(count, Math.floor((width - gap) / (300 + gap)), Math.ceil(Math.sqrt(count * (width / height)))));
    const rows = Math.ceil(count / columns);
    const tileW = (width - gap * (columns + 1)) / columns;
    const tileH = (height - gap * (rows - 1)) / rows;
    const tiles = {};
    panels.forEach((id, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      tiles[id] = { x: left + gap + column * (tileW + gap), y: top + row * (tileH + gap), w: Math.floor(tileW), h: Math.floor(tileH) };
    });
    setLayout((current) => ({ version: current.version + 1, tiles }));
  };

  const closePanel = (id) => {
    trackClose(id);
    setPanels((items) => items.filter((item) => item !== id));
  };

  // `/lab?tool=…` opens that tool.
  useEffect(() => {
    if (!active || !loaded) return;
    const id = new URLSearchParams(search).get("tool");
    if (!id) return;
    if (!toolOn(id)) toast(t("module.toolOff"));
    else if (classTools.some((tool) => tool.id === id)) {
      trackOpen(id);
      linked.current = { id, at: Date.now() };
      bringToFront(id);
      setStarted(true);
    }
    navigate(`/${module}`, { replace: true });
    // bringToFront reads the open tools of this render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, navigate, search, loaded, module]);

  useEffect(() => {
    const updateFullscreen = () => setIsFullscreen(document.fullscreenElement === boardRef.current);
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => document.removeEventListener("fullscreenchange", updateFullscreen);
  }, []);

  useEffect(() => {
    return () => {
      if (backgroundImage?.startsWith("blob:")) URL.revokeObjectURL(backgroundImage);
    };
  }, [backgroundImage]);

  // Pickers close on Escape or a touch anywhere else, like any menu.
  useEffect(() => {
    const dismiss = (event) => {
      if (event.type === "keydown" ? event.key !== "Escape" : event.target.closest("[data-popover]")) return;
      if (event.type === "keydown") setEditingDock(false);
      setShowSettings(false);
      setShowBoards(false);
      setShowLayers(false);
      setTray((open) => open === "draw" && event.type !== "keydown" ? open : null);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, []);

  useEffect(() => {
    const dock = dockRef.current;
    if (!dock || !showToolbar) return;
    // "left"/"right" mean the start and end of the dock: top and bottom when it is a column,
    // right and left when the page reads right to left (scrollLeft then counts down from 0).
    const update = () => {
      const max = vertical ? dock.scrollHeight - dock.clientHeight : dock.scrollWidth - dock.clientWidth;
      const at = vertical ? dock.scrollTop : Math.abs(dock.scrollLeft);
      setDockOverflow({ left: at > 4, right: at < max - 4 });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(dock);
    dock.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      dock.removeEventListener("scroll", update);
    };
  }, [showToolbar, vertical, dir]);

  // Nothing hides while a picker, the drawing bar or settings is open.
  keepHeader.current = showSettings || showBoards || showLayers || tray !== null;

  // Ctrl+K / ⌘K opens "All tools", ready to type into, from anywhere on the board.
  useEffect(() => {
    const onKey = (event) => {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      setShowSettings(false);
      setShowToolbar(true);
      setLauncherQuery("");
      setTray("all");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    let timer;
    const rest = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const bars = [...(boardRef.current?.querySelectorAll(".board-header, .board-dock-wrap") ?? [])];
        // Stay while something is open, or while the pointer or focus is on the buttons.
        const inUse = bars.some((bar) => bar.matches(":hover") || bar.contains(document.activeElement));
        if (keepHeader.current || inUse) rest();
        else setHeaderIdle(true);
      }, 3000);
    };
    const wake = () => {
      setHeaderIdle(false);
      rest();
    };
    rest();
    const events = ["pointermove", "pointerdown", "keydown"];
    events.forEach((name) => window.addEventListener(name, wake, { passive: true }));
    return () => {
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, wake));
    };
  }, []);

  const scrollDock = (direction) => {
    const dock = dockRef.current;
    dock.scrollBy(vertical
      ? { top: direction * dock.clientHeight * 0.7, behavior: "smooth" }
      : { left: direction * (dir === "rtl" ? -1 : 1) * dock.clientWidth * 0.7, behavior: "smooth" });
  };

  const toggleFullscreen = async () => {
    setFullscreenError(false);
    try {
      if (isFullscreen) await document.exitFullscreen();
      else await boardRef.current.requestFullscreen();
    } catch {
      setFullscreenError(true);
    }
  };

  // Saves what is on the board as a PNG: the background, drawings, things and open tools,
  // without the header, the dock and the selection handles. Embedded pages (YouTube, web
  // pages) come out blank, as browsers do not let a page copy them.
  const skipInSnapshot = ".plan-bar, .board-header, .board-dock-wrap, .board-corner, .boards-strip, .board-notice, .board-popover, .widget-handle, .corner-resize, .shape-bar, .sticky-bar, .text-toolbar, .board-media iframe";
  const saveSnapshot = async () => {
    if (snapshot === "busy") return;
    setSnapshot("busy");
    const board = boardRef.current;
    // Let the board drop its selection outlines first (see data-snapshot in the CSS).
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    try {
      const options = {
        pixelRatio: Math.min(2, window.devicePixelRatio || 1),
        backgroundColor,
        cacheBust: true,
        filter: (node) => !(node instanceof Element && node.matches(skipInSnapshot)),
      };
      let url;
      try {
        url = await toPng(board, options);
      } catch {
        // A picture or font that cannot be read (another site's) stops the copy; try without fonts and pictures from elsewhere.
        url = await toPng(board, { ...options, skipFonts: true, imagePlaceholder: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" });
      }
      const now = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      const link = document.createElement("a");
      link.href = url;
      link.download = `${t("board.snapshotName")}-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.png`;
      link.click();
      setSnapshot(null);
    } catch {
      setSnapshot("failed");
      setTimeout(() => setSnapshot((value) => (value === "failed" ? null : value)), 4000);
    }
  };

  // Every board as one PDF, a page each. The open tools belong to no board and
  // stay out. Each board is shown for a moment to be pictured; then the one in view is back.
  const exportBoards = async () => {
    if (snapshot === "busy" || switching.current) return;
    setShowBoards(false);
    setSnapshot("busy");
    const from = activeBoard.current;
    let problem = false;
    try {
      const pages = [];
      for (const id of boardsRef.current.ids) {
        if (id !== activeBoard.current) await showBoard(id, boardsRef.current);
        if (activeBoard.current !== id) throw new Error("board");
        await new Promise((resolve) => setTimeout(resolve, 900));
        const board = boardRef.current;
        const options = {
          pixelRatio: Math.min(2, window.devicePixelRatio || 1), quality: 0.92, backgroundColor: latest.current.backgroundColor,
          filter: (node) => !(node instanceof Element && node.matches(`${skipInSnapshot}, .classroom-panel, .board-hint`)),
        };
        const jpeg = await toJpeg(board, options).catch(() => toJpeg(board, { ...options, skipFonts: true, imagePlaceholder: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" }));
        pages.push({ jpeg, width: 842, height: Math.round((842 * board.clientHeight) / board.clientWidth) });
      }
      download(fileName(`${t("board.snapshotName")}-${new Date().toISOString().slice(0, 10)}`, "pdf"), pdfOf(pages));
    } catch {
      problem = true;
    }
    if (activeBoard.current !== from) await showBoard(from, boardsRef.current);
    setSnapshot(problem ? "failed" : null);
    if (problem) setTimeout(() => setSnapshot((value) => (value === "failed" ? null : value)), 4000);
  };

  const exitFullscreen = () => {
    if (isFullscreen) document.exitFullscreen().catch(() => {});
  };

  // New things land mid-board, in clear view, each a little offset from the last.
  const spot = (width, height, step) => ({
    x: Math.max(16, (boardRef.current.clientWidth - width) / 2 + step),
    y: Math.max(88, (boardRef.current.clientHeight - height) / 2 - 48 + step),
  });

  const removeBoardTool = (kind) => {
    live.current[kind] = null;
    setBoardTools((tools) => ({ ...tools, [kind]: null }));
  };

  // Curtain, ruler and protractor open mid-board, sized to the board they open on.
  const toggleBoardTool = (kind) => {
    if (boardTools[kind]) {
      removeBoardTool(kind);
      return;
    }
    const board = boardRef.current;
    const start = {
      curtain: () => {
        const w = Math.min(720, Math.round(board.clientWidth * 0.6));
        const h = Math.min(420, Math.round(board.clientHeight * 0.45));
        return { ...spot(w, h, 0), w, h };
      },
      ruler: () => {
        const length = Math.min(600, Math.floor((board.clientWidth - 120) / 40) * 40);
        return { x: Math.round((board.clientWidth - length) / 2), y: Math.max(96, Math.round(board.clientHeight / 2 - 190)), angle: 0, length };
      },
      protractor: () => ({ x: Math.round(board.clientWidth / 2), y: Math.round(board.clientHeight / 2 + 130), angle: 0, length: Math.min(220, Math.round(board.clientWidth * 0.36)) }),
    }[kind]();
    setBoardTools((tools) => ({ ...tools, [kind]: start }));
  };

  const handleAddText = () => {
    const id = nextTextId.current++;
    setTexts((items) => [...items, { id, ...spot(360, 61, (id % 5) * 20) }]);
    setTray(null);
  };

  const handleDeleteText = (id) => {
    delete live.current.texts[id];
    setTexts((items) => items.filter((text) => text.id !== id));
  };

  const addSticker = ([file, en, tr]) => {
    const id = nextStickerId.current++;
    setStickers((items) => [...items, { file, en, tr, id, ...spot(160, 170, (id % 5) * 24) }]);
    setTray(null);
  };

  const addShape = (kind, from) => {
    const id = nextShapeId.current++;
    const [w, h] = shapeKinds[kind].size;
    const place = from ? { ...from, x: from.x + 28, y: from.y + 28 } : spot(w, h, (id % 5) * 24);
    setShapes((items) => [...items, { kind, id, ...place }]);
    if (!from) setTray(null);
  };

  const removeShape = (id) => {
    delete live.current.shapes[id];
    setShapes((items) => items.filter((item) => item.id !== id));
  };

  // A line or figure drawn with the pen's tools; answers with the way to take it back.
  const addDrawnShape = (shape) => {
    const id = nextShapeId.current++;
    setShapes((items) => [...items, { ...shape, id }]);
    return () => removeShape(id);
  };

  // A text started with the drawing bar's text tool, where the board was tapped; answers with
  // the way to take it back (undo).
  const addDrawnText = ({ x, y, color, fontSize }) => {
    const id = nextTextId.current++;
    setTexts((items) => [...items, { id, x: Math.max(0, x), y: Math.max(0, y), width: 360, fontSize, color }]);
    return () => handleDeleteText(id);
  };

  // Each new note takes the next paper colour, so a few in a row are easy to tell apart.
  const addNote = (from) => {
    const id = nextNoteId.current++;
    const place = from
      ? { ...from, x: from.x + 28, y: from.y + 28, tilt: undefined }
      : { ...spot(220, 220, (id % 5) * 26), color: noteColors[id % noteColors.length][1], text: "" };
    setNotes((items) => [...items, { id, fresh: !from, ...place }]);
    setTray(null);
  };

  const addEmoji = (emoji) => {
    const id = nextStickerId.current++;
    setStickers((items) => [...items, { emoji, id, size: 120, ...spot(120, 120, (id % 5) * 24) }]);
    setTray(null);
  };

  const addLink = (event) => {
    event.preventDefault();
    const url = normalizeUrl(linkDraft.url);
    if (!url) {
      setLinkDraft((draft) => ({ ...draft, error: true }));
      return;
    }
    const id = nextLinkId.current++;
    setLinks((items) => [...items, { id, url, title: linkDraft.title.trim(), ...spot(420, 84, (id % 5) * 20) }]);
    setLinkDraft({ url: "", title: "", error: false });
    setTray(null);
    remember("link", "link", linkDraft.title.trim() || hostOf(url), { link: url });
  };

  const keepPicture = async (file) => {
    const item = await addToLibrary(file);
    if (item) setLibrary((items) => [{ ...item, url: URL.createObjectURL(item.blob) }, ...items]);
  };

  // `fromLibrary` pictures are already remembered; new ones are kept for next time.
  const addImage = (file, fromLibrary = false) => {
    const id = nextImageId.current++;
    setImages((items) => [...items, { id, blob: file, url: URL.createObjectURL(file), size: 320, ...spot(320, 240, (id % 5) * 20) }]);
    if (!fromLibrary) {
      keepPicture(file);
      // Camera snapshots all share one made-up name: nothing to look back on.
      if (file.name && file.name !== "camera.jpg") remember("image", "image", file.name);
    }
  };

  useEffect(() => {
    let cancelled = false;
    listLibrary().then((items) => {
      if (!cancelled) setLibrary(items.map((item) => ({ ...item, url: URL.createObjectURL(item.blob) })));
    });
    return () => { cancelled = true; };
  }, []);

  const forgetPicture = async () => {
    const item = libraryDelete;
    setLibraryDelete(null);
    if (!item) return;
    await removeFromLibrary(item.id);
    URL.revokeObjectURL(item.url);
    setLibrary((items) => items.filter((entry) => entry.id !== item.id));
  };

  // Camera snapshots arrive as files and land on the board like any added picture.
  useEffect(() => {
    const onImage = (event) => addImage(event.detail);
    window.addEventListener(ADD_IMAGE_EVENT, onImage);
    return () => window.removeEventListener(ADD_IMAGE_EVENT, onImage);
    // addImage only reads refs and setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // A tool to open, or a picture of one to put on the board (modules/kit/ui.jsx).
  useEffect(() => {
    const onSend = ({ detail }) => {
      if (detail.tool) navigate(`/${place.current.module}?tool=${detail.tool}`);
      else addImage(detail.picture, true);
    };
    window.addEventListener("tt-send", onSend);
    return () => window.removeEventListener("tt-send", onSend);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const deleteImage = (id) => {
    delete live.current.images[id];
    setImages((items) => items.filter((image) => {
      if (image.id === id) URL.revokeObjectURL(image.url);
      return image.id !== id;
    }));
  };

  // --- Saving -----------------------------------------------------------

  latest.current = { backgroundColor, backgroundPattern, backgroundImage, backgroundBlob, texts, stickers, shapes, notes, images, links, media, showTrafficLight, boardTools, panels };

  // Undo and redo for the whole board. Each save is a step (boardSteps.js).
  const inkMark = useRef(0);
  const inkCount = useRef(0);
  const steps = useBoardSteps();
  const stepBoard = async (way) => {
    if (switching.current || room || watching || locked) return;
    switching.current = true;
    try {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
      await persist();
      const entry = steps.move(activeBoard.current, way);
      if (!entry) return;
      inkMark.current = entry.mark;
      inkDirty.current = true;
      blankBoard();
      applyBoard(entry.saved, false);
      setBoardKey((key) => key + 1);
      // The drawing takes a moment to be put back; nothing is saved meanwhile.
      await new Promise((resolve) => setTimeout(resolve, 250));
    } finally {
      switching.current = false;
    }
  };
  const stepRef = useRef(null);
  stepRef.current = stepBoard;
  useEffect(() => {
    if (!active || !loaded) return undefined;
    const onKey = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      const way = key === "y" || (key === "z" && event.shiftKey) ? "redo" : key === "z" ? "undo" : null;
      if (!way || event.target.closest?.("input, textarea, select, [contenteditable], [aria-modal], .classroom-panel")) return;
      event.preventDefault();
      stepRef.current(way);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, loaded]);

  const persist = async () => {
    // Noted before the first wait: the board in view may change while the drawing is read.
    const boardId = activeBoard.current;
    const state = latest.current;
    const parts = live.current;
    const ink = drawApi.current;
    const mark = inkMark.current;
    const drawing = ink && !ink.isEmpty() ? await ink.toBlob() : null;
    const saved = {
      background: {
        color: state.backgroundColor,
        pattern: state.backgroundPattern,
        image: state.backgroundImage && !state.backgroundImage.startsWith("blob:") ? state.backgroundImage : null,
        imageBlob: state.backgroundBlob,
      },
      texts: state.texts.map((item) => ({ ...item, ...parts.texts[item.id] })).filter((item) => item.text?.trim()),
      stickers: state.stickers.map((item) => ({ ...item, ...parts.stickers[item.id] })),
      shapes: state.shapes.map((item) => ({ ...item, ...parts.shapes[item.id] })),
      notes: state.notes.map(({ fresh, ...item }) => ({ ...item, ...parts.notes[item.id] })),
      images: state.images.map(({ id, blob, x, y, size }) => ({ id, blob, x, y, size, ...parts.images[id] })),
      links: state.links.map((item) => ({ ...item, ...parts.links[item.id] })),
      media: state.media.map((item) => ({ ...item, ...parts.media[item.id] })),
      traffic: state.showTrafficLight ? parts.traffic : null,
      curtain: state.boardTools.curtain && (parts.curtain ?? state.boardTools.curtain),
      ruler: state.boardTools.ruler && (parts.ruler ?? state.boardTools.ruler),
      protractor: state.boardTools.protractor && (parts.protractor ?? state.boardTools.protractor),
      drawing,
      panels: state.panels,
    };
    steps.note(boardId, saved, mark);
    await saveBoard(saved, boardId);
  };

  const scheduleSave = () => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(persist, 600);
  };

  const report = (kind, id) => (value) => {
    if (id === undefined) live.current[kind] = value;
    else live.current[kind][id] = value;
    scheduleSave();
  };

  // Puts a saved board on screen. Open tools belong to no board, so they are only
  // restored when the site opens (`withPanels`), not when moving between boards.
  const applyBoard = (saved, withPanels) => {
    const { background = {} } = saved;
    if (background.color) setBackgroundColor(background.color);
    if (background.pattern) setBackgroundPattern(background.pattern);
    if (background.imageBlob) {
      setBackgroundBlob(background.imageBlob);
      setBackgroundImage(URL.createObjectURL(background.imageBlob));
    } else if (background.image) {
      setBackgroundImage(background.image);
    }
    const texts = saved.texts ?? [];
    const stickers = saved.stickers ?? [];
    const images = (saved.images ?? []).filter((item) => item.blob).map((item) => ({ ...item, url: URL.createObjectURL(item.blob) }));
    texts.forEach((item) => { live.current.texts[item.id] = item; });
    stickers.forEach((item) => { live.current.stickers[item.id] = item; });
    const shapes = (saved.shapes ?? []).filter((item) => shapeKinds[item.kind]);
    shapes.forEach((item) => { live.current.shapes[item.id] = item; });
    nextShapeId.current = Math.max(0, ...shapes.map((item) => item.id + 1));
    setShapes(shapes);
    const notes = saved.notes ?? [];
    notes.forEach((item) => { live.current.notes[item.id] = item; });
    nextNoteId.current = Math.max(0, ...notes.map((item) => item.id + 1));
    setNotes(notes);
    images.forEach(({ id, x, y, size }) => { live.current.images[id] = { x, y, size }; });
    const links = saved.links ?? [];
    links.forEach((item) => { live.current.links[item.id] = { x: item.x, y: item.y }; });
    nextLinkId.current = Math.max(0, ...links.map((item) => item.id + 1));
    setLinks(links);
    const media = saved.media ?? [];
    media.forEach((item) => { live.current.media[item.id] = item; });
    nextMediaId.current = Math.max(0, ...media.map((item) => item.id + 1));
    setMedia(media);
    nextTextId.current = Math.max(0, ...texts.map((item) => item.id + 1));
    nextStickerId.current = Math.max(0, ...stickers.map((item) => item.id + 1));
    nextImageId.current = Math.max(0, ...images.map((item) => item.id + 1));
    setTexts(texts);
    setStickers(stickers);
    setImages(images);
    if (saved.traffic) {
      live.current.traffic = saved.traffic;
      setTrafficStart(saved.traffic);
      setShowTrafficLight(true);
    }
    const tools = { curtain: saved.curtain ?? null, ruler: saved.ruler ?? null, protractor: saved.protractor ?? null };
    Object.assign(live.current, tools);
    setBoardTools(tools);
    setInitialInk(saved.drawing ?? null);
    const savedPanels = (saved.panels ?? []).filter((id) => classTools.some((tool) => tool.id === id));
    if (withPanels) setPanels((open) => [...savedPanels.filter((id) => !open.includes(id)), ...open]);
    if (texts.length || stickers.length || shapes.length || notes.length || images.length || links.length || media.length || saved.traffic || saved.drawing || savedPanels.length || tools.curtain || tools.ruler || tools.protractor) setStarted(true);
  };

  // Load once: the list of boards, then the one that was in view.
  useEffect(() => {
    let cancelled = false;
    loadBoardIndex().then(async (index) => {
      const saved = await loadBoard(index.active);
      if (cancelled) return;
      boardsRef.current = index;
      activeBoard.current = index.active;
      setBoards(index);
      if (saved) applyBoard(saved, true);
      setLoaded(true);
    });
    return () => { cancelled = true; };
    // applyBoard only calls setters and writes refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save whenever the board's own state changes (widgets report their moves via `report`).
  useEffect(() => {
    if (loaded) scheduleSave();
    // scheduleSave reads the latest state through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, backgroundColor, backgroundPattern, backgroundImage, backgroundBlob, texts, stickers, shapes, notes, images, links, media, showTrafficLight, boardTools, panels]);

  // Don't lose the last few seconds when the tab is closed or hidden.
  useEffect(() => {
    if (!loaded) return;
    const flush = () => {
      if (document.visibilityState === "hidden" && saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveTimer.current = null;
        persist();
      }
    };
    document.addEventListener("visibilitychange", flush);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", flush);
      window.removeEventListener("pagehide", flush);
    };
    // persist reads the latest state through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  // Empties the board on screen. Open tools and what is saved are left alone.
  const blankBoard = () => {
    latest.current.images.forEach((image) => URL.revokeObjectURL(image.url));
    live.current = { texts: {}, stickers: {}, shapes: {}, notes: {}, images: {}, links: {}, media: {}, traffic: null, curtain: null, ruler: null, protractor: null };
    setBoardTools({ curtain: null, ruler: null, protractor: null });
    setShowSpotlight(false);
    setTexts([]);
    setLinks([]);
    setMedia([]);
    setStickers([]);
    setShapes([]);
    setNotes([]);
    setImages([]);
    setShowTrafficLight(false);
    setTrafficStart(null);
    setBackgroundColor("#ffffff");
    setBackgroundPattern("dots");
    setBackgroundImage(null);
    setBackgroundBlob(null);
    setInitialInk(null);
  };

  const commitBoards = (next) => {
    boardsRef.current = next;
    setBoards(next);
    saveBoardIndex(next);
  };
  const withoutThumb = (thumbs, id) => Object.fromEntries(Object.entries(thumbs).filter(([key]) => key !== id));

  // "Clear the board" empties the board in view (and closes the open tools); the other
  // boards are untouched.
  const resetBoard = async () => {
    clearTimeout(saveTimer.current);
    await clearBoard(activeBoard.current);
    blankBoard();
    setPanels([]);
    layers.reset();
    setResets((count) => count + 1);
    setBoardKey((key) => key + 1);
    setStarted(false);
    setConfirmClear(false);
    setShowSettings(false);
    commitBoards({ ...boardsRef.current, thumbs: withoutThumb(boardsRef.current.thumbs, activeBoard.current) });
  };

  // --- Lesson plans -----------------------------------------------------

  const words = planWords(lang);
  const [showPlans, setShowPlans] = useState(false);
  // Tools read their contents when they open: a plan opens them anew.
  const [toolsRev, setToolsRev] = useState(0);
  const lessons = useLessonPlans({
    index: () => boardsRef.current,
    commit: (next) => commitBoards(next),
    active: () => activeBoard.current,
    persist: async () => {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
      await persist();
    },
    // showBoard is defined below.
    show: (id, index, leaving) => showBoard(id, index, leaving),
    panels: () => latest.current.panels,
    setPanels: (ids) => setPanels(ids.filter((id) => classTools.some((tool) => tool.id === id))),
    reopenTools: (keys) => {
      keys.forEach((key) => renewShared(`tool:${key.replace("ftt-", "")}`));
      setToolsRev((rev) => rev + 1);
    },
  }, boards.session, words);

  // --- Paired devices ---------------------------------------------------

  const inkDirty = useRef(false);
  const mirrorRev = useRef(0);
  useBringToFront(boardRef, loaded);
  useBoardMirror({
    loaded, latest, live, drawApi, inkDirty, switching, activeBoard, linked,
    isTool: (id) => classTools.some((tool) => tool.id === id),
    boardIds: () => boardsRef.current.ids,
    module: () => place.current.module,
    picked: pickedModule,
    modules: () => modulesOn(),
    off: () => visibility.off,
    showModule: (id) => showModule(id),
    // A screen that shows the room goes to the module the room's owner is in.
    becomeModule: (id) => {
      if (place.current.active && modulesOn().includes(id)) navigate(`/${id}`);
    },
    // For the phone remote. These are defined below.
    canAddBoard: !bgLimited,
    showBoard: (id) => showBoard(id, boardsRef.current),
    addBoard: () => addBoard(),
    removeBoard: (id) => removeBoard(id),
    clearBoard: () => resetBoard(),
    planCommand: (op, value) => lessons.command(op, value),
    // What the remote shows of the plans.
    planState: () => {
      const session = boardsRef.current.session;
      return {
        list: (lessons.plans ?? []).slice(0, 40).map(({ id, name, class_name: className }) => ({ id, name, className })),
        session: session && {
          name: session.plan.name,
          page: session.pages.indexOf(session.pages.includes(activeBoard.current) ? activeBoard.current : session.last),
          pages: session.pages.length,
          clean: activeBoard.current === session.clean,
        },
        busy: lessons.busy,
      };
    },
    following: () => {
      const session = boardsRef.current.session;
      return Boolean(session && (session.pages.includes(activeBoard.current) || session.clean === activeBoard.current));
    },
    // A board of its own for what the pairing shows. showBoard is defined below.
    newBoard: () => {
      const id = `b${Date.now().toString(36)}`;
      const index = boardsRef.current;
      showBoard(id, { ...index, ids: [...index.ids, id] });
      return id;
    },
    ids: { rev: mirrorRev, next: { texts: nextTextId, stickers: nextStickerId, shapes: nextShapeId, notes: nextNoteId, links: nextLinkId, images: nextImageId, media: nextMediaId } },
    set: {
      texts: setTexts, stickers: setStickers, shapes: setShapes, notes: setNotes, links: setLinks, images: setImages, media: setMedia,
      backgroundColor: setBackgroundColor, backgroundPattern: setBackgroundPattern, backgroundImage: setBackgroundImage, backgroundBlob: setBackgroundBlob,
      panels: setPanels, trafficLight: setShowTrafficLight, trafficStart: setTrafficStart, boardTools: setBoardTools, started: setStarted,
    },
  });

  // --- Boards -----------------------------------------------------------

  // A small picture of the board in view for the strip: what is on the board, without
  // the open tools (they stay put from board to board) and the buttons around it.
  const takeThumb = async () => {
    const board = boardRef.current;
    if (!board?.clientWidth) return null;
    try {
      return await toJpeg(board, {
        pixelRatio: 320 / board.clientWidth,
        quality: 0.8,
        backgroundColor: latest.current.backgroundColor,
        skipFonts: true,
        imagePlaceholder: "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
        filter: (node) => !(node instanceof Element && node.matches(`${skipInSnapshot}, .classroom-panel, .board-hint`)),
      });
    } catch {
      return null;
    }
  };

  // Puts another board in view. The board being left is saved first, and its picture in
  // the strip brought up to date, unless it is being deleted (`leaving` = "drop").
  const showBoard = async (id, index, leaving = "save") => {
    if (switching.current) return;
    switching.current = true;
    try {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
      const from = activeBoard.current;
      let { thumbs } = index;
      if (leaving === "save") {
        await persist();
        // A window that is not being drawn (minimised) never finishes a picture: go on
        // without one rather than leave the board stuck.
        const late = new Promise((resolve) => setTimeout(resolve, 2000, null));
        const thumb = await Promise.race([freshThumb.current ?? takeThumb(), late]);
        if (thumb) thumbs = { ...thumbs, [from]: thumb };
      }
      const saved = await loadBoard(id);
      activeBoard.current = id;
      blankBoard();
      if (saved) applyBoard(saved, false);
      setBoardKey((key) => key + 1);
      setStarted(true);
      commitBoards({ ...index, active: id, thumbs });
    } finally {
      switching.current = false;
    }
  };

  // The board this device shares with its pairing.
  const sharedBoard = () => {
    try {
      const kept = JSON.parse(localStorage.getItem("ftt-pair-board"));
      return kept?.room === getPair().room?.id ? kept?.board ?? null : null;
    } catch {
      return null;
    }
  };
  // Only the tools on offer change; the board and all that is on it stay as they are.
  const showModule = (id) => {
    if (modulesOn().includes(id) && id !== place.current.module) navigate(`/${id}`);
  };
  // On a screen that shows another's board, the owner's screen is told too and follows.
  const pickModule = (id) => {
    if (room && !room.is_owner && online && isReady() && sharedBoard() === activeBoard.current) {
      publish("cmd:board", { id: Math.random().toString(36).slice(2), at: serverNow(), action: "module", board: id });
      pickedModule.current = { id, at: Date.now() };
    }
    navigate(`/${id}`);
  };

  const pickBoard = (id) => {
    if (skipBoardClick.current) return;
    if (id !== activeBoard.current) showBoard(id, boardsRef.current);
    setShowBoards(false);
  };

  // More than one board is part of Pro; on the free plan "New board" opens the Pro window.
  const addBoard = () => {
    setShowBoards(false);
    if (bgLimited) {
      openDialog("pro");
      return;
    }
    const id = `b${Date.now().toString(36)}`;
    const index = boardsRef.current;
    return showBoard(id, { ...index, ids: [...index.ids, id] });
  };

  const removeBoard = async (id) => {
    const index = boardsRef.current;
    const at = index.ids.indexOf(id);
    if (at < 0 || index.ids.length < 2 || switching.current) return;
    const ids = index.ids.filter((item) => item !== id);
    const next = { ...index, ids, thumbs: withoutThumb(index.thumbs, id) };
    // Deleting the board in view shows its neighbour instead.
    if (id === activeBoard.current) await showBoard(ids[Math.min(at, ids.length - 1)], next, "drop");
    else commitBoards(next);
    await clearBoard(id);
  };

  const deleteBoard = () => {
    setBoardDelete(null);
    return removeBoard(boardDelete);
  };

  // Opening the strip takes a fresh picture of the board in view, so the strip shows it
  // as it is now; nothing on the board can change while the strip is open.
  useEffect(() => {
    if (!showBoards) {
      freshThumb.current = null;
      return;
    }
    const shot = takeThumb();
    freshThumb.current = shot;
    shot.then((thumb) => {
      if (!thumb || freshThumb.current !== shot) return;
      const index = boardsRef.current;
      commitBoards({ ...index, thumbs: { ...index.thumbs, [activeBoard.current]: thumb } });
    });
    stripRef.current?.querySelector("[aria-current='true']")?.scrollIntoView({ block: "nearest", inline: "center" });
    // takeThumb and commitBoards read the latest state through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showBoards]);

  // Page Down / Page Up (the keys a presentation clicker sends) move to the next and the
  // previous board, unless the key is being used to type or scroll inside a tool.
  useEffect(() => {
    if (!active || !loaded) return undefined;
    const onKey = (event) => {
      if (event.key !== "PageDown" && event.key !== "PageUp") return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target.closest?.("input, textarea, select, [contenteditable], [aria-modal], .classroom-panel")) return;
      const index = boardsRef.current;
      const next = index.ids[index.ids.indexOf(activeBoard.current) + (event.key === "PageDown" ? 1 : -1)];
      if (!next) return;
      event.preventDefault();
      setShowBoards(false);
      showBoard(next, index);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // showBoard reads the latest state through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, loaded]);

  // Drag a board in the strip sideways to change the order. While dragging, the tiles
  // keep their place in the page and are reordered with CSS, so the one being held is
  // never moved in the page (which would drop the pointer).
  const boardDragHandlers = (id) => {
    const finish = () => {
      const drag = boardDrag.current;
      if (!drag) return;
      boardDrag.current = null;
      setDraggingBoard(null);
      if (!drag.moved) return;
      saveBoardIndex(boardsRef.current);
      // The click that ends a drag is not a choice of board.
      skipBoardClick.current = true;
      setTimeout(() => { skipBoardClick.current = false; }, 0);
    };
    return {
      onPointerDown: (event) => {
        if (event.button > 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        boardDrag.current = { id, x: event.clientX, moved: false, dom: boardsRef.current.ids };
      },
      onPointerMove: (event) => {
        const drag = boardDrag.current;
        if (!drag || drag.id !== id) return;
        if (!drag.moved && Math.abs(event.clientX - drag.x) < 8) return;
        drag.moved = true;
        setDraggingBoard(id);
        const strip = stripRef.current;
        const box = strip.getBoundingClientRect();
        if (event.clientX < box.left + 40) strip.scrollBy({ left: -14 });
        if (event.clientX > box.right - 40) strip.scrollBy({ left: 14 });
        const index = boardsRef.current;
        const others = index.ids.filter((item) => item !== id);
        const before = others.filter((item) => {
          const rect = strip.querySelector(`[data-board-id="${item}"]`).getBoundingClientRect();
          const middle = rect.left + rect.width / 2;
          return dir === "rtl" ? middle > event.clientX : middle < event.clientX;
        }).length;
        others.splice(before, 0, id);
        if (others.join() === index.ids.join()) return;
        boardsRef.current = { ...index, ids: others };
        setBoards(boardsRef.current);
      },
      onPointerUp: finish,
      onPointerCancel: finish,
    };
  };

  // Dock groups: make things on the board, then open a classroom tool.
  const toggleTray = (name) => setTray((open) => (open === name ? null : name));
  const toolGroups = [
    [
      { id: "background", label: t("dock.background"), Icon: PiPaletteDuotone, popover: true, pressed: tray === "background", onClick: () => toggleTray("background") },
      { id: "draw", label: t("dock.draw"), Icon: PiPencilSimpleLineDuotone, mode: true, pressed: drawing, onClick: () => toggleTray("draw") },
      { id: "text", label: t("dock.text"), Icon: PiTextTDuotone, onClick: handleAddText },
      { id: "notes", label: t("dock.notes"), Icon: PiNoteBlankDuotone, onClick: () => addNote() },
      { id: "stickers", label: t("dock.stickers"), Icon: PiSmileyDuotone, popover: true, pressed: tray === "stickers", onClick: () => toggleTray("stickers") },
      { id: "shapes", label: t("dock.shapes"), Icon: PiShapesDuotone, popover: true, pressed: tray === "shapes", onClick: () => toggleTray("shapes") },
      { id: "image", label: t("dock.image"), Icon: PiImageDuotone, popover: true, pressed: tray === "image", onClick: () => toggleTray("image") },
      { id: "link", label: t("dock.link"), Icon: PiLinkDuotone, popover: true, pressed: tray === "link", onClick: () => toggleTray("link") },
    ],
    [
      ...classTools.map(({ id, short, Icon }) => ({
        id, label: t(`tool.${id}`), shortLabel: short ? t(`tool.${id}Short`) : undefined,
        Icon, pressed: panels.includes(id), onClick: () => bringToFront(id),
      })),
      { id: "traffic", label: t("dock.trafficLight"), shortLabel: t("dock.trafficShort"), Icon: PiTrafficSignalDuotone, pressed: showTrafficLight, onClick: () => setShowTrafficLight((on) => !on) },
      { id: "curtain", label: t("dock.curtain"), Icon: PiEyeClosedDuotone, pressed: Boolean(boardTools.curtain), onClick: () => toggleBoardTool("curtain") },
      { id: "spotlight", label: t("dock.spotlight"), shortLabel: t("dock.spotlightShort"), Icon: PiFlashlightDuotone, popover: true, pressed: showSpotlight, onClick: () => setShowSpotlight((on) => !on) },
      { id: "ruler", label: t("dock.ruler"), Icon: PiRulerDuotone, pressed: Boolean(boardTools.ruler), onClick: () => toggleBoardTool("ruler") },
      { id: "protractor", label: t("dock.protractor"), Icon: PiAngleDuotone, pressed: Boolean(boardTools.protractor), onClick: () => toggleBoardTool("protractor") },
    ],
  ];
  // Every tool, opened from the toolbar or from "All tools", is counted in the usage log.
  const allTools = toolGroups.flat().filter((item) => toolOn(item.id, visibility)).map((item) => ({
    ...item,
    onClick: (...args) => {
      noteRecent(item.id);
      if (!item.pressed) trackOpen(item.id);
      // These switch off on a second press; a class tool only comes to the front.
      else if (!classTools.some((tool) => tool.id === item.id)) trackClose(item.id);
      item.onClick(...args);
    },
  }));
  const pinnedTools = favorites.map((id) => allTools.find((item) => item.id === id)).filter(Boolean);
  // The dock: the teacher's toolbar, then anything open right now that isn't in it, then
  // "All tools" for everything else. While arranging, only the toolbar itself.
  const dockGroups = [
    pinnedTools,
    editingDock ? [] : allTools.filter((item) => item.pressed && !favorites.includes(item.id)),
  ].filter((group) => group.length);

  // Dragging a tool while arranging: it moves to the slot under the finger as it goes, and
  // the dock scrolls when the finger nears either end.
  const dragRef = useRef(null);
  const dragHandlers = (id) => ({
    onPointerDown: (event) => {
      if (event.button > 0 || event.target.closest(".dock-remove")) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = { id, x: event.clientX, y: event.clientY, moved: false };
    },
    onPointerMove: (event) => {
      const drag = dragRef.current;
      if (!drag || drag.id !== id) return;
      if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
      drag.moved = true;
      setDraggingId(id);
      const dock = dockRef.current;
      const box = dock.getBoundingClientRect();
      if (vertical) {
        if (event.clientY < box.top + 36) dock.scrollBy({ top: -14 });
        if (event.clientY > box.bottom - 36) dock.scrollBy({ top: 14 });
      } else {
        if (event.clientX < box.left + 36) dock.scrollBy({ left: -14 });
        if (event.clientX > box.right - 36) dock.scrollBy({ left: 14 });
      }
      const others = [...dock.querySelectorAll("[data-dock-id]")].filter((element) => element.dataset.dockId !== id);
      const before = (rect) => {
        if (vertical) return rect.top + rect.height / 2 < event.clientY;
        const middle = rect.left + rect.width / 2;
        return dir === "rtl" ? middle > event.clientX : middle < event.clientX;
      };
      const index = others.filter((element) => before(element.getBoundingClientRect())).length;
      const order = others.map((element) => element.dataset.dockId);
      order.splice(index, 0, id);
      // Tools switched off by the admin are not in the dock but keep their place in the list.
      setFavorites((list) => {
        const next = [...order, ...list.filter((one) => !order.includes(one))];
        return list.join() === next.join() ? list : next;
      });
    },
    onPointerUp: () => {
      dragRef.current = null;
      setDraggingId(null);
    },
    onPointerCancel: () => {
      dragRef.current = null;
      setDraggingId(null);
    },
  });
  const launch = (item) => {
    if (holdRef.current.fired) {
      holdRef.current.fired = false;
      return;
    }
    // While arranging, a tile adds the tool to the toolbar or takes it off.
    if (editingDock) {
      toggleFavorite(item);
      return;
    }
    setTray(null);
    setStarted(true);
    item.onClick();
  };

  const fold = (text) => text.toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i");
  // A tool matches when every word typed is in its name, description or search words.
  const matches = (item, query) => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    const haystack = fold(`${item.label} ${item.shortLabel ?? ""} ${item.groupLabel ?? ""} ${t(`about.mod.${item.id}`)} ${searchKeywords[item.id] ?? ""} ${has(`search.${item.id}`) ? t(`search.${item.id}`) : ""}`);
    return words.every((word) => haystack.includes(word));
  };
  // Searching keeps the groups; one with nothing left in it is not shown. What is found in the
  // other modules comes last and opens there.
  const toolNamed = (id, groupLabel) => {
    const item = allTools.find((one) => one.id === id);
    return item && { ...item, groupLabel };
  };
  const launcherAll = groupsOf(module).map(({ id, ids }) => ({ id, title: t(`toolgroup.${id}`), items: ids.map((tool) => toolNamed(tool, t(`toolgroup.${id}`))).filter(Boolean) })).filter((group) => group.items.length);
  const searching = Boolean(launcherQuery.trim());
  // The teacher's school stage hides what is for others; searching and arranging still find everything.
  const staged = searching || editingDock ? launcherAll : launcherAll.map((group) => ({ ...group, items: group.items.filter((item) => fitsStage(infoOf(item.id)?.levels, stage)) })).filter((group) => group.items.length);
  const here = new Set(launcherAll.flatMap((group) => group.items.map((item) => item.id)));
  const elsewhere = searching && !editingDock ? modulesOn(visibility).filter((id) => id !== module).flatMap((id) => groupsOf(id).flatMap(({ id: group, ids }) => ids
    .filter((tool) => moduleOf(tool) === id && !here.has(tool)).map((tool) => toolNamed(tool, t(`toolgroup.${group}`))).filter(Boolean)
    .map((item) => ({ ...item, place: id, pressed: false, onClick: () => navigate(`/${id}?tool=${item.id}`) })))) : [];
  const recent = recents[module].map((id) => toolNamed(id)).filter(Boolean);
  const launcherShown = [
    ...(!searching && !editingDock && !launcherGroup && recent.length ? [{ id: "recent", title: t("module.recent"), items: recent }] : []),
    ...staged.filter((group) => searching || !launcherGroup || group.id === launcherGroup).map((group) => ({ ...group, items: group.items.filter((item) => matches(item, launcherQuery)) })),
    { id: "elsewhere", title: t("module.searchOther"), items: elsewhere.filter((item) => matches(item, launcherQuery)) },
  ].filter((group) => group.items.length);
  // The "more below" cue is worked out again whenever the panel opens or its list changes.
  useEffect(() => {
    if (tray !== "all") return undefined;
    const frame = requestAnimationFrame(updateLauncherMore);
    window.addEventListener("resize", updateLauncherMore);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", updateLauncherMore);
    };
  }, [tray, launcherQuery, launcherGroup, stage, launcherWide]);
  // While searching, the panel holds the top of the screen at the height that can be seen:
  // a short list at the bottom would sit behind a phone's keyboard.
  const [launcherSearching, setLauncherSearching] = useState(false);
  useEffect(() => {
    if (tray === "all") return;
    setLauncherSearching(false);
    setLauncherWide(false);
  }, [tray]);
  useEffect(() => {
    const view = window.visualViewport;
    if (tray !== "all" || !launcherSearching || !view) return undefined;
    const fit = () => {
      launcherRef.current?.style.setProperty("--view-top", `${view.offsetTop}px`);
      launcherRef.current?.style.setProperty("--view-height", `${view.height}px`);
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, [tray, launcherSearching]);

  const pattern = backgroundPatterns.find((item) => item.id === backgroundPattern);
  const launcherTitle = editingDock ? t("dockEdit.title") : module === "board" ? t("dock.allTools") : `${t("dock.allTools")} · ${t(`module.short.${module}`)}`;
  const patternImages = pattern.images;
  const imageLayers = backgroundImage ? [...patternImages, `url("${backgroundImage}")`] : patternImages;

  return (
    <>
      {active && <Helmet>
        <title>{module === "board" ? `TeacherTooly: ${t("app.slogan")}` : `${t(`module.${module}`)}: ${t(`module.about.${module}`)}`}</title>
        <link rel="canonical" href={module === "board" ? "https://teachertooly.com/" : `https://teachertooly.com/${module}`} />
        <meta
          name="description"
          content={t("app.description")}
        />
      </Helmet>}

      <div ref={boardRef} className="board-shell" data-module={module} data-watching={watching || undefined} data-locked={locked || undefined} data-hide={layers.hidden.join(" ") || undefined} style={{ "--modules": modulesOn(visibility).length }} data-dock={dockSide} data-drawing={drawing && showToolbar} data-snapshot={snapshot === "busy" || undefined}>
        <header className="board-header" data-idle={headerIdle}>
          <h1 className="sr-only">{t(`module.${module}`)}</h1>
          <ModuleRail module={module} modules={modulesOn(visibility)} onPick={pickModule} busy={!wide && panels.length > 0} />
          <div className="board-chip header-tools">
            {accountsEnabled && module === "board" && (
              <button type="button" className="icon-button" aria-label={words("title")} title={words("title")} aria-pressed={Boolean(boards.session)}
                onClick={() => { lessons.refresh(); setShowPlans(true); }}>
                <PiNotebookDuotone aria-hidden="true" />
              </button>
            )}
            <SoundButton />
            {panels.length > 1 && (
              <button type="button" className="icon-button" aria-label={t("board.arrange")} title={t("board.arrange")}
                onClick={arrangePanels}>
                <PiLayoutDuotone aria-hidden="true" />
              </button>
            )}
            <button type="button" className="icon-button" data-popover aria-expanded={showSettings === true}
              aria-label={t("settings.title")} title={t("settings.title")}
              onClick={() => setShowSettings((open) => open !== true)}>
              <PiGearSixDuotone aria-hidden="true" />
            </button>
            <a href={unseenUpdate ? "/#updates" : "/"} onClick={exitFullscreen} className="icon-button relative"
              aria-label={unseenUpdate ? t("board.aboutNew") : t("board.about")} title={unseenUpdate ? t("board.aboutNew") : t("board.about")}>
              <PiInfoDuotone aria-hidden="true" />
              {unseenUpdate && <span className="update-dot" aria-hidden="true" />}
            </a>
            {accountsEnabled && (account.user ? (
              <button type="button" className="icon-button" data-popover aria-expanded={showSettings === "profile"}
                aria-label={t("profile.title")} title={account.user.name || account.user.email}
                onClick={() => setShowSettings((open) => (open === "profile" ? false : "profile"))}>
                <span className="header-avatar" data-pro={account.user.plan === "pro"} aria-hidden="true">{account.user.avatar ? <img src={avatarOf(account.user)} alt="" /> : initialOf(account.user)}</span>
              </button>
            ) : (
              <Link to="/login" onClick={exitFullscreen} className="icon-button" aria-label={t("acct.signIn")} title={t("acct.signIn")}>
                <PiUserCircleDuotone aria-hidden="true" />
              </Link>
            ))}
          </div>
        </header>
        {/* Full screen sits alone in the bottom corner, where a hand on the board finds it. */}
        <div className="board-corner" data-idle={headerIdle && snapshot !== "busy"}>
          <PairToggle />
          <button type="button" className="icon-button boards-button" data-popover aria-expanded={showBoards}
            aria-label={t("boards.title")} title={t("boards.title")}
            onClick={() => { setShowSettings(false); setTray(null); setShowBoards((open) => !open); }}>
            <PiStackDuotone aria-hidden="true" />
            {boards.ids.length > 1 && <span dir="ltr">{boards.ids.indexOf(boards.active) + 1}/{boards.ids.length}</span>}
          </button>
          {!watching && (
            <LayersButton layers={layers} counts={counts} modules={modulesOn(visibility)} open={showLayers}
              onToggle={() => { setShowSettings(false); setShowBoards(false); setTray((open) => (open === "draw" ? open : null)); setShowLayers((open) => !open); }} />
          )}
          <button type="button" className="icon-button" aria-label={t("board.snapshot")} title={t("board.snapshot")}
            aria-busy={snapshot === "busy"} disabled={snapshot === "busy"} onClick={saveSnapshot}>
            {snapshot === "busy" ? <PiSpinnerGapBold className="animate-spin" aria-hidden="true" /> : <PiCameraDuotone aria-hidden="true" />}
          </button>
          {!room && !watching && (steps.undo > 0 || steps.redo > 0) && (
            <>
              <button type="button" className="icon-button board-step" aria-label={t("board.undo")} title={t("board.undo")} disabled={!steps.undo} onClick={() => stepBoard("undo")}>
                <PiArrowUUpLeftDuotone aria-hidden="true" />
              </button>
              <button type="button" className="icon-button board-step" aria-label={t("board.redo")} title={t("board.redo")} disabled={!steps.redo} onClick={() => stepBoard("redo")}>
                <PiArrowUUpRightDuotone aria-hidden="true" />
              </button>
            </>
          )}
          {!watching && (
            <button type="button" className="icon-button board-lock" aria-pressed={locked}
              aria-label={t(locked ? "board.unlock" : "board.lock")} title={t(locked ? "board.unlock" : "board.lock")} {...lockHandlers}>
              {locked ? <PiLockDuotone aria-hidden="true" /> : <PiLockOpenDuotone aria-hidden="true" />}
            </button>
          )}
          {document.fullscreenEnabled && (
            <button type="button" className="icon-button board-full"
              aria-label={isFullscreen ? t("board.exitFullscreen") : t("board.fullscreen")}
              title={isFullscreen ? t("board.exitFullscreen") : t("board.fullscreen")}
              onClick={toggleFullscreen}
            >
              {isFullscreen ? <PiCornersInDuotone aria-hidden="true" /> : <PiCornersOutDuotone aria-hidden="true" />}
            </button>
          )}
        </div>
        {showBoards && (
          <section ref={stripRef} className="boards-strip" data-popover aria-label={t("boards.title")}>
            {(draggingBoard ? boardDrag.current.dom : boards.ids).map((id) => {
              const number = boards.ids.indexOf(id) + 1;
              return (
                <div key={id} className="board-tile" data-board-id={id} data-dragging={draggingBoard === id || undefined} style={{ order: number }}>
                  <button type="button" className="board-thumb" aria-current={id === boards.active}
                    aria-label={t("boards.boardN", { n: number })} title={t("boards.boardN", { n: number })}
                    {...boardDragHandlers(id)} onClick={() => pickBoard(id)}>
                    {boards.thumbs[id] && <img src={boards.thumbs[id]} alt="" draggable="false" />}
                    <span className="board-number" aria-hidden="true">{number}</span>
                  </button>
                  {boards.ids.length > 1 && (
                    <button type="button" className="board-remove" aria-label={t("boards.deleteN", { n: number })} title={t("boards.deleteN", { n: number })}
                      onClick={() => setBoardDelete(id)}>
                      <PiXBold aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
            <button type="button" className="board-thumb board-add" style={{ order: 9999 }} onClick={addBoard}
              aria-label={bgLimited ? `${t("boards.add")} (${t("pro.only")})` : t("boards.add")}>
              <PiPlusBold aria-hidden="true" />
              <span>{t("boards.add")}</span>
              {bgLimited && <span className="pro-tag"><PiCrownSimpleFill aria-hidden="true" />{t("acct.pro")}</span>}
            </button>
            <button type="button" className="board-thumb board-add" style={{ order: 10000 }} onClick={exportBoards} title={t("boards.pdfHint")}>
              <PiFilePdfDuotone aria-hidden="true" />
              <span>{t("boards.pdf")}</span>
            </button>
          </section>
        )}
        {snapshot === "failed" && <p role="status" className="board-notice">{t("board.snapshotFailed")}</p>}
        {alarm.ringing && (
          <div className="alarm-banner" role="alert">
            <span className="alarm-banner-icon" aria-hidden="true"><PiAlarmDuotone /></span>
            <span className="alarm-banner-text">
              <b>{alarm.ringing.time}</b>
              <span>{alarm.ringing.label || t("clock.alarm")}</span>
            </span>
            <button type="button" className="primary-button" onClick={alarm.stop}>
              <PiBellSlashBold aria-hidden="true" />
              {t("clock.stop")}
            </button>
          </div>
        )}
        {fullscreenError && <p role="status" className="board-notice">{t("board.fullscreenUnavailable")}</p>}
        <main className="board-surface" aria-label={t("board.canvas")} style={{
          backgroundColor,
          backgroundImage: imageLayers.length ? imageLayers.join(", ") : "none",
          backgroundSize: backgroundImage ? `${patternImages.map(() => `${pattern.size ?? "24px 24px"}, `).join("")}cover` : (pattern.size ?? "24px 24px"),
          backgroundPosition: backgroundImage ? `${patternImages.map(() => "top left, ").join("")}center` : "top left",
          backgroundRepeat: backgroundImage ? `${patternImages.map(() => "repeat, ").join("")}no-repeat` : "repeat",
        }}>
          {!started && (
            <div className="board-hint">
              <div className="board-hint-card">
                <span className="board-hint-icon" aria-hidden="true"><PiHandTapDuotone /></span>
                <p className="board-hint-title">{module === "board" ? "TeacherTooly" : t(`module.${module}`)}</p>
                <p>{t(module === "board" ? "board.hint" : `module.empty.${module}`)}</p>
                <PiArrowDownBold className="board-hint-arrow" aria-hidden="true" />
              </div>
            </div>
          )}
          {loaded && (
            <Fragment key={boardKey}>
              {pattern.overlay && <pattern.overlay />}
              <Draw enabled={drawing} showOptions={showToolbar} onClose={() => setTray(null)}
                initialInk={initialInk} apiRef={drawApi} onChange={() => { inkDirty.current = true; inkMark.current = ++inkCount.current; scheduleSave(); }} onShape={addDrawnShape} onText={addDrawnText} />
              <Media inputRef={mediaInputRef} images={images} onAdd={(file) => { addImage(file); setTray(null); }}
                onChange={(id, value) => report("images", id)(value)} onDelete={deleteImage} />
              {stickers.map((sticker) => (
                <Sticker
                  key={`${sticker.id}-${sticker.rev ?? 0}`}
                  src={sticker.file ? `/stickers/${sticker.file}.webp` : undefined}
                  emoji={sticker.emoji}
                  label={sticker.emoji ?? localName([sticker.file, sticker.en, sticker.tr], "sticker.name")}
                  initialPosition={{ x: sticker.x, y: sticker.y }}
                  initialSize={sticker.size}
                  onChange={report("stickers", sticker.id)}
                  onDelete={() => {
                    delete live.current.stickers[sticker.id];
                    setStickers((items) => items.filter((item) => item.id !== sticker.id));
                  }}
                />
              ))}
              {notes.map((note) => (
                <StickyNote
                  key={`${note.id}-${note.rev ?? 0}`}
                  initial={note}
                  fresh={note.fresh}
                  onChange={report("notes", note.id)}
                  onCopy={(value) => addNote(value)}
                  onDelete={() => {
                    delete live.current.notes[note.id];
                    setNotes((items) => items.filter((item) => item.id !== note.id));
                  }}
                />
              ))}
              {shapes.map((shape) => (
                <Shape
                  key={`${shape.id}-${shape.rev ?? 0}`}
                  kind={shape.kind}
                  initial={shape}
                  onChange={report("shapes", shape.id)}
                  onCopy={(value) => addShape(shape.kind, value)}
                  onDelete={() => removeShape(shape.id)}
                />
              ))}
              {showTrafficLight && toolOn("traffic", visibility) && (
                <TrafficLight
                  key={`traffic-${trafficStart?.rev ?? 0}`}
                  initialSize={trafficStart?.size ?? 22}
                  initialPosition={trafficStart ? { x: trafficStart.x, y: trafficStart.y } : spot(110, 330, 0)}
                  initialLight={trafficStart?.light}
                  onChange={report("traffic")}
                  onDelete={() => {
                    live.current.traffic = null;
                    setTrafficStart(null);
                    setShowTrafficLight(false);
                  }}
                />
              )}
              {boardTools.ruler && toolOn("ruler", visibility) && <Ruler key={`ruler-${boardTools.ruler.rev ?? 0}`} initial={boardTools.ruler} onChange={report("ruler")} onDelete={() => removeBoardTool("ruler")} />}
              {boardTools.protractor && toolOn("protractor", visibility) && <Protractor key={`protractor-${boardTools.protractor.rev ?? 0}`} initial={boardTools.protractor} onChange={report("protractor")} onDelete={() => removeBoardTool("protractor")} />}
              {boardTools.curtain && toolOn("curtain", visibility) && <Curtain key={`curtain-${boardTools.curtain.rev ?? 0}`} initial={boardTools.curtain} onChange={report("curtain")} onDelete={() => removeBoardTool("curtain")} />}
              {links.map((link) => (
                <LinkCard
                  key={`${link.id}-${link.rev ?? 0}`}
                  url={link.url}
                  title={link.title}
                  initialPosition={{ x: link.x, y: link.y }}
                  onChange={report("links", link.id)}
                  onDelete={() => {
                    delete live.current.links[link.id];
                    setLinks((items) => items.filter((item) => item.id !== link.id));
                  }}
                />
              ))}
              {media.map((item) => (
                <BoardMedia
                  key={item.id}
                  item={item}
                  active={active}
                  // Only where and how it is changes; what it shows stays.
                  onChange={(value) => report("media", item.id)({ ...live.current.media[item.id], ...value })}
                  onDelete={() => {
                    delete live.current.media[item.id];
                    setMedia((items) => items.filter((other) => other.id !== item.id));
                  }}
                />
              ))}
              {texts.map((text) => (
                <Text
                  key={`${text.id}-${text.rev ?? 0}`}
                  initialText={text.text ?? ""}
                  initialPosition={{ x: text.x, y: text.y }}
                  initialWidth={text.width ?? 360}
                  initialFontSize={text.fontSize ?? 36}
                  initialFont={text.fontId}
                  initialColor={text.color}
                  initialBackground={text.background}
                  onChange={report("texts", text.id)}
                  onDelete={() => handleDeleteText(text.id)}
                />
              ))}
            </Fragment>
          )}
          {classTools.map(({ id, Icon, Tool, width, tall }, index) => {
            const layer = panels.indexOf(id);
            // Switched off by the admin: it closes here, and is back with its contents when on again.
            if (layer < 0 || !toolOn(id, visibility) || (!active && (id === "soundrecording" || id === "volumemeter" || id === "videoplayer" || id === "localmedia" || id === "musicplayer" || id === "webembed" || id === "camera"))) return null;
            return (
              <ClassroomPanel
                key={id}
                shareKey={`panel:${id}`}
                kind={kindOf(id)}
                label={t(`tool.${id}`)}
                Icon={Icon}
                initialWidth={width}
                tall={tall}
                scales={!fillTools.has(id)}
                index={index}
                inset={{ left: dockSide === "left" ? 112 : wide && dir !== "rtl" ? 72 : 0, right: dockSide === "right" ? 112 : wide && dir === "rtl" ? 72 : 0 }}
                layout={layout.tiles[id] ? { ...layout.tiles[id], version: layout.version } : undefined}
                layer={20 + layer}
                front={layer === panels.length - 1}
                onFocus={() => bringToFront(id)}
                onClose={() => closePanel(id)}
              >
                {infoOf(id) ? (
                  <Guard text={t("module.toolBroken")} button={t("module.retry")} missing={t("module.missing")} renew={t("module.renew")} onReset={() => localStorage.removeItem(`ftt-t-${id}`)}>
                    <Suspense fallback={<Opening text={t("module.loading")} slow={t("module.slow")} button={t("module.renew")} />}>
                      <Tool key={toolsRev} />
                    </Suspense>
                  </Guard>
                ) : <Tool key={toolsRev} />}
              </ClassroomPanel>
            );
          })}
          {showSpotlight && <Spotlight onClose={() => setShowSpotlight(false)} />}
        </main>
        {boards.session && !watching && <PlanBar session={boards.session} active={boards.active} lessons={lessons} words={words} />}
        {showPlans && <PlanDialog lessons={lessons} words={words} classLabel={(n) => t("classes.default", { n })} onClose={() => setShowPlans(false)} />}
        {showSettings === "profile" && <ProfileMenu onClose={() => setShowSettings(false)} onLeave={exitFullscreen} />}
        {showSettings === true && (
          <section className="board-popover w-[min(18rem,calc(100%-1.5rem))]" data-popover data-anchor="top-right" aria-label={t("settings.title")}>
            <div className="popover-heading">
              <h2>{t("settings.title")}</h2>
              <button type="button" className="icon-button" aria-label={t("settings.close")}
                onClick={() => setShowSettings(false)}>
                <PiXBold aria-hidden="true" />
              </button>
            </div>
            <label className="block">
              {accountsEnabled && (
                <Link to="/pair" className="secondary-button pair-link" onClick={() => setShowSettings(false)}>
                  <PiDevicesDuotone aria-hidden="true" />
                  {lang === "tr" ? "Cihaz eşleştirme" : "Pair devices"}
                </Link>
              )}
              <span className="picker-label block">{t("settings.language")}</span>
              <select className="language-select w-full" value={lang} onChange={(event) => setLang(event.target.value)}>
                {languages.map(({ id, label }) => <option key={id} value={id} lang={id}>{label}</option>)}
              </select>
            </label>
            <StoreBadges className="mt-4" />
            <fieldset className="mt-4 max-sm:hidden">
              <legend className="picker-label">{t("settings.dock")}</legend>
              <div className="segmented mx-0 w-full">
                {dockSides.map((side) => (
                  <label key={side} className="flex-1">
                    <input type="radio" name="dock-side" className="peer sr-only" checked={dockChoice === side}
                      onChange={() => chooseDockSide(side)} />
                    <span className="segmented-option px-2 text-center">{t(`settings.dock.${side}`)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button type="button" className="secondary-button mt-3 w-full px-3" onClick={() => {
              setShowSettings(false);
              setLauncherQuery("");
              setTray("all");
              startEditing(false);
            }}>
              <PiPencilSimpleBold aria-hidden="true" />
              {t("dockEdit.title")}
            </button>
            <fieldset className="mt-4">
              <legend className="picker-label">{t("settings.theme")}</legend>
              <div className="theme-select">
                <button type="button" className="theme-select-button" aria-haspopup="listbox" aria-expanded={themeOpen}
                  onClick={() => setThemeOpen((open) => !open)}>
                  <span className="theme-swatch" aria-hidden="true"
                    style={{ background: `linear-gradient(135deg, ${theme.main} 0 62%, ${theme.accent} 62% 100%)` }} />
                  <span className="flex-1 text-start">{t(`theme.${theme.id}`)}</span>
                  <PiCaretDownBold aria-hidden="true" />
                </button>
                {themeOpen && (
                  <ul className="theme-select-list" role="listbox" aria-label={t("settings.theme")}>
                    {themes.map((option) => (
                      <li key={option.id} role="option" aria-selected={theme.id === option.id}>
                        <button type="button" onClick={() => { setTheme(option.id); setThemeOpen(false); }}>
                          <span className="theme-swatch" aria-hidden="true"
                            style={{ background: `linear-gradient(135deg, ${option.main} 0 62%, ${option.accent} 62% 100%)` }} />
                          <span className="flex-1 text-start">{t(`theme.${option.id}`)}</span>
                          {theme.id === option.id && <PiCheckBold aria-hidden="true" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </fieldset>
            <div className="mt-4 border-t border-slate-200 pt-4">
              <h3 className="picker-label">{t("settings.board")}</h3>
              {!sessionOnly() && <p className="mb-3 text-sm text-slate-600">{t("settings.autosave")}</p>}
              <button type="button" className="secondary-button w-full text-red-700" onClick={() => {
                setShowSettings(false);
                setConfirmClear(true);
              }}>
                {t("settings.clear")}
              </button>
            </div>
          </section>
        )}
        <p className="favorite-note" role="status" aria-live="polite">
          {favoriteNote && tray !== "all" && <span key={favoriteNote.key}><PiPencilSimpleBold aria-hidden="true" />{favoriteNote.text}</span>}
        </p>
        <WelcomeDialog enabled={active} replay={resets} />
        <AccountHost />
        <ConfirmDialog
          open={Boolean(boardDelete)}
          title={t("boards.deleteTitle")}
          message={t("boards.deleteText")}
          confirmLabel={t("boards.deleteYes")}
          cancelLabel={t("settings.cancel")}
          onConfirm={deleteBoard}
          onCancel={() => setBoardDelete(null)}
        />
        <ConfirmDialog
          open={confirmClear}
          title={t("settings.clearTitle")}
          message={t("settings.clearConfirm")}
          confirmLabel={t("settings.clearYes")}
          cancelLabel={t("settings.cancel")}
          onConfirm={resetBoard}
          onCancel={() => setConfirmClear(false)}
        />
        {showToolbar && tray === "background" && (
          <section className="board-popover" data-popover data-anchor="dock" aria-label={t("bg.title")}>
            <div className="popover-heading">
              <h2>{t("bg.title")}</h2>
              <button type="button" className="icon-button" aria-label={t("bg.close")}
                onClick={() => setTray(null)}>
                <PiXBold aria-hidden="true" />
              </button>
            </div>
            <div className="segmented mb-3 w-full" role="tablist" aria-label={t("bg.title")}>
              {/* Pattern, colour and pictures each have their own tab. */}
              {[["pattern", "bg.pattern"], ["color", "bg.color"], ["pictures", "bg.tab.pictures"]].map(([id, key]) => (
                <button key={id} type="button" role="tab" aria-selected={backgroundTab === id}
                  className="sticker-tab" onClick={() => setBackgroundTab(id)}>
                  {t(key)}
                </button>
              ))}
            </div>
            {backgroundTab === "pattern" ? (
            <div key="pattern" role="tabpanel" aria-label={t("bg.pattern")}>
            <div className="grid grid-cols-3 gap-1" role="group" aria-label={t("bg.pattern")}>
              {backgroundPatterns.map(({ id, images, preview }) => {
                const free = freeBackgrounds.patterns.includes(id);
                return (
                <button
                  key={id}
                  type="button"
                  className="pattern-option"
                  data-pro={bgLimited && !free ? "" : undefined}
                  aria-pressed={backgroundPattern === id}
                  onClick={proOnly(free, () => setBackgroundPattern(id))}
                >
                  {bgLimited && !free && <span className="pro-lock" title={t("pro.only")} aria-hidden="true"><PiCrownSimpleFill /></span>}
                  <span className="pattern-preview" aria-hidden="true" style={preview
                    ? { backgroundImage: preview.image, backgroundSize: preview.size, backgroundPosition: "center" }
                    : { backgroundImage: images.join(", ") || "none", backgroundSize: id === "lines" ? "24px 24px" : "12px 12px" }} />
                  <span>{t(`bg.${id}`)}</span>
                </button>
                );
              })}
            </div>
            </div>
            ) : backgroundTab === "color" ? (
            <div key="color" role="tabpanel" aria-label={t("bg.color")}>
            <div className="bg-colors" role="group" aria-label={t("bg.color")}>
              {backgroundColors.map(({ id, value }) => {
                const free = freeBackgrounds.colors.includes(id);
                return (
                <button
                  key={value}
                  type="button"
                  aria-label={bgLimited && !free ? `${t(`color.${id}`)} (${t("pro.only")})` : t(`color.${id}`)}
                  aria-pressed={backgroundColor === value}
                  title={t(`color.${id}`)}
                  className="color-swatch"
                  data-pro={bgLimited && !free ? "" : undefined}
                  style={{ backgroundColor: value }}
                  onClick={proOnly(free, () => setBackgroundColor(value))}
                >
                  {bgLimited && !free && <span className="pro-lock" title={t("pro.only")} aria-hidden="true"><PiCrownSimpleFill /></span>}
                </button>
                );
              })}
              {bgLimited ? (
                <button type="button" className="color-swatch color-any" data-pro="" aria-label={`${t("bg.customColor")} (${t("pro.only")})`} title={t("bg.customColor")}
                  onClick={() => openDialog("pro")}>
                  <span className="pro-lock" title={t("pro.only")} aria-hidden="true"><PiCrownSimpleFill /></span>
                </button>
              ) : (
              <input type="color" aria-label={t("bg.customColor")} title={t("bg.customColor")} value={backgroundColor}
                onChange={(event) => setBackgroundColor(event.target.value)}
                className="color-well" />
              )}
            </div>
            </div>
            ) : (
            <div key="pictures" role="tabpanel">
            <div className="picker-label flex items-center justify-between gap-2">
              {t("bg.picture")}
              {backgroundImage && (
                <button type="button" className="font-medium text-brand-700 underline underline-offset-2 hover:text-brand-900"
                  onClick={() => { setBackgroundImage(null); setBackgroundBlob(null); }}>
                  {t("bg.removePicture")}
                </button>
              )}
            </div>
            <input
              ref={backgroundInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file && file.type.startsWith("image/")) {
                  setBackgroundBlob(file);
                  setBackgroundImage(URL.createObjectURL(file));
                  keepPicture(file);
                }
              }}
            />
            <button type="button" className="secondary-button w-full"
              onClick={proOnly(false, () => backgroundInputRef.current.click())}>
              <PiImageBold aria-hidden="true" />
              {t("bg.ownPicture")}
              {bgLimited && <span className="pro-tag"><PiCrownSimpleFill aria-hidden="true" />{t("acct.pro")}</span>}
            </button>
            {library.length > 0 && (
              <>
                <div className="mb-1.5 mt-3 text-xs font-medium uppercase tracking-wide text-slate-500">{t("library.title")}</div>
                <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={t("library.title")}>
                  {library.map((item) => (
                    <button key={item.id} type="button" className="picture-option" aria-label={t("library.useAsBackground")}
                      data-pro={bgLimited ? "" : undefined}
                      aria-pressed={backgroundBlob === item.blob}
                      onClick={proOnly(false, () => {
                        setBackgroundBlob(item.blob);
                        setBackgroundImage(URL.createObjectURL(item.blob));
                        setBackgroundPattern("plain");
                      })}>
                      {bgLimited && <span className="pro-lock" title={t("pro.only")} aria-hidden="true"><PiCrownSimpleFill /></span>}
                      <img src={item.url} alt="" loading="lazy" />
                    </button>
                  ))}
                </div>
                <div className="mb-1.5 mt-3 text-xs font-medium uppercase tracking-wide text-slate-500">{t("bg.readyPictures")}</div>
              </>
            )}
            <div className="mt-3 grid grid-cols-3 gap-1.5" role="group" aria-label={t("bg.readyPictures")}>
              {backgroundPictures.map((picture, index) => {
                const [file] = picture;
                const url = `/backgrounds/${file}.webp`;
                const free = index < freeBackgrounds.pictures;
                return (
                  <button key={file} type="button" className="picture-option" title={localName(picture, "bg.name")}
                    aria-label={bgLimited && !free ? `${localName(picture, "bg.name")} (${t("pro.only")})` : localName(picture, "bg.name")}
                    data-pro={bgLimited && !free ? "" : undefined}
                    aria-pressed={backgroundImage === url}
                    onClick={proOnly(free, () => {
                      setBackgroundBlob(null);
                      setBackgroundImage(url);
                      // A pattern drawn over a picture only adds noise.
                      setBackgroundPattern("plain");
                    })}>
                    {bgLimited && !free && <span className="pro-lock" title={t("pro.only")} aria-hidden="true"><PiCrownSimpleFill /></span>}
                    <img src={`/backgrounds/thumbs/${file}.webp`} alt="" loading="lazy" width="160" height="90" />
                  </button>
                );
              })}
            </div>
            </div>
            )}
          </section>
        )}
        {showToolbar && tray === "image" && (
          <section className="board-popover" data-popover data-anchor="dock" aria-label={t("library.title")}>
            <div className="popover-heading">
              <h2>{t("library.title")}</h2>
              <button type="button" className="icon-button" aria-label={t("library.close")} onClick={() => setTray(null)}>
                <PiXBold aria-hidden="true" />
              </button>
            </div>
            <button type="button" className="primary-button w-full" onClick={() => mediaInputRef.current.click()}>
              <PiImageBold aria-hidden="true" />
              {t("library.upload")}
            </button>
            {library.length ? (
              <>
                <p className="mb-2 mt-4 text-sm text-slate-500">{t("library.hint")}</p>
                <ul className="grid grid-cols-3 gap-2">
                  {library.map((item) => (
                    <li key={item.id} className="library-item">
                      <button type="button" className="library-thumb" aria-label={t("library.add")}
                        onClick={() => {
                          addImage(item.blob, true);
                          setTray(null);
                        }}>
                        <img src={item.url} alt="" loading="lazy" />
                      </button>
                      <button type="button" className="library-remove" aria-label={t("library.remove")} title={t("library.remove")}
                        onClick={() => setLibraryDelete(item)}>
                        <PiXBold aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-4 rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">{t("library.empty")}</p>
            )}
          </section>
        )}
        <ConfirmDialog
          open={Boolean(libraryDelete)}
          title={t("library.removeTitle")}
          message={t("library.removeText")}
          confirmLabel={t("library.removeYes")}
          cancelLabel={t("settings.cancel")}
          onConfirm={forgetPicture}
          onCancel={() => setLibraryDelete(null)}
        />
        {showToolbar && tray === "all" && (
          <section ref={launcherRef} className="board-popover tools-launcher" data-popover data-anchor="dock" data-editing={editingDock} data-wide={launcherWide && !editingDock} data-searching={launcherSearching || Boolean(launcherQuery)} aria-label={launcherTitle}
            onScroll={updateLauncherMore}>
            <div className="launcher-head">
            <div className="popover-heading">
              <h2>{launcherTitle}</h2>
              <div className="flex items-center gap-1">
                {editingDock ? (
                  <button type="button" className="secondary-button min-h-9 px-3 py-1 text-sm" onClick={() => setFavorites(defaultDocks[module])}>
                    <PiArrowCounterClockwiseBold aria-hidden="true" />
                    {t("dockEdit.reset")}
                  </button>
                ) : (
                  <button type="button" className="icon-button" aria-label={t("dockEdit.title")} title={t("dockEdit.title")} onClick={() => startEditing(false)}>
                    <PiPencilSimpleBold aria-hidden="true" />
                  </button>
                )}
                {!editingDock && (
                  <button type="button" className="icon-button" aria-pressed={launcherWide} aria-label={t(launcherWide ? "board.exitFullscreen" : "board.fullscreen")}
                    title={t(launcherWide ? "board.exitFullscreen" : "board.fullscreen")} onClick={() => setLauncherWide((wide) => !wide)}>
                    {launcherWide ? <PiCornersInBold aria-hidden="true" /> : <PiCornersOutBold aria-hidden="true" />}
                  </button>
                )}
                <button type="button" className="icon-button" aria-label={t("common.close")} onClick={() => setTray(null)}>
                  <PiXBold aria-hidden="true" />
                </button>
              </div>
            </div>
            <form className="search-field mb-2" role="search" onSubmit={(event) => {
              event.preventDefault();
              if (launcherQuery.trim() && launcherShown[0]) launch(launcherShown[0].items[0]);
            }}>
              <PiMagnifyingGlassBold aria-hidden="true" className="shrink-0 text-xl text-slate-400" />
              <input type="search" value={launcherQuery} placeholder={t("search.placeholder")} aria-label={t("search.title")}
                className="min-w-0 flex-1 bg-transparent text-lg outline-none"
                // Typing straight away on a computer; on a tablet the keyboard would cover the tools.
                autoFocus={window.matchMedia("(pointer: fine)").matches}
                onChange={(event) => { setLauncherQuery(event.target.value); setLauncherSearching(true); }}
                // On a touch screen the keyboard opens as soon as the box is tapped.
                onFocus={() => { if (!window.matchMedia("(pointer: fine)").matches) setLauncherSearching(true); }}
                onKeyDown={(event) => { if (event.key === "Escape" && launcherQuery) { event.stopPropagation(); setLauncherQuery(""); } }} />
            </form>
            {!searching && !editingDock && (
              <Strip current={stage ?? "all"} className="launcher-stages">
                {[null, ...Object.keys(stages)].map((id) => (
                  <button key={id ?? "all"} type="button" aria-pressed={stage === id} onClick={() => pickStage(id)}>{t(`stage.${id ?? "all"}`)}</button>
                ))}
              </Strip>
            )}
            {!searching && staged.length > 2 && (
              <Strip current={launcherGroup ?? ""} className="launcher-groups">
                {staged.map((group) => (
                  <button key={group.id} type="button" className="chip" aria-pressed={launcherGroup === group.id} onClick={() => setLauncherGroup((old) => (old === group.id ? null : group.id))}>{group.title}</button>
                ))}
              </Strip>
            )}
            </div>
            {launcherShown.map((section) => (
              <div key={section.id} id={`launcher-${section.id}`} className="launcher-section">
                <h3 className="launcher-title">{section.title}</h3>
                <ul className="launcher-grid">
                  {section.items.map((item) => {
                    const pinned = favorites.includes(item.id);
                    return (
                      <li key={item.id} className="launcher-cell">
                        <button type="button" className="launcher-tile" aria-pressed={editingDock ? pinned : item.pressed} data-in={pinned} title={item.label}
                          {...holdHandlers()} onClick={() => launch(item)}>
                          <item.Icon aria-hidden="true" />
                          <span>{item.label}</span>
                          {item.place && <i className="launcher-place" style={{ background: moduleLook[item.place].color }}>{t(`module.short.${item.place}`)}</i>}
                        </button>
                        {!item.place && <button type="button" className="launcher-star" aria-pressed={pinned}
                          aria-label={`${item.label}: ${t(pinned ? "dockEdit.removeFrom" : "dockEdit.addTo")}`} title={t(pinned ? "dockEdit.removeFrom" : "dockEdit.addTo")}
                        tabIndex={editingDock ? -1 : undefined}
                          onClick={() => toggleFavorite(item)}>
                          {pinned ? <PiStarFill aria-hidden="true" /> : <PiStarBold aria-hidden="true" />}
                        </button>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {!launcherShown.length && <p className="px-2 py-6 text-center text-slate-500">{t(searching ? "search.none" : "module.noneHere")}</p>}
            {launcherMore && (
              <div className="launcher-more">
                <button type="button" onClick={() => {
                  // First all the room there is, then further down.
                  if (!launcherWide && !editingDock) setLauncherWide(true);
                  else launcherRef.current?.scrollBy({ top: launcherRef.current.clientHeight * 0.7, behavior: "smooth" });
                }}>
                  {t("launcher.more")}
                  <PiCaretDownBold aria-hidden="true" />
                </button>
              </div>
            )}
          </section>
        )}
        {showToolbar && tray === "link" && (
          <section className="board-popover" data-popover data-anchor="dock" aria-label={t("link.title")}>
            <div className="popover-heading">
              <h2>{t("link.title")}</h2>
              <button type="button" className="icon-button" aria-label={t("link.close")} onClick={() => setTray(null)}>
                <PiXBold aria-hidden="true" />
              </button>
            </div>
            <form className="tool-stack" onSubmit={addLink}>
              <label className="tool-stack">
                <span className="field-label">{t("link.url")}</span>
                <input className="tool-input" type="text" inputMode="url" autoComplete="off" spellCheck={false} autoFocus
                  placeholder="https://tr.wikipedia.org" value={linkDraft.url} aria-invalid={linkDraft.error}
                  onChange={(event) => setLinkDraft((draft) => ({ ...draft, url: event.target.value, error: false }))} />
              </label>
              <label className="tool-stack">
                <span className="field-label">{t("link.name")}</span>
                <input className="tool-input" value={linkDraft.title} maxLength={60} placeholder={t("link.namePlaceholder")}
                  onChange={(event) => setLinkDraft((draft) => ({ ...draft, title: event.target.value }))} />
              </label>
              {linkDraft.error && <p className="tool-error" role="alert">{t("link.invalid")}</p>}
              <button className="primary-button" disabled={!linkDraft.url.trim()}>
                <PiLinkBold aria-hidden="true" />
                {t("link.add")}
              </button>
            </form>
          </section>
        )}
        {showToolbar && tray === "shapes" && (
          <section className="board-popover" data-popover data-anchor="dock" aria-label={t("shapes.title")}>
            <div className="popover-heading">
              <h2>{t("shapes.title")}</h2>
              <button type="button" className="icon-button" aria-label={t("shapes.close")}
                onClick={() => setTray(null)}>
                <PiXBold aria-hidden="true" />
              </button>
            </div>
            <div className="shape-picker">
              {Object.entries(shapeKinds).map(([kind, spec]) => (
                <button key={kind} type="button" className="shape-option" title={t(`shapes.${kind}`)}
                  aria-label={t("shapes.add", { name: t(`shapes.${kind}`) })} onClick={() => addShape(kind)}>
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" data-line={spec.line || undefined}
                    style={{ aspectRatio: `${spec.size[0]} / ${Math.max(spec.size[1], spec.size[0] * 0.38)}` }}>
                    {spec.el}
                  </svg>
                  <span>{t(`shapes.${kind}`)}</span>
                </button>
              ))}
            </div>
          </section>
        )}
        {showToolbar && tray === "stickers" && (
          <section className="board-popover" data-popover data-anchor="dock" aria-label={t("stickers.title")}>
            <div className="popover-heading">
              <h2>{t("stickers.title")}</h2>
              <button type="button" className="icon-button" aria-label={t("stickers.close")}
                onClick={() => setTray(null)}>
                <PiXBold aria-hidden="true" />
              </button>
            </div>
            <div className="segmented mb-3 w-full" role="tablist" aria-label={t("stickers.title")}>
              {["pictures", "emoji"].map((id) => (
                <button key={id} type="button" role="tab" aria-selected={stickerTab === id}
                  className="sticker-tab" onClick={() => setStickerTab(id)}>
                  {t(`stickers.tab.${id}`)}
                </button>
              ))}
            </div>
            {stickerTab === "pictures" ? (
              <div key="pictures" className="grid grid-cols-4 gap-1" role="tabpanel">
                {stickerOptions.map((sticker) => (
                  <button key={sticker[0]} type="button" aria-label={t("stickers.add", { name: localName(sticker, "sticker.name") })}
                    title={localName(sticker, "sticker.name")} className="sticker-option"
                    onClick={() => addSticker(sticker)}>
                    <img src={`/stickers/${sticker[0]}.webp`} alt="" loading="lazy" className="h-full w-full object-contain p-1.5" />
                  </button>
                ))}
              </div>
            ) : (
              <div key="emoji" role="tabpanel">
                {emojiGroups.map(({ id, emoji }) => (
                  <div key={id} role="group" aria-label={t(`stickers.emoji.${id}`)}>
                    <div className="mb-1 mt-3 text-xs font-medium uppercase tracking-wide text-slate-500 first:mt-0">{t(`stickers.emoji.${id}`)}</div>
                    <div className="grid grid-cols-6 gap-0.5">
                      {emoji.map((symbol) => (
                        <button key={symbol} type="button" className="emoji-option" aria-label={t("stickers.add", { name: symbol })}
                          onClick={() => addEmoji(symbol)}>
                          <img src={emojiSrc(symbol)} alt="" loading="lazy" width="80" height="80" className="h-[78%] w-[78%] object-contain" />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
        {showToolbar && !editingDock && <DockTip frameRef={dockFrameRef} side={dockSide} />}
        <div className="board-dock-wrap" data-idle={headerIdle}>
          {/* A drawer handle on the dock's top edge; when the dock is hidden it is all that stays. */}
          <button
            type="button"
            className="dock-handle"
            data-open={showToolbar}
            aria-controls="board-tools"
            aria-expanded={showToolbar}
            title={showToolbar ? t("board.hideTools") : t("board.showTools")}
            onClick={() => setShowToolbar((visible) => !visible)}
          >
            {showToolbar ? (
              <>
                {/* Open: a slim grip that turns into an arrow under the pointer. */}
                <span className="dock-grip" aria-hidden="true" />
                <PiCaretDownBold className="dock-grip-arrow" aria-hidden="true" />
                <span className="sr-only">{t("board.hideTools")}</span>
              </>
            ) : (
              <>
                <span className="dock-handle-icon" aria-hidden="true"><PiSquaresFourDuotone /></span>
                <span>{t("board.toolsLabel")}</span>
                <PiCaretUpBold className="dock-handle-caret" aria-hidden="true" />
              </>
            )}
          </button>
          <div ref={dockFrameRef} className="dock-frame" hidden={!showToolbar}>
            <div className="dock-scroll">
            <nav
              ref={dockRef}
              id="board-tools"
              aria-label={t("board.tools")}
              className="board-dock"
            >
              {dockGroups.map((group, index) => (
                <div key={index} className="contents">
                  {index > 0 && <span className="dock-divider" aria-hidden="true" />}
                  {group.map((item) => {
                    const { id, label, shortLabel, Icon, onClick, pressed, mode, popover } = item;
                    if (editingDock) {
                      return (
                        <div key={id} className="dock-item" data-editing="" data-dock-id={id} data-dragging={draggingId === id}
                          title={label} aria-label={label} role="group" {...dragHandlers(id)}>
                          <Icon aria-hidden="true" />
                          <span>{shortLabel ?? label}</span>
                          <button type="button" className="dock-remove" aria-label={t("dockEdit.remove", { name: label })}
                            title={t("dockEdit.remove", { name: label })} onClick={() => toggleFavorite(item)}>
                            <PiMinusBold aria-hidden="true" />
                          </button>
                        </div>
                      );
                    }
                    return (
                      <button
                        key={id}
                        type="button"
                        className="dock-item"
                        data-mode={mode}
                        data-popover={popover ? "" : undefined}
                        aria-pressed={pressed}
                        aria-label={label}
                        {...holdHandlers()}
                        onClick={() => {
                          // The hold that just started arranging shouldn't also open the tool.
                          if (holdRef.current.fired) {
                            holdRef.current.fired = false;
                            return;
                          }
                          setStarted(true);
                          onClick();
                        }}
                      >
                        <Icon aria-hidden="true" />
                        <span>{shortLabel ?? label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
            {dockOverflow.left && (
              <button type="button" className="dock-arrow" data-side="left" aria-label={t("board.scrollLeft")} title={t("board.scrollLeft")}
                onClick={() => scrollDock(-1)}>
                {vertical ? <PiCaretUpBold aria-hidden="true" /> : <PiCaretLeftBold className="rtl-flip" aria-hidden="true" />}
              </button>
            )}
            {dockOverflow.right && (
              <button type="button" className="dock-arrow" data-side="right" aria-label={t("board.scrollRight")} title={t("board.scrollRight")}
                onClick={() => scrollDock(1)}>
                {vertical ? <PiCaretDownBold aria-hidden="true" /> : <PiCaretRightBold className="rtl-flip" aria-hidden="true" />}
              </button>
            )}
            </div>
            {/* Outside the scrolling part, so it never scrolls out of reach. */}
            <span className="dock-divider" aria-hidden="true" />
            {editingDock ? (
              <>
                <button type="button" className="dock-item dock-all" data-popover="" data-edit-add="" aria-pressed={tray === "all"}
                  onClick={() => { setLauncherQuery(""); toggleTray("all"); }}>
                  <PiPlusBold aria-hidden="true" />
                  <span>{t("dockEdit.add")}</span>
                </button>
                <button type="button" className="dock-item dock-all dock-done" onClick={() => { setEditingDock(false); setTray(null); }}>
                  <PiCheckBold aria-hidden="true" />
                  <span>{t("dockEdit.done")}</span>
                </button>
              </>
            ) : (
              <>
                <button type="button" className="dock-item dock-all" data-popover="" aria-pressed={tray === "all"}
                  aria-label={t("dock.allTools")} data-tip={`${t("dock.allTools")} (Ctrl+K)`}
                  onClick={() => { setStarted(true); setLauncherQuery(""); toggleTray("all"); }}>
                  <PiSquaresFourDuotone aria-hidden="true" />
                  <span>{t("dock.allTools")}</span>
                </button>
                {/* The teacher's students and classes, one press from the board. */}
                {accountsEnabled && (
                  <Link to="/class" onClick={exitFullscreen} className="dock-item dock-all" aria-label={t("classes.title")}>
                    <PiUsersThreeDuotone aria-hidden="true" />
                    <span>{t("classes.title")}</span>
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

SpaceBoard.propTypes = { active: PropTypes.bool.isRequired, module: PropTypes.oneOf(MODULES).isRequired };

export default SpaceBoard;
