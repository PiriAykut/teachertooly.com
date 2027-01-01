// What the Earth and sky tools share and what has no picture.
import { clamp, paused, started } from "./science.logic.js";

export const rad = Math.PI / 180;
export const mod = (value, by) => ((value % by) + by) % by;
export const mix = (a, b, t) => a + (b - a) * t;
// From 0 at `a` to 1 at `b`, without a jerk.
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// The same "random" number for the same n: so drops, ash and clouds are alike on every screen.
export const noise = (n) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
export const on = (s) => s.clock.since !== null;
// Start and pause of a tool with one clock.
export const runs = (s, action, now, rate = 1) => {
  const clock = action === "start" ? started(s.clock, now) : paused(s.clock, now, rate);
  return clock === s.clock ? s : { ...s, clock };
};
