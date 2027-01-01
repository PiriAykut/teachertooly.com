// Tangram and pattern blocks. Lengths of the tangram are in the grid its seven pieces share (the
// whole square is 4 × 4); those of the blocks in sides of a block. y goes down, as on the screen.
import { far, inside, polygonArea } from "./plane.js";

const H = Math.sqrt(3) / 2;
// The corners of each piece, and the steps it is turned by.
const raw = {
  L: [[0, 0], [4, 0], [2, 2]], M: [[0, 0], [2, 0], [0, 2]], S: [[0, 0], [2, 0], [1, 1]], Q: [[1, 0], [2, 1], [1, 2], [0, 1]], P: [[0, 0], [2, 0], [3, 1], [1, 1]],
  hex: [[0, 0], [1, 0], [1.5, H], [1, 2 * H], [0, 2 * H], [-0.5, H]], trap: [[0.5, 0], [1.5, 0], [2, H], [0, H]], rhomb: [[0.5, 0], [1.5, 0], [1, H], [0, H]], tri: [[0.5, 0], [1, H], [0, H]], sq: [[0, 0], [1, 0], [1, 1], [0, 1]], thin: [[0, 0], [1, 0], [1 + H, 0.5], [H, 0.5]],
};
export const middle = (points) => points.reduce((sum, p) => [sum[0] + p[0] / points.length, sum[1] + p[1] / points.length], [0, 0]);
export const forms = Object.fromEntries(Object.entries(raw).map(([id, points]) => { const m = middle(points); return [id, points.map(([x, y]) => [x - m[0], y - m[1]])]; }));
export const SET = ["L", "L", "M", "P", "Q", "S", "S"];
export const BLOCKS = ["hex", "trap", "rhomb", "tri", "sq", "thin"];
export const stepOf = (kit) => (kit === "tangram" ? 45 : 30);

