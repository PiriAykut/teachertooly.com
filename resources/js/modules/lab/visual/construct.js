// A construction: a list of objects, each made from earlier ones, worked out again whenever a
// free point moves. Coordinates are in units of the grid, y downwards as on the screen.
//   point:   free { x, y } · on { of: [curve], t } · meet { of: [curve, curve], n } ·
//            mid { of: [point, point] } · mirror { of: [point, line] }
//   line:    segment, ray, line { of: [point, point] } · perp, parallel { of: [line, point] } ·
//            halve { of: [point, corner, point] }
//   circle { of: [centre, point] } · polygon { of: points } · angle { of: [point, corner, point] }
import { angleAt, circleCircle, far, foot, heading, inside, lineCircle, lineLine, polar, polygonArea, turn } from "./plane.js";

export const POINTS = ["free", "on", "meet", "mid", "mirror"];
export const LINES = ["segment", "ray", "line", "perp", "parallel", "halve"];
export const isPoint = (one) => POINTS.includes(one?.k);
export const isLine = (one) => LINES.includes(one?.k);
export const isCurve = (one) => isLine(one) || one?.k === "circle";
const needs = {
  on: [isCurve], meet: [isCurve, isCurve], mid: [isPoint, isPoint], mirror: [isPoint, isLine], segment: [isPoint, isPoint], ray: [isPoint, isPoint], line: [isPoint, isPoint],
  perp: [isLine, isPoint], parallel: [isLine, isPoint], halve: [isPoint, isPoint, isPoint], circle: [isPoint, isPoint], angle: [isPoint, isPoint, isPoint],
};
const good = (p) => p && p.every((v) => Number.isFinite(v) && Math.abs(v) < 1e5);

// How far along itself a line goes: a segment from 0 to 1, a ray from 0 on.
const reach = (k) => (k === "segment" ? [0, 1] : k === "ray" || k === "halve" ? [0, Infinity] : [-Infinity, Infinity]);
const holds = (line, p) => { const { t } = foot(p, [line.a, line.b]); const [from, to] = reach(line.k); return t >= from - 1e-6 && t <= to + 1e-6; };
export function meeting(one, two) {
  if (!one || !two) return [];
  const pair = (line) => [line.a, line.b];
  let out;
  if (one.r !== undefined) out = two.r !== undefined ? circleCircle(one, two) : lineCircle(pair(two), one);
  else out = two.r !== undefined ? lineCircle(pair(one), two) : lineLine(pair(one), pair(two));
  // A place that falls off a segment stays in its turn, so that the other one keeps its own.
  return out.map((p) => ([one, two].every((c) => c.r !== undefined || holds(c, p)) ? p : null));
}
export function alongCurve(curve, p) {
  if (curve.r !== undefined) return heading(curve.p, p);
  const [from, to] = reach(curve.k);
  return Math.min(to, Math.max(from, foot(p, [curve.a, curve.b]).t));
}
const onCurve = (curve, t) => (curve.r !== undefined ? polar(curve.p, curve.r, t) : [curve.a[0] + (curve.b[0] - curve.a[0]) * t, curve.a[1] + (curve.b[1] - curve.a[1]) * t]);

// id → what it is now: a point { p }, a line { k, a, b }, a circle { p, r }, a polygon { points };
// null when it cannot be drawn as things lie (lines that do not meet).
export function solve(objects) {
  const map = new Map();
  for (const one of objects) {
    const of = (one.of ?? []).map((id) => map.get(id) ?? null);
    const ready = of.every(Boolean);
    let value = null;
    if (one.k === "free") value = { p: [one.x, one.y] };
    else if (ready) {
      const [a, b, c] = of;
      switch (one.k) {
        case "on": value = { p: onCurve(a, one.t) }; break;
        case "meet": { const p = meeting(a, b)[one.n]; value = p ? { p } : null; break; }
        case "mid": value = { p: [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2] }; break;
        case "mirror": { const f = foot(a.p, [b.a, b.b]).p; value = { p: [2 * f[0] - a.p[0], 2 * f[1] - a.p[1]] }; break; }
        case "segment": case "ray": case "line": value = far(a.p, b.p) > 1e-6 ? { k: one.k, a: a.p, b: b.p } : null; break;
        case "perp": case "parallel": {
          const long = far(a.a, a.b);
          const d = [(a.b[0] - a.a[0]) / long, (a.b[1] - a.a[1]) / long];
          value = { k: one.k, a: b.p, b: one.k === "perp" ? [b.p[0] - d[1], b.p[1] + d[0]] : [b.p[0] + d[0], b.p[1] + d[1]] };
          break;
        }
        case "halve": {
          if (far(a.p, b.p) < 1e-6 || far(c.p, b.p) < 1e-6) break;
          let wide = turn(heading(b.p, c.p) - heading(b.p, a.p));
          if (wide > 180) wide -= 360;
          value = { k: "halve", a: b.p, b: polar(b.p, 1, heading(b.p, a.p) + wide / 2) };
          break;
        }
        case "circle": value = far(a.p, b.p) > 1e-6 ? { p: a.p, r: far(a.p, b.p) } : null; break;
        case "polygon": value = { points: of.map((one) => one.p) }; break;
        case "angle": value = far(a.p, b.p) > 1e-6 && far(c.p, b.p) > 1e-6 ? { at: b.p, from: heading(b.p, a.p), to: heading(b.p, c.p), size: angleAt(a.p, b.p, c.p) } : null; break;
        default:
      }
    }
    if (value?.p && !good(value.p)) value = null;
    map.set(one.id, value);
  }
  return map;
}

