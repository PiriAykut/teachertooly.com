// The one list of modules and of the tools made for them. Everything that names, groups, opens,
// hides or remotely controls a tool reads it: the board, "All tools", the admin panel, the SEO
// pages (scripts/seo-data.mjs) and the phone app (.mobile/scripts/gen-words.mjs).
// The board's first tools are listed in ../toolGroups.js and SmartBoard.jsx; they all belong to
// the "board" module. What draws a tool made here is in ./loaders.js, its names in ./names.js.
// Each by its name: taking the whole set would put thousands of drawings into the first download.
import {
  PiArrowUpRightDuotone, PiArrowsClockwiseDuotone, PiArrowsDownUpDuotone, PiArrowsHorizontalDuotone,
  PiArrowsLeftRightDuotone, PiArrowsOutLineHorizontalDuotone, PiArticleDuotone, PiAtomDuotone,
  PiBalloonDuotone, PiBarbellDuotone, PiBatteryChargingDuotone, PiBatteryHighDuotone, PiBinaryDuotone,
  PiBoatDuotone, PiBookBookmarkDuotone, PiBookOpenDuotone, PiBookOpenTextDuotone, PiBooksDuotone,
  PiBoundingBoxDuotone, PiBroadcastDuotone, PiBroomDuotone, PiBugDuotone, PiButterflyDuotone,
  PiCalculatorDuotone, PiCalendarStarDuotone, PiCardsDuotone, PiCertificateDuotone,
  PiChalkboardSimpleDuotone, PiChartBarDuotone, PiChartLineDownDuotone, PiChartLineDuotone,
  PiChartPieSliceDuotone, PiChartScatterDuotone, PiCircleDashedDuotone, PiCirclesFourDuotone,
  PiCirclesThreeDuotone, PiCirclesThreePlusDuotone, PiCircuitryDuotone, PiClockCounterClockwiseDuotone,
  PiClockDuotone, PiCloudDuotone, PiCloudFogDuotone, PiCloudSunDuotone, PiCoinsDuotone, PiColumnsDuotone,
  PiCompassDuotone, PiCubeDuotone, PiCubeFocusDuotone, PiCubeTransparentDuotone, PiDetectiveDuotone,
  PiDiceFiveDuotone, PiDnaDuotone, PiDotsNineDuotone, PiDropDuotone, PiEarDuotone, PiEqualizerDuotone,
  PiExamDuotone, PiEyedropperDuotone, PiFeatherDuotone, PiFileTextDuotone, PiFireDuotone, PiFlagDuotone,
  PiFlashlightDuotone, PiFlaskDuotone, PiFlipHorizontalDuotone, PiFlowArrowDuotone, PiFlowerDuotone,
  PiForkKnifeDuotone, PiFunctionDuotone, PiFunnelDuotone, PiFunnelSimpleDuotone, PiGaugeDuotone,
  PiGearSixDuotone, PiGlobeHemisphereWestDuotone, PiGlobeStandDuotone, PiGraphDuotone, PiGridFourDuotone,
  PiGridNineDuotone, PiHandPalmDuotone, PiHandPointingDuotone, PiHashDuotone, PiHeartbeatDuotone,
  PiHexagonDuotone, PiImageDuotone, PiIntersectDuotone, PiKeyDuotone, PiLightbulbDuotone,
  PiLightningDuotone, PiLinkSimpleDuotone, PiListNumbersDuotone, PiLockDuotone, PiMagnetDuotone,
  PiMailboxDuotone, PiMapTrifoldDuotone, PiMetronomeDuotone, PiMicroscopeDuotone, PiMoonDuotone,
  PiMountainsDuotone, PiMusicNotesDuotone, PiNotebookDuotone, PiPaletteDuotone, PiParachuteDuotone,
  PiPathDuotone, PiPawPrintDuotone, PiPencilLineDuotone, PiPersonDuotone, PiPianoKeysDuotone, PiPillDuotone,
  PiPlanetDuotone, PiPlantDuotone, PiPlugChargingDuotone, PiPlusCircleDuotone, PiPlusMinusDuotone,
  PiPolygonDuotone, PiPottedPlantDuotone, PiProhibitDuotone, PiPulseDuotone, PiPuzzlePieceDuotone,
  PiQrCodeDuotone, PiQuestionDuotone, PiQueueDuotone, PiQuotesDuotone, PiRankingDuotone, PiRecycleDuotone,
  PiRobotDuotone, PiRocketLaunchDuotone, PiRulerDuotone, PiScalesDuotone, PiScrollDuotone,
  PiShareNetworkDuotone, PiSignOutDuotone, PiSignpostDuotone, PiSlidersHorizontalDuotone, PiSmileyDuotone,
  PiSneakerMoveDuotone, PiSortAscendingDuotone, PiSparkleDuotone, PiSpeakerHighDuotone, PiSpiralDuotone,
  PiSquareDuotone, PiSquaresFourDuotone, PiStackDuotone, PiStarDuotone, PiStorefrontDuotone, PiSunDuotone,
  PiSunHorizonDuotone, PiTagDuotone, PiTargetDuotone, PiTestTubeDuotone, PiTextAaDuotone, PiTextTDuotone,
  PiThermometerDuotone, PiThermometerHotDuotone, PiThumbsUpDuotone, PiTimerDuotone, PiTreeDuotone,
  PiTreeStructureDuotone, PiTriangleDuotone, PiTrophyDuotone, PiUsersThreeDuotone, PiVirusDuotone,
  PiWaveSawtoothDuotone, PiWaveSineDuotone, PiWaveTriangleDuotone, PiWavesDuotone, PiWindDuotone,
} from "react-icons/pi";
import { toolGroups as boardGroups } from "../toolGroups.js";

