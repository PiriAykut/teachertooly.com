import { pieces, read as readFn, tidy } from "./functionTools.js";
import { clamp, elapsed, within } from "./science.logic.js";

// Limits, slopes and areas, found from values of the function alone. Every answer may be null: there is none.
const ok = Number.isFinite;
export const TOPICS = ["limit", "tangent", "graph", "area"];
export const KINDS = ["left", "right", "middle", "trapezoid"];
export const LIMIT_TIME = 6, GRAPH_TIME = 9;
export const SMALL = 0.001; // the distance a run ends with
export const PARTS = [2, 4, 8, 16, 32, 64, 128, 200];
const PART_TIME = 1;

// text, window [left, right, bottom, top], a: where to look at first, ab: the area's ends.
export const LIBRARY = {
  square: { text: "x^2", win: [-3, 5, -3, 13], a: 1, ab: [0, 3] },
  cubic: { text: "x^3 - 3x", win: [-3, 3, -6, 6], a: -1.5, ab: [-1.7, 1.7] },
  sine: { text: "sin(x)", win: [-1, 7.5, -1.7, 1.7], a: 1, ab: [0, 3.14] },
  root: { text: "sqrt(x)", win: [-1, 9, -0.8, 3.8], a: 1, ab: [0, 4] },
  exp: { text: "e^x", win: [-4, 3, -2, 10], a: 0, ab: [0, 2] },
  inverse: { text: "1/x", win: [-4, 6, -4, 4], a: 1, ab: [1, 5] },
  abs: { text: "abs(x - 1)", win: [-4, 6, -1.2, 5], a: 1, ab: [-2, 4] },
  hole: { text: "(x^2 - 1)/(x - 1)", win: [-3, 5, -2.5, 6], a: 1, ab: [-1, 3] },
  jump: { text: "x/2 + abs(x)/x", win: [-5, 5, -4, 4], a: 0, ab: [1, 4] },
  sinc: { text: "sin(x)/x", win: [-10, 10, -0.5, 1.5], a: 0, ab: [0.5, 3] },
  infinite: { text: "1/x^2", win: [-4, 4, -2, 12], a: 0, ab: [0.5, 3] },
};
export const LISTS = { limit: ["hole", "jump", "sinc", "infinite", "inverse", "square"], tangent: ["square", "cubic", "sine", "root", "exp", "inverse", "abs"], graph: ["square", "cubic", "sine", "exp", "abs"], area: ["square", "cubic", "sine", "root", "exp", "inverse"] };

const known = new Map();
export function fnOf(text) {
  if (!known.has(text)) { if (known.size > 60) known.clear(); known.set(text, readFn(text, {})); }
  return known.get(text);
}
export const textOf = (s) => (s.fn === "own" ? s.own : LIBRARY[s.fn].text);
// For a function of one's own: as high as most of its values are.
export function windowOf(s) {
  if (s.fn !== "own") return LIBRARY[s.fn].win;
  const f = fnOf(s.own);
  const ys = f ? Array.from({ length: 201 }, (_, n) => f(-5 + n / 20)).filter(ok).sort((a, b) => a - b) : [];
  if (!ys.length) return [-5, 5, -5, 5];
  const [low, high] = [Math.max(-20, ys[Math.floor(ys.length * 0.06)]), Math.min(20, ys[Math.floor(ys.length * 0.94)])];
  const room = Math.max(1, high - low) * 0.18;
  return [-5, 5, Math.min(-0.6, low - room), Math.max(0.6, high + room)].map((v) => Math.round(v * 10) / 10);
}

// The value f runs to as x comes to a from one side (dir: -1 from the left, 1 from the right).
// A number, Infinity, -Infinity, or null when it settles nowhere or f is not there.
export function side(f, a, dir) {
  const v = [1, 2, 3, 4, 5].map((k) => f(a + dir * 10 ** -k));
  if (!v.slice(1).every(ok)) return null;
  const d = [v[2] - v[1], v[3] - v[2], v[4] - v[3]];
  if (d.every((one) => Math.abs(one) < 1e-7)) return tidy(v[4]);
  // Always the same way and never slower: it grows without end.
  if ((d.every((one) => one > 1e-3) || d.every((one) => one < -1e-3)) && Math.abs(d[1]) > Math.abs(d[0]) * 0.9 && Math.abs(d[2]) > Math.abs(d[1]) * 0.9) return d[0] > 0 ? Infinity : -Infinity;
  if (Math.abs(d[2]) > Math.abs(d[0]) * 0.5 && Math.abs(d[2]) > 1e-4) return null;
  // The distance to the limit shrinks by the same share each time (Aitken).
  const bend = d[1] - d[0];
  const last = Math.abs(bend) > 1e-12 ? v[3] - d[1] ** 2 / bend : v[4];
  return ok(last) ? round(last) : null;
}
const round = (v) => { const near = Math.round(v * 1e4) / 1e4; return Math.abs(v - near) < 2e-5 ? near || 0 : v; };
export function limit(f, a) {
  const [l, r] = [side(f, a, -1), side(f, a, 1)];
  const same = l !== null && r !== null && (l === r || Math.abs(l - r) < 1e-4 * Math.max(1, Math.abs(l)));
  return { left: l, right: r, both: same ? l : null };
}