export function sound(objects) {
  const before = new Map();
  for (const one of objects) {
    if (before.has(one.id) || typeof one.id !== "string") return false;
    if (one.k === "free") {
      if (!Number.isFinite(one.x) || !Number.isFinite(one.y)) return false;
    } else {
      const of = one.of.map((id) => before.get(id));
      if (!of.every(Boolean)) return false;
      if (one.k === "polygon") {
        if (of.length < 3 || of.length > 20 || !of.every(isPoint)) return false;
      } else if (!needs[one.k] || of.length !== needs[one.k].length || !needs[one.k].every((fits, n) => fits(of[n]))) return false;
      if (one.k === "on" && !Number.isFinite(one.t)) return false;
      if (one.k === "meet" && one.n !== 0 && one.n !== 1) return false;
    }
    before.set(one.id, one);
  }
  return true;
}

// Without an object and everything made from it.
export function without(objects, id) {
  const gone = new Set([id]);
  for (const one of objects) if (one.of?.some((from) => gone.has(from))) gone.add(one.id);
  return objects.filter((one) => !gone.has(one.id));
}
// The free points an object hangs from; null when one of them cannot be moved.
export function rootsOf(objects, id) {
  const one = objects.find((item) => item.id === id);
  if (one.k === "free") return [id];
  if (one.k === "on" || one.k === "meet") return null;
  const all = one.of.map((from) => rootsOf(objects, from));
  return all.some((list) => !list) ? null : [...new Set(all.flat())];
}

const gapTo = (value, p) => {
  if (value.r !== undefined) return Math.abs(far(value.p, p) - value.r);
  return far(p, onCurve(value, alongCurve(value, p)));
};
// What lies under a tap: points first, then curves (nearest first), then polygons.
export function under(objects, map, p, near = 0.35) {
  const points = [];
  const curves = [];
  const areas = [];
  for (const one of objects) {
    const value = map.get(one.id);
    if (!value) continue;
    if (isPoint(one)) { const d = far(value.p, p); if (d < near * 1.25) points.push([d, one]); } else if (isCurve(one)) { const d = gapTo(value, p); if (d < near) curves.push([d, one]); } else if (one.k === "polygon" && inside(p, value.points)) areas.push([0, one]);
  }
  const nearest = (list) => list.sort((a, b) => a[0] - b[0]).map(([, one]) => one);
  return { points: nearest(points), curves: nearest(curves), areas: nearest(areas).reverse() };
}

// Names of points: A … Z, then A1 …
export function nextName(objects) {
  const used = new Set(objects.map((one) => one.name));
  for (let round = 0; ; round += 1) for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") if (!used.has(letter + (round || ""))) return letter + (round || "");
}

// What each instrument asks for, in order.
export const recipes = {
  mid: ["point", "point"], segment: ["point", "point"], ray: ["point", "point"], line: ["point", "point"], circle: ["point", "point"],
  perp: ["line", "point"], parallel: ["line", "point"], halve: ["point", "point", "point"], angle: ["point", "point", "point"], mirror: ["point", "line"], meet: ["curve", "curve"],
};
const SNAP = 0.18;
const newKey = (objects) => `o${objects.reduce((most, one) => Math.max(most, Number(one.id.slice(1)) || 0), 0) + 1}`;
export const settle = ([x, y], grid) => (grid ? [x, y].map((v) => (Math.abs(v - Math.round(v)) < SNAP ? Math.round(v) : Number(v.toFixed(3)))) : [Number(x.toFixed(3)), Number(y.toFixed(3))]);

