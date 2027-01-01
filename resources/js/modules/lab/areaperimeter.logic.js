// Shapes of unit squares on a board of COLS × ROWS. A shape is a sorted list of cell numbers.
export const [COLS, ROWS] = [16, 9];
export const cellAt = (x, y) => y * COLS + x;
const spot = (cell) => [cell % COLS, Math.floor(cell / COLS)];
const has = (set, x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && set.has(cellAt(x, y));
export const box = (x, y, wide, high) => Array.from({ length: wide * high }, (_, n) => cellAt(x + (n % wide), y + Math.floor(n / wide)));
export const sorted = (cells) => [...new Set(cells)].sort((a, b) => a - b);

// The outline, a loop of corners for each edge that runs round; the shape lies on its right.
export function outline(cells) {
  const set = new Set(cells);
  const from = new Map();
  const put = (x1, y1, x2, y2) => { const key = `${x1},${y1}`; from.set(key, [...(from.get(key) ?? []), [x2, y2]]); };
  for (const cell of cells) {
    const [x, y] = spot(cell);
    if (!has(set, x, y - 1)) put(x, y, x + 1, y);
    if (!has(set, x + 1, y)) put(x + 1, y, x + 1, y + 1);
    if (!has(set, x, y + 1)) put(x + 1, y + 1, x, y + 1);
    if (!has(set, x - 1, y)) put(x, y + 1, x, y);
  }
  const loops = [];
  while (from.size) {
    const first = from.keys().next().value.split(",").map(Number);
    const loop = [first];
    let way = null;
    for (let at = first; ;) {
      const key = at.join(",");
      const ends = from.get(key);
      // Where two squares touch at a corner, turn right: stay with the same square.
      const right = way && ends.length > 1 ? ends.findIndex(([x, y]) => x - at[0] === -way[1] && y - at[1] === way[0]) : 0;
      const [next] = ends.splice(Math.max(0, right), 1);
      if (!ends.length) from.delete(key);
      way = [next[0] - at[0], next[1] - at[1]];
      if (next[0] === first[0] && next[1] === first[1]) break;
      loop.push(next);
      at = next;
    }
    loops.push(loop);
  }
  return loops;
}
export const perimeterOf = (cells) => outline(cells).reduce((sum, loop) => sum + loop.length, 0);
// Do all squares hang together by their sides?
export function joined(cells) {
  if (!cells.length) return false;
  const set = new Set(cells);
  const seen = new Set([cells[0]]);
  const queue = [cells[0]];
  while (queue.length) {
    const [x, y] = spot(queue.pop());
    for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (has(set, a, b) && !seen.has(cellAt(a, b))) { seen.add(cellAt(a, b)); queue.push(cellAt(a, b)); }
  }
  return seen.size === set.size;
}
// The shortest and the longest way round n squares that hang together.
export const limits = (n) => [2 * Math.ceil(2 * Math.sqrt(n)), 2 * n + 2];
const at = (x, y, rows) => sorted(rows.flatMap((row, dy) => [...row].flatMap((one, dx) => (one === "#" ? [cellAt(x + dx, y + dy)] : []))));
// Six shapes of the same area, 12.
export const samples = {
  rectangle: box(6, 3, 4, 3), long: box(5, 3, 6, 2), strip: box(2, 4, 12, 1),
  ell: at(5, 2, ["##", "##", "##", "######"]), plus: at(6, 2, [".##.", "####", "####", ".##."]), stairs: at(5, 2, ["#", "##", "###", "######"]),
};
export function makeTask(random = Math.random) {
  const area = 5 + Math.floor(random() * 11);
  const [low, high] = limits(area);
  return { area, perimeter: low + 2 * Math.floor(random() * ((Math.min(high, low + 10) - low) / 2 + 1)) };
}
