import { clamp } from "./science.logic.js";

export const HC = 1239.84; // eV·nm
export const PLANCK = 4.1357e-15; // eV·s
export const LIGHT = 2.998e17; // nm/s
// Work functions in eV: usual school values (they depend on how clean the surface is).
export const metals = {
  Cs: { work: 2.14, face: "#dcc67e" }, K: { work: 2.3, face: "#cfd3d8" }, Na: { work: 2.36, face: "#d9dde0" }, Ca: { work: 2.87, face: "#c9c6b8" },
  Mg: { work: 3.66, face: "#c4cad1" }, Zn: { work: 4.33, face: "#a9b6c4" }, Cu: { work: 4.65, face: "#d07a46" }, Pt: { work: 5.65, face: "#e3e1dc" },
};
export const photon = (nm) => HC / nm;
export const limitOf = (metal) => HC / metals[metal].work; // nm
export const frequency = (nm) => LIGHT / nm / 1e14; // 10^14 Hz
export const fastest = (metal, nm) => Math.max(0, photon(nm) - metals[metal].work); // eV; also the stopping voltage
const FULL = 1; // V at which every electron is caught
// The share of the freed electrons that arrives at the collector at a voltage.
export function share(K, volts) {
  if (K <= 0 || volts <= -K) return 0;
  return 1 - (1 - clamp((volts + K) / (K + FULL), 0, 1)) ** 2;
}
// The voltage an electron needs to arrive: `part` 0…1 is its place among all electrons.
export const needs = (K, part) => (1 - Math.sqrt(1 - part)) * (K + FULL) - K;
export const MOST = 10; // µA in the brightest light
export const current = ({ metal, nm, bright, volts }) => (MOST * bright * share(fastest(metal, nm), volts)) / 100;
// The colour of light of a wavelength; ultraviolet (not seen) is drawn violet, infrared dark red.
export function colourOf(nm) {
  const stops = [[380, 140, 60, 255], [430, 90, 80, 255], [470, 0, 120, 255], [500, 0, 200, 190], [530, 40, 210, 60], [575, 235, 225, 20], [600, 255, 160, 0], [640, 255, 50, 20], [700, 200, 0, 0], [760, 130, 0, 0]];
  const at = clamp(nm, 380, 760);
  const n = Math.max(1, stops.findIndex(([v]) => v >= at));
  const [a, b] = [stops[n - 1], stops[n]];
  const u = (at - a[0]) / (b[0] - a[0]);
  return `#${[1, 2, 3].map((k) => Math.round(a[k] + (b[k] - a[k]) * u).toString(16).padStart(2, "0")).join("")}`;
}
export const kindOf = (nm) => (nm < 380 ? "uv" : nm < 450 ? "violet" : nm < 495 ? "blue" : nm < 570 ? "green" : nm < 590 ? "yellow" : nm < 620 ? "orange" : nm <= 750 ? "red" : "ir");
// An electron on its way: how far (0 cathode, 1 collector) after `t`, or null when it is back.
// `need`: the voltage it needs to arrive; above 0 it left sideways and misses without a pull.
export function onWay(need, volts, t) {
  const ke = Math.max(0.12, -need);
  const v0 = Math.sqrt(ke);
  const far = v0 * t + (volts / 4) * t * t;
  return { far, back: far < 0, side: need > 0 && volts < need ? t * 0.5 : 0 };
}
