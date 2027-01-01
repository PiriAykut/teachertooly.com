// Where a tool opens when its usual place is taken. The tools of Lab and Studio are wider than
// the columns panels open in, so a new one looks for room beside those already on the board.
const COLUMN = 384;
const GAP = 16;

// `usual`: {x, y}; `taken`: [{x, w}] of the open panels; `from`–`to`: the part of the board in use.
export function freeSpot(usual, width, taken, from, to) {
  const wide = width > COLUMN;
  // Small panels beside small ones already have their own columns and rows.
  const others = wide ? taken : taken.filter((one) => one.w > COLUMN);
  const most = Math.max(from, to - width);
  const clear = (x) => others.every((one) => x + width <= one.x || x >= one.x + one.w);
  const first = Math.min(usual.x, most);
  // A wide one goes as far to the start as it can, so that a second still finds room.
  if (!wide && clear(first)) return { x: first, y: usual.y };
  const x = [from, ...others.map((one) => one.x + one.w + GAP)].filter((one) => one <= most && clear(one)).sort((a, b) => a - b)[0];
  if (x !== undefined) return { x, y: wide ? 88 : usual.y };
  if (!wide) return usual;
  // No room left: a step to the side and down, so that the one below can still be taken hold of.
  const step = (others.length % 5) * 40;
  return { x: Math.min(from + step, most), y: 88 + step };
}
