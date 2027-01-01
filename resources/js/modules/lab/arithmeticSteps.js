// Written arithmetic as it is done on paper, one step at a time.
//
//   solve(op, a, b, { long: "right" | "left", zeros }) →
//   { rows, cols, cells: [{ r, c, t, k, from, to }], lines: [{ r, c0, c1, from, k? }], strikes: [{ r, c, from }],
//     steps: [{ key, vars, digit?, look: [[r, c]] }], result, rest, minus }
//
// A cell, a line or a strike is seen once `from` steps are done (0: part of the question), and
// until `to` of them are. `digit` is what a step writes, so that the class can be asked for it.
// `long`: where the divisor stands — right of the number (Türkiye) or left of it (English).

export const LIMITS = { add: [99999, 99999], subtract: [99999, 99999], multiply: [9999, 999], divide: [99999, 99] };
export const OPS = Object.keys(LIMITS);
const digits = (n) => String(n).split("").map(Number);
const low = (n, i) => Math.floor(n / 10 ** i) % 10;
const size = (n) => String(n).length;

function page() {
  const out = { cells: [], lines: [], strikes: [], steps: [] };
  const now = () => out.steps.length;
  return {
    ...out,
    // What is written by the step being described; call step() last.
    write: (r, c, t, k = "", from = now() + 1) => { const cell = { r, c, t: String(t), k, from }; out.cells.push(cell); return cell; },
    number: (r, right, n, k = "", from = now() + 1) => digits(n).reverse().forEach((t, i) => out.cells.push({ r, c: right - i, t: String(t), k, from })),
    line: (r, c0, c1, from = now() + 1, k = "") => out.lines.push({ r, c0, c1, from, k }),
    strike: (r, c) => out.strikes.push({ r, c, from: now() + 1 }),
    step: (key, vars = {}, more = {}) => out.steps.push({ key, vars, look: [], ...more }),
    now,
  };
}

function add(a, b) {
  const p = page();
  const wide = Math.max(size(a), size(b));
  const right = wide;
  p.number(1, right, a, "", 0);
  p.number(2, right, b, "", 0);
  p.write(2, 0, "+", "sign", 0);
  p.line(3, 0, right, 0);
  let carry = 0;
  for (let i = 0; i < wide; i += 1) {
    const parts = [...(i < size(a) ? [low(a, i)] : []), ...(i < size(b) ? [low(b, i)] : []), ...(carry ? [carry] : [])];
    const total = parts.reduce((x, y) => x + y, 0);
    const c = right - i;
    const last = i === wide - 1;
    const next = Math.floor(total / 10);
    const vars = { place: i, sum: parts.join(" + "), total, digit: total % 10, carry: next };
    p.write(3, c, total % 10, "result");
    if (next && !last) p.write(0, c - 1, next, "carry");
    if (next && last) p.write(3, c - 1, next, "result");
    p.step(parts.length === 1 ? "down" : next ? (last ? "addLast" : "addCarry") : "add", vars, { digit: total % 10, look: [[0, c], [1, c], [2, c]] });
    carry = next;
  }
  return { ...p, rows: 4, cols: right + 1, result: a + b };
}

// The larger number stands on top; `minus` says that the answer is below zero.
function subtract(x, y) {
  const p = page();
  const [a, b] = x >= y ? [x, y] : [y, x];
  const wide = size(a);
  const right = wide;
  p.number(2, right, a, "", 0);
  p.number(3, right, b, "", 0);
  p.write(3, 0, "−", "sign", 0);
  p.line(4, 0, right, 0);
  const top = digits(a).reverse();
  const changed = top.map(() => 0);
  // A digit is changed at most twice: made one less, then ten more.
  const change = (i, value) => {
    p.strike(2 - changed[i], right - i);
    changed[i] += 1;
    top[i] = value;
    p.write(2 - changed[i], right - i, value, "carry");
  };
  const answer = a - b;
  for (let i = 0; i < wide; i += 1) {
    const take = i < size(b) ? low(b, i) : 0;
    const c = right - i;
    if (top[i] < take) {
      let from = i + 1;
      while (top[from] === 0) from += 1;
      const vars = { place: i, top: top[i], take, from, was: top[from], left: top[from] - 1, now: top[i] + 10 };
      change(from, top[from] - 1);
      for (let z = from - 1; z > i; z -= 1) change(z, 9);
      change(i, top[i] + 10);
      p.step(from === i + 1 ? "borrow" : "borrowZero", vars, { look: [[2, c], [3, c], [2, right - from]] });
    }
    const digit = top[i] - take;
    // Nobody writes noughts in front of an answer.
    const lead = i >= size(answer);
    if (!lead) p.write(4, c, digit, "result");
    p.step(lead ? "lead" : i < size(b) ? "take" : "down", { place: i, top: top[i], take, digit }, { ...(lead ? {} : { digit }), look: [[2, c], [3, c], [2 - changed[i], c]] });
  }
  return { ...p, rows: 5, cols: right + 1, result: x - y, minus: x < y };
}

