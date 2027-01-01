import { fAdd, fDiv, fMul, fSame, fSub, fText, frac, roll, signed } from "./mathCore.js";

// An equation a·x + b = c·x + d as [a, b, c, d], each a fraction [top, bottom].

const ZERO = [0, 1];
const ONE = [1, 1];
const LARGEST = 99999;
export const equation = (a, b, c, d) => [a, b, c, d].map((n) => frac(n));
export const soundEquation = (eq) => Array.isArray(eq) && eq.length === 4 && eq.every((f) => Array.isArray(f) && f.length === 2 && f.every(Number.isInteger) && f[1] > 0 && Math.abs(f[0]) <= LARGEST && f[1] <= LARGEST && fSame(f, frac(...f)));

// The same done to both sides: { op: "add" | "subtract" | "multiply" | "divide", n, x }.
// `x`: n counts x's (only when adding and subtracting). Null when it cannot be done.
export function both(eq, { op, n, x = false }) {
  const by = frac(n);
  if (op === "multiply" || op === "divide") {
    if (!n || x) return null;
    const next = eq.map((f) => (op === "multiply" ? fMul : fDiv)(f, by));
    return soundEquation(next) ? next : null;
  }
  const change = op === "add" ? fAdd : fSub;
  const next = eq.map((f, at) => (at % 2 === (x ? 0 : 1) ? change(f, by) : f));
  return soundEquation(next) ? next : null;
}

// What an equation has come to: x alone on a side, never true, always true, or still open.
export function stateOf([a, b, c, d]) {
  if (fSame(a, c)) return fSame(b, d) ? { is: "always" } : { is: "never" };
  if (fSame(a, ONE) && fSame(b, ZERO) && fSame(c, ZERO)) return { is: "solved", x: d };
  if (fSame(c, ONE) && fSame(d, ZERO) && fSame(a, ZERO)) return { is: "solved", x: b };
  return { is: "open" };
}
// The x that makes it true, or null (none, or every number).
export const answerOf = ([a, b, c, d]) => (fSame(a, c) ? null : fDiv(fSub(d, b), fSub(a, c)));
export const sideAt = (a, b, x) => fAdd(fMul(a, x), b);

// The step a teacher would take next: x's to one side, numbers to the other, then share out.
export function nextStep(eq) {
  const [a, b, c, d] = eq;
  if (stateOf(eq).is !== "open") return null;
  const whole = (f, x) => {
    if (f[1] !== 1) return { op: "multiply", n: f[1], x: false };
    return f[0] > 0 ? { op: "subtract", n: f[0], x } : { op: "add", n: -f[0], x };
  };
  if (a[0] && c[0]) return whole(a[0] * c[1] > c[0] * a[1] ? c : a, true);
  const [much, more] = a[0] ? [a, b] : [c, d];
  if (more[0]) return whole(more, false);
  if (much[1] !== 1) return { op: "multiply", n: much[1], x: false };
  return { op: "divide", n: much[0], x: false };
}

const term = (f, first) => {
  const size = [Math.abs(f[0]), f[1]];
  const text = fSame(size, ONE) ? "x" : size[1] === 1 ? `${size[0]}x` : `${size[0]}/${size[1]}·x`;
  return first ? (f[0] < 0 ? `−${text}` : text) : ` ${f[0] < 0 ? "−" : "+"} ${text}`;
};
export function sideText(a, b) {
  if (!a[0]) return fText(b);
  if (!b[0]) return term(a, true);
  return `${term(a, true)} ${b[0] < 0 ? "−" : "+"} ${fText([Math.abs(b[0]), b[1]])}`;
}
export const equationText = ([a, b, c, d]) => `${sideText(a, b)} = ${sideText(c, d)}`;
export const stepText = ({ op, n, x }) => `${{ add: "+", subtract: "−", multiply: "×", divide: "÷" }[op]} ${n < 0 ? `(${signed(n)})` : n}${x ? "x" : ""}`.replace(/ 1x$/, " x");

export const LEVELS = 5;
// Every one has a whole answer. 1: x + b = d · 2: ax = d · 3: ax + b = d · 4: x on both sides · 5: below zero too
export function make(level, pick = roll) {
  const x = level === 5 ? pick(-6, 6) : pick(1, 8);
  if (level === 1) { const b = pick(1, 9); return equation(1, b, 0, x + b); }
  if (level === 2) { const a = pick(2, 5); return equation(a, 0, 0, a * x); }
  const a = pick(2, 5);
  const b = level === 5 ? pick(1, 9) * (pick(0, 1) ? 1 : -1) : pick(1, 9);
  if (level === 3) return equation(a, b, 0, a * x + b);
  if (level === 5) {
    let c = pick(-4, 4);
    if (c === a) c = a - 1;
    return equation(a, b, c, a * x + b - c * x);
  }
  const c = pick(1, a - 1);
  return equation(a, b, c, a * x + b - c * x);
}
