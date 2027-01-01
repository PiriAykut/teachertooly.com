// The law of limiting factors: the rate is set by whatever is scarcest. All parts run 0–1.
// light: % of full sun; co2: ppm; temp: °C; water: %.
export const limits = { light: [0, 100], co2: [0, 1200], temp: [0, 50], water: [0, 100] };
export const parts = {
  light: (light) => Math.min(1, light / 60),
  co2: (co2) => Math.min(1, co2 / 1000),
  // Enzymes: faster when warmer, spoilt by heat.
  temp: (temp) => (temp <= 30 ? (temp / 30) ** 1.3 : Math.max(0, 1 - ((temp - 30) / 15) ** 2)),
  water: (water) => Math.min(1, water / 50),
};
export const RESPIRATION = 6; // % of the highest rate, day and night
export function photosynthesis(s) {
  const each = Object.fromEntries(Object.keys(parts).map((key) => [key, parts[key](s[key])]));
  const least = Math.min(...Object.values(each));
  return { rate: least * 100, net: least * 100 - RESPIRATION, limiting: least >= 1 ? null : Object.keys(each).find((key) => each[key] === least), each };
}
