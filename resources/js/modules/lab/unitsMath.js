// Units, converted exactly: every size is a fraction of whole numbers of the group's base unit,
// and numbers are kept as such fractions (BigInt) until they are written down.
//   chain: the units of one staircase, largest first · size: [top, bottom] in base units

const u = (id, top, bottom = 1) => ({ id, size: [BigInt(top), BigInt(bottom)] });
export const GROUPS = {
  // base: millimetre (the inch is 25.4 mm by definition)
  length: { chain: [u("km", 1000000), u("hm", 100000), u("dam", 10000), u("m", 1000), u("dm", 100), u("cm", 10), u("mm", 1)], more: [u("mi", 16093440, 10), u("yd", 9144, 10), u("ft", 3048, 10), u("in", 254, 10)] },
  // base: milligram (the pound is 453.59237 g by definition)
  mass: { chain: [u("kg", 1000000), u("hg", 100000), u("dag", 10000), u("g", 1000), u("dg", 100), u("cg", 10), u("mg", 1)], more: [u("t", 1000000000), u("q", 100000000), u("lb", 45359237, 100), u("oz", 45359237, 1600)] },
  // base: millilitre (the US gallon is 3.785411784 L by definition)
  volume: { chain: [u("kL", 1000000), u("hL", 100000), u("daL", 10000), u("L", 1000), u("dL", 100), u("cL", 10), u("mL", 1)], more: [u("m3", 1000000), u("dm3", 1000), u("cm3", 1), u("mm3", 1, 1000), u("gal", 3785411784n, 1000000)] },
  // base: square millimetre
  area: { chain: [u("km2", 1000000000000n), u("ha", 10000000000n), u("a", 100000000), u("m2", 1000000), u("dm2", 10000), u("cm2", 100), u("mm2", 1)], more: [u("daa", 1000000000), u("ft2", 9290304, 100), u("ac", 40468564224n, 10)] },
  // base: millisecond
  time: { chain: [u("wk", 604800000), u("day", 86400000), u("h", 3600000), u("min", 60000), u("s", 1000), u("ms", 1)], more: [] },
  temperature: { chain: [], more: [u("C", 1), u("F", 1), u("K", 1)] },
};
export const unitsOf = (group) => [...GROUPS[group].chain, ...GROUPS[group].more];
const big = (a) => (a < 0n ? -a : a);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export const ratio = (top, bottom = 1n) => {
  const g = gcd(big(top), big(bottom)) || 1n;
  const sign = bottom < 0n ? -1n : 1n;
  return [(sign * top) / g, (sign * bottom) / g];
};
const times = (a, b) => ratio(a[0] * b[0], a[1] * b[1]);
const plus = (a, b) => ratio(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);

// "2,5" or "-12.75" → a fraction; null when it is no number.
export function readNumber(text) {
  const found = String(text).trim().replace(/[−–]/g, "-").match(/^(-?)(\d{1,12})(?:[.,](\d{0,9}))?$/);
  if (!found) return null;
  const [, minus, whole, part = ""] = found;
  const top = BigInt(whole + part) * (minus ? -1n : 1n);
  return ratio(top, 10n ** BigInt(part.length));
}
// How many of `to` one `from` is.
export const factorOf = (group, from, to) => {
  const list = unitsOf(group);
  const [a, b] = [from, to].map((id) => list.find((one) => one.id === id).size);
  return ratio(a[0] * b[1], a[1] * b[0]);
};
const KELVIN = ratio(27315n, 100n);
const toC = { C: (v) => v, F: (v) => times(plus(v, [-32n, 1n]), [5n, 9n]), K: (v) => plus(v, [-KELVIN[0], KELVIN[1]]) };
const fromC = { C: (v) => v, F: (v) => plus(times(v, [9n, 5n]), [32n, 1n]), K: (v) => plus(v, KELVIN) };
export const toCelsius = (from, v) => toC[from](v);
// Null: colder than can be, or a size below zero.
export function convert(group, from, to, v) {
  if (group === "temperature") {
    const c = toC[from](v);
    return c[0] * 100n < -27315n * c[1] ? null : fromC[to](c);
  }
  return v[0] < 0n ? null : times(v, factorOf(group, from, to));
}

// A fraction as decimals: { whole, part, exact }; when it has no end (or a very long one), rounded
// to `most` digits that count.
export function decimals([top, bottom], most = 9) {
  const minus = top < 0n;
  const size = big(top);
  let rest = bottom;
  let places = 0;
  for (const p of [2n, 5n]) {
    let n = 0;
    while (rest % p === 0n) { rest /= p; n += 1; }
    places = Math.max(places, n);
  }
  const whole = size / bottom;
  let exact = rest === 1n && places <= 15;
  if (!exact) {
    places = 0;
    if (whole) places = Math.max(0, most - String(whole).length);
    else while (places < 40 && (size * 10n ** BigInt(places)) / bottom < 10n ** BigInt(most - 1)) places += 1;
  }
  const scale = 10n ** BigInt(places);
  const scaled = (size * scale * 2n + bottom) / (bottom * 2n);
  if (!exact) exact = scaled * bottom === size * scale;
  const text = String(scaled).padStart(places + 1, "0");
  return { minus: minus && scaled > 0n, whole: text.slice(0, text.length - places), part: text.slice(text.length - places).replace(/0+$/, ""), exact };
}
// The same in the writing of a language: its digits, its decimal comma, its groups of three.
export function written(value, locale, most) {
  const { minus, whole, part, exact } = decimals(value, most);
  const format = new Intl.NumberFormat(locale);
  const comma = format.formatToParts(1.5).find(({ type }) => type === "decimal").value;
  const plain = new Intl.NumberFormat(locale, { useGrouping: false });
  return { text: `${minus ? "−" : ""}${format.format(BigInt(whole))}${part ? comma + [...part].map((d) => plain.format(Number(d))).join("") : ""}`, exact };
}
