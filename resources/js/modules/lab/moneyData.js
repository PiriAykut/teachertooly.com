// Amounts are in the smallest unit (kuruş, cent, penny) so that they always add up.
export const CURRENCIES = {
  TRY: { coins: [5, 10, 25, 50, 100, 500], notes: [500, 1000, 2000, 5000, 10000, 20000], small: "kr", sign: "₺" },
  EUR: { coins: [1, 2, 5, 10, 20, 50, 100, 200], notes: [500, 1000, 2000, 5000, 10000, 20000], small: "c", sign: "€" },
  USD: { coins: [1, 5, 10, 25, 50, 100], notes: [100, 500, 1000, 2000, 5000, 10000], small: "¢", sign: "$" },
  GBP: { coins: [1, 2, 5, 10, 20, 50, 100, 200], notes: [500, 1000, 2000, 5000], small: "p", sign: "£" },
};
// A piece is "c500" (coin) or "n500" (note): five liras are both.
export const pieceValue = (id) => Number(id.slice(1));
export const piecesOf = (cur) => [...CURRENCIES[cur].notes.map((v) => `n${v}`).reverse(), ...CURRENCIES[cur].coins.map((v) => `c${v}`).reverse()];
export const isPiece = (cur, id) => typeof id === "string" && piecesOf(cur).includes(id);

// The fewest coins and notes for an amount (every set here allows taking the largest first).
export function fewest(cur, amount) {
  const out = [];
  let left = amount;
  for (const id of piecesOf(cur)) {
    const v = pieceValue(id);
    while (left >= v && out.length < 60) { out.push(id); left -= v; }
  }
  return left ? null : out;
}
// Counting up from the price to what was paid, by round numbers: [[what is added, where that gets], …]
export function countUp(price, paid) {
  const out = [];
  let at = price;
  for (const round of [10, 100, 500, 1000, 5000, 10000, 20000, 100000]) {
    const next = Math.min(paid, Math.ceil(at / round) * round);
    if (next > at) { out.push([next - at, next]); at = next; }
  }
  if (at < paid) out.push([paid - at, paid]);
  return out;
}
