// Drawings that are mirrored or turned. A stroke is { c: colour, w: width, p: [x, y, x, y, …] }, whole
// numbers from the middle of the board; the copies are made when it is drawn, never kept.
export const [WIDE, HIGH] = [710, 420];
export const LIMITS = { strokes: 90, points: 90, all: 4500 };
// Leaves out points that lie almost on the line between their neighbours.
function thin(points, near) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points.at(-1)];
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let [worst, at] = [0, 0];
  for (let n = 1; n < points.length - 1; n += 1) {
    const [x, y] = points[n];
    const far = long ? Math.abs((b[0] - a[0]) * (a[1] - y) - (a[0] - x) * (b[1] - a[1])) / long : Math.hypot(x - a[0], y - a[1]);
    if (far > worst) [worst, at] = [far, n];
  }
  return worst <= near ? [a, b] : [...thin(points.slice(0, at + 1), near).slice(0, -1), ...thin(points.slice(at), near)];
}
// A drawn line made small enough to be kept: at most LIMITS.points points.
export function tidy(points) {
  const clean = points.map(([x, y]) => [Math.max(-WIDE / 2, Math.min(WIDE / 2, Math.round(x))), Math.max(-HIGH / 2, Math.min(HIGH / 2, Math.round(y)))]).filter((p, n, all) => !n || p[0] !== all[n - 1][0] || p[1] !== all[n - 1][1]);
  for (let near = 0.8; ; near *= 1.6) { const out = thin(clean, near); if (out.length <= LIMITS.points) return out.flat(); }
}
export const countOf = (strokes) => strokes.reduce((sum, one) => sum + one.p.length / 2, 0);
// A soft line through the points.
export function pathOf(p) {
  if (p.length < 4) return `M${p[0]} ${p[1]}l0.01 0`;
  let d = `M${p[0]} ${p[1]}`;
  for (let n = 2; n < p.length - 2; n += 2) d += `Q${p[n]} ${p[n + 1]} ${(p[n] + p[n + 2]) / 2} ${(p[n + 1] + p[n + 3]) / 2}`;
  return `${d}L${p.at(-2)} ${p.at(-1)}`;
}
// The copies of a stroke, as transforms.
export function copiesOf({ kind, folds, mirror }) {
  if (kind === "v") return ["", "scale(-1 1)"];
  if (kind === "h") return ["", "scale(1 -1)"];
  if (kind === "both") return ["", "scale(-1 1)", "scale(1 -1)", "scale(-1 -1)"];
  return Array.from({ length: folds }, (_, n) => `rotate(${(n * 360) / folds})`).flatMap((one) => (mirror ? [one, `${one} scale(-1 1)`] : [one]));
}
export const axesOf = ({ kind, folds, mirror }) => (kind === "both" ? 2 : kind === "turn" ? (mirror ? folds : 0) : 1);
// Directions of the mirror lines, in degrees from straight up.
export const axisAngles = (s) => (s.kind === "v" ? [0] : s.kind === "h" ? [90] : s.kind === "both" ? [0, 90] : Array.from({ length: s.folds }, (_, n) => (n * (s.mirror ? 180 : 360)) / s.folds));
const curve = (from, to, count, at) => Array.from({ length: count + 1 }, (_, n) => at(from + ((to - from) * n) / count).map(Math.round)).flat();
const petal = (deg, from, to, wide) => curve(0, 1, 16, (t) => { const r = from + (to - from) * Math.sin(Math.PI * t); const a = ((deg + wide * Math.cos(Math.PI * t) - 90) * Math.PI) / 180; return [r * Math.cos(a), r * Math.sin(a)]; });
const ring = (r, from, to) => curve(from, to, 8, (deg) => [r * Math.cos(((deg - 90) * Math.PI) / 180), r * Math.sin(((deg - 90) * Math.PI) / 180)]);
export const samples = {
  mandala: { kind: "turn", folds: 12, mirror: true, dark: false, strokes: [
    { c: 5, w: 5, p: petal(0, 30, 92, 13) }, { c: 6, w: 4, p: petal(0, 44, 70, 5) }, { c: 0, w: 5, p: petal(15, 78, 146, 12) }, { c: 1, w: 9, p: [30, -111, 30, -112] }, { c: 4, w: 5, p: petal(0, 128, 194, 9) }, { c: 3, w: 4, p: petal(0, 142, 172, 4) },
    { c: 1, w: 4, p: ring(30, 0, 15) }, { c: 7, w: 4, p: ring(18, 0, 15) }, { c: 2, w: 8, p: [0, -106, 0, -107] }, { c: 6, w: 5, p: ring(202, 9, 15) }, { c: 5, w: 10, p: [0, -204, 0, -203] }, { c: 1, w: 8, p: [47, -176, 47, -177] },
  ] },
  snow: { kind: "turn", folds: 6, mirror: true, dark: true, strokes: [
    { c: 8, w: 6, p: [0, 0, 0, -190] }, { c: 8, w: 5, p: [0, -60, 34, -94] }, { c: 4, w: 5, p: [0, -100, 46, -146] }, { c: 8, w: 5, p: [0, -140, 30, -170] }, { c: 4, w: 4, p: [0, -38, 32, -56] }, { c: 8, w: 4, p: [26, -45, 26, -76, 0, -92] }, { c: 4, w: 9, p: [0, -198, 0, -199] },
  ] },
  butterfly: { kind: "v", folds: 8, mirror: true, dark: false, strokes: [
    { c: 7, w: 12, p: [0, -70, 0, -20, 0, 90] }, { c: 7, w: 4, p: [2, -74, 14, -112, 40, -138, 52, -132] },
    { c: 1, w: 7, p: [6, -40, 50, -130, 120, -172, 196, -160, 214, -110, 190, -50, 130, -8, 60, 4, 6, -10] }, { c: 6, w: 7, p: [6, 0, 70, 12, 140, 30, 172, 80, 150, 140, 104, 158, 60, 128, 30, 70, 6, 20] },
    { c: 0, w: 6, p: [50, -52, 84, -102, 140, -126, 172, -108, 160, -70, 112, -40, 62, -34, 50, -52] }, { c: 4, w: 6, p: [56, 40, 100, 46, 132, 78, 122, 114, 92, 118, 66, 84, 56, 40] }, { c: 2, w: 16, p: [128, -84, 130, -84] }, { c: 3, w: 14, p: [98, 82, 99, 82] },
  ] },
};
