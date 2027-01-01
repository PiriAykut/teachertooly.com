import { PiSmileyDuotone, PiSmileyMehDuotone, PiSmileySadDuotone } from "react-icons/pi";

// Got it, not sure, lost: in this order everywhere.
export const MOODS = [
  { id: "got", Icon: PiSmileyDuotone, color: "#16a34a" },
  { id: "unsure", Icon: PiSmileyMehDuotone, color: "#d97706" },
  { id: "lost", Icon: PiSmileySadDuotone, color: "#dc2626" },
];
export const moodWords = { got: ["Anladım", "Got It"], unsure: ["Emin Değilim", "Not Sure"], lost: ["Anlamadım", "I'm Lost"] };
