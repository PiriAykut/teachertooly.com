// Propositions: read, evaluated and written again. Nothing typed is ever run as code.
//   { v: "p" } · { c: 0 | 1 } · { op: "not", a } · { op: "and" | "or" | "xor" | "if" | "iff", a, b }
export const SIGNS = { and: "∧", or: "∨", xor: "⊻", if: "⇒", iff: "⇔" };
export const LETTERS = ["p", "q", "r"];
export const MOST = 48; // characters
// From loosest to tightest. "and" goes before "or" when brackets are left out.
const LEVELS = [["iff"], ["if"], ["or", "xor"], ["and"]];
const WORDS = { ve: "∧", and: "∧", veya: "∨", or: "∨", ise: "⇒", xor: "⊻", iff: "⇔", not: "¬", değil: "'" };

function tokens(text) {
  const plain = text.toLowerCase().replace(/<=>|<->|↔|≡/g, "⇔").replace(/=>|->|→/g, "⇒").replace(/[&^]/g, "∧").replace(/\|/g, "∨").replace(/⊕/g, "⊻").replace(/[~!]/g, "¬").replace(/[’′`]/g, "'")
    .replace(/[a-zçğıöşü]+/g, (word) => WORDS[word] ?? (word === "v" ? "∨" : word));
  const out = [];
  for (const sign of plain) {
    if (/\s/.test(sign)) continue;
    if (!/[pqr01()'¬∧∨⊻⇒⇔]/.test(sign)) return null;
    out.push(sign);
  }
  return out;
}
export function parse(text) {
  if (typeof text !== "string" || text.length > MOST) return null;
  const list = tokens(text);
  if (!list?.length) return null;
  let at = 0;
  const fail = () => { throw new SyntaxError("proposition"); };
  const level = (n) => {
    if (n === LEVELS.length) return single();
    let left = level(n + 1);
    for (;;) {
      const op = LEVELS[n].find((one) => SIGNS[one] === list[at]);
      if (!op) return left;
      at += 1;
      // p ⇒ q ⇒ r is p ⇒ (q ⇒ r).
      if (op === "if") return { op, a: left, b: level(n) };
      left = { op, a: left, b: level(n + 1) };
    }
  };
  const single = () => {
    const sign = list[at];
    at += 1;
    let node;
    if (sign === "¬") return { op: "not", a: single() };
    if (LETTERS.includes(sign)) node = { v: sign };
    else if (sign === "0" || sign === "1") node = { c: Number(sign) };
    else if (sign === "(") { node = level(0); if (list[at] !== ")") fail(); at += 1; } else fail();
    while (list[at] === "'") { node = { op: "not", a: node }; at += 1; }
    return node;
  };
  try {
    const node = level(0);
    return at === list.length ? node : null;
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}
// As it is written in class: brackets around every pair, p′ for "not p".
export function write(node, inside = false) {
  if (node.v) return node.v;
  if (!node.op) return String(node.c);
  if (node.op === "not") return `${write(node.a, true)}′`;
  const text = `${write(node.a, true)} ${SIGNS[node.op]} ${write(node.b, true)}`;
  return inside ? `(${text})` : text;
}
const RULES = { and: (a, b) => a & b, or: (a, b) => a | b, xor: (a, b) => a ^ b, if: (a, b) => (a && !b ? 0 : 1), iff: (a, b) => (a === b ? 1 : 0) };
export function valueOf(node, row) {
  if (node.v) return row[node.v];
  if (!node.op) return node.c;
  const a = valueOf(node.a, row);
  return node.op === "not" ? 1 - a : RULES[node.op](a, valueOf(node.b, row));
}
export const lettersOf = (...nodes) => {
  const found = new Set();
  const look = (node) => { if (!node) return; if (node.v) found.add(node.v); look(node.a); look(node.b); };
  nodes.forEach(look);
  return LETTERS.filter((id) => found.has(id));
};
// 1 1, 1 0, 0 1, 0 0: the order of the schoolbook.
export const rowsOf = (letters) => Array.from({ length: 2 ** letters.length }, (_, n) => Object.fromEntries(letters.map((id, i) => [id, 1 - ((n >> (letters.length - 1 - i)) & 1)])));
// Every part that is not just a letter, each once, small ones first; the whole is last.
export function partsOf(node) {
  const out = [];
  const look = (one) => { if (!one?.op) return; look(one.a); look(one.b); const text = write(one); if (!out.some((other) => other.text === text)) out.push({ node: one, text }); };
  look(node);
  return out;
}
export const column = (node, letters) => rowsOf(letters).map((row) => valueOf(node, row));
export function verdict(node) {
  const values = column(node, lettersOf(node));
  return values.every(Boolean) ? "tautology" : values.some(Boolean) ? "neither" : "contradiction";
}
export const same = (f, g) => { const letters = lettersOf(f, g); const [a, b] = [column(f, letters), column(g, letters)]; return a.every((v, n) => v === b[n]); };
export const deep = (node) => (node.op ? 1 + Math.max(deep(node.a), node.b ? deep(node.b) : 0) : 0);

// Places for a tree: leaves side by side, each sign above the middle of what it joins.
export function treeOf(node) {
  const list = [];
  let next = 0;
  const put = (one, level) => {
    const kids = [one.a, one.b].filter(Boolean).map((kid) => put(kid, level + 1));
    const x = kids.length ? kids.reduce((all, kid) => all + kid.x, 0) / kids.length : next;
    if (!kids.length) next += 1;
    const spot = { node: one, x, level, kids };
    list.push(spot);
    return spot;
  };
  put(node, 0);
  return { list, wide: next, levels: Math.max(...list.map((one) => one.level)) + 1 };
}

// Said in words. `atoms`: { p: [within a sentence, denied within, at the end, denied at the end] }.
const JOIN = {
  tr: { and: (a, b) => `${a} ve ${b}`, or: (a, b) => `${a} veya ${b}`, xor: (a, b) => `ya ${a} ya da ${b}`, if: (a, b) => `${a} ise ${b}`, iff: (a, b) => `${a} ancak ve ancak ${b}`, not: (a) => `“${a}” doğru değildir` },
  en: { and: (a, b) => `${a} and ${b}`, or: (a, b) => `${a} or ${b}`, xor: (a, b) => `either ${a} or ${b}, but not both`, if: (a, b) => `if ${a}, then ${b}`, iff: (a, b) => `${a} if and only if ${b}`, not: (a) => `it is not true that “${a}”` },
};
export function say(node, atoms, lang, end = true) {
  const join = JOIN[lang === "tr" ? "tr" : "en"];
  const shift = end ? 2 : 0;
  if (node.v) return atoms[node.v][shift];
  if (!node.op) return lang === "tr" ? (node.c ? "doğru" : "yanlış") : node.c ? "true" : "false";
  if (node.op === "not") return node.a.v ? atoms[node.a.v][shift + 1] : join.not(say(node.a, atoms, lang));
  const part = (one, last) => { const text = say(one, atoms, lang, last); return one.op && one.op !== "not" ? `(${text})` : text; };
  return join[node.op](part(node.a, false), part(node.b, end));
}
