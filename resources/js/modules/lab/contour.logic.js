// A landscape of a few hills, its contour lines and a cut through it.
import { clamp } from "./science.logic.js";

export const [WIDE, DEEP] = [100, 80]; // the map in its own units
export const UNIT = 0.1; // km for a unit: the map is 10 km wide
export const BASE = 200; // m above the sea
export const MOST = 5;
export const presets = {
  peak: [[50, 40, 1400, 15]],
  twins: [[34, 42, 1100, 11], [67, 36, 1500, 12]],
  ridge: [[24, 24, 900, 10], [44, 36, 1200, 11], [66, 50, 1300, 12], [84, 64, 800, 10]],
  steep: [[40, 40, 900, 10], [56, 40, 950, 17]],
  crater: [[50, 40, 1500, 17], [50, 40, -900, 6]],
};
export const heightAt = (hills, x, y) => Math.max(0, hills.reduce((sum, [hx, hy, h, w]) => sum + h * Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (2 * w * w)), BASE));

const CELL = 2;
const [NX, NY] = [WIDE / CELL + 1, DEEP / CELL + 1];
const OUT = -1e5; // around the map: so every line closes
export function gridOf(hills) {
  return Array.from({ length: NY + 2 }, (_, j) => Array.from({ length: NX + 2 }, (_, i) => (i < 1 || j < 1 || i > NX || j > NY ? OUT : heightAt(hills, (i - 1) * CELL, (j - 1) * CELL))));
}
// Closed lines around all that is at least `level` high (marching squares).
export function ringsAt(grid, level) {
  const next = new Map();
  const point = (key) => {
    const [i, j, side] = key;
    const [a, b] = side ? [grid[j][i], grid[j + 1][i]] : [grid[j][i], grid[j][i + 1]];
    const t = (level - a) / (b - a);
    return [(i - 1 + (side ? 0 : t)) * CELL, (j - 1 + (side ? t : 0)) * CELL];
  };
  const name = (key) => key[0] * 1000 + key[1] * 2 + key[2];
  const add = (from, to) => next.set(name(from), { from, to: name(to) });
  for (let j = 0; j < NY + 1; j += 1) {
    for (let i = 0; i < NX + 1; i += 1) {
      const [a, b, c, d] = [grid[j][i] >= level, grid[j][i + 1] >= level, grid[j + 1][i + 1] >= level, grid[j + 1][i] >= level];
      const [top, right, low, left] = [[i, j, 0], [i + 1, j, 1], [i, j + 1, 0], [i, j, 1]];
      // The high ground is always on the same hand, so each line starts where another ends.
      switch ((a ? 8 : 0) + (b ? 4 : 0) + (c ? 2 : 0) + (d ? 1 : 0)) {
        case 8: add(left, top); break;
        case 4: add(top, right); break;
        case 2: add(right, low); break;
        case 1: add(low, left); break;
        case 12: add(left, right); break;
        case 6: add(top, low); break;
        case 3: add(right, left); break;
        case 9: add(low, top); break;
        case 14: add(left, low); break;
        case 13: add(low, right); break;
        case 11: add(right, top); break;
        case 7: add(top, left); break;
        case 10: add(left, top); add(right, low); break;
        case 5: add(top, right); add(low, left); break;
        default:
      }
    }
  }
  const rings = [];
  while (next.size) {
    const ring = [];
    let at = next.keys().next().value;
    while (next.has(at)) { const { from, to } = next.get(at); next.delete(at); ring.push(point(from)); at = to; }
    if (ring.length > 2) rings.push(ring);
  }
  return rings;
}
export function topOf(grid) {
  let best = { h: -1, x: 0, y: 0 };
  for (let j = 1; j <= NY; j += 1) for (let i = 1; i <= NX; i += 1) if (grid[j][i] > best.h) best = { h: grid[j][i], x: (i - 1) * CELL, y: (j - 1) * CELL };
  return best;
}
// Heights along the cut from a to b, its length and how steep it is at most.
export function profile(hills, a, b, count = 100) {
  const km = Math.hypot(b[0] - a[0], b[1] - a[1]) * UNIT;
  const line = Array.from({ length: count + 1 }, (_, n) => heightAt(hills, a[0] + ((b[0] - a[0]) * n) / count, a[1] + ((b[1] - a[1]) * n) / count));
  const step = (km * 1000) / count;
  const steep = step < 0.01 ? 0 : Math.max(...line.slice(1).map((h, n) => Math.abs(h - line[n]) / step));
  return { km, line, steep };
}
export const inMap = ([x, y]) => [Math.round(clamp(x, 2, WIDE - 2)), Math.round(clamp(y, 2, DEEP - 2))];