const icons = {
  PiArrowUpRightDuotone, PiArrowsClockwiseDuotone, PiArrowsDownUpDuotone, PiArrowsHorizontalDuotone,
  PiArrowsLeftRightDuotone, PiArrowsOutLineHorizontalDuotone, PiArticleDuotone, PiAtomDuotone,
  PiBalloonDuotone, PiBarbellDuotone, PiBatteryChargingDuotone, PiBatteryHighDuotone, PiBinaryDuotone,
  PiBoatDuotone, PiBookBookmarkDuotone, PiBookOpenDuotone, PiBookOpenTextDuotone, PiBooksDuotone,
  PiBoundingBoxDuotone, PiBroadcastDuotone, PiBroomDuotone, PiBugDuotone, PiButterflyDuotone,
  PiCalculatorDuotone, PiCalendarStarDuotone, PiCardsDuotone, PiCertificateDuotone,
  PiChalkboardSimpleDuotone, PiChartBarDuotone, PiChartLineDownDuotone, PiChartLineDuotone,
  PiChartPieSliceDuotone, PiChartScatterDuotone, PiCircleDashedDuotone, PiCirclesFourDuotone,
  PiCirclesThreeDuotone, PiCirclesThreePlusDuotone, PiCircuitryDuotone, PiClockCounterClockwiseDuotone,
  PiClockDuotone, PiCloudDuotone, PiCloudFogDuotone, PiCloudSunDuotone, PiCoinsDuotone, PiColumnsDuotone,
  PiCompassDuotone, PiCubeDuotone, PiCubeFocusDuotone, PiCubeTransparentDuotone, PiDetectiveDuotone,
  PiDiceFiveDuotone, PiDnaDuotone, PiDotsNineDuotone, PiDropDuotone, PiEarDuotone, PiEqualizerDuotone,
  PiExamDuotone, PiEyedropperDuotone, PiFeatherDuotone, PiFileTextDuotone, PiFireDuotone, PiFlagDuotone,
  PiFlashlightDuotone, PiFlaskDuotone, PiFlipHorizontalDuotone, PiFlowArrowDuotone, PiFlowerDuotone,
  PiForkKnifeDuotone, PiFunctionDuotone, PiFunnelDuotone, PiFunnelSimpleDuotone, PiGaugeDuotone,
  PiGearSixDuotone, PiGlobeHemisphereWestDuotone, PiGlobeStandDuotone, PiGraphDuotone, PiGridFourDuotone,
  PiGridNineDuotone, PiHandPalmDuotone, PiHandPointingDuotone, PiHashDuotone, PiHeartbeatDuotone,
  PiHexagonDuotone, PiImageDuotone, PiIntersectDuotone, PiKeyDuotone, PiLightbulbDuotone,
  PiLightningDuotone, PiLinkSimpleDuotone, PiListNumbersDuotone, PiLockDuotone, PiMagnetDuotone,
  PiMailboxDuotone, PiMapTrifoldDuotone, PiMetronomeDuotone, PiMicroscopeDuotone, PiMoonDuotone,
  PiMountainsDuotone, PiMusicNotesDuotone, PiNotebookDuotone, PiPaletteDuotone, PiParachuteDuotone,
  PiPathDuotone, PiPawPrintDuotone, PiPencilLineDuotone, PiPersonDuotone, PiPianoKeysDuotone, PiPillDuotone,
  PiPlanetDuotone, PiPlantDuotone, PiPlugChargingDuotone, PiPlusCircleDuotone, PiPlusMinusDuotone,
  PiPolygonDuotone, PiPottedPlantDuotone, PiProhibitDuotone, PiPulseDuotone, PiPuzzlePieceDuotone,
  PiQrCodeDuotone, PiQuestionDuotone, PiQueueDuotone, PiQuotesDuotone, PiRankingDuotone, PiRecycleDuotone,
  PiRobotDuotone, PiRocketLaunchDuotone, PiRulerDuotone, PiScalesDuotone, PiScrollDuotone,
  PiShareNetworkDuotone, PiSignOutDuotone, PiSignpostDuotone, PiSlidersHorizontalDuotone, PiSmileyDuotone,
  PiSneakerMoveDuotone, PiSortAscendingDuotone, PiSparkleDuotone, PiSpeakerHighDuotone, PiSpiralDuotone,
  PiSquareDuotone, PiSquaresFourDuotone, PiStackDuotone, PiStarDuotone, PiStorefrontDuotone, PiSunDuotone,
  PiSunHorizonDuotone, PiTagDuotone, PiTargetDuotone, PiTestTubeDuotone, PiTextAaDuotone, PiTextTDuotone,
  PiThermometerDuotone, PiThermometerHotDuotone, PiThumbsUpDuotone, PiTimerDuotone, PiTreeDuotone,
  PiTreeStructureDuotone, PiTriangleDuotone, PiTrophyDuotone, PiUsersThreeDuotone, PiVirusDuotone,
  PiWaveSawtoothDuotone, PiWaveSineDuotone, PiWaveTriangleDuotone, PiWavesDuotone, PiWindDuotone,
};
export const MODULES = ["board", "lab", "studio"];

