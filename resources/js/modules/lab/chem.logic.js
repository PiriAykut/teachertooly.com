// Small things the chemistry tools share.
const LOW = "₀₁₂₃₄₅₆₇₈₉";
const HIGH = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "+": "⁺", "-": "⁻" };
export const lowered = (text) => String(text).replace(/\d/g, (d) => LOW[d]);
export const raisedText = (text) => String(text).replace(/[\d+-]/g, (d) => HIGH[d]);
const states = { tr: { s: "k", l: "s", g: "g", aq: "suda" }, en: { s: "s", l: "l", g: "g", aq: "aq" } };
// "2H2O(l) + Cu^2+" → "2H₂O(s) + Cu²⁺": Turkish schools write (k), (s), (g), (suda).
export const chem = (text, lang = "en") => text
  .replace(/\^(\d*[+-])/g, (_, charge) => raisedText(charge))
  .replace(/([A-Za-z)\]])(\d+)/g, (_, before, n) => before + lowered(n))
  .replace(/\((s|l|g|aq)\)/g, (_, state) => `(${states[lang === "tr" ? "tr" : "en"][state]})`);

const parts = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
// A colour between two, `way` from 0 to 1.
export function mixed(a, b, way) {
  const [from, to] = [parts(a), parts(b)];
  const k = Math.min(1, Math.max(0, way));
  return `#${from.map((one, n) => Math.round(one + (to[n] - one) * k).toString(16).padStart(2, "0")).join("")}`;
}
// Of a list [[at, colour], …] in order, the colour at `value`.
export function colourAt(stops, value) {
  const n = stops.findIndex(([at]) => value <= at);
  if (n === 0) return stops[0][1];
  if (n < 0) return stops.at(-1)[1];
  const [[a, from], [b, to]] = [stops[n - 1], stops[n]];
  return mixed(from, to, (value - a) / (b - a || 1));
}
// Always the same "random" number for the same n.
export const pseudo = (n, k = 1) => { const x = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const ease = (way) => { const k = Math.min(1, Math.max(0, way)); return k * k * (3 - 2 * k); };
// How far along `t` is between two moments, 0 to 1.
export const along = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)));
// Values of a table [[x, y], …] in between.
export function between(table, x) {
  const n = table.findIndex(([at]) => x <= at);
  if (n === 0) return table[0][1];
  if (n < 0) return table.at(-1)[1];
  const [[a, from], [b, to]] = [table[n - 1], table[n]];
  return from + ((to - from) * (x - a)) / (b - a);
}
