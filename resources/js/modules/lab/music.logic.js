// Notes as MIDI numbers (60 = C4, "orta do") and as steps of the staff (28 = C4, 29 = D4 …).
const SEMI = [0, 2, 4, 5, 7, 9, 11];
const NAMES = { tr: ["Do", "Re", "Mi", "Fa", "Sol", "La", "Si"], en: ["C", "D", "E", "F", "G", "A", "B"] };
export const midiOf = (step) => 12 * (Math.floor(step / 7) + 1) + SEMI[step % 7];
export const isBlack = (midi) => !SEMI.includes(midi % 12);
// The step a note is written on; a black key stands on the note below it, with a sharp.
export const stepOf = (midi) => { const white = isBlack(midi) ? midi - 1 : midi; return (Math.floor(white / 12) - 1) * 7 + SEMI.indexOf(white % 12); };
export const letterOf = (step, lang) => NAMES[lang === "tr" ? "tr" : "en"][step % 7];
export const nameOf = (midi, lang) => `${letterOf(stepOf(midi), lang)}${isBlack(midi) ? "♯" : ""}`;
export const namesOf = (lang) => NAMES[lang === "tr" ? "tr" : "en"];
export const hzOf = (midi) => 440 * 2 ** ((midi - 69) / 12);
// The step on the lowest line: E4 with the treble clef, G2 with the bass clef.
export const BOTTOM = { treble: 30, bass: 18 };
// Where a note stands: { kind: "line" | "space", n: 1–5 from below } or { kind: "below" | "above", n, line }.
export function placeOf(step, clef) {
  const up = step - BOTTOM[clef];
  if (up < 0) return { kind: "below", n: Math.ceil(-up / 2), line: up % 2 === 0 };
  if (up > 8) return { kind: "above", n: Math.ceil((up - 8) / 2), line: up % 2 === 0 };
  return up % 2 ? { kind: "space", n: (up + 1) / 2 } : { kind: "line", n: up / 2 + 1 };
}
// Short lines for notes off the staff, as steps.
export function ledgers(step, clef) {
  const low = BOTTOM[clef];
  const out = [];
  for (let at = low - 2; at >= step; at -= 2) out.push(at);
  for (let at = low + 10; at <= step; at += 2) out.push(at);
  return out;
}
// Old tunes that belong to everybody: [note, beats].
const tune = (text) => text.split(" ").map((one) => { const [note, beats = 1] = one.split(":"); return [Number(note), Number(beats)]; });
export const songs = {
  star: tune("60 60 67 67 69 69 67:2 65 65 64 64 62 62 60:2 67 67 65 65 64 64 62:2 67 67 65 65 64 64 62:2 60 60 67 67 69 69 67:2 65 65 64 64 62 62 60:2"),
  joy: tune("64 64 65 67 67 65 64 62 60 60 62 64 64:1.5 62:0.5 62:2 64 64 65 67 67 65 64 62 60 60 62 64 62:1.5 60:0.5 60:2"),
  brother: tune("67 69 71 67 67 69 71 67 71 72 74:2 71 72 74:2 74:0.5 76:0.5 74:0.5 72:0.5 71 67 74:0.5 76:0.5 74:0.5 72:0.5 71 67 67 62 67:2 67 62 67:2"),
  lamb: tune("64 62 60 62 64 64 64:2 62 62 62:2 64 67 67:2 64 62 60 62 64 64 64 64 62 62 64 62 60:4"),
};
// When each note begins, in seconds.
export function timesOf(list, bpm) {
  let at = 0;
  return list.map(([midi, beats]) => { const one = { midi, at, long: (beats * 60) / bpm }; at += one.long; return one; });
}
