import { int, pick, rng } from "./seeded";

// Sums for practice, made from a number: the same number gives the same sums. Whole numbers
// throughout: decimals are counted in tenths or hundredths, fractions are pairs.
//
//   { op, a, b, answer, rest?, places?, hide? }     a op b = answer (hide: "a" or "b" is asked)
//   { op, fa: [n, d], fb: [n, d], fraction: [n, d] }
//   { text, answer }                                several operations in one

export const TOPICS = ["add", "sub", "addsub", "mul", "div", "mix", "order", "decimal", "fraction"];
export const SIGNS = { add: "+", sub: "−", mul: "×", div: "÷" };
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a) || 1);
const simple = (n, d) => { const g = gcd(n, d) * (d < 0 ? -1 : 1); return [n / g, d / g]; };

// Does adding carry, does taking away borrow? Looked at digit by digit.
export function carries(a, b) {
  let over = 0;
  for (let x = a, y = b; x > 0 || y > 0; x = Math.floor(x / 10), y = Math.floor(y / 10)) {
    over = (x % 10) + (y % 10) + over >= 10 ? 1 : 0;
    if (over) return true;
  }
  return false;
}
export const borrows = (a, b) => b > 0 && carries(a - b, b);

const spans = { 1: [1, 10], 2: [1, 20], 3: [10, 99], 4: [100, 999], 5: [1000, 9999] };
// Level 1 stays within ten and level 2 within twenty: the answer too, not only the numbers.
function addends(random, level, carry) {
  for (let tries = 0; tries < 400; tries += 1) {
    const [low, high] = spans[level];
    const a = int(random, low, high);
    const b = int(random, low, level < 3 ? Math.max(low, high - a) : high);
    if (level < 3 && a + b > high) continue;
    if (carry === "no" && carries(a, b)) continue;
    if (carry === "yes" && level > 1 && !carries(a, b)) continue;
    return [a, b];
  }
  return carry === "yes" ? [level === 2 ? 8 : 5 * 10 ** (level - 2) + 8, level === 2 ? 5 : 10 ** (level - 2) + 5] : [spans[level][0], spans[level][0]];
}
const times = { 1: [[1, 5], [1, 10]], 2: [[2, 10], [2, 10]], 3: [[11, 99], [2, 9]], 4: [[11, 99], [11, 99]], 5: [[101, 999], [11, 99]] };
const shares = { 1: [[1, 5], [1, 10]], 2: [[2, 10], [2, 10]], 3: [[2, 9], [3, 11]], 4: [[2, 9], [12, 110]], 5: [[11, 25], [41, 360]] };