// A point where the tap was: the one already there, a crossing, a point on a curve, or a new free one.
function pointAt(objects, p, grid) {
  const map = solve(objects);
  const found = under(objects, map, p);
  if (found.points.length) return { objects, id: found.points[0].id };
  const id = newKey(objects);
  const name = nextName(objects);
  for (let i = 0; i < found.curves.length; i += 1) {
    for (let j = i + 1; j < found.curves.length; j += 1) {
      const of = [found.curves[i].id, found.curves[j].id];
      const n = meeting(map.get(of[0]), map.get(of[1])).findIndex((q) => q && far(q, p) < 0.5);
      if (n >= 0) return { objects: [...objects, { id, k: "meet", of, n, name }], id };
    }
  }
  if (found.curves.length) return { objects: [...objects, { id, k: "on", of: [found.curves[0].id], t: alongCurve(map.get(found.curves[0].id), p), name }], id };
  const [x, y] = settle(p, grid);
  return { objects: [...objects, { id, k: "free", x, y, name }], id };
}

// One tap with an instrument: { objects, picked } after it, or null when it does nothing.
export function tap({ objects, picked, tool, grid, color }, p) {
  const map = solve(objects);
  const found = under(objects, map, p);
  if (tool === "move" || tool === "erase") {
    const one = found.points[0] ?? found.curves[0] ?? found.areas[0];
    if (tool === "erase") return one ? { objects: without(objects, one.id), picked: [] } : null;
    return { objects, picked: one && picked[0] !== one.id ? [one.id] : [] };
  }
  if (tool === "point") {
    const made = pointAt(objects, p, grid);
    return made.objects === objects ? null : { objects: made.objects, picked: [] };
  }
  const make = (list, item) => [...list, { id: newKey(list), c: color, ...item }];
  if (tool === "polygon") {
    const made = pointAt(objects, p, grid);
    if (picked.length > 2 && made.id === picked[0]) {
      let list = make(objects, { k: "polygon", of: picked });
      picked.forEach((id, n) => {
        const to = picked[(n + 1) % picked.length];
        if (!list.some((one) => one.k === "segment" && one.of.includes(id) && one.of.includes(to))) list = make(list, { k: "segment", of: [id, to] });
      });
      return { objects: list, picked: [] };
    }
    return picked.includes(made.id) || picked.length >= 20 ? null : { objects: made.objects, picked: [...picked, made.id] };
  }
  const recipe = recipes[tool];
  const want = recipe[picked.length];
  let list = objects;
  let id;
  if (want === "point") ({ objects: list, id } = pointAt(objects, p, grid));
  else id = found.curves.find((one) => want === "curve" || isLine(one))?.id;
  if (!id || (picked.includes(id) && !(tool === "circle" && picked.length === 0))) return null;
  const all = [...picked, id];
  if (all.length < recipe.length) return { objects: list, picked: all };
  if (tool === "meet") {
    const spots = meeting(map.get(all[0]), map.get(all[1]));
    for (let n = 0; n < spots.length; n += 1) {
      if (spots[n] && !list.some((one) => isPoint(one) && map.get(one.id) && far(map.get(one.id).p, spots[n]) < 1e-6)) list = [...list, { id: newKey(list), k: "meet", of: all, n, name: nextName(list) }];
    }
    return { objects: list, picked: [] };
  }
  const point = tool === "mid" || tool === "mirror";
  if (point) return { objects: [...list, { id: newKey(list), k: tool, of: all, name: nextName(list) }], picked: [] };
  return { objects: make(list, { k: tool, of: all }), picked: [] };
}

// An object taken to a place (points) or moved by so much (everything else).
export function moved(objects, id, { to, by }, grid) {
  const one = objects.find((item) => item.id === id);
  if (!one) return objects;
  if (one.k === "free" && to) {
    const [x, y] = settle(to, grid);
    return objects.map((item) => (item === one ? { ...one, x, y } : item));
  }
  if (one.k === "on" && to) {
    const curve = solve(objects).get(one.of[0]);
    return curve ? objects.map((item) => (item === one ? { ...one, t: alongCurve(curve, to) } : item)) : objects;
  }
  if (isPoint(one) || !by) return objects;
  const roots = rootsOf(objects, id);
  if (!roots) return objects;
  return objects.map((item) => (roots.includes(item.id) ? { ...item, x: Number((item.x + by[0]).toFixed(3)), y: Number((item.y + by[1]).toFixed(3)) } : item));
}

