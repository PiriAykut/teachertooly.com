import { gcd } from "./mathCore.js";

// Expressions of x up to x², whole coefficients.

// "2x^2 - 3x + 1 + x" → [{ n: 2, p: 2 }, { n: -3, p: 1 }, …]; null when it is something else.
export function readTerms(text) {
  const clean = text.replace(/\s+/g, "").replace(/[−–]/g, "-").replace(/²/g, "^2").replace(/[*·×]/g, "").replace(/X/g, "x");
  if (!clean || clean.length > 80) return null;
  const out = [];
  let rest = clean;
  while (rest) {
    const found = rest.match(/^([+-]?)(\d{0,3})(x(?:\^([012]))?)?/);
    if (!found[0] || (!found[2] && !found[3]) || (out.length && !found[1])) return null;
    const n = Number(found[2] || 1) * (found[1] === "-" ? -1 : 1);
    out.push({ n, p: found[3] ? Number(found[4] ?? 1) : 0 });
    rest = rest.slice(found[0].length);
  }
  return out;
}
export const collect = (terms) => terms.reduce((sum, { n, p }) => sum.map((c, at) => (at === p ? c + n : c)), [0, 0, 0]);

// [constant, x, x²] → "2x² − 3x + 1"
export function write(c) {
  const parts = [2, 1, 0].filter((p) => c[p]).map((p) => ({ n: c[p], name: ["", "x", "x²"][p] }));
  if (!parts.length) return "0";
  return parts.map(({ n, name }, at) => {
    const size = Math.abs(n) === 1 && name ? name : `${Math.abs(n)}${name}`;
    return at ? `${n < 0 ? "−" : "+"} ${size}` : `${n < 0 ? "−" : ""}${size}`;
  }).join(" ");
}
// (px + q)(rx + s)
export const multiply = ([p, q], [r, s]) => [q * s, p * s + q * r, p * r];

// Two factors with whole numbers, [[p, q], [r, s]], or null. What all three share goes to the first.
export function factor([c, b, a]) {
  if (!a) return null;
  const g = (gcd(gcd(a, b), c) || 1) * (a < 0 ? -1 : 1);
  const [A, B, C] = [a / g, b / g, c / g];
  const d = B * B - 4 * A * C;
  const root = Math.round(Math.sqrt(d));
  if (d < 0 || root * root !== d) return null;
  // A x² + B x + C = (p x + q)(r x + s) with p r = A
  const [n1, n2] = [-B + root, -B - root].map((top) => {
    const k = gcd(top, 2 * A) || 1;
    return [(2 * A) / k, -top / k || 0];
  });
  return [[n1[0] * g, n1[1] * g || 0], n2];
}
