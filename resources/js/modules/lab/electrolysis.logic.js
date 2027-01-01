export const F = 96485;
export const MOLAR = 24500; // mL of a gas in a mole at 25 °C
export const TUBE = 50; // mL
// Gas from I amperes in t seconds; z: electrons for one molecule (2 for H₂, 4 for O₂).
export const gasOf = (current, t, z) => ((current * t) / (z * F)) * MOLAR;
export const fullAt = (current) => (TUBE * 2 * F) / (MOLAR * current);
// Standard reduction potentials in volts, and how many electrons an atom gives.
export const metals = {
  Mg: { e0: -2.37, n: 2, face: "#cfd8e3", edge: "#64748b", water: "#dceffb" }, Zn: { e0: -0.76, n: 2, face: "#9fb0c3", edge: "#475569", water: "#dceffb" }, Fe: { e0: -0.44, n: 2, face: "#7c8796", edge: "#334155", water: "#d3eedb" },
  Cu: { e0: 0.34, n: 2, face: "#cf7440", edge: "#8a3f16", water: "#6fbdf0" }, Ag: { e0: 0.8, n: 1, face: "#eef2f6", edge: "#94a3b8", water: "#e4f1fa" },
};
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
// The less noble metal is the anode: it gives its electrons away.
export function cellOf(left, right) {
  if (left === right) return { volts: 0 };
  const anode = metals[left].e0 < metals[right].e0 ? left : right;
  const cathode = anode === left ? right : left;
  const [a, c] = [metals[anode].n, metals[cathode].n];
  const all = (a * c) / gcd(a, c);
  const many = (n) => (n > 1 ? n : "");
  const ion = (e) => `${e}^${metals[e].n > 1 ? metals[e].n : ""}+`;
  const [x, y] = [all / a, all / c];
  return {
    volts: metals[cathode].e0 - metals[anode].e0, anode, cathode,
    giving: `${anode} → ${ion(anode)} + ${many(a)}e^-`, taking: `${ion(cathode)} + ${many(c)}e^- → ${cathode}`,
    whole: `${many(x)}${anode} + ${many(y)}${ion(cathode)} → ${many(x)}${ion(anode)} + ${many(y)}${cathode}`,
  };
}
