// Densities in g/cm³ (the same number as kg/L), at about 20 °C; ice at 0 °C.
export const solids = { cork: 0.24, pine: 0.5, ice: 0.92, plastic: 0.95, rubber: 1.2, stone: 2.7, aluminium: 2.7, iron: 7.87, gold: 19.3 };
export const liquids = { alcohol: 0.79, oil: 0.91, water: 1, sea: 1.03, honey: 1.42, mercury: 13.55 };
export const G = 9.81;
export function float({ mass, volume, liquid }) {
  const density = mass / volume;
  const state = Math.abs(density - liquid) < 0.005 ? "hovers" : density < liquid ? "floats" : "sinks";
  const part = state === "floats" ? density / liquid : 1; // of the object under the surface
  const displaced = volume * part;
  return { density, state, part, displaced, weight: (mass / 1000) * G, lift: ((displaced * liquid) / 1000) * G };
}
