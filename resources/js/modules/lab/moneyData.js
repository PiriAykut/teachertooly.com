import { CURRENCIES } from "../../utils/currencies.js";

export { CURRENCIES };
// A piece is "c500" (coin) or "n500" (note): five liras are both. Amounts are in the smallest unit.
export const pieceValue = (id) => Number(id.slice(1));
const largest = (cur) => Math.max(...CURRENCIES[cur].notes, ...CURRENCIES[cur].coins);
export const piecesOf = (cur) => [...CURRENCIES[cur].notes.map((v) => `n${v}`).reverse(), ...CURRENCIES[cur].coins.map((v) => `c${v}`).reverse()];
export const isPiece = (cur, id) => typeof id === "string" && piecesOf(cur).includes(id);

// The size of the amounts a class works with: 1 lira or dollar, but 100 yen and 1000 rupiah.
export const scaleOf = (cur) => {
  const { digits, one } = CURRENCIES[cur];
  return digits ? one : 10 ** Math.max(0, Math.floor(Math.log10(largest(cur) / 20)));
};
const smallest = (cur) => Math.min(...CURRENCIES[cur].coins, ...CURRENCIES[cur].notes);
// The smallest step of an amount at a level. Levels that could not be paid, or are the same as another, are left out.
export const grainOf = (cur, level) => ({ whole: Math.ceil(scaleOf(cur) / smallest(cur)) * smallest(cur), half: scaleOf(cur) / 2, all: smallest(cur) })[level];
export const levelsOf = (cur) => ["whole", "half", "all"].filter((level) => level === "whole" || (grainOf(cur, level) % smallest(cur) === 0 && grainOf(cur, level) < grainOf(cur, level === "half" ? "whole" : "half")));
export const limitOf = (cur) => scaleOf(cur) * 500;
// The dearest thing asked about: never a heap of the largest note.
export const topOf = (cur) => Math.min(120 * scaleOf(cur), 4 * largest(cur));

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
let known = { key: null, list: null };
// The fewest coins and notes for an amount; null when it cannot be paid, or only with a heap.
// Worked out for every smaller amount too: taking the largest first is not always the best (40 from
// 25, 20, 10 and 5).
export function fewest(cur, amount, most = 60) {
  const key = `${cur} ${amount}`;
  if (known.key === key) return known.list;
  const pieces = piecesOf(cur);
  const unit = pieces.map(pieceValue).reduce(gcd);
  const goal = amount / unit;
  let list = null;
  if (Number.isInteger(goal) && goal >= 0) {
    const count = new Int32Array(goal + 1).fill(1e9);
    const last = new Int16Array(goal + 1).fill(-1);
    count[0] = 0;
    const steps = pieces.map((id) => pieceValue(id) / unit);
    for (let n = 1; n <= goal; n += 1) for (let p = 0; p < steps.length; p += 1) if (steps[p] <= n && count[n - steps[p]] + 1 < count[n]) { count[n] = count[n - steps[p]] + 1; last[n] = p; }
    if (count[goal] <= most) {
      list = [];
      for (let n = goal; n > 0; n -= steps[last[n]]) list.push(pieces[last[n]]);
      list.sort((a, b) => pieces.indexOf(a) - pieces.indexOf(b));
    }
  }
  known = { key, list };
  return list;
}
// Counting up from the price to what was paid, by round numbers: [[what is added, where that gets], …]
export function countUp(price, paid, scale = 100) {
  const out = [];
  let at = price;
  for (const round of [0.1, 1, 5, 10, 50, 100, 200, 1000].map((n) => n * scale).filter(Number.isInteger)) {
    const next = Math.min(paid, Math.ceil(at / round) * round);
    if (next > at) { out.push([next - at, next]); at = next; }
  }
  if (at < paid) out.push([paid - at, paid]);
  return out;
}
