// Small things every maths tool of Lab uses.

export const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
// A whole number within bounds, or the old one when what came is no number at all.
export const int = (v, min, max, old) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : old);
export const among = (v, list, old) => (list.includes(v) ? v : old);
// The same object when nothing in it changes.
export const put = (s, patch) => (Object.keys(patch).every((key) => Object.is(s[key], patch[key])) ? s : { ...s, ...patch });
export const roll = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
export const one = (list) => list[Math.floor(Math.random() * list.length)];
export const shuffled = (list) => {
  const out = [...list];
  for (let n = out.length - 1; n > 0; n -= 1) {
    const m = Math.floor(Math.random() * (n + 1));
    [out[n], out[m]] = [out[m], out[n]];
  }
  return out;
};
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
// "−3" with a real minus sign.
export const signed = (text) => String(text).replace(/^-/, "−");

// Fractions: [top, bottom], lowest terms, bottom above zero.
export const frac = (n, d = 1) => {
  const g = gcd(n, d) || 1;
  const sign = d < 0 ? -1 : 1;
  return [(sign * n) / g || 0, (sign * d) / g];
};
export const fAdd = (a, b) => frac(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
export const fSub = (a, b) => frac(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
export const fMul = (a, b) => frac(a[0] * b[0], a[1] * b[1]);
export const fDiv = (a, b) => frac(a[0] * b[1], a[1] * b[0]);
export const fSame = (a, b) => a[0] === b[0] && a[1] === b[1];
export const fText = ([n, d]) => signed(d === 1 ? n : `${n}/${d}`);