// The logo is the same drawing for all three; only what is behind it changes.
// `theme`: the colours the interface takes while the module is open (null: the teacher's own).
export const moduleLook = {
  board: { color: "#2465ca", theme: null },
  lab: { color: "#078a6b", theme: { id: "lab", main: "#078a6b", dark: "#063f33", accent: "#ffc94a", ink: "#3a2c00" } },
  studio: { color: "#8549c5", theme: { id: "studio", main: "#8549c5", dark: "#371a5a", accent: "#ffb020", ink: "#3d2a00" } },
};
export const moduleOfPath = (path) => MODULES.find((id) => new RegExp(`^/${id}/?$`, "i").test(path)) ?? null;

// id, group, icon, width of its window, and what else is known of it:
//   levels: school years; subjects; editor: opens large; net: what it needs the internet for
//   ("live": only to join students, "ai"); out: what it can give besides a picture.
const rows = {
  board: {
    class: [
      ["workmode", "Ear", 460, { levels: "0-12" }],
      ["scoreboard", "Trophy", 620, { levels: "1-12" }],
      ["classjobs", "Broom", 560, { levels: "0-8" }],
      ["rewardjar", "Star", 420, { levels: "0-6" }],
      ["participation", "HandPalm", 560, { levels: "1-12" }],
      ["moodcheck", "Smiley", 500, { levels: "0-12" }],
      ["studentqueue", "Queue", 440, { levels: "1-12" }],
    ],
    time: [
      ["homework", "BookOpenText", 620, { levels: "1-12", out: "print" }],
      ["eventcountdown", "CalendarStar", 460, { levels: "0-12" }],
      ["stations", "ArrowsClockwise", 660, { levels: "1-8" }],
    ],
    games: [
      ["dailyquestion", "Question", 560, { levels: "1-12" }],
      ["tournament", "Ranking", 820, { levels: "3-12", subjects: "sport" }],
    ],
  },
  lab: {
    labmath: [
      ["fractions", "ChartPieSlice", 680, { levels: "2-8", subjects: "math" }],
      ["numberline", "ArrowsHorizontal", 820, { levels: "1-8", subjects: "math" }],
      ["basten", "Cube", 760, { levels: "1-5", subjects: "math" }],
      ["balance", "Scales", 720, { levels: "4-9", subjects: "math" }],
      ["multiplication", "GridNine", 640, { levels: "2-6", subjects: "math" }],
      ["abacus", "SlidersHorizontal", 620, { levels: "1-5", subjects: "math" }],
      ["hundred", "GridFour", 620, { levels: "1-5", subjects: "math" }],
      ["money", "Coins", 720, { levels: "1-6", subjects: "math" }],
      ["mathclock", "Clock", 560, { levels: "1-4", subjects: "math" }],
      ["arithmetic", "PlusMinus", 620, { levels: "1-6", subjects: "math" }],
      ["units", "ArrowsLeftRight", 560, { levels: "3-9", subjects: "math science" }],
      ["probability", "DiceFive", 720, { levels: "4-12", subjects: "math" }],
      ["functions", "Function", 780, { levels: "7-12", subjects: "math" }],
      ["algebratiles", "Square", 760, { levels: "6-10", subjects: "math" }],
      ["statistics", "ChartScatter", 760, { levels: "5-12", subjects: "math" }],
      ["factors", "Hash", 740, { levels: "4-9", subjects: "math" }],
      ["trigonometry", "WaveSawtooth", 820, { levels: "9-12", subjects: "math" }],
      ["counting", "HandPointing", 700, { levels: "0-2", subjects: "math" }],
      ["pattern", "SquaresFour", 740, { levels: "0-8", subjects: "math" }],
      ["calculus", "ChartLine", 820, { levels: "11-12", subjects: "math" }],
      ["vectors", "ArrowUpRight", 760, { levels: "9-12", subjects: "math science" }],
      ["logic", "Intersect", 760, { levels: "9-12", subjects: "math coding" }],
    ],
    labgeo: [
      ["geoboard", "Polygon", 660, { levels: "2-8", subjects: "math" }],
      ["compass", "Compass", 720, { levels: "4-10", subjects: "math" }],
      ["construction", "Graph", 800, { levels: "5-12", subjects: "math" }],
      ["solids", "CubeFocus", 680, { levels: "3-12", subjects: "math" }],
      ["tangram", "PuzzlePiece", 760, { levels: "0-6", subjects: "math" }],
      ["pythagoras", "Triangle", 720, { levels: "7-10", subjects: "math" }],
      ["transformations", "FlipHorizontal", 760, { levels: "4-10", subjects: "math" }],
      ["areaperimeter", "BoundingBox", 720, { levels: "3-7", subjects: "math" }],
      ["isometric", "CubeTransparent", 800, { levels: "2-10", subjects: "math art" }],
    ],
    labphysics: [
      ["circuit", "Lightning", 820, { levels: "4-10", subjects: "science" }],
      ["motion", "RocketLaunch", 800, { levels: "6-12", subjects: "science" }],
      ["lever", "Barbell", 760, { levels: "4-9", subjects: "science" }],
      ["light", "Flashlight", 800, { levels: "5-12", subjects: "science" }],
      ["magnet", "Magnet", 740, { levels: "3-9", subjects: "science" }],
      ["soundwave", "WaveSine", 740, { levels: "4-11", subjects: "science music" }],
      ["density", "Boat", 720, { levels: "4-9", subjects: "science" }],
      ["measurement", "Ruler", 720, { levels: "2-8", subjects: "science math" }],
      ["liquidpressure", "Waves", 800, { levels: "5-11", subjects: "science" }],
      ["hydraulic", "ArrowsDownUp", 780, { levels: "7-11", subjects: "science" }],
      ["forces", "SneakerMove", 800, { levels: "5-11", subjects: "science" }],
      ["pendulum", "Metronome", 720, { levels: "6-12", subjects: "science" }],
      ["spring", "Spiral", 740, { levels: "6-12", subjects: "science" }],
      ["energyramp", "ChartLineDown", 820, { levels: "6-12", subjects: "science" }],
      ["collision", "CirclesThreePlus", 800, { levels: "9-12", subjects: "science" }],
      ["freefall", "Parachute", 760, { levels: "6-12", subjects: "science" }],
      ["pulleys", "GearSix", 800, { levels: "6-10", subjects: "science" }],
      ["heattransfer", "ThermometerHot", 800, { levels: "5-10", subjects: "science" }],
      ["waves", "WaveTriangle", 800, { levels: "8-12", subjects: "science" }],
      ["ohmslaw", "Gauge", 780, { levels: "7-11", subjects: "science" }],
      ["staticelectricity", "Balloon", 760, { levels: "6-10", subjects: "science" }],
      ["generator", "PlugCharging", 800, { levels: "7-12", subjects: "science" }],
      ["colorlight", "Lightbulb", 720, { levels: "4-10", subjects: "science art" }],
      ["circularmotion", "CircleDashed", 780, { levels: "9-12", subjects: "science" }],
      ["electricfield", "PlusCircle", 780, { levels: "10-12", subjects: "science" }],
      ["photoelectric", "Sun", 800, { levels: "11-12", subjects: "science" }],
    ],
    labchem: [
      ["matter", "Thermometer", 680, { levels: "3-9", subjects: "science" }],
      ["periodic", "Atom", 960, { levels: "7-12", subjects: "science" }],
      ["molecule", "Flask", 740, { levels: "7-12", subjects: "science" }],
      ["gaslaw", "Wind", 820, { levels: "7-12", subjects: "science" }],
      ["atom", "Atom", 760, { levels: "7-12", subjects: "science" }],
      ["bonding", "LinkSimple", 800, { levels: "8-12", subjects: "science" }],
      ["equations", "Scales", 820, { levels: "8-12", subjects: "science" }],
      ["reactions", "TestTube", 820, { levels: "5-12", subjects: "science" }],
      ["acidbase", "Eyedropper", 780, { levels: "6-12", subjects: "science" }],
      ["titration", "Funnel", 780, { levels: "10-12", subjects: "science" }],
      ["solution", "Drop", 800, { levels: "6-12", subjects: "science" }],
      ["reactionrate", "Timer", 800, { levels: "9-12", subjects: "science" }],
      ["separation", "FunnelSimple", 800, { levels: "4-9", subjects: "science" }],
      ["electrolysis", "BatteryCharging", 800, { levels: "9-12", subjects: "science" }],
      ["flametest", "Fire", 720, { levels: "8-12", subjects: "science" }],
      ["galvanic", "BatteryHigh", 800, { levels: "10-12", subjects: "science" }],
      ["organic", "Hexagon", 800, { levels: "10-12", subjects: "science" }],
    ],
    labbio: [
      ["anatomy", "Person", 720, { levels: "3-9", subjects: "science" }],
      ["cell", "Virus", 760, { levels: "5-10", subjects: "science" }],
      ["microscope", "Microscope", 680, { levels: "4-10", subjects: "science" }],
      ["photosynthesis", "Plant", 720, { levels: "4-10", subjects: "science" }],
      ["heart", "Heartbeat", 780, { levels: "4-11", subjects: "science" }],
      ["breathing", "Wind", 720, { levels: "4-10", subjects: "science" }],
      ["digestion", "ForkKnife", 740, { levels: "4-9", subjects: "science" }],
      ["dna", "Dna", 800, { levels: "8-12", subjects: "science" }],
      ["genetics", "GridFour", 780, { levels: "8-12", subjects: "science" }],
      ["celldivision", "CirclesFour", 800, { levels: "7-12", subjects: "science" }],
      ["osmosis", "DotsNine", 760, { levels: "8-12", subjects: "science" }],
      ["plantgrowth", "PottedPlant", 780, { levels: "2-8", subjects: "science" }],
      ["foodweb", "Tree", 820, { levels: "3-10", subjects: "science" }],
      ["population", "PawPrint", 800, { levels: "7-12", subjects: "science" }],
      ["lifecycle", "Butterfly", 740, { levels: "1-6", subjects: "science" }],
      ["enzyme", "Pill", 760, { levels: "9-12", subjects: "science" }],
      ["naturalselection", "Bug", 800, { levels: "7-12", subjects: "science" }],
    ],
    labearth: [
      ["solarsystem", "Planet", 800, { levels: "3-9", subjects: "science" }],
      ["watercycle", "Drop", 760, { levels: "2-7", subjects: "science geography" }],
      ["moonphases", "Moon", 800, { levels: "3-9", subjects: "science" }],
      ["seasons", "SunHorizon", 800, { levels: "4-9", subjects: "science geography" }],
      ["volcano", "Mountains", 780, { levels: "4-10", subjects: "science geography" }],
      ["earthquake", "Pulse", 800, { levels: "4-11", subjects: "science geography" }],
      ["plates", "ArrowsOutLineHorizontal", 800, { levels: "6-12", subjects: "science geography" }],
      ["rockcycle", "Recycle", 780, { levels: "5-9", subjects: "science geography" }],
      ["weatherlab", "CloudSun", 800, { levels: "4-10", subjects: "science geography" }],
      ["greenhouse", "CloudFog", 780, { levels: "7-12", subjects: "science geography" }],
    ],
    labplaces: [
      ["worldmap", "MapTrifold", 900, { levels: "3-12", subjects: "geography" }],
      ["globe", "GlobeHemisphereWest", 640, { levels: "3-9", subjects: "geography" }],
      ["timeline", "Timer", 860, { levels: "3-12", subjects: "history" }],
      ["familytree", "TreeStructure", 820, { levels: "2-9", subjects: "history social" }],
      ["contour", "Stack", 800, { levels: "6-12", subjects: "geography" }],
      ["climate", "ChartBar", 800, { levels: "6-12", subjects: "geography" }],
      ["timezones", "GlobeStand", 800, { levels: "5-12", subjects: "geography" }],
      ["populationpyramid", "UsersThree", 760, { levels: "7-12", subjects: "geography social" }],
      ["mapskills", "Signpost", 780, { levels: "2-9", subjects: "geography social" }],
      ["market", "Storefront", 760, { levels: "6-12", subjects: "social math" }],
    ],
    lablang: [
      ["syllables", "TextAa", 680, { levels: "0-3", subjects: "language" }],
      ["sentences", "TextT", 720, { levels: "1-8", subjects: "language" }],
      ["readingspeed", "BookOpen", 680, { levels: "1-8", subjects: "language" }],
      ["speech", "SpeakerHigh", 600, { levels: "1-12", subjects: "language", net: "voice" }],
      ["handwriting", "PencilLine", 780, { levels: "0-3", subjects: "language" }],
      ["dictionary", "BookBookmark", 680, { levels: "1-12", subjects: "language" }],
      ["storymaker", "BookOpenText", 700, { levels: "1-8", subjects: "language" }],
      ["wordbuilder", "PuzzlePiece", 740, { levels: "2-9", subjects: "language" }],
      ["punctuation", "Quotes", 720, { levels: "2-8", subjects: "language" }],
      ["picturewords", "Image", 760, { levels: "0-6", subjects: "language" }],
      ["tenses", "ClockCounterClockwise", 800, { levels: "4-12", subjects: "language" }],
      ["poetry", "Feather", 780, { levels: "5-12", subjects: "language" }],
    ],
    labcoding: [
      ["robot", "Robot", 840, { levels: "1-7", subjects: "coding" }],
      ["logicgates", "Circuitry", 820, { levels: "7-12", subjects: "coding" }],
      ["binary", "Binary", 740, { levels: "5-12", subjects: "coding math" }],
      ["sortalgo", "SortAscending", 800, { levels: "7-12", subjects: "coding" }],
      ["cipher", "Key", 740, { levels: "4-10", subjects: "coding" }],
    ],
    labarts: [
      ["piano", "PianoKeys", 860, { levels: "0-12", subjects: "music" }],
      ["notereading", "MusicNotes", 740, { levels: "2-9", subjects: "music" }],
      ["rhythm", "Equalizer", 800, { levels: "0-9", subjects: "music" }],
      ["colorwheel", "Palette", 720, { levels: "1-9", subjects: "art" }],
      ["symmetry", "Flower", 760, { levels: "1-9", subjects: "art math" }],
      ["perspective", "Cube", 780, { levels: "5-12", subjects: "art" }],
    ],
    labvisual: [
      ["mindmap", "ShareNetwork", 880, { levels: "3-12", subjects: "all" }],
      ["flowchart", "FlowArrow", 880, { levels: "4-12", subjects: "all coding" }],
      ["venn", "CirclesThree", 760, { levels: "2-10", subjects: "all math" }],
      ["imagelabel", "Tag", 780, { levels: "1-12", subjects: "all" }],
      ["sequence", "ListNumbers", 660, { levels: "1-8", subjects: "all" }],
      ["sorting", "Columns", 780, { levels: "0-8", subjects: "all" }],
      ["story", "Scroll", 760, { levels: "1-9", subjects: "all language" }],
    ],
  },
  studio: {
    stquestion: [
      ["quiz", "Exam", 860, { levels: "1-12", editor: true, out: "print json" }],
      ["answercards", "QrCode", 760, { levels: "1-12", out: "print" }],
    ],
    stmaterial: [
      ["worksheet", "FileText", 940, { levels: "1-12", editor: true, out: "print json" }],
      ["mathsheet", "Calculator", 900, { levels: "1-8", editor: true, out: "print" }],
      ["readingtext", "Article", 860, { levels: "1-12", editor: true, out: "print" }],
      ["sudoku", "GridFour", 760, { levels: "1-12", out: "print" }],
      ["maze", "Path", 760, { levels: "0-8", out: "print" }],
      ["writingsheet", "PencilLine", 860, { levels: "0-4", out: "print" }],
      ["printcards", "Cards", 860, { levels: "0-12", out: "print" }],
    ],
    stactivity: [
      ["teamquiz", "Target", 860, { levels: "2-12" }],
      ["memory", "CirclesThreePlus", 760, { levels: "0-8" }],
      ["wordtaboo", "Prohibit", 600, { levels: "4-12" }],
      ["whoami", "Detective", 640, { levels: "2-12" }],
      ["treasure", "MapTrifold", 760, { levels: "1-8" }],
      ["escaperoom", "Lock", 780, { levels: "3-12" }],
      ["mathrace", "Flag", 760, { levels: "1-8" }],
    ],
    sttemplate: [
      ["certificate", "Certificate", 860, { levels: "0-12", out: "print" }],
    ],
    stplan: [
      ["lessonplanner", "Notebook", 860, { levels: "0-12", editor: true, out: "print" }],
    ],
    stlive: [
      ["livequiz", "Broadcast", 820, { levels: "2-12", net: "live" }],
      ["studentboard", "ChalkboardSimple", 820, { levels: "1-12", net: "live" }],
      ["exitticket", "SignOut", 720, { levels: "2-12", net: "live" }],
      ["questionbox", "Mailbox", 680, { levels: "2-12", net: "live" }],
      ["quickfeedback", "ThumbsUp", 620, { levels: "1-12", net: "live" }],
      ["wordcloud", "Cloud", 760, { levels: "2-12", net: "live" }],
      ["library", "Books", 820, { levels: "0-12", net: "account" }],
    ],
    stai: [
      ["aiassistant", "Sparkle", 820, { levels: "0-12", net: "ai" }],
    ],
  },
};

