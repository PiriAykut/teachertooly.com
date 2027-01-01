import { int, isInt, put, roll, shuffled } from "./mathCore.js";

// Things to count. Each has a place: a cell of the ten frames (at: 0…19) or somewhere on the mat
// (at: -1 and u, v from 0 to 1). c: first or second colour; n: as how many-th it was counted, or 0;
// gone: in the basket (taking away).
export const MODES = ["count", "add", "take"];
export const MOST = [10, 20];
export const BEAT = 0.85; // seconds for each thing counted

const thing = (place, c = 0) => ({ at: -1, u: 0.5, v: 0.5, ...place, c, n: 0, gone: false });
// Loose places that do not touch: a grid, each a little off.
export function loose(count, side = null) {
  const columns = side === null ? 5 : 3;
  const rows = count > columns * 3 ? 4 : 3;
  const cells = shuffled(Array.from({ length: columns * rows }, (_, n) => n));
  return cells.slice(0, count).map((n) => {
    const u = ((n % columns) + 0.5 + (Math.random() - 0.5) * 0.16) / columns;
    const v = (Math.floor(n / columns) + 0.5 + (Math.random() - 0.5) * 0.12) / rows;
    return { u: side === null ? u : side * 0.54 + u * 0.46, v };
  });
}
export const inFrame = (count, first = 0) => Array.from({ length: count }, (_, n) => ({ at: first + n }));
export const freeCell = (list, most) => { for (let n = 0; n < most; n += 1) if (!list.some((t) => t.at === n)) return n; return -1; };
export const counted = (list) => list.filter((t) => t.n > 0).length;
export const left = (s) => s.list.filter((t) => !t.gone).length;
export const answerOf = (s) => (s.mode === "add" ? s.a + s.b : left(s));

export const clean = (list) => (list.some((t) => t.n) ? list.map((t) => ({ ...t, n: 0 })) : list);
// As many things as asked for: new ones come to where the others are, the last ones leave.
export function total(s, n) {
  let list = clean(s.list).slice(0, n);
  const spare = loose(20);
  while (list.length < n) {
    const cell = s.look === "frame" ? freeCell(list, s.most) : -1;
    const spot = spare.find((p) => list.every((t) => t.at >= 0 || Math.hypot((t.u - p.u) * 5, (t.v - p.v) * 4) > 0.75)) ?? spare[list.length % 20];
    list = [...list, thing(cell >= 0 ? { at: cell } : spot)];
  }
  return list;
}
export const arrange = (list, look) => {
  const places = look === "frame" ? inFrame(list.length) : loose(list.length);
  return list.map((t, n) => thing(places[n], t.c));
};
export const groups = (a, b, joined) => {
  const places = joined ? inFrame(a + b) : [...loose(a, 0), ...loose(b, 1)];
  return places.map((place, n) => thing(place, n < a ? 0 : 1));
};
export const taken = (a, b) => inFrame(a).map((place, n) => ({ ...thing(place), gone: n >= a - b }));
export const build = (s) => ({ ...s, since: null, list: s.mode === "add" ? groups(s.a, s.b, s.joined) : s.mode === "take" ? taken(s.a, s.b) : total({ ...s, list: [] }, s.a) });

// The order things are counted in: along the frames, then row by row over the mat.
export const order = (list) => {
  const key = (t) => (t.at >= 0 ? t.at : 100 + Math.floor(t.v * 4) * 10 + t.u);
  const ranks = list.map((t, i) => [t.gone ? 1e9 : key(t), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
  return list.map((t, i) => ({ ...t, n: t.gone ? 0 : ranks.indexOf(i) + 1 }));
};

// Four different answers, the right one among them, near to each other.
export function answers(right, most) {
  const near = shuffled([-3, -2, -1, 1, 2, 3].map((d) => right + d).filter((v) => v >= 0 && v <= most)).slice(0, 3);
  return [right, ...near].sort((a, b) => a - b);
}
export function question(s) {
  let next = s;
  for (let n = 0; n < 20; n += 1) {
    const a = s.mode === "add" ? roll(1, Math.min(10, s.most - 1)) : roll(s.mode === "take" ? 3 : 1, s.most);
    next = { ...s, a, b: s.mode === "add" ? roll(1, Math.min(10, s.most - a)) : s.mode === "take" ? roll(1, a - 1) : s.b, joined: s.mode === "add" && s.joined };
    if (next.a !== s.a || next.b !== s.b) break;
  }
  next = build(next);
  return { ...next, ask: { options: answers(answerOf(next), s.most), wrong: [], done: false } };
}
export const goodThing = (t, most) => isInt(t.at, -1, most - 1) && [t.u, t.v].every((v) => Number.isFinite(v) && v >= 0 && v <= 1) && (t.c === 0 || t.c === 1) && isInt(t.n, 0, 20) && typeof t.gone === "boolean";
export const goodAsk = (ask, right) => ask === null || (Array.isArray(ask.options) && ask.options.length <= 4 && ask.options.every((v) => isInt(v, 0, 20)) && ask.options.includes(right) && Array.isArray(ask.wrong) && ask.wrong.every((v) => ask.options.includes(v)) && typeof ask.done === "boolean");

// One thing put elsewhere: a taken cell sends its owner to where this one came from.
export function move(s, { i, at = -1, u = 0.5, v = 0.5 }) {
  const one = s.list[i];
  if (!one || !isInt(at, -1, s.most - 1) || ![u, v].every(Number.isFinite)) return s;
  const fit = (x) => Math.min(1, Math.max(0, x));
  const place = at >= 0 ? { at } : { at: -1, u: fit(u), v: fit(v) };
  const list = s.list.map((t, n) => {
    if (n === i) return { ...t, ...place, gone: false };
    return at >= 0 && t.at === at ? { ...t, at: one.at, u: one.u, v: one.v } : t;
  });
  return { ...s, list, ...(s.mode === "take" ? { b: list.filter((t) => t.gone).length } : {}) };
}
export const resize = (s, key, value) => {
  const most = key === "a" ? (s.mode === "add" ? Math.min(10, s.most) : s.most) : s.mode === "take" ? s.a : Math.min(10, s.most);
  const next = put(s, { [key]: int(value, s.mode === "count" ? 0 : key === "a" ? 1 : 0, most, s[key]) });
  if (next === s) return s;
  if (s.mode === "count") return { ...next, since: null, list: total(s, next.a) };
  if (s.mode === "add" && next.a + next.b > s.most) next[key === "a" ? "b" : "a"] = s.most - next[key];
  if (s.mode === "take") next.b = Math.min(next.b, next.a);
  return build(next);
};
export { thing };
