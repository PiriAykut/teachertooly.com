import { compile, lettersOf } from "../../utils/mathExpr.js";

// Functions of x with the sliders a, b and c in them, and what there is to find on a graph.

const LETTERS = ["a", "b", "c"];
export const read = (text, values = { a: 1, b: 1, c: 1 }) => compile(text, values);
export const lettersIn = (text) => lettersOf(text, LETTERS);

const ok = Number.isFinite;
// 1.9999999998 is 2.
export const tidy = (v) => {
  const near = Math.round(v * 1e4) / 1e4;
  return Math.abs(v - near) < 1e-6 ? near || 0 : v;
};

// Where f is zero between from and to. A jump over zero (1/x, tan x) is no root.
export function roots(f, from, to, parts = 1500) {
  const out = [];
  const found = (x) => { if (!out.some((other) => Math.abs(other - x) < (to - from) * 1e-5)) out.push(x); };
  const xs = Array.from({ length: parts + 1 }, (_, n) => from + ((to - from) * n) / parts);
  const ys = xs.map((x) => f(x));
  const size = Math.max(1e-9, ...ys.filter(ok).map(Math.abs).filter((v) => v < 1e6));
  if (ys.every((y) => !ok(y) || Math.abs(y) < 1e-12)) return [];
  for (let n = 0; n < parts; n += 1) {
    let [l, r, yl, yr] = [xs[n], xs[n + 1], ys[n], ys[n + 1]];
    if (yl === 0 && ys[n - 1] !== 0 && yr !== 0) { found(l); continue; }
    if (n === parts - 1 && yr === 0 && yl !== 0) { found(r); continue; }
    if (ok(yl) && ok(yr) && yl * yr < 0) {
      for (let k = 0; k < 60; k += 1) {
        const m = (l + r) / 2;
        const ym = f(m);
        if (yl * ym <= 0) r = m;
        else { l = m; yl = ym; }
      }
      const x = (l + r) / 2;
      if (Math.abs(f(x)) <= 1e-6 * Math.max(1, Math.min(size, Math.abs(ys[n]) + Math.abs(ys[n + 1])))) found(x);
    } else if (ok(yl) !== ok(yr)) {
      // The edge of where f exists, as 0 is for √x.
      const inside = ok(yl);
      for (let k = 0; k < 60; k += 1) {
        const m = (l + r) / 2;
        if (ok(f(m)) === inside) l = m;
        else r = m;
      }
      const edge = [tidy(l), tidy(r), l, r].find((x) => ok(f(x)) && Math.abs(f(x)) < 1e-6);
      if (edge !== undefined) found(edge);
    }
  }
  // Touching zero without crossing it.
  for (const { x, y } of turns(f, from, to, parts)) if (Math.abs(y) < 1e-9 * Math.max(1, size)) found(tidy(x));
  return out.map(tidy).sort((a, b) => a - b);
}

// The highest and lowest points between their neighbours.
export function turns(f, from, to, parts = 1500) {
  const out = [];
  const width = (to - from) / parts;
  const ys = Array.from({ length: parts + 1 }, (_, n) => f(from + n * width));
  for (let n = 1; n < parts; n += 1) {
    const [before, here, after] = [ys[n - 1], ys[n], ys[n + 1]];
    if (![before, here, after].every(ok)) continue;
    const way = here >= before && here > after ? 1 : here <= before && here < after ? -1 : 0;
    const rise = Math.max(Math.abs(here - before), Math.abs(here - after));
    if (!way || rise < 1e-9 * Math.max(1, Math.abs(here))) continue;
    let [l, r] = [from + (n - 1) * width, from + (n + 1) * width];
    for (let k = 0; k < 80; k += 1) {
      const [m1, m2] = [l + (r - l) * 0.381966, r - (r - l) * 0.381966];
      if (way * f(m1) > way * f(m2)) r = m2;
      else l = m1;
    }
    const x = tidyTurn((l + r) / 2);
    const y = f(x);
    // At an asymptote the "top" runs away from its neighbours.
    if (!ok(y) || Math.abs(y - here) > 4 * rise + 1e-12) continue;
    // The neighbour in a flat top would be counted twice.
    if (!out.some((other) => Math.abs(other.x - x) < width)) out.push({ x, y: tidy(y), top: way > 0 });
  }
  return out;
}
// A turning point is found to about half the digits: 0.50000001 is 0.5.
const tidyTurn = (v) => {
  const near = Math.round(v * 1e3) / 1e3;
  return Math.abs(v - near) < 1e-5 ? near || 0 : v;
};
export const crossings = (f, g, from, to) => roots((x) => f(x) - g(x), from, to).map((x) => ({ x, y: tidy(f(x)) })).filter(({ y }) => ok(y));

// Lines to draw: pieces of [x, y], broken where the function jumps or does not exist.
export function pieces(f, from, to, high, count = 700) {
  const out = [];
  let now = [];
  const end = () => { if (now.length > 1) out.push(now); now = []; };
  let last = null;
  for (let n = 0; n <= count; n += 1) {
    const x = from + ((to - from) * n) / count;
    const y = f(x);
    if (!ok(y)) { end(); last = null; continue; }
    if (last && Math.abs(y - last[1]) > high / 3) {
      // Steep or broken? In between, a steep line lies between its ends; a jump does not get closer.
      let [l, r, yl, yr] = [last[0], x, last[1], y];
      for (let k = 0; k < 24; k += 1) {
        const m = (l + r) / 2;
        const ym = f(m);
        if (!ok(ym)) break;
        if (Math.abs(ym - yl) > Math.abs(yr - ym)) { r = m; yr = ym; } else { l = m; yl = ym; }
      }
      if (Math.abs(yr - yl) > high / 6) end();
    }
    now.push([x, y]);
    last = [x, y];
  }
  end();
  return out;
}
