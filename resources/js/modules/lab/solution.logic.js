import { between } from "./chem.logic.js";

// g that dissolve in 100 g of water, against °C. mol: g/mol.
export const solutes = {
  salt: { mol: 58.44, top: 60, step: 10, table: [[0, 35.7], [20, 35.9], [40, 36.4], [60, 37.1], [80, 38], [100, 39.2]] },
  sugar: { mol: 342.3, top: 500, step: 100, table: [[0, 179], [20, 204], [40, 238], [60, 287], [80, 362], [100, 487]] },
  nitre: { mol: 101.1, top: 250, step: 50, table: [[0, 13.3], [10, 20.9], [20, 31.6], [30, 45.8], [40, 63.9], [50, 85.5], [60, 110], [70, 138], [80, 169], [90, 202], [100, 246]] },
  copper: { mol: 249.7, top: 120, step: 20, table: [[0, 23.1], [20, 32], [40, 44.6], [60, 61.8], [80, 83.8], [100, 114]] },
};
export const solubility = (id, temp) => between(solutes[id].table, temp);
// The most that can be dissolved in the water there is, out of what was put in.
export const goal = (s) => Math.min(s.grams, (solubility(s.solute, s.temp) * s.water) / 100);
// It comes nearer to that the faster the warmer and the more it is stirred.
export const pace = (s) => (0.28 + s.temp * 0.006) * (s.stir ? 3 : 1);
export function dissolvedAt(s, now) {
  const to = goal(s);
  const from = Math.min(s.from, s.grams);
  const way = Math.exp(-pace(s) * (Math.max(0, now - s.since) / 1000));
  return way < 0.004 ? to : to + (from - to) * way;
}
export const percent = (dissolved, water) => (dissolved / (dissolved + water)) * 100;