export const measures = (value) => (value.points ? { area: polygonArea(value.points), perimeter: value.points.reduce((sum, p, n) => sum + far(p, value.points[(n + 1) % value.points.length]), 0) } : value.r !== undefined ? { radius: value.r, area: Math.PI * value.r ** 2, around: 2 * Math.PI * value.r } : value.k === "segment" ? { length: far(value.a, value.b) } : value.size !== undefined ? { angle: value.size } : null);

// --- Ready constructions -------------------------------------------------
const [BLUE, RED, GREEN, GREY, PURPLE] = ["#2563eb", "#dc2626", "#059669", "#475569", "#7c3aed"];
const builder = () => {
  const list = [];
  const add = (item) => { const id = newKey(list); list.push({ id, ...item }); return id; };
  const named = (item) => add({ ...item, name: nextName(list) });
  return {
    list,
    free: (x, y) => named({ k: "free", x, y }), point: (k, of, more = {}) => named({ k, of, ...more }), line: (k, of, c) => add({ k, of, c }),
    polygon: (of, c) => { const id = add({ k: "polygon", of, c }); const sides = of.map((p, n) => add({ k: "segment", of: [p, of[(n + 1) % of.length]], c })); return { id, sides }; },
  };
};
export const ready = {
  circum() {
    const b = builder();
    const [p, q, r] = [b.free(5, 8), b.free(13, 7), b.free(8, 2)];
    const { sides } = b.polygon([p, q, r], BLUE);
    const [m, n] = [b.point("mid", [p, q]), b.point("mid", [q, r])];
    const [u, v] = [b.line("perp", [sides[0], m], GREY), b.line("perp", [sides[1], n], GREY)];
    const o = b.point("meet", [u, v], { n: 0 });
    b.line("circle", [o, p], RED);
    return b.list;
  },
  centroid() {
    const b = builder();
    const [p, q, r] = [b.free(4, 8), b.free(14, 7), b.free(8, 2)];
    b.polygon([p, q, r], BLUE);
    const [m, n, k] = [b.point("mid", [q, r]), b.point("mid", [p, r]), b.point("mid", [p, q])];
    const [u, v] = [b.line("segment", [p, m], GREEN), b.line("segment", [q, n], GREEN)];
    b.line("segment", [r, k], GREEN);
    b.point("meet", [u, v], { n: 0 });
    return b.list;
  },
  incircle() {
    const b = builder();
    const [p, q, r] = [b.free(4, 8.5), b.free(14, 8), b.free(7, 2)];
    const { sides } = b.polygon([p, q, r], BLUE);
    const [u, v] = [b.line("halve", [q, p, r], GREY), b.line("halve", [p, q, r], GREY)];
    const o = b.point("meet", [u, v], { n: 0 });
    const d = b.line("perp", [sides[0], o], GREY);
    const t = b.point("meet", [d, sides[0]], { n: 0 });
    b.line("circle", [o, t], RED);
    return b.list;
  },
  thales() {
    const b = builder();
    const [o, p] = [b.free(9, 5.5), b.free(5, 5.5)];
    const c = b.line("circle", [o, p], GREY);
    const d = b.line("line", [p, o], GREY);
    const q = b.point("meet", [d, c], { n: 1 });
    const r = b.point("on", [c], { t: 300 });
    b.polygon([p, q, r], BLUE);
    b.line("angle", [p, r, q], RED);
    return b.list;
  },
  varignon() {
    const b = builder();
    const four = [b.free(4, 7), b.free(12, 9), b.free(14, 3), b.free(6, 2)];
    b.polygon(four, BLUE);
    const mids = four.map((p, n) => b.point("mid", [p, four[(n + 1) % 4]]));
    b.polygon(mids, RED);
    return b.list;
  },
  parallels() {
    const b = builder();
    const [p, q] = [b.free(3, 7.5), b.free(13, 7.5)];
    const one = b.line("line", [p, q], BLUE);
    const r = b.free(6, 3.5);
    const two = b.line("parallel", [one, r], BLUE);
    const t = b.free(11, 9.5);
    const cut = b.line("line", [r, t], PURPLE);
    const x = b.point("meet", [one, cut], { n: 0 });
    const far2 = b.point("on", [two], { t: 5 });
    b.line("angle", [far2, r, x], RED);
    b.line("angle", [p, x, r], RED);
    return b.list;
  },
};
