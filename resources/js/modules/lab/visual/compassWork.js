// What the compass and the straight edge have drawn, in centimetres: arcs { k: "arc", x, y, r,
// from, sweep } and lines { k: "line", a, b }; the places that matter on them; and the classic
// constructions, one step at a time.
import { circleCircle, far, foot, heading, lineCircle, lineLine, polar, turn } from "./plane.js";

const onArc = (arc, p) => {
  if (Math.abs(arc.sweep) >= 359.99) return true;
  const way = arc.sweep > 0 ? turn(heading([arc.x, arc.y], p) - arc.from) : turn(arc.from - heading([arc.x, arc.y], p));
  return way <= Math.abs(arc.sweep) + 0.6 || way > 359.4;
};
const onLine = (line, p) => { const { t } = foot(p, [line.a, line.b]); return t > -0.01 && t < 1.01; };

export function places(items) {
  const out = [];
  const add = (p) => { if (!out.some((q) => far(p, q) < 0.02)) out.push(p); };
  for (const one of items) {
    if (one.k === "arc") add([one.x, one.y]);
    else { add(one.a); add(one.b); }
  }
  items.forEach((one, n) => items.slice(0, n).forEach((two) => {
    const circle = (arc) => ({ p: [arc.x, arc.y], r: arc.r });
    const line = (item) => [item.a, item.b];
    const met = one.k === "arc"
      ? (two.k === "arc" ? circleCircle(circle(one), circle(two)) : lineCircle(line(two), circle(one)))
      : (two.k === "arc" ? lineCircle(line(one), circle(two)) : lineLine(line(one), line(two)));
    met.filter((p) => [one, two].every((item) => (item.k === "arc" ? onArc(item, p) : onLine(item, p)))).forEach(add);
  }));
  return out;
}
export function snap(items, p, reach = 0.4) {
  let best = p;
  let least = reach;
  for (const q of places(items)) {
    const d = far(p, q);
    if (d < least) { least = d; best = q; }
  }
  return best;
}

const arc = (p, r, from = 0, sweep = 360) => ({ k: "arc", x: p[0], y: p[1], r, from: turn(from), sweep });
const line = (a, b) => ({ k: "line", a, b });
const around = (p, r, at, half = 18) => arc(p, r, heading(p, at) - half, half * 2);
const A = [6, 7];
const B = [12, 7];
// Each step: what is added to the paper; its words are `${id}${n}`.
export const guides = {
  midline: () => {
    const [low, high] = circleCircle({ p: A, r: 4 }, { p: B, r: 4 });
    return [[line(A, B)], [arc(A, 4, -62, 124)], [arc(B, 4, 118, 124)], [line([low[0], low[1] + 0.8], [high[0], high[1] - 0.8])]];
  },
  triangle: () => {
    const a = [6, 9.5];
    const b = [12, 9.5];
    const top = circleCircle({ p: a, r: 6 }, { p: b, r: 6 }).sort((p, q) => p[1] - q[1])[0];
    return [[line(a, b)], [around(a, 6, top)], [around(b, 6, top)], [line(a, top), line(b, top)]];
  },
  hexagon: () => {
    const c = [9, 6.2];
    const r = 4.5;
    const corner = [0, 1, 2, 3, 4, 5].map((n) => polar(c, r, n * 60));
    return [[arc(c, r)], [around(corner[0], r, corner[1], 9)], [2, 3, 4, 5].map((n) => around(corner[n - 1], r, corner[n], 9)), corner.map((p, n) => line(p, corner[(n + 1) % 6]))];
  },
  halve: () => {
    const v = [4.5, 9.5];
    const [one, two] = [-8, -64];
    const r = 4;
    const p = polar(v, r, one);
    const q = polar(v, r, two);
    const meet = circleCircle({ p, r }, { p: q, r }).sort((a, b) => far(b, v) - far(a, v))[0];
    return [[line(v, polar(v, 10, one)), line(v, polar(v, 9.2, two))], [arc(v, r, one + 10, two - one - 20)], [around(p, r, meet), around(q, r, meet)], [line(v, polar(v, 10.2, heading(v, meet)))]];
  },
  drop: () => {
    const p = [9, 3];
    const level = 8;
    const r = 6.2;
    const half = Math.sqrt(r * r - 25);
    const [a, b] = [[9 - half, level], [9 + half, level]];
    const meet = circleCircle({ p: a, r: 5 }, { p: b, r: 5 }).sort((m, n) => n[1] - m[1])[0];
    return [[line([3.5, level], [14.5, level]), arc(p, 0.08)], [arc(p, r, 40, 100)], [around(a, 5, meet), around(b, 5, meet)], [line(p, [meet[0], Math.min(11.8, meet[1] + 0.4)])]];
  },
};