const makers = {
  add(random, o) {
    const [a, b] = addends(random, o.level, o.carry);
    if (!o.negative) return { op: "add", a, b, answer: a + b };
    const x = random() < 0.5 ? -a : a;
    const y = x < 0 && random() < 0.5 ? b : -b;
    return { op: "add", a: x, b: y, answer: x + y };
  },
  sub(random, o) {
    const [x, y] = addends(random, o.level, o.carry);
    if (!o.negative) return { op: "sub", a: x + y, b: y, answer: x };
    // The smaller less the larger: the answer is below zero.
    return random() < 0.75 ? { op: "sub", a: y, b: x + y, answer: -x } : { op: "sub", a: -x, b: y, answer: -x - y };
  },
  addsub: (random, o) => makers[pick(random, ["add", "sub"])](random, o),
  mul(random, o) {
    const [one, two] = times[o.level];
    let a = int(random, ...one);
    let b = int(random, ...two);
    if (o.level < 3 && random() < 0.5) [a, b] = [b, a];
    if (o.negative) { if (random() < 0.6) a = -a; if (a > 0 || random() < 0.4) b = -b; }
    return { op: "mul", a, b, answer: a * b };
  },
  div(random, o) {
    const [one, two] = shares[o.level];
    const b = int(random, ...one);
    const answer = int(random, ...two);
    const rest = o.rest === "yes" ? (b > 1 ? int(random, 1, b - 1) : 0) : o.rest === "any" ? int(random, 0, b - 1) : 0;
    if (o.rest === "yes" && !rest) return makers.div(random, o);
    const sign = o.negative && !rest && random() < 0.6 ? -1 : 1;
    return { op: "div", a: (answer * b + rest) * sign, b, answer: answer * sign, rest };
  },
  mix: (random, o) => makers[pick(random, ["add", "sub", "mul", "div"])](random, o),
  order(random, o) {
    const top = [0, 5, 10, 10, 12, 20][o.level];
    const [a, b, c, d] = [1, 2, 3, 4].map(() => int(random, 2, top));
    const forms = [
      { text: `${a} + ${b} × ${c}`, answer: a + b * c }, { text: `${b} × ${c} − ${Math.min(a, b * c)}`, answer: b * c - Math.min(a, b * c) }, { text: `${a * b} ÷ ${b} + ${c}`, answer: a + c },
      ...(o.level > 1 ? [{ text: `(${a} + ${b}) × ${c}`, answer: (a + b) * c }, { text: `${a + b * c} − ${b} × ${c}`, answer: a }] : []),
      ...(o.level > 2 ? [{ text: `(${a * c} − ${c}) ÷ ${c} + ${d}`, answer: a - 1 + d }, { text: `${a} × ${b} + ${c} × ${d}`, answer: a * b + c * d }] : []),
      ...(o.level > 3 ? [{ text: `(${a} + ${b}) × (${c + d} − ${d})`, answer: (a + b) * c }, { text: `${a}² − ${b * c} ÷ ${c}`, answer: a * a - b }].filter((one) => one.answer >= 0) : []),
    ];
    return pick(random, forms);
  },
  decimal(random, o) {
    const places = o.places;
    const unit = 10 ** places;
    const high = [0, 5, 10, 50, 100, 1000][o.level] * unit;
    const op = o.level > 3 ? pick(random, ["add", "sub", "mul"]) : pick(random, ["add", "sub"]);
    const some = (limit) => { let n = int(random, 1, limit); if (n % unit === 0) n += 1; return n; };
    if (op === "mul") { const a = some(Math.min(high, 100 * unit)); const b = int(random, 2, 9); return { op, a, b, answer: a * b, places, whole: true }; }
    const x = some(high);
    const y = some(high);
    if (op === "add") return { op, a: x, b: y, answer: x + y, places };
    return o.negative && random() < 0.6 ? { op, a: y, b: x + y, answer: -x, places } : { op, a: x + y, b: y, answer: x, places };
  },
  fraction(random, o) {
    const part = (d) => [int(random, 1, d - 1), d];
    const same = o.level === 1;
    const op = o.level === 4 ? "mul" : o.level === 5 ? "div" : pick(random, ["add", "sub"]);
    const d = int(random, 3, o.level > 2 ? 9 : 10);
    let e = same ? d : o.level === 2 ? d * int(random, 2, 3) : int(random, 2, 9);
    if (!same && e === d) e += 1;
    let fa = part(d);
    let fb = part(e);
    if (op === "sub" && !o.negative && fa[0] * fb[1] < fb[0] * fa[1]) [fa, fb] = [fb, fa];
    const [[n, p], [m, q]] = [fa, fb];
    const fraction = op === "add" ? simple(n * q + m * p, p * q) : op === "sub" ? simple(n * q - m * p, p * q) : op === "mul" ? simple(n * m, p * q) : simple(n * q, p * m);
    return { op, fa, fb, fraction };
  },
};

export function makeSums(options, seed, count) {
  const random = rng(seed);
  const o = { level: 2, carry: "any", rest: "no", negative: false, places: 1, missing: false, ...options };
  const seen = new Set();
  const out = [];
  for (let tries = 0; out.length < count; tries += 1) {
    const sum = makers[o.topic](random, o);
    const key = JSON.stringify(sum);
    // Easy levels have few different sums: after enough tries one may come twice.
    if (seen.has(key) && tries < count * 30) continue;
    seen.add(key);
    // "▢ + 4 = 9"; not where the hidden number would not be certain (… × 0, a remainder).
    if (o.missing && !sum.text && !sum.fraction && !sum.rest && !(sum.op === "mul" && sum.answer === 0)) sum.hide = pick(random, ["a", "b"]);
    out.push(sum);
  }
  return out;
}

// "12,5" for 125 tenths.
export function written(n, places = 0, comma = ".") {
  const sign = n < 0 ? "−" : "";
  const text = String(Math.abs(n)).padStart(places + 1, "0");
  return places ? `${sign}${text.slice(0, -places)}${comma}${text.slice(-places)}` : sign + text;
}
// The mixed number of a fraction above one: 7/4 → [1, 3, 4].
export const mixedOf = ([n, d]) => (Math.abs(n) > d && n % d !== 0 ? [Math.trunc(n / d), Math.abs(n) % d, d] : null);
