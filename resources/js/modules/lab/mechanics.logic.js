// The sums behind the mechanics tools. Lengths in the unit named, angles in degrees.
import { liquids } from "./density.logic";

// g: m/s²; air: density near the ground (Jupiter has none: where its pressure is that of our air), kg/m³;
// pressure of the air, kPa.
export const places = {
  earth: { g: 9.81, air: 1.225, pressure: 101.3 }, moon: { g: 1.62, air: 0, pressure: 0 }, mars: { g: 3.71, air: 0.02, pressure: 0.6 }, jupiter: { g: 24.79, air: 0.16, pressure: 100 },
};
const rad = Math.PI / 180;

// --- Liquid pressure -------------------------------------------------------
// kPa, `deep` in cm, density in g/cm³.
export const pressureAt = (liquid, deep, g = 9.81) => (liquids[liquid] * g * deep) / 100;
// Half of the width at a height (0 bottom … 1 top). Every base is the same.
export const vases = {
  straight: () => 0.5,
  funnel: (u) => 0.5 + 0.5 * u,
  flask: (u) => 0.5 - 0.36 * Math.min(1, u * 1.35) ** 1.4,
  wavy: (u) => 0.5 + 0.24 * Math.sin(u * Math.PI * 2),
};
// How much liquid is in it, compared with the straight one.
export const vaseVolume = (id) => { let sum = 0; for (let n = 0; n < 200; n += 1) sum += vases[id]((n + 0.5) / 200) ** 2; return sum / 200 / 0.25; };

// A tank with holes, in metres. Torricelli: v = √(2·g·depth).
export const TANK = 0.6;
export const holes = [0.48, 0.3, 0.12];
const SMALL = 0.003; // a hole's area as part of the tank's
export function jetOf(level, hole, stand, g = 9.81) {
  const deep = Math.max(0, level - hole);
  const speed = Math.sqrt(2 * g * deep);
  return { deep, speed, time: Math.sqrt((2 * (hole + stand)) / g), range: 2 * Math.sqrt(deep * (hole + stand)) };
}
export function levelAfter(level, open, seconds) {
  const dt = 0.02;
  let now = level;
  for (let t = Math.min(seconds, 240); t > 0; t -= dt) {
    const flow = holes.reduce((sum, hole, n) => sum + (open[n] ? jetOf(now, hole, 0).speed : 0), 0);
    if (!flow) break;
    now -= flow * SMALL * Math.min(dt, t);
  }
  return Math.max(0, now);
}
// Two vessels joined by a tap: the flow goes with the root of the difference, and ends.
export const arms = { left: 1, right: 1.6 }; // areas
export function joined(left, right, seconds) {
  const all = arms.left + arms.right;
  const even = (left * arms.left + right * arms.right) / all;
  const root = Math.max(0, Math.sqrt(Math.abs(left - right)) - 1.3 * seconds);
  const gap = Math.sign(left - right) * root * root;
  return { left: even + (gap * arms.right) / all, right: even - (gap * arms.left) / all, done: root === 0 };
}

// --- Hydraulic press: areas in cm², force in N, load in kg -------------------
export const STROKE = 30; // cm the small piston goes down
export const LIFT = 30; // cm the load can rise
export function press({ small, large, load, force }) {
  const weight = load * 9.81;
  const needed = (weight * small) / large;
  return { weight, needed, gain: large / small, pressure: (force / small) * 10, lifts: force >= needed, rise: (STROKE * small) / large, output: (force * large) / small };
}
// After so many strokes: where both pistons are. Down in 60 % of the time, then back up.
export function pumped(strokes, rise) {
  const whole = Math.floor(strokes + 1e-9);
  const part = Math.max(0, strokes - whole);
  const down = part < 0.6 ? part / 0.6 : 1 - (part - 0.6) / 0.4;
  return { down: down * STROKE, lift: Math.min(LIFT, (whole + Math.min(1, part / 0.6)) * rise), pressing: part > 0 && part < 0.6 };
}

// --- A box on a surface ------------------------------------------------------
// A wooden box: friction coefficients at rest and while sliding.
export const surfaces = { none: [0, 0], ice: [0.1, 0.05], wood: [0.4, 0.25], carpet: [0.55, 0.4], concrete: [0.62, 0.5], rubber: [0.9, 0.7] };
// Where the box is after `t` seconds of the same push. Up the slope is positive.
export function slide({ force, mass, surface, angle, g = 9.81 }, x, v, t) {
  const [still, moving] = surfaces[surface];
  const normal = mass * g * Math.cos(angle * rad);
  const along = mass * g * Math.sin(angle * rad);
  const pull = force - along;
  const most = still * normal;
  let left = t;
  for (let n = 0; n < 4; n += 1) {
    const resting = Math.abs(v) < 1e-9;
    if (resting && Math.abs(pull) <= most) return { x, v: 0, a: 0, friction: -pull || 0, normal, along, most, net: 0 };
    const way = Math.sign(resting ? pull : v);
    const friction = -way * moving * normal || 0;
    const net = pull + friction;
    const a = net / mass;
    const stop = a * way < 0 ? -v / a : Infinity;
    if (left < stop) return { x: x + v * left + (a * left * left) / 2, v: v + a * left, a, friction, normal, along, most, net };
    x += v * stop + (a * stop * stop) / 2;
    v = 0;
    left -= stop;
  }
  return { x, v, a: 0, friction: 0, normal, along, most, net: 0 };
}

