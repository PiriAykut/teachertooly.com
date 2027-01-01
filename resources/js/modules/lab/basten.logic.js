// Blocks of ones, tens, hundreds and thousands: counts[p] is how many of 10^p there are.
export const MOST = 19;
export const toDigits = (n) => [0, 1, 2, 3].map((p) => Math.floor(n / 10 ** p) % 10);
export const inNumber = (counts) => counts.reduce((sum, n, p) => sum + n * 10 ** p, 0);
export const joined = (parts) => parts[0].map((n, p) => n + parts[1][p]);
const change = (counts, ...to) => counts.map((n, p) => to.reduce((sum, [at, by]) => (at === p ? sum + by : sum), n));
const sound = (counts) => (counts.every((n) => n >= 0 && n <= MOST) ? counts : null);
export const add = (counts, p, by) => sound(change(counts, [p, by]));
export const groupOne = (counts, p) => sound(change(counts, [p, -10], [p + 1, 1]));
export const splitOne = (counts, p) => sound(change(counts, [p, -1], [p - 1, 10]));

// What comes next: in adding, join and then group from the right; in taking away, from the right,
// breaking a block only where there are too few. Without a task: only what can be grouped.
export function next({ mode, counts, parts, left, places }) {
  if (parts) return { act: "join" };
  if (mode === "subtract") {
    for (let p = 0; p < places; p += 1) {
      if (!left[p]) continue;
      if (counts[p] >= left[p]) return { act: "take", p };
      // The nearest column on the left that has something to break.
      let from = p + 1;
      while (from < places && !counts[from]) from += 1;
      return from < places ? { act: "split", p: from, need: p } : null;
    }
    return null;
  }
  for (let p = 0; p < places - 1; p += 1) if (counts[p] >= 10 && counts[p + 1] < MOST) return { act: "group", p };
  return null;
}
