// Enzymes with their real best temperature and pH. wide: how far from its pH an enzyme still works.
export const enzymes = {
  amylase: { T: 37, pH: 7, wide: 1.6, face: "#6d8ff0", edge: "#3552b8" }, pepsin: { T: 37, pH: 2, wide: 1.2, face: "#ef8354", edge: "#ad4517" },
  trypsin: { T: 37, pH: 8, wide: 1.5, face: "#9b7be8", edge: "#5b3cb0" }, catalase: { T: 37, pH: 7, wide: 2.2, face: "#35b39a", edge: "#14705e" }, thermolysin: { T: 70, pH: 8, wide: 1.6, face: "#e3699b", edge: "#9c2757" },
};
export const KM = 4; // amount of substrate for half the top speed
export const KI = 2; // the same for the blocker
const WIDE = 2.4;
const LOST = (Math.LN2 / 10) * WIDE; // share unfolded at the best temperature: there the curve is flat
const MIDDLE = WIDE * Math.log((1 - LOST) / LOST); // °C above the best where half is unfolded
// Twice as fast for every 10 °C, until the enzyme unfolds.
const folded = (kind, T) => 1 / (1 + Math.exp((T - enzymes[kind].T - MIDDLE) / WIDE));
export const byHeat = (kind, T) => (2 ** ((T - enzymes[kind].T) / 10) * folded(kind, T)) / (1 - LOST);
export const byAcid = (kind, pH) => Math.exp(-(((pH - enzymes[kind].pH) / enzymes[kind].wide) ** 2));
// A blocker that looks like the substrate is beaten by more substrate; one at another place is not.
export function bySubstrate(S, block = "none") {
  if (S <= 0) return 0;
  const km = block === "rival" ? KM * (1 + 6 / KI) : KM;
  return S / (km + S) / (block === "other" ? 1 + 6 / KI : 1);
}
// From here on the shape does not come back when it cools.
export const ruinAt = (kind) => enzymes[kind].T + 15;
// Speed for each enzyme, 0…1, and for all of them (5 enzymes: up to 100).
export const turnover = (s) => (s.ruined ? 0 : byHeat(s.kind, s.T) * byAcid(s.kind, s.pH) * bySubstrate(s.S, s.block));
export const rate = (s) => turnover(s) * s.E * 20;
export const unfolded = (s) => (s.ruined ? 1 : Math.max(1 - folded(s.kind, s.T), Math.min(1, Math.max(0, (Math.abs(s.pH - enzymes[s.kind].pH) / enzymes[s.kind].wide - 1.2) / 1.6))));
