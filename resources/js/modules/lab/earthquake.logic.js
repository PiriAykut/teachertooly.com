// An earthquake a distance away: when the waves arrive, how strongly the ground shakes, the seismograph's line.
import { clamp } from "./science.logic.js";

export const VP = 6; // km/s in the crust, rounded
export const VS = 3.5;
export const arrivals = (distance, depth) => { const far = Math.hypot(distance, depth); return { far, p: far / VP, s: far / VS }; };
// Kilometres for each second between P and S.
export const PER_SECOND = 1 / (1 / VS - 1 / VP);
// Rough intensity (1 … 12) after Bakun and Wentworth's formula; soft ground shakes about one step more.
export const intensity = (m, far, soft) => clamp(3.67 + 1.17 * m - 3.19 * Math.log10(Math.max(far, 5)) + (soft ? 1 : 0), 1, 12);
export const energy = (m, than = 5) => 10 ** (1.5 * (m - than));
// 0 none, 1 light, 2 medium, 3 heavy: a rough guide, not engineering.
export const damage = (strength, strong) => { const over = strength - (strong ? 8.4 : 6.2); return over < 0 ? 0 : over < 0.9 ? 1 : over < 1.9 ? 2 : 3; };
export const length = ({ s }) => Math.ceil((s + 42) / 10) * 10;

const wave = (t) => Math.sin(t * 5.1) * 0.55 + Math.sin(t * 8.3 + 1) * 0.3 + Math.sin(t * 12.7 + 2) * 0.25;
// The ground's movement at time t (seconds after the start), about -1 … 1.
export function ground(t, { p, s }) {
  let out = 0;
  if (t > p) out += 0.16 * wave(t * 1.7) * Math.min(1, (t - p) * 2) * Math.exp(-(t - p) / 16);
  if (t > s) out += 0.95 * wave(t) * Math.min(1, (t - s) / 1.6) * Math.exp(-(t - s) / 11);
  return out;
}
