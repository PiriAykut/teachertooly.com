import { atomsOf } from "./reactions.logic.js";

// [what goes in, what comes out, the coefficients, level]
const rows = [
  ["H2 O2", "H2O", "2 1 2", 1], ["N2 H2", "NH3", "1 3 2", 1], ["Mg O2", "MgO", "2 1 2", 1], ["Na Cl2", "NaCl", "2 1 2", 1], ["H2 Cl2", "HCl", "1 1 2", 1], ["H2O2", "H2O O2", "2 2 1", 1],
  ["CH4 O2", "CO2 H2O", "1 2 1 2", 2], ["Zn HCl", "ZnCl2 H2", "1 2 1 1", 2], ["Al O2", "Al2O3", "4 3 2", 2], ["Fe O2", "Fe2O3", "4 3 2", 2], ["KClO3", "KCl O2", "2 2 3", 2], ["CO O2", "CO2", "2 1 2", 2],
  ["C3H8 O2", "CO2 H2O", "1 5 3 4", 3], ["Fe2O3 CO", "Fe CO2", "1 3 2 3", 3], ["Al HCl", "AlCl3 H2", "2 6 2 3", 3], ["NH3 O2", "NO H2O", "4 5 4 6", 3], ["C2H6 O2", "CO2 H2O", "2 7 4 6", 3], ["C6H12O6 O2", "CO2 H2O", "1 6 6 6", 3],
];
export const MOST = 9;
export const list = rows.map(([left, right, answer, level]) => ({ id: `${left}>${right}`.replaceAll(" ", "+"), left: left.split(" "), right: right.split(" "), all: `${left} ${right}`.split(" "), answer: answer.split(" ").map(Number), level }));
// How many atoms of each element there are on either side: [[element, left, right], …].
export function tally(one, c) {
  const sum = {};
  one.all.forEach((formula, n) => Object.entries(atomsOf(formula)).forEach(([e, count]) => { sum[e] ??= [0, 0]; sum[e][n < one.left.length ? 0 : 1] += count * c[n]; }));
  return Object.entries(sum).map(([e, [a, b]]) => [e, a, b]);
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
// "open", "double" (balanced, but the numbers can be divided) or "done".
export function stateOf(one, c) {
  if (tally(one, c).some(([, a, b]) => a !== b)) return "open";
  return c.reduce(gcd) > 1 ? "double" : "done";
}

// Where the atoms of a formula are drawn: [[element, x, y], …], about 20 to a bond.
const ring = (mid, out, turns, far = 19) => [...out.map((e, n) => [e, Math.cos((turns[n] * Math.PI) / 180) * far, Math.sin((turns[n] * Math.PI) / 180) * far]), [mid, 0, 0]];
const two = (a, b) => [[a, -10, 0], [b, 10, 0]];
const chain = (n) => Array.from({ length: n }, (_, k) => { const x = (k - (n - 1) / 2) * 21; return [["H", x, -19], ["H", x, 19], ["C", x, 0]]; }).flat().concat([["H", -((n - 1) / 2) * 21 - 18, 0], ["H", ((n - 1) / 2) * 21 + 18, 0]]);
const oxide = (e) => [["O", -32, 7], ["O", 0, 7], ["O", 32, 7], [e, -16, -6], [e, 16, -6]];
export const pictures = {
  H2: two("H", "H"), O2: two("O", "O"), N2: two("N", "N"), Cl2: two("Cl", "Cl"), HCl: two("H", "Cl"), NaCl: two("Na", "Cl"), MgO: two("Mg", "O"), KCl: two("K", "Cl"), CO: two("C", "O"), NO: two("N", "O"),
  Mg: [["Mg", 0, 0]], Na: [["Na", 0, 0]], Zn: [["Zn", 0, 0]], Al: [["Al", 0, 0]], Fe: [["Fe", 0, 0]],
  H2O: ring("O", ["H", "H"], [38, 142], 17), NH3: ring("N", ["H", "H", "H"], [20, 90, 160], 18), CO2: ring("C", ["O", "O"], [0, 180], 20), CH4: ring("C", ["H", "H", "H", "H"], [0, 90, 180, 270], 18), ZnCl2: ring("Zn", ["Cl", "Cl"], [0, 180], 21), AlCl3: ring("Al", ["Cl", "Cl", "Cl"], [30, 150, 270], 21),
  H2O2: [["H", -24, -13], ["H", 24, 13], ["O", -10, 0], ["O", 10, 0]], Al2O3: oxide("Al"), Fe2O3: oxide("Fe"), KClO3: [["O", -14, -15], ["O", -14, 15], ["O", -27, 0], ["Cl", -8, 0], ["K", 20, 0]], C3H8: chain(3), C2H6: chain(2),
  C6H12O6: Array.from({ length: 24 }, (_, n) => [n % 4 === 1 ? "C" : n % 4 === 2 ? "O" : "H", ((n >> 2) - 2.5) * 17, (n % 4 - 1.5) * 16]),
};
