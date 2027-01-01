// A circuit on a grid: every part lies between two neighbouring points. Solved by nodal
// analysis. Wires, closed switches and ammeters have (nearly) no resistance, a voltmeter lets
// nothing through.

export const COLS = 8;
export const ROWS = 4;
export const TYPES = ["wire", "cell", "bulb", "switch", "resistor", "ammeter", "voltmeter"];
const WIRE = 5e-4; // ohms: small enough not to be seen in any reading
export const TINY = 2e-4; // amperes: less is no current

export const keyOf = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`;
export const pointOf = (node) => ({ x: 50 + (node % COLS) * 100, y: 50 + Math.floor(node / COLS) * 100 });
export const neighbours = (a, b) => {
  const [low, high] = [Math.min(a, b), Math.max(a, b)];
  return Number.isInteger(a) && Number.isInteger(b) && low >= 0 && high < COLS * ROWS && (high - low === COLS || (high - low === 1 && high % COLS !== 0));
};
export const EDGES = Array.from({ length: COLS * ROWS }, (_, n) => [[n, n + 1], [n, n + COLS]]).flat().filter(([a, b]) => neighbours(a, b));

const limits = { cell: [1.5, 9], bulb: [5, 100], resistor: [5, 100] };
export const fitValue = (type, value) => {
  if (!limits[type]) return 0;
  const [min, max] = limits[type];
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
};
export const makePart = (type, a, b, value = { cell: 3, bulb: 10, resistor: 10 }[type] ?? 0) => ({ type, a, b, value: fitValue(type, value), closed: true });
export const goodPart = (part) => TYPES.includes(part.type) && neighbours(part.a, part.b) && typeof part.closed === "boolean" && part.value === fitValue(part.type, part.value);

const conducts = (part) => part.type !== "voltmeter" && !(part.type === "switch" && !part.closed);
const isLoad = (part) => part.type === "bulb" || part.type === "resistor";
const ohms = (part) => (isLoad(part) ? part.value : WIRE);

const groups = () => {
  const parent = new Map();
  const find = (n) => {
    if (!parent.has(n)) parent.set(n, n);
    while (parent.get(n) !== n) n = parent.get(n);
    return n;
  };
  return { find, join: (a, b) => parent.set(find(a), find(b)) };
};

// A loop of nothing but cells and bare wire whose voltages do not cancel out.
export function shorted(parts) {
  const bare = parts.filter((part) => conducts(part) && !isLoad(part));
  const level = new Map();
  for (const start of bare) {
    if (level.has(start.a)) continue;
    level.set(start.a, 0);
    const queue = [start.a];
    while (queue.length) {
      const node = queue.pop();
      for (const part of bare) {
        if (part.a !== node && part.b !== node) continue;
        const rise = part.type === "cell" ? part.value : 0;
        const other = part.a === node ? part.b : part.a;
        const there = level.get(node) + (part.a === node ? rise : -rise);
        if (!level.has(other)) {
          level.set(other, there);
          queue.push(other);
        } else if (Math.abs(level.get(other) - there) > 1e-6) return true;
      }
    }
  }
  return false;
}

export function gauss(rows, right) {
  const size = right.length;
  const m = rows.map((row, n) => [...row, right[n]]);
  for (let col = 0; col < size; col += 1) {
    let best = col;
    for (let row = col + 1; row < size; row += 1) if (Math.abs(m[row][col]) > Math.abs(m[best][col])) best = row;
    [m[col], m[best]] = [m[best], m[col]];
    for (let row = col + 1; row < size; row += 1) {
      const times = m[row][col] / m[col][col];
      if (times) for (let at = col; at <= size; at += 1) m[row][at] -= times * m[col][at];
    }
  }
  const out = Array(size).fill(0);
  for (let row = size - 1; row >= 0; row -= 1) {
    let value = m[row][size];
    for (let at = row + 1; at < size; at += 1) value -= m[row][at] * out[at];
    out[row] = value / m[row][row];
  }
  return out;
}

// For each part (by key): `i` the current from a to b, `v` how far a lies above b, `p` the power
// it uses up. A cell lifts from a (−) to b (+).
export function solve(parts) {
  const live = parts.filter(conducts);
  const { find, join } = groups();
  for (const part of parts) { find(part.a); find(part.b); }
  for (const part of live) join(part.a, part.b);
  const nodes = [...new Set(live.flatMap((part) => [part.a, part.b]))];
  // One point of every separate piece is its zero.
  const unknown = nodes.filter((node) => find(node) !== node);
  const at = new Map(unknown.map((node, n) => [node, n]));
  const rows = unknown.map(() => Array(unknown.length).fill(0));
  const right = unknown.map(() => 0);
  for (const part of live) {
    const g = 1 / ohms(part);
    const push = part.type === "cell" ? part.value * g : 0;
    const [a, b] = [at.get(part.a), at.get(part.b)];
    if (a !== undefined) { rows[a][a] += g; right[a] -= push; }
    if (b !== undefined) { rows[b][b] += g; right[b] += push; }
    if (a !== undefined && b !== undefined) { rows[a][b] -= g; rows[b][a] -= g; }
  }
  const volts = unknown.length ? gauss(rows, right) : [];
  const level = (node) => (at.has(node) ? volts[at.get(node)] : 0);
  const out = {};
  for (const part of parts) {
    const joined = find(part.a) === find(part.b);
    const v = joined ? level(part.a) - level(part.b) : 0;
    let i = conducts(part) ? (v + (part.type === "cell" ? part.value : 0)) / ohms(part) : 0;
    if (Math.abs(i) < TINY) i = 0;
    out[keyOf(part.a, part.b)] = { i, v: Math.abs(v) < 1e-5 ? 0 : v, p: isLoad(part) ? i * i * part.value : 0 };
  }
  const cells = parts.filter((part) => part.type === "cell");
  const moving = Object.values(out).some(({ i }) => i !== 0);
  const state = !cells.length ? "none" : shorted(parts) ? "short" : moving ? "flow" : "open";
  // With one current through every cell, the whole circuit counts as one resistor.
  let total = null;
  if (state === "flow") {
    const power = Object.values(out).reduce((sum, { p }) => sum + p, 0);
    const currents = cells.map((part) => Math.abs(out[keyOf(part.a, part.b)].i));
    const current = Math.max(...currents);
    if (current && currents.every((one) => Math.abs(one - current) < current * 0.01)) total = { current, resistance: power / current ** 2, voltage: power / current };
  }
  return { state, parts: out, total };
}

// --- Examples -------------------------------------------------------------
const node = (row, col) => row * COLS + col;
// A line of wire from point to point; `put` lays parts on it: { "row,col,row,col": type }.
function build(lines, put) {
  const parts = new Map();
  for (const [r1, c1, r2, c2] of lines) {
    const steps = Math.abs(r2 - r1) + Math.abs(c2 - c1);
    const [dr, dc] = [Math.sign(r2 - r1), Math.sign(c2 - c1)];
    for (let n = 0; n < steps; n += 1) {
      const [a, b] = [node(r1 + dr * n, c1 + dc * n), node(r1 + dr * (n + 1), c1 + dc * (n + 1))];
      parts.set(keyOf(a, b), makePart("wire", Math.min(a, b), Math.max(a, b)));
    }
  }
  for (const [r1, c1, r2, c2, type, value, closed = true] of put) parts.set(keyOf(node(r1, c1), node(r2, c2)), { ...makePart(type, node(r1, c1), node(r2, c2), value), closed });
  return [...parts.values()];
}
const ring = [[0, 1, 0, 6], [3, 1, 3, 6], [0, 1, 3, 1], [0, 6, 3, 6]];
export const examples = {
  simple: () => build(ring, [[3, 3, 3, 4, "cell", 3], [0, 3, 0, 4, "bulb"], [1, 1, 2, 1, "switch"]]),
  series: () => build(ring, [[3, 3, 3, 4, "cell", 3], [0, 2, 0, 3, "bulb"], [0, 4, 0, 5, "bulb"], [1, 1, 2, 1, "switch"], [1, 6, 2, 6, "ammeter"]]),
  parallel: () => build([...ring, [1, 1, 1, 6]], [[3, 3, 3, 4, "cell", 3], [0, 4, 0, 5, "bulb"], [1, 4, 1, 5, "bulb"], [0, 2, 0, 3, "switch"], [1, 2, 1, 3, "switch"], [2, 6, 3, 6, "ammeter"]]),
  mixed: () => build([...ring, [1, 3, 1, 6], [0, 3, 1, 3]], [[3, 3, 3, 4, "cell", 4.5], [1, 1, 2, 1, "bulb"], [0, 4, 0, 5, "bulb"], [1, 4, 1, 5, "bulb"], [3, 1, 3, 2, "switch"]]),
  meters: () => build([[1, 1, 1, 6], [3, 1, 3, 6], [1, 1, 3, 1], [1, 6, 3, 6], [0, 3, 1, 3], [0, 4, 1, 4]], [[3, 3, 3, 4, "cell", 4.5], [1, 3, 1, 4, "resistor", 15], [0, 3, 0, 4, "voltmeter"], [2, 6, 3, 6, "ammeter"], [2, 1, 3, 1, "switch"]]),
  short: () => build([...ring, [1, 1, 1, 6]], [[3, 3, 3, 4, "cell", 3], [0, 3, 0, 4, "bulb"], [1, 3, 1, 4, "switch"]]),
};
