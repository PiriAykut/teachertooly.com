// Paint colours: the painter's wheel of twelve with red, yellow and blue as primaries, and mixing by drops.
export const wheel = ["red", "redOrange", "orange", "yellowOrange", "yellow", "yellowGreen", "green", "blueGreen", "blue", "blueViolet", "violet", "redViolet"];
const corner = { r: [230, 51, 42], y: [255, 226, 0], b: [29, 95, 180], ry: [243, 140, 0], yb: [22, 155, 69], rb: [123, 45, 139], ryb: [91, 58, 33], none: [255, 255, 255] };
const lerp = (a, b, t) => a.map((v, n) => v + (b[n] - v) * t);
export const hex = (rgb) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
// Between the eight known mixtures (Gossett and Chen's paint cube, with colours of our own).
const cube = (r, y, b) => lerp(
  lerp(lerp(corner.none, corner.r, r), lerp(corner.y, corner.ry, r), y),
  lerp(lerp(corner.b, corner.rb, r), lerp(corner.yb, corner.ryb, r), y), b,
);
export const paints = ["r", "y", "b", "w", "k"];
// Place n of the wheel: 0 red, 4 yellow, 8 blue.
export function hueRgb(n) {
  const at = (((n % 12) + 12) % 12) / 4;
  const t = at % 1;
  const mix = [[1 - t, t, 0], [0, 1 - t, t], [t, 0, 1 - t]][Math.floor(at)];
  return cube(...mix.map((v) => v / Math.max(...mix)));
}
export const hueColor = (n) => hex(hueRgb(n));

const total = (parts) => paints.reduce((sum, id) => sum + parts[id], 0);
export function mixRgb(parts) {
  const color = parts.r + parts.y + parts.b;
  const all = total(parts);
  if (!all) return null;
  const most = Math.max(parts.r, parts.y, parts.b);
  const base = color ? cube(parts.r / most, parts.y / most, parts.b / most) : corner.none;
  const light = color + parts.w ? lerp(base, corner.none, color ? (parts.w / (color + parts.w)) * 0.9 : 1) : base;
  // A little black goes a long way.
  return lerp(light, [24, 24, 28], color + parts.w ? (parts.k / all) ** 0.6 : 1);
}
// The name of a mixture: { base, tone: "light" | "dark" | "dull" | null }.
export function mixName(parts) {
  const all = total(parts);
  const color = parts.r + parts.y + parts.b;
  if (!all) return null;
  if (!color) return { base: !parts.k ? "white" : !parts.w ? "black" : "grey", tone: null };
  const tone = parts.k / all > 0.12 ? "dark" : parts.w / (color + parts.w) > 0.3 ? "light" : null;
  const most = Math.max(parts.r, parts.y, parts.b);
  const least = Math.min(parts.r, parts.y, parts.b);
  if (least / most > 0.6) return { base: "brown", tone };
  // The smallest of three is left out of the name.
  const pair = least === parts.b && !(parts.r === 0 && parts.y === 0) ? [0, parts.r, parts.y] : least === parts.r ? [4, parts.y, parts.b] : [8, parts.b, parts.r];
  const [from, a, b] = pair;
  const part = a >= b ? (b / (a || 1)) * 2 : 4 - (a / b) * 2;
  const n = (from + Math.round(part)) % 12;
  // A little of the third primary only dulls the colour.
  if (least / most > 0.15 && tone !== "dark") return { base: wheel[n], tone: "dull" };
  return n === 0 && tone === "light" ? { base: "pink", tone: null } : { base: wheel[n], tone };
}
// 0–100: how close two mixtures look.
export const likeness = (a, b) => (a && b ? Math.max(0, Math.round(100 - Math.hypot(...a.map((v, n) => v - b[n])) / 2.2)) : 0);
export const targets = [{ r: 1, y: 1, b: 0, w: 0, k: 0 }, { r: 0, y: 1, b: 1, w: 0, k: 0 }, { r: 1, y: 0, b: 1, w: 0, k: 0 }, { r: 1, y: 0, b: 0, w: 2, k: 0 }, { r: 0, y: 2, b: 1, w: 0, k: 0 }, { r: 0, y: 0, b: 1, w: 2, k: 0 }, { r: 1, y: 2, b: 0, w: 0, k: 0 }, { r: 1, y: 1, b: 1, w: 0, k: 0 }, { r: 1, y: 0, b: 1, w: 2, k: 0 }, { r: 0, y: 1, b: 1, w: 2, k: 0 }, { r: 0, y: 0, b: 2, w: 0, k: 1 }, { r: 1, y: 1, b: 0, w: 3, k: 0 }];
export const same = (a, b) => paints.every((id) => a[id] === b[id]);

// Which places of the wheel belong together, seen from place n.
export const schemes = {
  opposite: (n) => [n, n + 6], near: (n) => [n, n + 1, n - 1], triad: (n) => [n, n + 4, n + 8],
  primary: () => [0, 4, 8], secondary: () => [2, 6, 10], tertiary: () => [1, 3, 5, 7, 9, 11], warm: () => [11, 0, 1, 2, 3, 4], cool: () => [5, 6, 7, 8, 9, 10],
};
export const fixed = ["primary", "secondary", "tertiary", "warm", "cool"];
export const schemeOf = (id, n) => schemes[id](n).map((one) => (one + 12) % 12);