// Not ready yet: such a tool is nowhere but in the admin panel, where it is named as unfinished.
export const unfinished = new Set([]);

export const moduleTools = Object.entries(rows).flatMap(([module, groups]) => Object.entries(groups).flatMap(([group, list]) =>
  list.map(([id, icon, width, more]) => ({
    id, module, group, Icon: icons[`Pi${icon}Duotone`], icon, width, tall: true, ready: !unfinished.has(id), ...more,
  }))));

// Tools of another module that are also handy here. The same tool with the same contents:
// switched off by the admin, it is gone from here as well.
const shortcuts = {
  labmath: ["calculator", "mathpad", "chart", "table"],
  labgeo: ["ruler", "protractor", "shapes"],
  labvisual: ["draw", "text", "notes"],
  stactivity: ["flashcards", "matching", "crossword", "wordsearch", "hangman", "bingo", "wordwheel", "categoryquiz"],
  stmaterial: ["pdfviewer", "word"],
  stplan: ["lessonflow", "timetable"],
};

// What "All tools" shows in each module: [{ id, ids }], in order.
export const groupsOf = (module) => (module === "board"
  ? boardGroups.map(({ id, ids }) => ({ id, ids: [...ids, ...(rows.board[id] ?? []).map(([tool]) => tool)] }))
  : Object.entries(rows[module]).map(([id, list]) => ({ id, ids: [...list.map(([tool]) => tool), ...(shortcuts[id] ?? [])] })));
// The tools that belong to a module, without the shortcuts to others'.
export const ownGroups = (module) => (module === "board" ? groupsOf("board") : Object.entries(rows[module]).map(([id, list]) => ({ id, ids: list.map(([tool]) => tool) })));

const home = new Map(MODULES.flatMap((module) => ownGroups(module).flatMap(({ ids }) => ids.map((id) => [id, module]))));
export const moduleOf = (tool) => home.get(tool) ?? "board";
export const allToolIds = [...home.keys()];
export const infoOf = (tool) => moduleTools.find((item) => item.id === tool) ?? null;

// The toolbar of a teacher who has not arranged their own.
export const defaultDocks = {
  board: ["background", "draw", "text", "image", "pdfviewer", "stickers"],
  lab: ["reactions", "gaslaw", "circuit", "heart", "fractions", "worldmap", "piano"],
  studio: ["worksheet", "quiz", "teamquiz", "lessonplanner", "certificate", "printcards"],
};
