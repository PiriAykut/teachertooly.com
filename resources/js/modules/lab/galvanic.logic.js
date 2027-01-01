// Half-cells. e0: standard reduction potential in volts at 25 °C; mass: molar, g/mol.
export const halves = {
  Mg: { e0: -2.37, n: 2, mass: 24.31, face: "#c9ced6", water: "#e3f1fa" }, Al: { e0: -1.66, n: 3, mass: 26.98, face: "#d5dade", water: "#e3f1fa" }, Zn: { e0: -0.76, n: 2, mass: 65.38, face: "#9fadbd", water: "#dfeffa" },
  Fe: { e0: -0.44, n: 2, mass: 55.85, face: "#6d7580", water: "#cfe9d3" }, Ni: { e0: -0.25, n: 2, mass: 58.69, face: "#b9b6a4", water: "#8fd8a0" }, Pb: { e0: -0.13, n: 2, mass: 207.2, face: "#6b7280", water: "#e6eff5" },
  H: { e0: 0, n: 1, mass: 1.008, face: "#dfe1e4", water: "#e8f3fa", gas: true }, Cu: { e0: 0.34, n: 2, mass: 63.55, face: "#d2703a", water: "#2f95ee" }, Ag: { e0: 0.8, n: 1, mass: 107.87, face: "#f1f3f5", water: "#e6eff5" },
};
export const amounts = [0.001, 0.01, 0.1, 1];
export const F = 96485;
const SLOPE = 0.05916; // V for a power of ten at 25 °C
// Nernst for one half: the potential of Mⁿ⁺ + n e⁻ → M at this concentration.
export const potential = (e, mol) => halves[e].e0 + (SLOPE / halves[e].n) * Math.log10(mol);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const many = (n) => (n > 1 ? n : "");
export const ionOf = (e) => `${e}^${many(halves[e].n)}+`;

// s: { left, right, leftMol, rightMol }. `volts` is what the voltmeter shows.
export function cellOf(s) {
  const sides = [{ e: s.left, mol: s.leftMol, side: "left" }, { e: s.right, mol: s.rightMol, side: "right" }].map((one) => ({ ...one, E: potential(one.e, one.mol) }));
  const volts = Math.abs(sides[0].E - sides[1].E);
  if (volts < 1e-9) return { volts: 0 };
  const [anode, cathode] = sides[0].E < sides[1].E ? sides : [sides[1], sides[0]];
  // Of the gas one molecule is two atoms.
  const half = ({ e }) => (halves[e].gas ? { solid: "H2", ion: "H^+", ions: 2, n: 2 } : { solid: e, ion: ionOf(e), ions: 1, n: halves[e].n });
  const [a, c] = [half(anode), half(cathode)];
  const all = (a.n * c.n) / gcd(a.n, c.n);
  const [x, y] = [all / a.n, all / c.n];
  const same = anode.e === cathode.e;
  return {
    volts, standard: halves[cathode.e].e0 - halves[anode.e].e0, anode: anode.e, cathode: cathode.e, from: anode.side, same, electrons: all,
    Ea: anode.E, Ec: cathode.E,
    giving: `${a.solid} → ${many(a.ions)}${a.ion} + ${many(a.n)}e^-`, taking: `${many(c.ions)}${c.ion} + ${many(c.n)}e^- → ${c.solid}`,
    whole: same ? `${c.ion} (${s[`${cathode.side}Mol`]} M) → ${a.ion} (${s[`${anode.side}Mol`]} M)` : `${many(x)}${a.solid} + ${many(y * c.ions)}${c.ion} → ${many(x * a.ions)}${a.ion} + ${many(y)}${c.solid}`,
  };
}
export const CURRENT = 0.5; // A through the lamp
export const RATE = 60; // times as fast as real
export const LAST = 3600; // s the cell is watched
// Grams of a metal dissolved or deposited after t seconds (Faraday).
export const grams = (e, t) => (CURRENT * t * halves[e].mass) / (halves[e].n * F);
