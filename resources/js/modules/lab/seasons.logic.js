// The tilt of the axis and what follows from it: where the Sun is overhead, day length, its height at noon.
import { mod, rad } from "./earth.logic.js";

export const YEAR = 365.25;
// 0 on the March equinox, 90 in June. Day 1 is 1 January.
export const yearAngle = (day) => mod(((day - 80) * 360) / YEAR, 360);
export const overhead = (day, tilt) => Math.asin(Math.sin(tilt * rad) * Math.sin(yearAngle(day) * rad)) / rad;
// The Sun as a point, without the bending of light in air.
export function hoursOf(latitude, sun) {
  const c = -Math.tan(latitude * rad) * Math.tan(sun * rad);
  return Math.abs(sun) < 1e-6 ? 12 : (2 * Math.acos(Math.min(1, Math.max(-1, c)))) / rad / 15;
}
export const noonHeight = (latitude, sun) => 90 - Math.abs(latitude - sun);
// 0 spring … 3 winter in the north; without a tilt there are none.
export const seasonAt = (day, tilt) => (tilt < 0.5 ? null : Math.floor(yearAngle(day) / 90));
