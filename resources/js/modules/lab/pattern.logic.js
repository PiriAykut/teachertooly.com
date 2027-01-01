import { isInt, roll, shuffled } from "./mathCore.js";

// --- Shape patterns --------------------------------------------------------
export const BEADS = ["circle", "square", "triangle", "star", "heart", "hexagon", "diamond", "moon"];
export const UNITS = { ab: "AB", abc: "ABC", aab: "AAB", abb: "ABB", aabb: "AABB", abcd: "ABCD", own: "" };
export const LONG = 12; // places on the string
export const BEAT = 0.5; // seconds for each bead when it is read out

export const beadAt = (unit, n) => unit[n % unit.length];
// What is to be filled in: the end of the string, or places within it.
export function holes(unit, hole) {
  const all = Array.from({ length: LONG }, (_, n) => n);
  if (hole === "end") return all.slice(Math.max(unit.length * 2, LONG - Math.max(3, unit.length + (unit.length < 3 ? 2 : 0))));
  // The unit is seen once in full; after that no two neighbours are missing.
  const out = [];
  for (const n of shuffled(all.slice(unit.length))) if (out.length < 4 && !out.includes(n - 1) && !out.includes(n + 1)) out.push(n);
  return out.sort((a, b) => a - b);
}
export function makeUnit(kind) {
  const letters = UNITS[kind];
  const beads = shuffled(BEADS);
  return [...letters].map((letter) => beads[letter.charCodeAt(0) - 65]);
}
// What may be chosen from: what the pattern has, and two others.
export const choicesFor = (unit) => { const used = new Set(unit); return BEADS.filter((id) => used.has(id) || BEADS.filter((one) => !used.has(one)).slice(0, 2).includes(id)); };
export const goodString = (s) => Array.isArray(s.unit) && s.unit.length >= 1 && s.unit.length <= 5 && s.unit.every((id) => BEADS.includes(id))
  && Array.isArray(s.blanks) && s.blanks.length <= LONG && s.blanks.every((n, i) => isInt(n, 0, LONG - 1) && (i === 0 || n > s.blanks[i - 1]))
  && Array.isArray(s.fills) && s.fills.length === s.blanks.length && s.fills.every((id) => id === null || BEADS.includes(id));
export const solved = (s) => s.blanks.length > 0 && s.blanks.every((n, i) => s.fills[i] === beadAt(s.unit, n));

// --- Number patterns -------------------------------------------------------
// Each figure is made of parts: [x, y, growing?] dots or squares, or [x1, y1, x2, y2, growing?] matches.
export const FIGURES = ["own", "triangles", "squares", "houses", "plus", "square", "triangular"];
export const LINEAR = { triangles: [2, 1], squares: [3, 1], houses: [5, 1], plus: [4, 1] };
export const SPAN = { a: [1, 9], b: [-5, 10], n: [1, 10] };
export const ruleOf = (s) => (s.fig === "own" ? [s.a, s.b] : LINEAR[s.fig] ?? null);
export function term(s, n) {
  const line = ruleOf(s);
  if (line) return line[0] * n + line[1];
  return s.fig === "square" ? n * n : (n * (n + 1)) / 2;
}
// "3n − 2"
export function ruleText([a, b]) {
  const top = `${a === 1 ? "" : a === -1 ? "−" : a}n`;
  return b === 0 ? top : `${top} ${b < 0 ? "−" : "+"} ${Math.abs(b)}`;
}
const H = Math.sqrt(3) / 2;
// { kind: "dot" | "tile" | "match", parts, size: [width, height] }; y runs down. `off`: taken away again.
export function figure(s, n) {
  const range = (count) => Array.from({ length: count }, (_, i) => i);
  switch (s.fig) {
    case "triangles": {
      // A row of triangles, one up, one down; after the first match each needs two more.
      const point = (i) => [i / 2, i % 2 ? 0 : H];
      const parts = [[...point(0), ...point(1), false]];
      range(n).forEach((i) => parts.push([...point(i + 1), ...point(i + 2), true], [...point(i), ...point(i + 2), true]));
      return { kind: "match", parts, size: [(n + 1) / 2, H] };
    }
    case "squares": {
      const parts = [[0, 0, 0, 1, false]];
      range(n).forEach((i) => parts.push([i, 0, i + 1, 0, true], [i, 1, i + 1, 1, true], [i + 1, 0, i + 1, 1, true]));
      return { kind: "match", parts, size: [n, 1] };
    }
    case "houses": {
      const parts = [[0, H, 0, H + 1, false]];
      range(n).forEach((i) => parts.push([i, H, i + 1, H, true], [i, H + 1, i + 1, H + 1, true], [i + 1, H, i + 1, H + 1, true], [i, H, i + 0.5, 0, true], [i + 0.5, 0, i + 1, H, true]));
      return { kind: "match", parts, size: [n, H + 1] };
    }
    case "plus": return { kind: "tile", parts: [[n, n, false], ...range(n).flatMap((i) => [[n + i + 1, n, true], [n - i - 1, n, true], [n, n + i + 1, true], [n, n - i - 1, true]])], size: [2 * n + 1, 2 * n + 1] };
    case "square": return { kind: "tile", parts: range(n * n).map((i) => { const [x, y] = [i % n, Math.floor(i / n)]; return [x, n - 1 - y, Math.max(x, y) === n - 1]; }), size: [n, n] };
    case "triangular": return { kind: "dot", parts: range(n).flatMap((row) => range(row + 1).map((i) => [i + (n - 1 - row) / 2, row * H, row === n - 1])), size: [n, (n - 1) * H + 1] };
    default: {
      const { a, b } = s;
      const parts = range(n * a).map((i) => [Math.floor(i / a), a - 1 - (i % a), true]);
      const high = Math.max(a, 3);
      // Below zero: the last ones of the columns are crossed out.
      if (b < 0) return { kind: "dot", parts: parts.map((p, i) => [...p, i >= n * a + b]), size: [n, a], short: Math.max(0, -b - n * a) };
      range(b).forEach((i) => parts.push([n + 0.35 + Math.floor(i / high), a - 1 - (i % high), false]));
      return { kind: "dot", parts: parts.map(([x, y, ...rest]) => [x, y + Math.max(0, (b ? Math.min(b, high) : 0) - a), ...rest]), size: [n + (b ? 0.35 + Math.ceil(b / high) : 0), Math.max(a, Math.min(b, high))] };
    }
  }
}
export function secret(s) {
  for (;;) {
    const [a, b] = [roll(1, 9), roll(-5, 9)];
    if ((a !== s.a || b !== s.b) && b && a + b > 0) return { a, b };
  }
}
export const goodNumbers = (s) => FIGURES.includes(s.fig) && isInt(s.a, ...SPAN.a) && isInt(s.b, ...SPAN.b) && isInt(s.n, ...SPAN.n) && isInt(s.ga, ...SPAN.a) && isInt(s.gb, ...SPAN.b);
