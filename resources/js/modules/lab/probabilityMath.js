// Experiments of chance: what can come out, and in how many equally likely ways.
//   { kind: "coin", many: 1–4 } · { kind: "dice", many: 1–3 } · { kind: "spinner" | "bag", mix: [n, n, n, n] }

export const KINDS = ["coin", "dice", "spinner", "bag"];
const diceWays = (many) => {
  let ways = { 0: 1 };
  for (let n = 0; n < many; n += 1) {
    const next = {};
    for (const [sum, w] of Object.entries(ways)) for (let face = 1; face <= 6; face += 1) next[Number(sum) + face] = (next[Number(sum) + face] ?? 0) + w;
    ways = next;
  }
  return ways;
};
const choose = (n, k) => (k === 0 || k === n ? 1 : choose(n - 1, k - 1) + choose(n - 1, k));

// [{ id, ways }]: for coins the number of heads, for dice the sum, for colours the colour's number.
export function outcomes({ kind, many, mix }) {
  if (kind === "coin") return Array.from({ length: many + 1 }, (_, k) => ({ id: many - k, ways: choose(many, k) }));
  if (kind === "dice") return Object.entries(diceWays(many)).map(([id, ways]) => ({ id: Number(id), ways }));
  return mix.map((ways, id) => ({ id, ways })).filter(({ ways }) => ways > 0);
}
export const waysOf = (list) => list.reduce((sum, { ways }) => sum + ways, 0);

// One trial: the single coins or dice, and the outcome they make together.
export function trial({ kind, many, mix }, random = Math.random) {
  if (kind === "coin") {
    const faces = Array.from({ length: many }, () => (random() < 0.5 ? 1 : 0));
    return { faces, id: faces.reduce((a, b) => a + b, 0) };
  }
  if (kind === "dice") {
    const faces = Array.from({ length: many }, () => 1 + Math.floor(random() * 6));
    return { faces, id: faces.reduce((a, b) => a + b, 0) };
  }
  let at = Math.floor(random() * mix.reduce((a, b) => a + b, 0));
  const place = at;
  const id = mix.findIndex((n) => { at -= n; return at < 0; });
  return { faces: [place], id };
}
