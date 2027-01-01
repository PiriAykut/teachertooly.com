// A thrown ball (with and without air) and a box that is pushed along the ground.
// Cd is taken as constant for each ball; air: kg/m³ near the ground.
export const places = {
  earth: { g: 9.81, air: 1.225 },
  moon: { g: 1.62, air: 0 },
  mars: { g: 3.71, air: 0.02 },
};
export const balls = {
  football: { m: 0.43, r: 0.11, cd: 0.25 },
  tennis: { m: 0.058, r: 0.0335, cd: 0.55 },
  shot: { m: 7.26, r: 0.06, cd: 0.47 },
  pingpong: { m: 0.0027, r: 0.02, cd: 0.5 },
};
const rad = Math.PI / 180;

// Without air there is a formula for everything.
export function ideal({ speed, angle, height, g }) {
  const [vx, vy] = [speed * Math.cos(angle * rad), speed * Math.sin(angle * rad)];
  const time = (vy + Math.sqrt(vy * vy + 2 * g * height)) / g;
  return { time, range: vx * time, top: height + (vy * vy) / (2 * g), at: (t) => ({ t, x: vx * t, y: height + vy * t - (g * t * t) / 2, vx, vy: vy - g * t }) };
}

// The path as points [{ t, x, y, vx, vy }] until the ground. `drag` is ½·ρ·Cd·A / m.
export function throwBall({ speed, angle, height, g, drag = 0 }) {
  const plain = ideal({ speed, angle, height, g });
  if (!drag) {
    const count = 120;
    return Array.from({ length: count + 1 }, (_, n) => ({ ...plain.at((plain.time * n) / count), ...(n === count ? { y: 0 } : {}) }));
  }
  const force = ([, , vx, vy]) => { const v = Math.hypot(vx, vy); return [vx, vy, -drag * v * vx, -g - drag * v * vy]; };
  const plus = (a, b, k) => a.map((value, n) => value + b[n] * k);
  const dt = Math.max(0.002, plain.time / 1500);
  let now = [0, height, speed * Math.cos(angle * rad), speed * Math.sin(angle * rad)];
  const out = [now];
  const times = [0];
  for (let n = 1; n < 6000; n += 1) {
    const k1 = force(now);
    const k2 = force(plus(now, k1, dt / 2));
    const k3 = force(plus(now, k2, dt / 2));
    const k4 = force(plus(now, k3, dt));
    const next = now.map((value, i) => value + ((k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) * dt) / 6);
    if (next[1] <= 0) {
      // The moment of landing lies between two steps.
      const part = now[1] / (now[1] - next[1] || 1);
      out.push(now.map((value, i) => (i === 1 ? 0 : value + (next[i] - value) * part)));
      times.push((n - 1 + part) * dt);
      break;
    }
    now = next;
    out.push(now);
    times.push(n * dt);
  }
  const points = out.map(([x, y, vx, vy], n) => ({ t: times[n], x, y, vx, vy }));
  const keep = Math.ceil(points.length / 160);
  return points.filter((_, n) => n % keep === 0 || n === points.length - 1);
}
export const dragOf = (ball, air) => { const { m, r, cd } = balls[ball]; return (0.5 * air * cd * Math.PI * r * r) / m; };
export function pointAt(points, t) {
  const last = points[points.length - 1];
  if (t >= last.t) return last;
  const n = Math.max(1, points.findIndex((point) => point.t > t));
  const [a, b] = [points[n - 1], points[n]];
  const part = (t - a.t) / (b.t - a.t || 1);
  return Object.fromEntries(Object.keys(a).map((key) => [key, a[key] + (b[key] - a[key]) * part]));
}

// A box on level ground: pushed with a steady force, held back by friction (the same coefficient
// standing and sliding).
export const PUSH_TIME = 10;
export function pushed({ force, mass, mu, start }) {
  const g = 9.81;
  const most = mu * mass * g;
  const moves = start > 0 || force > most;
  const friction = moves ? most : Math.min(force, most);
  const a = moves ? (force - most) / mass : 0;
  const stop = a < 0 ? start / -a : Infinity;
  return {
    a, friction, moves, stop, normal: mass * g,
    at: (t) => {
      const s = Math.min(t, stop);
      return { t, v: t >= stop ? 0 : start + a * t, x: start * s + (a * s * s) / 2, a: t >= stop ? 0 : a };
    },
  };
}
export const niceStep = (span, parts = 6) => {
  const raw = span / parts;
  const ten = 10 ** Math.floor(Math.log10(raw || 1));
  return [1, 2, 5, 10].map((n) => n * ten).find((n) => n >= raw) ?? ten;
};