// The slope at a; null at a corner, a jump, an upright tangent, or where f is not on both sides.
export function slope(f, a) {
  const y = f(a);
  const ways = (h) => [(y - f(a - h)) / h, (f(a + h) - y) / h];
  const [l, r] = ways(1e-5);
  if (!ok(y) || !ok(l) || !ok(r)) return null;
  const big = Math.max(1, Math.abs(l), Math.abs(r));
  if (Math.abs(l - r) > 0.01 * big) return null;
  const [l2] = ways(1e-7);
  if (big > 50 && Math.abs(l2) > 3 * Math.abs(l)) return null;
  const D = (h) => (f(a + h) - f(a - h)) / (2 * h);
  const h = 1e-3 * Math.max(1, Math.abs(a));
  const best = (4 * D(h / 2) - D(h)) / 3;
  return ok(best) && Math.abs(best - (l + r) / 2) < 0.01 * big ? round(best) : round((l + r) / 2);
}

export const bars = (f, from, to, n, kind) => {
  const w = (to - from) / n;
  return Array.from({ length: n }, (_, i) => {
    const x = from + i * w;
    const [l, r] = [f(x), f(x + w)];
    return kind === "trapezoid" ? { x, w, l, r, area: ((l + r) / 2) * w } : (() => { const y = kind === "left" ? l : kind === "right" ? r : f(x + w / 2); return { x, w, l: y, r: y, area: y * w }; })();
  });
};
export const sumOf = (list) => { const v = list.reduce((all, { area }) => all + area, 0); return ok(v) ? v : null; };
export function integral(f, from, to) {
  if (from === to) return 0;
  const simpson = (n) => { let all = f(from) + f(to); for (let i = 1; i < n; i += 1) all += f(from + ((to - from) * i) / n) * (i % 2 ? 4 : 2); return (all * (to - from)) / n / 3; };
  // An end where f is not defined, or a place between where it runs away, leaves no number.
  const [a, b] = [simpson(1998), simpson(4000)];
  return ok(a) && ok(b) && Math.abs(a - b) < 1e-3 * Math.max(1, Math.abs(b)) ? round(b) : null;
}

// What is seen at a moment of a run.
export function live(s, now) {
  const t = elapsed(s.clock, now);
  const running = s.clock.since !== null;
  if (!running) return { h: s.h, a: s.a, n: s.n, end: false };
  if (s.topic === "area") { const k = Math.floor(t / PART_TIME); return { h: s.h, a: s.a, n: PARTS[Math.min(k, PARTS.length - 1)], end: k >= PARTS.length }; }
  if (s.topic === "graph") { const [x0, x1] = windowOf(s); const part = Math.min(1, t / GRAPH_TIME); return { h: s.h, a: x0 + 0.02 * (x1 - x0) + part * 0.96 * (x1 - x0), n: s.n, end: part >= 1 }; }
  // First evenly, then closer and closer.
  const part = Math.min(1, t / LIMIT_TIME);
  return { h: Math.max(SMALL, s.h * (1 - part) ** 2.2), a: s.a, n: s.n, end: part >= 1 };
}
export const settled = (s, now) => { const at = live(s, now); return { ...s, h: Number(at.h.toFixed(4)), a: Number(at.a.toFixed(3)), n: at.n, clock: { at: 0, since: null } }; };
export const inWindow = (v, [x0, x1], old) => (typeof v === "number" && ok(v) ? Number(clamp(v, x0, x1).toFixed(3)) : old);
export const goodPlace = (s) => [s.a, s.from, s.to].every((v) => within(v, -20, 20)) && within(s.h, SMALL, 3);
export const curve = (f, [x0, x1, y0, y1], count = 360) => pieces(f, x0, x1, (y1 - y0) * 3, count);
