import { clamp, within } from "./science.logic.js";
// A bean plant, one day after another. light and water are 0…100 %, temp in °C.
export const DAYS = 30;
// How well a bean grows at this warmth, 0…1: best at 25 °C, not at all under 8 or over 42.
export const warmth = (temp) => (temp <= 25 ? clamp((temp - 8) / 17, 0, 1) : clamp((42 - temp) / 17, 0, 1)) ** 0.8;
// Too little water, and roots that cannot breathe in soil that is always wet.
export const moisture = (water) => clamp((water - 5) / 35, 0, 1) * (water > 80 ? 1 - ((water - 80) / 20) * 0.65 : 1);
export function grow({ light, water, temp }) {
  let plant = { day: 0, sprout: 0, height: 0, leaves: 0, green: 1, droop: 0, health: 1, mass: 0, food: 1, dead: false };
  const days = [plant];
  const [t, m, l] = [warmth(temp), moisture(water), Math.min(1, light / 70)];
  for (let day = 1; day <= DAYS; day += 1) {
    const p = { ...plant, day };
    if (!p.dead) {
      // A seed needs water and warmth, but no light.
      if (p.sprout < 1) p.sprout = Math.min(1, p.sprout + 0.28 * t * m);
      else {
        const making = l * t * m;
        p.food = clamp(p.food + making * 0.3 - 0.085, 0, 1); // what the seed had, and what the leaves make
        const reach = light < 25 ? 1.25 : 0.72 + 0.28 * (1 - l) + 0.1 * l; // in the dark the stem stretches
        p.height += 2.3 * reach * t * m * p.health * (p.food > 0 ? 1 : 0) * (1 - p.height / 62);
        p.leaves = Math.min(12, p.leaves + (0.1 + 0.4 * l) * t * m * p.health);
        p.mass += making * p.health * 0.11 * (1 + p.leaves * 0.18);
        p.green = clamp(p.green + (light < 25 ? -0.07 : 0.1), 0.12, 1);
        const harm = (m < 0.15 ? 0.11 : 0) + (water > 90 ? 0.035 : 0) + (temp < 8 ? 0.06 : temp > 38 ? 0.09 : 0) + (p.food <= 0 ? 0.12 : 0);
        p.health = clamp(p.health + (harm ? -harm : 0.08), 0, 1);
        p.droop = clamp(1 - p.health + (m < 0.3 ? 0.25 : 0), 0, 1);
        if (p.health <= 0) p.dead = true;
      }
    }
    days.push(p);
    plant = p;
  }
  return days;
}
// The plant at any moment: what lies between two days.
export function plantAt(days, when) {
  const n = Math.min(DAYS - 1, Math.max(0, Math.floor(when)));
  const k = clamp(when - n, 0, 1);
  const [a, b] = [days[n], days[n + 1]];
  return Object.fromEntries(Object.keys(a).map((key) => [key, typeof a[key] === "number" ? a[key] + (b[key] - a[key]) * k : k > 0.5 ? b[key] : a[key]]));
}
export const stateOf = (p) => (p.dead ? "dead" : p.sprout < 1 ? "seed" : p.health < 0.55 ? "wilting" : p.green < 0.75 ? "pale" : p.height < 12 ? "sprout" : "healthy");
export const goodPot = (pot) => within(pot?.light, 0, 100) && within(pot.water, 0, 100) && within(pot.temp, 0, 45);
// What differs between the pots: an experiment is fair when it is one thing only.
export const varied = (pots) => ["light", "water", "temp"].filter((key) => pots.some((pot) => pot[key] !== pots[0][key]));
