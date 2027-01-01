import { between, ease } from "./biology.logic.js";
// The way through the body, 0…100, with the part of it that belongs to each organ. `minutes`:
// about how long food stays there.
export const organs = {
  mouth: { from: 0, to: 12, minutes: 1, ph: 6.8 },
  gullet: { from: 12, to: 20, minutes: 0.2, ph: 7 },
  stomach: { from: 20, to: 42, minutes: 180, ph: 2 },
  small: { from: 42, to: 74, minutes: 240, ph: 7.5 },
  large: { from: 74, to: 100, minutes: 1440, ph: 6.5 },
};
export const organAt = (at) => Object.keys(organs).find((id) => at < organs[id].to) ?? "large";
export const middle = (id) => (organs[id].from + organs[id].to) / 2;
// Grams in 100 g, rounded.
export const foods = {
  bread: { starch: 49, protein: 9, fat: 3, fibre: 3 }, chicken: { starch: 0, protein: 31, fat: 4, fibre: 0 }, cheese: { starch: 2, protein: 17, fat: 22, fibre: 0 },
  beans: { starch: 21, protein: 9, fat: 1, fibre: 7 }, apple: { starch: 14, protein: 0, fat: 0, fibre: 2 },
};
// How much of each is broken down, 0…1: starch begins in the mouth, protein in the stomach, fat
// almost only in the small intestine. All of it ends there.
export const broken = (at) => ({
  starch: 0.2 * ease(at, 3, 12) + 0.8 * ease(at, 44, 62),
  protein: 0.25 * ease(at, 24, 41) + 0.75 * ease(at, 44, 64),
  fat: ease(at, 46, 66),
});
// What was broken down goes into the blood (fat first into the lymph).
export const absorbed = (at) => ease(at, 52, 73);
export function minutesAt(at) {
  return Object.values(organs).reduce((sum, { from, to, minutes }) => sum + between(0, minutes, Math.min(1, Math.max(0, (at - from) / (to - from)))), 0);
}