const spin = ([x, y], r) => { const a = (r * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
export const cornersOf = ({ t, x, y, r, f }) => forms[t].map(([a, b]) => { const [c, d] = spin([f ? -a : a, b], r); return [x + c, y + d]; });

// The piece that lies exactly on these corners.
export function fit(t, points) {
  const [x, y] = middle(points);
  for (const f of [false, true]) {
    for (let r = 0; r < 360; r += 15) {
      if (cornersOf({ t, x, y, r, f }).every((p) => points.some((q) => far(p, q) < 1e-6))) return { t, x, y, r, f };
    }
  }
  return null;
}

// Found by a search that lays the seven pieces on a shape: letter, then its corners.
const tangrams = {
  square: ["L0 0 4 0 2 2|L4 0 4 4 2 2|M0 4 0 2 2 4|P1 3 3 3 4 4 2 4|Q1 1 2 2 1 3 0 2|S3 3 1 3 2 2|S0 2 0 0 1 1"],
  triangle: ["L4 0 4 4 2 2|L4 4 0 4 2 2|M4 4 4 2 6 4|P5 3 7 3 8 4 6 4|Q5 1 6 2 5 3 4 2|S7 3 5 3 6 2|S4 2 4 0 5 1"],
  parallelogram: ["L0 0 4 0 2 2|L4 0 4 4 2 2|M4 4 4 2 6 4|P5 3 7 3 8 4 6 4|Q5 1 6 2 5 3 4 2|S7 3 5 3 6 2|S4 2 4 0 5 1"],
  rectangle: ["L0 2 4 2 2 4|L4 2 0 2 2 0|M4 4 6 4 4 6|P3 3 5 3 6 4 4 4|Q3 3 4 4 3 5 2 4|S4 4 4 6 3 5|S5 3 3 3 4 2", -45],
  trapezoid: ["L4 4 0 4 2 2|L0 4 0 0 2 2|M2 0 2 2 0 0|P3 3 5 3 6 4 4 4|Q3 1 4 2 3 3 2 2|S5 3 3 3 4 2|S2 2 2 0 3 1"],
  hexagon: ["L0 2 4 2 2 4|L4 2 0 2 2 0|M4 0 4 2 2 0|P5 3 3 3 2 4 4 4|Q5 1 6 2 5 3 4 2|S5 3 3 3 4 2|S4 2 4 0 5 1"],
  house: ["L0 0 4 0 2 2|L1 3 5 3 3 5|M0 2 0 0 2 2|P0 2 2 2 3 3 1 3|Q3 1 4 2 3 3 2 2|S5 3 3 3 4 2|S0 4 0 2 1 3", 45],
  boat: ["L0 4 4 4 2 6|L6 6 2 6 4 4|M6 4 8 4 6 6|P5 3 3 3 2 4 4 4|Q5 3 6 4 5 5 4 4|S6 4 6 6 5 5|S5 3 3 3 4 2"],
  fish: ["L4 0 4 4 2 2|L6 0 6 4 4 2|M1 1 3 1 1 3|P4 0 2 0 1 1 3 1|Q2 2 3 3 2 4 1 3|S1 1 1 3 0 2|S4 4 2 4 3 3"],
  cat: ["L6 8 2 8 4 6|L2 8 2 4 4 6|M2 8 0 8 2 6|P9 7 7 7 6 8 8 8|Q2 2 3 3 2 4 1 3|S3 1 3 3 2 2|S1 3 1 1 2 2"],
  rocket: ["L3 6 -1 6 1 4|L4 2 0 2 2 0|M1 2 3 2 1 4|P2 5 4 5 5 6 3 6|Q2 3 3 4 2 5 1 4|S3 2 3 4 2 3|S4 5 2 5 3 4"],
  bird: ["L0 2 4 2 2 4|L8 4 4 4 6 2|M2 2 0 2 2 0|P3 3 3 5 2 6 2 4|Q4 2 5 3 4 4 3 3|S4 2 6 2 5 3|S3 5 3 3 4 4"],
  heart: ["L0 2 4 2 2 4|L4 2 0 2 2 0|M3 3 5 3 3 5|P6 2 4 2 3 3 5 3|Q4 0 5 1 4 2 3 1|S3 3 3 5 2 4|S6 2 4 2 5 1"],
  cup: ["L0 0 4 0 2 2|L4 6 0 6 2 4|M3 3 1 3 3 1|P4 0 4 2 3 3 3 1|Q1 1 2 2 1 3 0 2|S1 3 3 3 2 4|S0 2 0 0 1 1"],
  arrow: ["L0 0 4 0 2 2|L4 4 0 4 2 2|M4 2 6 2 4 4|P3 1 5 1 6 2 4 2|Q3 1 4 2 3 3 2 2|S4 2 4 4 3 3|S5 1 3 1 4 0"],
};
const read = ([text, angle = 0]) => text.split("|").map((part) => {
  const numbers = part.slice(1).split(" ").map(Number);
  return fit(part[0], numbers.flatMap((v, n) => (n % 2 ? [] : [spin([v, numbers[n + 1]], angle)])));
});

const ray = (r, a) => [r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180)];
const sixth = [0, 60, 120, 180, 240, 300];
const plus = (...list) => list.reduce((sum, p) => [sum[0] + p[0], sum[1] + p[1]], [0, 0]);
const around = sixth.map((a) => ray(1, a));
const designs = {
  hexagon: () => [fit("hex", around), ...sixth.map((a) => fit("trap", [ray(1, a), ray(1, a + 60), ray(2, a + 60), ray(2, a)]))],
  triangle: () => {
    const [a, b, c] = [[0, 0], [3, 0], [1.5, -3 * H]];
    const on = (p, q, k) => [p[0] + ((q[0] - p[0]) * k) / 3, p[1] + ((q[1] - p[1]) * k) / 3];
    return [fit("hex", [on(a, b, 1), on(a, b, 2), on(b, c, 1), on(b, c, 2), on(c, a, 1), on(c, a, 2)]), fit("tri", [a, on(a, b, 1), on(c, a, 2)]), fit("tri", [b, on(b, c, 1), on(a, b, 2)]), fit("tri", [c, on(b, c, 2), on(c, a, 1)])];
  },
  tree: () => [...designs.triangle(), fit("sq", [[1, 0], [2, 0], [2, 1], [1, 1]])],
  star: () => [fit("hex", around), ...sixth.map((a) => fit("tri", [ray(1, a), ray(1, a + 60), plus(ray(1, a), ray(1, a + 60))]))],
  rosette: () => [fit("hex", around), ...sixth.flatMap((a) => {
    const [p, q] = [ray(1, a), ray(1, a + 60)];
    const out = ray(1, a + 30);
    return [fit("sq", [p, q, plus(q, out), plus(p, out)]), fit("tri", [p, plus(p, out), plus(p, ray(1, a - 30))])];
  })],
  pinwheel: () => sixth.flatMap((a) => [fit("rhomb", [[0, 0], ray(1, a), plus(ray(1, a), ray(1, a + 60)), ray(1, a + 60)]), fit("sq", [ray(1, a), plus(ray(1, a), ray(1, a + 60)), plus(ray(1, a), ray(1, a + 60), ray(1, a - 30)), plus(ray(1, a), ray(1, a - 30))])]).filter(Boolean),
};
export const puzzles = { tangram: Object.keys(tangrams), blocks: ["hexagon", "triangle", "star", "tree", "rosette", "pinwheel"] };

const kept = new Map();
// The solution of a puzzle about its middle.
export function solution(kit, id) {
  const key = `${kit}:${id}`;
  if (!kept.has(key)) {
    const pieces = kit === "tangram" ? read(tangrams[id]) : designs[id]();
    const all = pieces.flatMap(cornersOf);
    const [cx, cy] = [0, 1].map((k) => (Math.min(...all.map((p) => p[k])) + Math.max(...all.map((p) => p[k]))) / 2);
    kept.set(key, pieces.map((one) => ({ ...one, x: one.x - cx, y: one.y - cy })));
  }
  return kept.get(key);
}

// How much of the shape is still bare and how much lies outside it, as parts of its area.
export function cover(target, pieces) {
  const goal = target.map(cornersOf);
  const laid = pieces.map(cornersOf);
  const whole = goal.reduce((sum, one) => sum + polygonArea(one), 0);
  const all = goal.flat();
  const [x0, x1, y0, y1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
  const step = Math.sqrt(whole) / 45;
  let on = 0;
  let covered = 0;
  for (let x = x0 + step * 0.37; x < x1; x += step) {
    for (let y = y0 + step * 0.41; y < y1; y += step) {
      if (!goal.some((one) => inside([x, y], one))) continue;
      on += 1;
      if (laid.some((one) => inside([x, y], one))) covered += 1;
    }
  }
  const area = laid.reduce((sum, one) => sum + polygonArea(one), 0);
  return { bare: 1 - covered / on, spare: area / whole - covered / on };
}
export const isSolved = (target, pieces) => { const { bare, spare } = cover(target, pieces); return bare < 0.02 && spare < 0.02; };

// Where a piece that was let go settles: corner on corner, if one is near.
export function settle(piece, others, reach) {
  const own = cornersOf(piece);
  let best = null;
  let least = reach;
  for (const q of others.flatMap(cornersOf)) {
    for (const p of own) {
      const d = far(p, q);
      if (d < least) { least = d; best = [q[0] - p[0], q[1] - p[1]]; }
    }
  }
  return best ? { ...piece, x: piece.x + best[0], y: piece.y + best[1] } : piece;
}
