import { rng, shuffle } from "./seeded";

// How cards lie on paper. Plain functions.
export const LAYOUTS = { 2: [1, 2], 4: [2, 2], 6: [2, 3], 8: [2, 4], 9: [3, 3], 12: [3, 4], 16: [4, 4], 20: [4, 5] };
export const gridOf = (each, landscape) => (landscape ? [...LAYOUTS[each]].reverse() : LAYOUTS[each]);

// The size letters may have so that a text fits a box: no word is cut, no line too many.
export function fitText(text, width, height, top = 90) {
  const clean = text.trim();
  if (!clean) return 12;
  const longest = Math.max(...clean.split(/\s+/).map((word) => [...word].length));
  for (let size = top; size > 9; size -= 1) {
    const letters = Math.floor(width / (size * 0.62));
    if (longest > letters) continue;
    const lines = clean.split("\n").reduce((sum, line) => {
      let left = 0;
      let count = 1;
      for (const word of line.split(/\s+/)) { const size_ = [...word].length; if (left && left + 1 + size_ > letters) { count += 1; left = size_; } else left += (left ? 1 : 0) + size_; }
      return sum + count;
    }, 0);
    if (lines * size * 1.25 <= height) return size;
  }
  return 9;
}
const chunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, n) => list.slice(n * size, n * size + size));

// The sides to print, page by page: null is an empty place.
//   word: the fronts · fold: front and back side by side · match: both sides as cards of their own, mixed
//   double: pages of fronts, each followed by its backs, mirrored so that they meet when the sheet is turned
export function pagesOf(cards, kind, each, landscape, seed) {
  const sides = (key) => cards.map((card) => ({ id: card.id, text: card[key], image: card[`${key}Image`] ?? null, side: key }));
  if (kind === "word") return chunks(sides("a"), each).map((page) => ({ page, side: "a" }));
  if (kind === "fold") return chunks(cards, each).map((page) => ({ page, side: "both" }));
  if (kind === "match") return chunks(shuffle(rng(seed), [...sides("a"), ...sides("b")]), each).map((page) => ({ page, side: "a" }));
  const [columns] = gridOf(each, landscape);
  return chunks(sides("a"), each).flatMap((page, n) => {
    const backs = chunks(sides("b"), each)[n];
    const full = [...backs, ...new Array((columns - (backs.length % columns)) % columns).fill(null)];
    return [{ page, side: "a" }, { page: chunks(full, columns).flatMap((row) => [...row].reverse()), side: "b" }];
  });
}
// "word = meaning" on each line.
export const pairsIn = (text) => text.split("\n").map((line) => {
  const [a, ...rest] = line.split(/\s*(?:=|\t|;)\s*/);
  return { a: a.trim().slice(0, 300), b: rest.join(" = ").trim().slice(0, 300) };
}).filter((pair) => pair.a || pair.b);
