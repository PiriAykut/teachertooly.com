import { between, ease } from "./biology.logic.js";
// A cell with four chromosomes (2n = 4): a long and a short pair, one of each from the mother
// (m) and one from the father (p). Distances: the radius of the cell is 100.
export const phases = {
  mitosis: ["inter", "pro", "meta", "ana", "telo", "cyto"],
  meiosis: ["inter", "pro1", "meta1", "ana1", "telo1", "pro2", "meta2", "ana2", "telo2"],
};
export const phaseAt = (kind, t) => phases[kind][Math.min(phases[kind].length - 1, Math.max(0, Math.floor(t + 1e-6)))];
// For each phase: cells, chromosomes and chromatids in one cell. Chromosomes are counted by
// their centromeres, so they double for a while when sister chromatids part.
export const counts = {
  inter: [1, 4, 8], pro: [1, 4, 8], meta: [1, 4, 8], ana: [1, 8, 8], telo: [1, 8, 8], cyto: [2, 4, 4],
  pro1: [1, 4, 8], meta1: [1, 4, 8], ana1: [1, 4, 8], telo1: [2, 2, 4], pro2: [2, 2, 4], meta2: [2, 2, 4], ana2: [2, 4, 4], telo2: [4, 2, 2],
};
const all = ["Lm", "Lp", "Sm", "Sp"];
// Where each chromatid is once a phase has settled: [x, y, turn, bend of the arms, apart].
// `side`: -1 | 1, which of the two sisters.
const spread = { Lm: [-30, -20, 18], Lp: [28, 22, -24], Sm: [26, -30, 55], Sp: [-26, 30, -40] };
const line = { Lm: -57, Sm: -17, Lp: 23, Sp: 63 };
const near = (x, y, turn, side, gap = 4) => { const a = (turn * Math.PI) / 180; return [x + Math.cos(a) * gap * side, y + Math.sin(a) * gap * side, turn, side * 7]; };
const keys = {
  mitosis: [
    (id, side) => near(...spread[id], side), (id, side) => near(...spread[id], side), (id, side) => near(0, line[id], 0, side),
    (id, side) => [side * 62, line[id] * 0.94, 0, -side * 17], (id, side) => [side * 64, line[id] * 0.5, 0, -side * 9], (id, side) => [side * 80, line[id] * 0.5, 0, -side * 9],
  ],
  // The long pair: mother's to the left; the short pair the other way round.
  meiosis: (() => {
    const way = { Lm: -1, Lp: 1, Sm: 1, Sp: -1 };
    const y = { Lm: -36, Lp: -36, Sm: 42, Sp: 42 };
    const row = { Lm: -24, Sp: 24, Lp: -24, Sm: 24 };
    return [
      (id, side) => near(...spread[id], side), (id, side) => near((id[0] === "L" ? -16 : 20) + way[id] * 9, id[0] === "L" ? -14 : 20, 0, side), (id, side) => near(way[id] * 12, y[id], 0, side),
      (id, side) => near(way[id] * 62, y[id] * 0.8, 0, side), (id, side) => near(way[id] * 80, row[id] * 0.8, 0, side), (id, side) => near(way[id] * 80 + (row[id] > 0 ? 14 : -14), row[id] * 0.75, row[id] > 0 ? 50 : -30, side),
      (id, side) => near(way[id] * 80 + row[id], 0, 90, side), (id, side) => [way[id] * 80 + row[id] * 0.9, side * 40, 90, -side * 13], (id, side) => [way[id] * 80 + row[id] * 0.5, side * 55, 90, -side * 8],
    ];
  })(),
};
export function chromatids(kind, t) {
  const list = keys[kind];
  const n = Math.min(list.length - 1, Math.max(0, Math.floor(t + 0.05)));
  const k = ease(t, n - 0.05, n + 0.65);
  const twin = ease(t, 0.35, 0.6); // the DNA is copied in interphase
  return all.flatMap((id) => [-1, 1].map((side) => {
    const [a, b] = [list[Math.max(0, n - 1)](id, side), list[n](id, side)];
    return { id, side, at: a.map((value, m) => between(value, b[m], k)), seen: side < 0 ? 1 : twin };
  }));
}
// How tightly the threads are wound: 0 loose, 1 chromosomes seen.
export const wound = (kind, t) => (kind === "mitosis" ? ease(t, 1, 1.5) * (1 - ease(t, 4.5, 5.3)) : ease(t, 1, 1.5) * (1 - 0.55 * ease(t, 4.3, 4.7) + 0.55 * ease(t, 5, 5.3)) * (1 - ease(t, 8.5, 8.95)));
