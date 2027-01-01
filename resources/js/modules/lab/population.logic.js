import { clamp } from "./science.logic.js";
// Rabbits (R) and foxes (F), counted in years. Grass feeds only so many rabbits; a fox can only
// eat so many of them; foxes die without prey (the model of Rosenzweig and MacArthur).
//   dR = birth · R · (1 − R / grass) − hunt · R · F / (1 + hunt · full · R)
//   dF = gain · hunt · R · F / (1 + hunt · full · R) − death · F
export const YEARS = 40;
export const STEP = 1 / 12;
const gain = 0.1;
const full = 0.035; // years a fox needs for one rabbit
const change = (r, f, { birth, hunt, grass, death }) => {
  const eaten = (hunt * r * f) / (1 + hunt * full * r);
  return [birth * r * (1 - r / grass) - eaten, gain * eaten - death * f];
};
// events: [{ at: year, kind }]: something that happens at once.
export const events = { ill: ([r, f]) => [r * 0.4, f], shot: ([r, f]) => [r, f * 0.3], more: ([r, f]) => [r, f + 20] };
export function run(s) {
  let [r, f] = [s.rabbits, s.foxes];
  const out = [[r, f]];
  const rules = { ...s, hunt: s.hunt / 1000 };
  const small = 6;
  for (let n = 1; n <= YEARS / STEP; n += 1) {
    for (const event of s.events) if (Math.round(event.at / STEP) === n - 1) [r, f] = events[event.kind]([r, f]);
    for (let m = 0; m < small; m += 1) {
      const h = STEP / small;
      const a = change(r, f, rules);
      const b = change(r + (a[0] * h) / 2, f + (a[1] * h) / 2, rules);
      const c = change(r + (b[0] * h) / 2, f + (b[1] * h) / 2, rules);
      const d = change(r + c[0] * h, f + c[1] * h, rules);
      r += ((a[0] + 2 * b[0] + 2 * c[0] + d[0]) * h) / 6;
      f += ((a[1] + 2 * b[1] + 2 * c[1] + d[1]) * h) / 6;
    }
    // Fewer than two cannot go on.
    r = r < 2 ? 0 : Math.min(r, 5000);
    f = f < 1 ? 0 : Math.min(f, 5000);
    out.push([r, f]);
  }
  return out;
}
export function at(list, year) {
  const x = clamp(year, 0, YEARS) / STEP;
  const n = Math.min(list.length - 2, Math.floor(x));
  return [0, 1].map((k) => list[n][k] + (list[n + 1][k] - list[n][k]) * (x - n));
}
