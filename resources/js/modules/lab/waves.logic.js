// Water waves in a tank seen from above: the wave equation on a grid. A cell is 2 mm.
export const WIDE = 232;
export const HIGH = 106;
const PAD = 18; // a beach around the picture, out of sight, where waves die out
const W = WIDE + 2 * PAD;
const H = HIGH + 2 * PAD;
export const CELL = 0.2; // cm
export const SPEED = 24; // cm/s in deep water
const C = 0.5; // cells in one step
export const STEP = (C * CELL) / SPEED; // seconds of one step
export const SHALLOW = 0.6; // speed in shallow water, as a part of the deep one
export const waveLength = (rate, shallow = false) => (SPEED * (shallow ? SHALLOW : 1)) / rate; // cm
const LEFT = 8; // where the straight waves start
export const WALL = 78; // the wall with the slits
export const MIRROR = { x: 150, y: 64 };
export const EDGE = 104; // where the shallow part begins, at the middle
const TILT = 0.55; // slope of that edge
export const edgeAt = (y) => EDGE + (y - HIGH / 2) * TILT;
export const EDGE_ANGLE = Math.atan(TILT); // between the coming wave's way and the normal of the edge

export function makeTank() {
  const beach = new Float32Array(W * H).fill(1);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const out = Math.max(PAD - x, x - (W - 1 - PAD), PAD - y, y - (H - 1 - PAD), 0) / PAD;
    beach[y * W + x] = 1 - 0.22 * out * out;
  }
  return { now: new Float32Array(W * H), old: new Float32Array(W * H), next: new Float32Array(W * H), beach, speed: new Float32Array(W * H).fill(C * C), wall: new Uint8Array(W * H), sources: [], drops: [], n: 0, seen: new Float32Array(HIGH), made: "" };
}
// Gaps of the wall, in cells from the middle.
export const gapsOf = ({ topic, gap, apart }) => (topic === "slit" ? [0] : [-apart / 2 / CELL, apart / 2 / CELL]).map((middle) => [middle - gap / 2 / CELL, middle + gap / 2 / CELL]);
// Lays the tank out; the water is made still when something in it is moved.
export function setTank(tank, s) {
  const made = JSON.stringify([s.topic, s.gap, s.apart, s.angle]);
  if (tank.made === made) return tank;
  tank.made = made;
  for (const field of [tank.now, tank.old, tank.next, tank.seen]) field.fill(0);
  tank.n = 0;
  tank.drops = [];
  tank.speed.fill(C * C);
  tank.wall.fill(0);
  const point = (x, y) => ({ cells: [(Math.round(y) + PAD) * W + Math.round(x) + PAD], size: 0.9 });
  const line = { cells: Array.from({ length: H }, (_, y) => y * W + LEFT + PAD), size: 0.085 };
  if (s.topic === "one") tank.sources = [point(WIDE * 0.36, HIGH / 2)];
  else if (s.topic === "two") tank.sources = [-1, 1].map((side) => point(30, HIGH / 2 + (side * s.apart) / 2 / CELL));
  else tank.sources = [line];
  if (s.topic === "drop") tank.sources = [];
  const angle = (s.angle * Math.PI) / 180;
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const [px, py] = [x - PAD, y - PAD];
    const at = y * W + x;
    if (s.topic === "slit" || s.topic === "double") tank.wall[at] = px >= WALL && px < WALL + 4 && !gapsOf(s).some(([a, b]) => py - HIGH / 2 >= a && py - HIGH / 2 < b) ? 1 : 0;
    // The mirror's normal looks back and up, `angle` away from the coming waves.
    if (s.topic === "reflect") tank.wall[at] = (px - MIRROR.x) * Math.cos(angle) + (py - MIRROR.y) * Math.sin(angle) > 0 ? 1 : 0;
    if (s.topic === "refract" && px > edgeAt(py)) tank.speed[at] = (C * SHALLOW) ** 2;
  }
  return tank;
}
// A drop makes the water bob a few times where it falls.
export const dropIn = (tank, x, y) => { tank.drops = [...tank.drops.slice(-7), { at: (Math.round(y) + PAD) * W + Math.round(x) + PAD, n: 0 }]; };
const BOB = 36; // steps of one swing
// What goes down comes up again: the pushes of a drop add up to nothing.
const bob = (n) => -9 * Math.sin((2 * Math.PI * n) / BOB) * Math.exp(-n / 40);
export function stepTank(tank, rate, steps = 1) {
  const { beach, speed, wall } = tank;
  for (let k = 0; k < steps; k += 1) {
    const { now, old, next } = tank;
    for (let y = 1; y < H - 1; y += 1) {
      for (let at = y * W + 1, end = y * W + W - 1; at < end; at += 1) {
        next[at] = wall[at] ? 0 : (2 * now[at] - old[at] * beach[at] + speed[at] * (now[at - 1] + now[at + 1] + now[at - W] + now[at + W] - 4 * now[at])) * beach[at];
      }
    }
    tank.n += 1;
    const phase = 2 * Math.PI * rate * STEP * tank.n;
    // It swells up slowly, so that no sharp front runs ahead.
    const push = Math.sin(phase) * Math.min(1, phase / 12) * 2 * Math.PI * rate * STEP * 5;
    for (const { cells, size } of tank.sources) for (const at of cells) if (!wall[at]) next[at] += push * size;
    for (const drop of tank.drops) {
      const swing = bob(drop.n + 1) - bob(drop.n);
      for (const [by, size] of [[0, 1], [1, 0.6], [-1, 0.6], [W, 0.6], [-W, 0.6]]) if (!wall[drop.at + by]) next[drop.at + by] += swing * size;
      drop.n += 1;
    }
    if (tank.drops.length) tank.drops = tank.drops.filter((drop) => drop.n < 240);
    [tank.now, tank.old, tank.next] = [next, now, old];
  }
  // How high the waves are at the far side, over time.
  const fade = 0.006 * steps;
  for (let y = 0; y < HIGH; y += 1) { const u = tank.now[(y + PAD) * W + WIDE - 4 + PAD]; tank.seen[y] += (u * u - tank.seen[y]) * fade; }
}
export const heightAt = (tank, x, y) => tank.now[(Math.round(y) + PAD) * W + Math.round(x) + PAD];
// The water as a picture: crests light, troughs dark, and a shine on the slopes.
export function paintTank(tank, pixels) {
  const { now, wall, speed } = tank;
  for (let y = 0, out = 0; y < HIGH; y += 1) {
    for (let x = 0; x < WIDE; x += 1, out += 4) {
      const at = (y + PAD) * W + x + PAD;
      const u = now[at];
      // Low waves are shown higher than they are, or they would not be seen from afar.
      const high = (1.5 * u) / (0.45 + Math.abs(u));
      const slope = Math.max(0, Math.min(1, (now[at - 1] - now[at + 1] + now[at - W] - now[at + W]) * 0.5));
      const shallow = speed[at] < C * C ? 26 : 0;
      const wet = wall[at] ? 0 : 1;
      pixels[out] = 22 + shallow + wet * (high > 0 ? high * 125 : high * 18) + slope * 60;
      pixels[out + 1] = 118 + shallow + wet * (high > 0 ? high * 92 : high * 72) + slope * 50;
      pixels[out + 2] = 172 + shallow * 0.6 + wet * (high > 0 ? high * 62 : high * 76) + slope * 30;
      pixels[out + 3] = 255;
    }
  }
}
// Points where two sources' waves always arrive against each other (`half`) or together, as curves.
export function pathLines(apart, rate, half) {
  const long = waveLength(rate) / CELL;
  const a = [30, HIGH / 2 - apart / 2 / CELL];
  const b = [30, HIGH / 2 + apart / 2 / CELL];
  const lines = [];
  const far = apart / CELL;
  for (let n = half ? 0.5 : 0; n * long < far; n += 1) {
    for (const side of n ? [1, -1] : [1]) {
      const points = [];
      for (let x = 30; x <= WIDE; x += 3) {
        // The difference grows steadily with y: halve the gap.
        let [low, high] = [-400, 400];
        for (let k = 0; k < 26; k += 1) {
          const y = (low + high) / 2;
          const difference = Math.hypot(x - a[0], y - a[1]) - Math.hypot(x - b[0], y - b[1]);
          if (difference < side * n * long) low = y; else high = y;
        }
        if (low > -2 && low < HIGH + 2) points.push([x, low]);
      }
      if (points.length > 1) lines.push(points);
    }
  }
  return lines;
}
// Snell's law for the edge: both angles are measured from its normal.
export const bentAngle = () => (Math.asin(Math.sin(EDGE_ANGLE) * SHALLOW) * 180) / Math.PI;
