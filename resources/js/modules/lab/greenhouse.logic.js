// The Earth's balance of rays, and the rays themselves for the picture.
import { clamp } from "./science.logic.js";

export const scenes = { none: 0, y1850: 280, today: 425, twice: 560, four: 1120 };
const KELVIN = 273.15;
const BARE = -18; // °C: the mean with no greenhouse gas at all (water vapour counted among them)
const THEN = 14; // °C: about the mean around 1850
// Long-term mean temperature: 3 °C more for each doubling of carbon dioxide (IPCC's best estimate).
export function surface(ppm, albedo = 30) {
  const base = ppm <= 0 ? BARE : Math.max(BARE, THEN + 3 * Math.log2(ppm / 280));
  return (base + KELVIN) * ((1 - albedo / 100) / 0.7) ** 0.25 - KELVIN;
}
// How many of the ground's rays a gas molecule in the picture catches.
export const caught = (ppm) => (ppm <= 0 ? 0 : clamp(0.6 + 0.13 * Math.log2(ppm / 280), 0.12, 0.92));

export const [W, H, SOIL] = [780, 340, 268];
export const molecules = (ppm) => (ppm <= 0 ? 0 : Math.round(8 + ppm / 28));
// Spread evenly over the air, in no visible order.
export const spot = (n) => [24 + ((0.5 + n * 0.7548776662) % 1) * (W - 140) + Math.sin(n * 7.3) * 9, 90 + ((0.5 + n * 0.569840291) % 1) * 118 + Math.sin(n * 4.1) * 8];
export const makeSky = () => ({ rays: [], due: 0, glow: {} });
const SPEED = 125;
const upward = (ppm, random) => {
  const all = molecules(ppm);
  if (all && random() < caught(ppm)) {
    const n = Math.floor(random() * all);
    const [x, y] = spot(n);
    const from = clamp(x + (random() - 0.5) * 90, 10, W - 110);
    const long = Math.hypot(x - from, SOIL - y);
    return { warm: true, x: from, y: SOIL, dx: (x - from) / long, dy: (y - SOIL) / long, to: n, end: y };
  }
  const tilt = (random() - 0.5) * 0.7;
  return { warm: true, x: 20 + random() * (W - 150), y: SOIL, dx: tilt, dy: -Math.sqrt(1 - tilt * tilt), to: null, end: -30 };
};
// Moves every ray on. Light from the Sun is thrown back or warms the ground; the warm ground
// sends heat rays up; a molecule that catches one sends it on, up or down.
export function moveRays(sky, { ppm, albedo }, seconds, random = Math.random) {
  sky.due -= seconds;
  while (sky.due <= 0) {
    sky.due += 0.34;
    const back = random() < albedo / 100;
    const cloud = back && random() < 0.6;
    const x = cloud ? 300 + random() * 160 : back ? 640 + random() * 40 : 60 + random() * 520;
    const end = cloud ? 76 : SOIL;
    sky.rays.push({ warm: false, x: x - (end + 20) * 0.42, y: -20, dx: 0.387, dy: 0.922, back, end });
  }
  const next = [];
  for (const ray of sky.rays) {
    ray.x += ray.dx * SPEED * seconds;
    ray.y += ray.dy * SPEED * seconds;
    const there = ray.dy > 0 ? ray.y >= ray.end : ray.y <= ray.end;
    if (!there) { if (ray.x > -40 && ray.x < W + 40) next.push(ray); continue; }
    if (!ray.warm) {
      if (ray.gone) continue;
      if (ray.back) next.push({ ...ray, y: ray.end, dy: -ray.dy, end: -30, back: false, gone: true });
      else next.push(upward(ppm, random));
    } else if (ray.dy > 0) next.push(upward(ppm, random));
    else if (ray.to !== null) {
      sky.glow[ray.to] = 0.6;
      const tilt = (random() - 0.5) * 1.1;
      const down = random() < 0.5;
      next.push({ warm: true, x: ray.x, y: ray.end, dx: tilt, dy: (down ? 1 : -1) * Math.sqrt(1 - tilt * tilt), to: null, end: down ? SOIL : -30 });
    }
  }
  sky.rays = next.slice(-140);
  for (const key of Object.keys(sky.glow)) { sky.glow[key] -= seconds; if (sky.glow[key] <= 0) delete sky.glow[key]; }
}
