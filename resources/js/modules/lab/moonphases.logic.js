// The Moon's round: its phase, how far it is above or below the plane of the Earth's orbit, and eclipses.
import { mod, rad } from "./earth.logic.js";

export const MONTH = 29.53; // days from new moon to new moon
export const LEAN = 5.14; // degrees between the two orbits
const NODES = 346.62; // days until the Sun is at the same crossing of the orbits again
const FIRST = 332; // where the Sun stands at day 0, in degrees from that crossing
export const names = ["newMoon", "waxingCrescent", "firstQuarter", "waxingGibbous", "fullMoon", "waningGibbous", "lastQuarter", "waningCrescent"];

export const phaseAt = (days) => mod((days / MONTH) * 360, 360);
export const nameOf = (phase) => names[Math.round(phase / 45) % 8];
export const litPart = (phase) => (1 - Math.cos(phase * rad)) / 2;
// Degrees above (+) or below (-) the plane of the Earth's orbit.
export const heightAt = (days, tilted = true, phase = (days / MONTH) * 360) => (tilted ? LEAN * Math.sin(((days / NODES) * 360 + FIRST + phase) * rad) : 0);

// What happens at the n-th half month: even: new moon, odd: full moon. Limits in degrees, rounded.
export function eclipseAt(n, tilted = true) {
  const far = Math.abs(heightAt((n * MONTH) / 2, tilted));
  if (n % 2 === 0) return far < 0.95 ? "solarTotal" : far < 1.5 ? "solarPart" : null;
  return far < 0.45 ? "lunarTotal" : far < 0.95 ? "lunarPart" : null;
}
export const nearestHalf = (days) => Math.round((days / MONTH) * 2);
// Shown for about half a day on each side, much longer than in nature.
export const WINDOW = 7;
export function eclipseNow(days, tilted) {
  const n = nearestHalf(days);
  const off = ((days - (n * MONTH) / 2) / MONTH) * 360;
  const kind = Math.abs(off) < WINDOW ? eclipseAt(n, tilted) : null;
  return { kind, off, height: heightAt((n * MONTH) / 2, tilted) };
}
export function nextEclipse(days, tilted = true) {
  let n = Math.ceil((days + 0.6) / (MONTH / 2));
  for (let tries = 0; tries < 60 && !eclipseAt(n, tilted); tries += 1) n += 1;
  return (n * MONTH) / 2;
}
