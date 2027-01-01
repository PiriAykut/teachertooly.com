// What's new: shown under "Updates" on the About page, newest first.
// To announce something, add a release at the top with a new `id` (its date) and put its
// text in every language under "updates.<id>.title" and "updates.<id>.<item>".
// The About button on the board shows a dot until the newest release has been seen.
import {
  PiArrowsOutCardinalDuotone,
  PiFlaskDuotone,
  PiMagicWandDuotone,
  PiAngleDuotone,
  PiStarDuotone,
  PiMetronomeDuotone,
  PiBinocularsDuotone,
  PiCardsDuotone,
  PiFlowerLotusDuotone,
  PiCalculatorDuotone,
  PiDeskDuotone,
  PiDevicesDuotone,
  PiDeviceMobileDuotone,
  PiPlayPauseDuotone,
  PiPuzzlePieceDuotone,
  PiArrowsClockwiseDuotone,
  PiChalkboardTeacherDuotone,
  PiEyeClosedDuotone,
  PiFlagDuotone,
  PiGridFourDuotone,
  PiHandWavingDuotone,
  PiImagesDuotone,
  PiPaintBrushDuotone,
  PiPencilSimpleLineDuotone,
  PiSpeakerHighDuotone,
  PiSquaresFourDuotone,
  PiTranslateDuotone,
} from "react-icons/pi";

export const updates = [
  {
    id: "2027-01-02",
    items: [
      { id: "lab", Icon: PiFlaskDuotone },
      { id: "studio", Icon: PiMagicWandDuotone },
      { id: "drag", Icon: PiArrowsOutCardinalDuotone },
    ],
  },
  {
    id: "2026-12-05",
    items: [
      { id: "pair", Icon: PiDevicesDuotone },
      { id: "video", Icon: PiPlayPauseDuotone },
      { id: "mobile", Icon: PiDeviceMobileDuotone },
    ],
  },
  {
    id: "2026-11-28",
    items: [
      { id: "wordgames", Icon: PiBinocularsDuotone },
      { id: "cards", Icon: PiCardsDuotone },
      { id: "metronome", Icon: PiMetronomeDuotone },
      { id: "brainbreak", Icon: PiFlowerLotusDuotone },
      { id: "alltools", Icon: PiSquaresFourDuotone },
      { id: "favorites", Icon: PiStarDuotone },
      { id: "classroom", Icon: PiDeskDuotone },
      { id: "crossword", Icon: PiPuzzlePieceDuotone },
      { id: "curtain", Icon: PiEyeClosedDuotone },
      { id: "measure", Icon: PiAngleDuotone },
      { id: "sounds", Icon: PiSpeakerHighDuotone },
      { id: "calculator", Icon: PiCalculatorDuotone },
      { id: "patterns", Icon: PiGridFourDuotone },
      { id: "languages", Icon: PiTranslateDuotone },
      { id: "draw", Icon: PiPencilSimpleLineDuotone },
      { id: "design", Icon: PiPaintBrushDuotone },
    ],
  },
  {
    id: "2026-11-14",
    items: [{ id: "welcome", Icon: PiHandWavingDuotone }],
  },
  {
    id: "2026-11-12",
    items: [
      { id: "board", Icon: PiChalkboardTeacherDuotone },
      { id: "tools", Icon: PiSquaresFourDuotone },
      { id: "saved", Icon: PiArrowsClockwiseDuotone },
      { id: "languages", Icon: PiTranslateDuotone },
      { id: "backgrounds", Icon: PiImagesDuotone },
    ],
  },
  {
    id: "2024-05-02",
    // Only the month is known for sure, so only the month is shown.
    monthOnly: true,
    items: [{ id: "first", Icon: PiFlagDuotone }],
  },
];

export const latestUpdate = updates[0].id;

const seenKey = "ftt-seen-update";

// eslint-disable-next-line react-refresh/only-export-components
export const hasUnseenUpdate = () => {
  try {
    const seen = localStorage.getItem(seenKey);
    // Someone here for the first time has nothing to catch up on.
    if (!seen && !localStorage.getItem("ftt-language")) {
      localStorage.setItem(seenKey, latestUpdate);
      return false;
    }
    return seen !== latestUpdate;
  } catch {
    return false;
  }
};

export const markUpdatesSeen = () => {
  try {
    localStorage.setItem(seenKey, latestUpdate);
  } catch {
    // Not remembered; the dot simply shows again next time.
  }
};
