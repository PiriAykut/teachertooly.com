// A small weather machine: what a parcel of air of this warmth, humidity and pressure does.
import { clamp } from "./science.logic.js";

export const presets = { sunny: [28, 35, 1026], rain: [14, 90, 999], snow: [-4, 88, 999], storm: [31, 82, 996], fog: [6, 97, 1022] };
const NEXT = 1013; // hPa in the region beside ours

// Most water vapour the air can hold, as pressure in hPa (Magnus).
const full = (t) => 6.112 * Math.exp((17.62 * t) / (243.12 + t));
export const vapour = (t, humid) => (216.7 * full(t) * humid) / 100 / (273.15 + t); // g in a cubic metre
export function dewPoint(t, humid) {
  const k = Math.log(humid / 100) + (17.62 * t) / (243.12 + t);
  return (243.12 * k) / (17.62 - k);
}
// Rising air cools to its dew point after about 125 m for each degree between the two.
export const cloudBase = (t, humid) => Math.max(0, 125 * (t - dewPoint(t, humid)));
// -1 … 1: air sinks in high pressure and rises in low pressure.
export const lift = (pressure) => clamp((NEXT - pressure) / 22, -1, 1);
export const wind = (pressure) => Math.round(4 + Math.abs(NEXT - pressure) * 2);

export function weather({ temp, humid, pressure }) {
  const up = lift(pressure);
  const cover = clamp((humid - 48) / 42 + up * 0.45, 0, 1);
  const fog = humid >= 93 && up <= 0.12;
  const falls = !fog && cover >= 0.72 && up >= 0.1;
  const amount = falls ? clamp(((humid - 60) / 40) * 0.6 + up * 0.5, 0.2, 1) : 0;
  const kind = fog ? "fog" : !falls ? (cover > 0.72 ? "overcast" : cover > 0.25 ? "partly" : "clear") : temp <= 0.5 ? "snow" : temp < 3.5 ? "sleet" : temp >= 24 && humid >= 70 && pressure <= 1003 ? "storm" : "rain";
  return { kind, cover, amount, up };
}
