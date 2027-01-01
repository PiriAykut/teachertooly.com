// A supply, one or two resistors and ideal meters.
export function measure({ way, volts, r1, r2, closed = true }) {
  const total = way === "one" ? r1 : way === "series" ? r1 + r2 : (r1 * r2) / (r1 + r2);
  const current = closed ? volts / total : 0;
  const v1 = way === "series" ? current * r1 : closed ? volts : 0;
  const v2 = way === "series" ? current * r2 : closed ? volts : 0;
  return { total, current, v: closed ? volts : 0, v1, v2, i1: v1 / r1, i2: way === "one" ? 0 : v2 / r2, power: (closed ? volts : 0) * current };
}
// Colours of the rings of a resistor of 10, 20 … 100 Ω: two figures and how many noughts.
const inks = ["#111827", "#7c4a1e", "#dc2626", "#f97316", "#facc15", "#16a34a", "#2563eb", "#7c3aed", "#94a3b8", "#ffffff"];
export const ringsOf = (ohm) => { const [a, b, zeros] = ohm >= 100 ? [1, 0, 1] : [Math.floor(ohm / 10), ohm % 10, 0]; return [inks[a], inks[b], inks[zeros], "#c9a227"]; };
// The end of a scale that fits what has to be shown on it.
export const scaleFor = (value, ends = [0.1, 0.2, 0.5, 1, 2, 3]) => ends.find((end) => value <= end + 1e-9) ?? ends[ends.length - 1];