// --- Pendulum: length in m ---------------------------------------------------
const mean = (a, b) => { for (let n = 0; n < 8; n += 1) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return a; };
// Exact for any width of swing, not only for small ones.
export const periodOf = (length, g, angle) => (2 * Math.PI * Math.sqrt(length / g)) / mean(1, Math.cos((angle * rad) / 2));
const swings = new Map();
const SAMPLES = 240;
function swingOf(angle) {
  if (swings.has(angle)) return swings.get(angle);
  const dt = periodOf(1, 1, angle) / SAMPLES;
  let now = [angle * rad, 0];
  const out = [angle];
  const f = ([a, b]) => [b, -Math.sin(a)];
  const plus = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k];
  for (let n = 0; n < SAMPLES; n += 1) {
    const k1 = f(now); const k2 = f(plus(now, k1, dt / 2)); const k3 = f(plus(now, k2, dt / 2)); const k4 = f(plus(now, k3, dt));
    now = now.map((value, i) => value + ((k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) * dt) / 6);
    out.push(now[0] / rad);
  }
  if (swings.size > 100) swings.clear();
  swings.set(angle, out);
  return out;
}
export function angleAt(length, g, angle, t) {
  if (!angle) return 0;
  const list = swingOf(angle);
  const at = ((t / periodOf(length, g, angle)) % 1) * SAMPLES;
  const n = Math.floor(at);
  return list[n] + (list[n + 1] - list[n]) * (at - n);
}

// --- Spring: stiffness in N/m, stretch in cm ---------------------------------
export const springs = { soft: 20, medium: 40, hard: 80 };
export const LIMIT = 35; // cm: stretched further, a spring stays longer
export const stretchOf = (spring, grams, g = 9.81) => ((grams / 1000) * g * 100) / springs[spring];
export const bentBy = (stretch) => Math.max(0, stretch - LIMIT) * 0.5;
export const bounceTime = (spring, grams) => 2 * Math.PI * Math.sqrt(Math.max(grams, 40) / 1000 / springs[spring]);
export const bounce = (from, to, time, t) => to + (from - to) * Math.exp(-0.55 * t) * Math.cos((2 * Math.PI * t) / time);

// --- A skater on a track: metres -----------------------------------------------
export const TRACK = { from: 0.5, to: 13.5 };
const [A4, A2, MID] = [13.32, -10.322, 2.2];
// Height and slope at x.
export const tracks = {
  bowl: (x) => { const u = (x - 7) / 6.5; return [5.2 * u * u, (10.4 * u) / 6.5]; },
  hills: (x) => { const u = (x - 7) / 6.5; return [A4 * u ** 4 + A2 * u * u + MID, (4 * A4 * u ** 3 + 2 * A2 * u) / 6.5]; },
  uneven: (x) => { const wide = x < 4 ? 3.5 : 9.5; const u = (x - 4) / wide; return [5.2 * u * u, (10.4 * u) / wide]; },
};
const DT = 1 / 240;
let last = null;
// The whole ride as points every 1/60 s. Without friction one ride there and back, which then repeats.
export function rideOf({ shape, start, mu, g }) {
  const key = `${shape} ${start} ${mu} ${g}`;
  if (last?.key === key) return last;
  const track = tracks[shape];
  const [top] = track(start);
  const f = ([x, v], way) => { const [, slope] = track(x); const cos = 1 / Math.hypot(1, slope); return [v * cos, -g * slope * cos - way * mu * g * cos]; };
  const out = [{ x: start, y: top, v: 0, heat: 0 }];
  let now = [start, 0];
  let way = -Math.sign(track(start)[1]);
  let turns = 0;
  let ends = Math.abs(track(start)[1]) <= mu + 1e-6;
  for (let n = 1; !ends && n < 240 * 180; n += 1) {
    const plus = (k, h) => [now[0] + k[0] * h, now[1] + k[1] * h];
    const k1 = f(now, way); const k2 = f(plus(k1, DT / 2), way); const k3 = f(plus(k2, DT / 2), way); const k4 = f(plus(k3, DT), way);
    now = now.map((value, i) => value + ((k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) * DT) / 6);
    if (now[1] * way < 0) {
      now[1] = 0;
      turns += 1;
      const [, slope] = track(now[0]);
      if (mu === 0 ? turns === 2 : Math.abs(slope) <= mu) ends = true;
      way = -Math.sign(slope);
    }
    if (n % 4 === 0 || ends) {
      const [y] = track(now[0]);
      // What is not height or speed any more has become heat.
      const moving = mu ? Math.min((now[1] * now[1]) / 2, Math.max(0, g * (top - y))) : Math.max(0, g * (top - y));
      out.push({ x: now[0], y, v: Math.sign(now[1]) * Math.sqrt(2 * moving), heat: Math.max(0, g * (top - y) - moving) });
    }
  }
  const time = (out.length - 1) / 60;
  last = { key, time, loops: mu === 0 && time > 0, at: (t) => { const at = clampTo((mu === 0 && time > 0 ? t % time : t) * 60, out.length - 1); const n = Math.floor(at); const [a, b] = [out[n], out[Math.min(n + 1, out.length - 1)]]; const part = at - n; return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part, v: a.v + (b.v - a.v) * part, heat: a.heat + (b.heat - a.heat) * part }; } };
  return last;
}
const clampTo = (value, max) => Math.min(max, Math.max(0, value));