function multiply(a, b, { zeros = false }) {
  const p = page();
  const many = size(b);
  const right = Math.max(size(a * b), size(a), many);
  const first = many > 1 ? 4 : 3;
  const sumRow = first + many;
  p.number(1, right, a, "", 0);
  p.number(2, right, b, "", 0);
  p.write(2, right - Math.max(size(a), many), "×", "sign", 0);
  p.line(3, right - Math.max(size(a), many), right, 0);
  for (let j = 0; j < many; j += 1) {
    const by = low(b, j);
    const r = first + j;
    if (zeros) for (let z = 0; z < j; z += 1) p.write(r, right - z, 0, "soft");
    if (by === 0 && many > 1) {
      for (let i = 0; i < size(a); i += 1) p.write(r, right - i - j, 0, "part");
      p.step("timesZero", { place: j }, { look: [[2, right - j]] });
      continue;
    }
    let carry = 0;
    const small = [];
    for (let i = 0; i < size(a); i += 1) {
      const total = low(a, i) * by + carry;
      const last = i === size(a) - 1;
      const next = Math.floor(total / 10);
      const c = right - i - j;
      const k = many > 1 ? "part" : "result";
      const look = [[1, right - i], [2, right - j], ...(carry ? [[0, right - i]] : [])];
      const vars = { place: i, a: low(a, i), b: by, had: carry, total, digit: total % 10, carry: next };
      p.write(r, c, total % 10, k);
      if (next && last) p.write(r, c - 1, next, k);
      if (next && !last) small.push(p.write(0, right - i - 1, next, "carry"));
      p.step(`times${carry ? "Plus" : ""}${next ? (last ? "Last" : "Carry") : ""}`, vars, { digit: total % 10, look });
      carry = next;
    }
    // The next row begins with no carried digits above the number.
    small.forEach((cell) => { cell.to = p.now(); });
  }
  if (many > 1) {
    const product = a * b;
    const wide = size(product);
    p.line(sumRow, right - wide + 1, right, p.now());
    let carry = 0;
    for (let i = 0; i < wide; i += 1) {
      const parts = Array.from({ length: many }, (_, j) => ({ j, part: a * low(b, j) })).filter(({ j, part }) => i >= j && i - j < size(part));
      const all = [...parts.map(({ j, part }) => low(part, i - j)), ...(carry ? [carry] : [])];
      const total = all.reduce((x, y) => x + y, 0);
      const next = Math.floor(total / 10);
      const c = right - i;
      const last = i === wide - 1;
      p.write(sumRow, c, total % 10, "result");
      if (next && !last) p.write(3, c - 1, next, "carry");
      p.step(all.length <= 1 ? "down" : next ? "addCarry" : "add", { place: i, sum: all.join(" + "), total, digit: total % 10, carry: next }, { digit: total % 10, look: [[3, c], ...parts.map(({ j }) => [first + j, c])] });
      carry = next;
    }
  }
  return { ...p, rows: first + many + (many > 1 ? 1 : 0), cols: right + 1, result: a * b };
}

