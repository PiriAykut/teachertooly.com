// Circuits of logic gates. A source is "A", "B", "C" or a gate's number; an open end counts as 0.
export const NAMES = ["A", "B", "C"];
export const MOST = 12;
export const gates = {
  and: { ends: 2, of: (a, b) => a && b }, or: { ends: 2, of: (a, b) => a || b }, not: { ends: 1, of: (a) => !a },
  nand: { ends: 2, of: (a, b) => !(a && b) }, nor: { ends: 2, of: (a, b) => !(a || b) }, xor: { ends: 2, of: (a, b) => a !== b },
};
export const isSource = (s, one) => NAMES.slice(0, s.count).includes(one) || s.gates.some((gate) => gate.id === one);
// Is `from` somewhere behind `id`? Then a wire from id back to it would make a ring.
export function feeds(s, from, id) {
  if (from === id) return true;
  const gate = s.gates.find((one) => one.id === id);
  return Boolean(gate) && gate.in.some((one) => one !== null && feeds(s, from, one));
}
export function valueOf(s, source, on, known = new Map()) {
  if (source === null) return false;
  if (typeof source === "string") return Boolean(on[NAMES.indexOf(source)]);
  if (known.has(source)) return known.get(source);
  const gate = s.gates.find((one) => one.id === source);
  const value = gate ? gates[gate.type].of(...gate.in.map((one) => valueOf(s, one, on, known))) : false;
  known.set(source, value);
  return value;
}
// Every row: the inputs and what the lamps show.
export const tableOf = (s) => Array.from({ length: 2 ** s.count }, (_, row) => {
  const on = NAMES.slice(0, s.count).map((_, n) => Boolean((row >> (s.count - 1 - n)) & 1));
  return { on, out: s.lamps.map((one) => valueOf(s, one, on)) };
});
// The circuit as a formula: A · B, A + B, A′, A ⊕ B.
export function formula(s, source, inner = false) {
  if (source === null) return "0";
  if (typeof source === "string") return source;
  const { type, in: ends } = s.gates.find((one) => one.id === source);
  const text = ends.map((one) => formula(s, one, true));
  const wrap = (all) => (inner ? `(${all})` : all);
  switch (type) {
    case "and": return wrap(text.join(" · "));
    case "or": return wrap(text.join(" + "));
    case "xor": return wrap(text.join(" ⊕ "));
    case "nand": return `(${text.join(" · ")})′`;
    case "nor": return `(${text.join(" + ")})′`;
    default: return `${text[0]}′`;
  }
}
const gate = (id, type, x, y, ...ends) => ({ id, type, x, y, in: ends });
const make = (count, lamps, ...list) => ({ count, lamps, gates: list });
export const examples = {
  and: make(2, [1], gate(1, "and", 260, 186, "A", "B")), or: make(2, [1], gate(1, "or", 260, 186, "A", "B")), not: make(1, [1], gate(1, "not", 260, 186, "A")),
  nand: make(2, [2], gate(1, "and", 210, 186, "A", "B"), gate(2, "not", 340, 186, 1)),
  xor: make(2, [5], gate(1, "not", 170, 70, "B"), gate(2, "not", 170, 302, "A"), gate(3, "and", 275, 104, "A", 1), gate(4, "and", 275, 268, 2, "B"), gate(5, "or", 375, 186, 3, 4)),
  adder: make(2, [1, 2], gate(1, "xor", 270, 110, "A", "B"), gate(2, "and", 270, 262, "A", "B")),
  alarm: make(3, [2], gate(1, "or", 210, 120, "A", "B"), gate(2, "and", 340, 200, 1, "C")),
  majority: make(3, [5], gate(1, "and", 190, 70, "A", "B"), gate(2, "and", 190, 186, "A", "C"), gate(3, "and", 190, 302, "B", "C"), gate(4, "or", 290, 120, 1, 2), gate(5, "or", 380, 200, 4, 3)),
};
// Something to build: what the lamp has to show in every row, and which gates may be used.
export const tasks = {
  notnand: { count: 1, want: "10", use: ["nand"] },
  nor: { count: 2, want: "1000", use: ["and", "or", "not"] }, xor: { count: 2, want: "0110", use: ["and", "or", "not"] }, equal: { count: 2, want: "1001", use: ["and", "or", "not", "xor"] },
  andnand: { count: 2, want: "0001", use: ["nand"] }, ornand: { count: 2, want: "0111", use: ["nand"] }, vote: { count: 3, want: "00010111", use: ["and", "or", "not"] },
};
export const solved = (s) => tableOf(s).every(({ out }, n) => out[0] === (tasks[s.task].want[n] === "1"));
export function sound(s) {
  return [1, 2, 3].includes(s.count) && Array.isArray(s.on) && s.on.length === 3 && s.on.every((one) => typeof one === "boolean") && Array.isArray(s.gates) && s.gates.length <= MOST
    && new Set(s.gates.map((one) => one.id)).size === s.gates.length
    && s.gates.every((one) => Number.isInteger(one.id) && one.id > 0 && one.id < 1e9 && Object.hasOwn(gates, one.type) && Number.isFinite(one.x) && Number.isFinite(one.y) && one.x >= 0 && one.x <= 600 && one.y >= 0 && one.y <= 400 && Array.isArray(one.in) && one.in.length === gates[one.type].ends && one.in.every((end) => end === null || isSource(s, end)))
    && Array.isArray(s.lamps) && s.lamps.length >= 1 && s.lamps.length <= 2 && s.lamps.every((one) => one === null || isSource(s, one)) && acyclic(s);
}
// No gate may be found among what feeds it (looked up with care: what was saved may be damaged).
function acyclic(s) {
  const state = new Map();
  const visit = (id) => {
    if (typeof id !== "number" || state.get(id) === 2) return true;
    if (state.get(id) === 1) return false;
    state.set(id, 1);
    const good = s.gates.find((one) => one.id === id).in.every((one) => visit(one));
    state.set(id, 2);
    return good;
  };
  return s.gates.every((one) => visit(one.id));
}