// --- Two carts on a track of 10 m ------------------------------------------------
// e: 1 springs apart without loss, 0 they stay together.
export const bounces = { elastic: 1, partly: 0.5, stick: 0 };
export const CART = 1; // m long
const STARTS = [2, 7];
export function afterHit(m1, v1, m2, v2, e) {
  const all = (m1 * v1 + m2 * v2) / (m1 + m2);
  return [all + (e * m2 * (v2 - v1)) / (m1 + m2), all + (e * m1 * (v1 - v2)) / (m1 + m2)];
}
export function crash({ m1, v1, m2, v2, kind }) {
  const close = v1 - v2;
  const hit = close > 1e-9 ? (STARTS[1] - STARTS[0] - CART) / close : Infinity;
  const [u1, u2] = afterHit(m1, v1, m2, v2, bounces[kind]);
  const at = (t) => {
    const [before, after] = [Math.min(t, hit), Math.max(0, t - hit)];
    const met = t >= hit;
    return { met, x1: STARTS[0] + v1 * before + u1 * after, x2: STARTS[1] + v2 * before + u2 * after, v1: met ? u1 : v1, v2: met ? u2 : v2 };
  };
  // Until they meet and one of them is at an end; never meeting, until one leaves.
  let time = 0;
  while (time < 14) { time += 0.02; const p = at(time); if (Math.min(p.x1, p.x2) < 0.6 || Math.max(p.x1, p.x2) > 9.4) break; }
  // A hit right at the end is still seen.
  if (time < hit && hit < 14 && hit - time < 0.5) time = hit + 0.3;
  const energy = (a, b) => (m1 * a * a + m2 * b * b) / 2;
  const meets = hit < time;
  return { hit, meets, u1, u2, at, time, before: { p1: m1 * v1, p2: m2 * v2, energy: energy(v1, v2) }, after: meets ? { p1: m1 * u1, p2: m2 * u2, energy: energy(u1, u2) } : null };
}

// --- Falling: metres -----------------------------------------------------------------
// Steady speed each reaches in our air (m/s), which holds its mass, size and shape.
export const fallers = { feather: 1.1, sheet: 1.8, crumpled: 7, iron: 100 };
export function fall(thing, { place, air, height }) {
  const { g, air: dense } = places[place];
  const k = air ? ((9.81 / fallers[thing] ** 2) * dense) / 1.225 : 0;
  if (!k) return { steady: Infinity, time: Math.sqrt((2 * height) / g), at: (t) => ({ y: (g * t * t) / 2, v: g * t }) };
  const steady = Math.sqrt(g / k);
  // ln(cosh), which would otherwise overflow.
  const logCosh = (a) => a + Math.log1p(Math.exp(-2 * a)) - Math.LN2;
  const reach = k * height; // = ln cosh(g·t / steady)
  const time = ((reach + Math.log1p(Math.sqrt(-Math.expm1(-2 * reach)))) * steady) / g;
  return { steady, time, at: (t) => ({ y: logCosh((g * t) / steady) / k, v: steady * Math.tanh((g * t) / steady) }) };
}

// --- Pulleys and gears -----------------------------------------------------------------
// ropes: how many carry the load; movable: pulleys lifted with it.
export const tackles = { fixed: { ropes: 1, movable: 0 }, movable: { ropes: 2, movable: 1 }, pair: { ropes: 2, movable: 1 }, tackle: { ropes: 4, movable: 2 } };
export const RISE = 1; // m
export function hoist(id, load, own) {
  const { ropes, movable } = tackles[id];
  const force = (load + movable * own) / ropes;
  return { ropes, movable, force, pulled: ropes * RISE, done: force * ropes * RISE, useful: load * RISE, part: load / (force * ropes) };
}
// The angles (rad) of gears in a row that mesh, the first one turned by `turn`.
export const mesh = (teeth, turn) => teeth.reduce((list, count, n) => [...list, n ? Math.PI + Math.PI / count - (list[n - 1] * teeth[n - 1]) / count : turn], []);
// Turns per minute of each: neighbours turn opposite ways.
export const gearSpeeds = (teeth, speed) => teeth.map((count, n) => ((n % 2 ? -1 : 1) * speed * teeth[0]) / count);