function divide(a, b, { long = "right" }) {
  const p = page();
  const list = digits(a);
  const wide = list.length;
  const left = long === "left";
  const shift = left ? size(b) + 1 : 1;
  const top = left ? 1 : 0;
  const at = (i) => shift + i;
  // Where the n-th digit of the answer goes: above its own column, or below the divisor.
  let written = 0;
  const answerAt = (i) => { written += 1; return left ? [0, at(i)] : [1, shift + wide + written]; };
  list.forEach((digit, i) => p.write(top, at(i), digit, "", 0));
  if (left) {
    p.number(1, size(b) - 1, b, "", 0);
    p.line(1, size(b), at(wide - 1), 0, "roof");
  } else {
    p.number(0, shift + wide + size(b), b, "", 0);
    p.line(1, shift + wide + 1, shift + wide + Math.max(size(b), wide), 0, "corner");
  }
  let i = 0;
  let now = list[0];
  while (now < b && i < wide - 1) { i += 1; now = now * 10 + list[i]; }
  let r = top;
  p.step("start", { now, b, count: i + 1 }, { look: Array.from({ length: i + 1 }, (_, n) => [top, at(n)]) });
  for (;;) {
    const q = Math.floor(now / b);
    const [qr, qc] = answerAt(i);
    const inNow = Array.from({ length: size(now) }, (_, n) => [r, at(i) - n]);
    p.write(qr, qc, q, "result");
    p.step(q ? "fits" : "fitsNot", { now, b, q }, { digit: q, look: inNow });
    if (q) {
      const part = q * b;
      p.number(r + 1, at(i), part, "part");
      p.write(r + 1, at(i) - Math.max(size(now), size(part)), "−", "sign");
      p.step("part", { q, b, part }, { look: [[qr, qc]] });
      p.line(r + 2, at(i) - Math.max(size(now), size(part)) + 1, at(i));
      p.number(r + 2, at(i), now - part, "");
      p.step("left", { now, part, rest: now - part, b }, { look: inNow });
      r += 2;
      now -= part;
    }
    if (i === wide - 1) break;
    i += 1;
    p.write(r, at(i), list[i], r === top ? "" : "down");
    now = now * 10 + list[i];
    p.step("bring", { digit: list[i], now }, { look: [[top, at(i)]] });
  }
  // A brought-down digit never stands twice in the question's own row.
  const seen = new Set();
  const cells = p.cells.filter((cell) => {
    const key = `${cell.r}:${cell.c}`;
    if (cell.r !== top || !seen.has(key)) { seen.add(key); return true; }
    return false;
  });
  return { ...p, cells, rows: r + 1 < 2 ? 2 : r + 1, cols: left ? shift + wide : shift + wide + Math.max(size(b), wide) + 1, result: Math.floor(a / b), rest: a % b };
}

export const solve = (op, a, b, options = {}) => ({ add, subtract, multiply, divide })[op](a, b, options);

// Questions of three levels: without carrying, with it, and long ones with noughts in them.
export function question(op, level, pick) {
  for (let tries = 0; tries < 400; tries += 1) {
    const [a, b] = {
      add: [[pick(11, 88), pick(11, 88)], [pick(125, 989), pick(18, 899)], [pick(1005, 49999), pick(208, 9999)]],
      subtract: [[pick(25, 99), pick(11, 88)], [pick(200, 999), pick(18, 899)], [pick(10, 99) * 100 + pick(0, 9), pick(108, 999)]],
      multiply: [[pick(11, 44), pick(2, 4)], [pick(24, 989), pick(3, 9)], [pick(104, 989), pick(12, 99)]],
      divide: [[pick(22, 99), pick(2, 4)], [pick(112, 989), pick(3, 9)], [pick(1005, 9989), pick(11, 36)]],
    }[op][level - 1];
    const { steps } = solve(op, a, b);
    const carries = steps.some(({ key }) => /Carry|borrow/.test(key));
    if (op === "subtract" && a <= b) continue;
    if (op === "add" && carries !== level > 1) continue;
    if (op === "subtract" && carries !== level > 1) continue;
    if (op === "multiply" && level === 1 && carries) continue;
    if (op === "divide" && level === 1 && (a % b || low(a, 1) % b)) continue;
    return [a, b];
  }
  return { add: [45, 32], subtract: [68, 25], multiply: [23, 3], divide: [84, 4] }[op];
}
