import { clamp } from "./science.logic.js";

// Moths whose wings are anything from very light (0) to very dark (1), on a ground of one shade.
export const grounds = { lichen: 0.08, sand: 0.36, soil: 0.66, soot: 0.95 };
export const COUNT = 30;
export const BINS = 10;
export const [WIDTH, HEIGHT] = [460, 400];
export const binOf = (c) => Math.min(BINS - 1, Math.floor(c * BINS));
export const mean = (list) => (list.length ? list.reduce((sum, one) => sum + one.c, 0) / list.length : 0);
export const spreadOf = (list) => { const m = mean(list); return Math.sqrt(list.reduce((sum, one) => sum + (one.c - m) ** 2, 0) / Math.max(1, list.length)); };
export const bins = (list) => { const out = Array(BINS).fill(0); for (const one of list) out[binOf(one.c)] += 1; return out; };

// Places with room around each, in rows that do not look like rows.
export function places(count = COUNT, random = Math.random) {
  const [cols, rows] = [6, 5];
  const all = Array.from({ length: cols * rows }, (_, n) => ({ x: Math.round(((n % cols) + 0.5 + (random() - 0.5) * 0.5) * (WIDTH / cols)), y: Math.round((Math.floor(n / cols) + 0.5 + (random() - 0.5) * 0.45) * (HEIGHT / rows)), turn: Math.round(random() * 360) }));
  for (let n = all.length - 1; n > 0; n -= 1) { const m = Math.floor(random() * (n + 1)); [all[n], all[m]] = [all[m], all[n]]; }
  return all.slice(0, count);
}
const round = (c) => Math.round(clamp(c, 0, 1) * 1000) / 1000;
const bell = (random) => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
export const founders = (random = Math.random) => places(COUNT, random).map((at, n) => ({ ...at, c: round((n + random()) / COUNT), eaten: false }));
// How easily a bird finds it: the more it stands out, the more often. Never quite nothing.
export const danger = (c, ground) => 0.04 + 0.96 * Math.min(1, Math.abs(c - grounds[ground]) / 0.45) ** 1.5;
// A bird takes `count` more; each time one by chance, those that stand out more often.
export function hunted(list, ground, count, random = Math.random) {
  const out = list.map((one) => ({ ...one }));
  for (let n = 0; n < count; n += 1) {
    const left = out.filter((one) => !one.eaten);
    if (left.length <= 4) break;
    let at = random() * left.reduce((sum, one) => sum + danger(one.c, ground), 0);
    (left.find((one) => (at -= danger(one.c, ground)) <= 0) ?? left.at(-1)).eaten = true;
  }
  return out;
}
// Those left have young until there are as many as before; the young differ a little (`vary`: 0…10).
export function offspring(list, vary, random = Math.random) {
  const left = list.filter((one) => !one.eaten);
  const parents = left.length ? left : list;
  return places(COUNT, random).map((at, n) => ({ ...at, c: round(parents[n % parents.length].c + bell(random) * vary * 0.012), eaten: false }));
}
export const TAKEN = 15; // caught by the bird in each generation
