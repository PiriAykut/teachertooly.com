import { clamp } from "./science.logic.js";
// Who is eaten by whom: [food, eater]. An arrow points where the energy goes.
export const species = { grass: 1, bush: 1, grasshopper: 2, rabbit: 2, mouse: 2, sparrow: 3, frog: 3, snake: 4, fox: 4, hawk: 5 };
export const ids = Object.keys(species);
export const links = [["grass", "grasshopper"], ["grass", "rabbit"], ["grass", "mouse"], ["bush", "rabbit"], ["bush", "mouse"], ["bush", "sparrow"], ["grasshopper", "sparrow"], ["grasshopper", "frog"], ["grasshopper", "mouse"], ["frog", "snake"], ["mouse", "snake"], ["mouse", "fox"], ["rabbit", "fox"], ["mouse", "hawk"], ["rabbit", "hawk"], ["sparrow", "hawk"], ["snake", "hawk"], ["sparrow", "fox"]];
export const foodOf = (id) => links.filter(([, eater]) => eater === id).map(([food]) => food);
export const eatersOf = (id) => links.filter(([food]) => food === id).map(([, eater]) => eater);
export const isLink = (food, eater) => links.some(([a, b]) => a === food && b === eater);
const mean = (list) => list.reduce((sum, value) => sum + value, 0) / (list.length || 1);
const SEASON = 0.25; // how far towards its new level a population goes in one step
// 100 is the usual number of each. More food lets a species grow, more eaters hold it down.
export function step(now) {
  return Object.fromEntries(ids.map((id) => {
    if (now[id] <= 0) return [id, 0];
    const food = species[id] === 1 ? 1 : mean(foodOf(id).map((one) => now[one])) / 100;
    const eaters = eatersOf(id).length ? mean(eatersOf(id).map((one) => now[one])) / 100 : 1;
    const room = clamp(food ** 0.85 * (0.45 + 0.55 * eaters) ** -0.9 * 100, 0, 260);
    const next = now[id] + (room - now[id]) * SEASON;
    return [id, next < 3 ? 0 : next];
  }));
}
export const usual = () => Object.fromEntries(ids.map((id) => [id, 100]));
export const STEPS = 40;
export function course(start) {
  const out = [start];
  for (let n = 0; n < STEPS; n += 1) out.push(step(out[n]));
  return out;
}
export function numbersAt(list, when) {
  const n = Math.min(STEPS - 1, Math.max(0, Math.floor(when)));
  const k = clamp(when - n, 0, 1);
  return Object.fromEntries(ids.map((id) => [id, list[n][id] + (list[n + 1][id] - list[n][id]) * k]));
}
