// The rules of the jigsaw puzzle, without anything of the screen. Everything is measured in
// the puzzle's own units (the picture's longer side is 1000), so paired devices of any size
// see the same table. The phone app keeps a copy of the game's rules (.mobile/src/board/puzzle.ts).
import { randomFrom, shuffled } from "./words";

export const levels = [
  { id: "easy", pieces: 9, cols: 3, rows: 3, jokers: 3 },
  { id: "medium", pieces: 16, cols: 4, rows: 4, jokers: 3 },
  { id: "hard", pieces: 25, cols: 5, rows: 5, jokers: 4 },
  { id: "expert", pieces: 36, cols: 6, rows: 6, jokers: 4 },
  { id: "master", pieces: 64, cols: 8, rows: 8, jokers: 5 },
  { id: "legend", pieces: 120, cols: 12, rows: 10, jokers: 6 },
];
export const levelOf = (id) => levels.find((level) => level.id === id) ?? levels[0];

// How long a joker stays on, in milliseconds.
export const jokerTime = { light: 15000, ghost: 10000 };
export const jokersLeft = (game) => Math.max(0, levelOf(game.level).jokers - game.used.light - game.used.ghost);

export const newGame = (level, now, seed = 1 + Math.floor(Math.random() * 1e9)) => ({
  level, seed, startedAt: now, pos: {}, order: [], done: [], moves: 0, misses: 0, used: { light: 0, ghost: 0 }, light: 0, ghost: 0,
});

// Out of 100, whole numbers only: the share of the pieces in their place.
export const resultOf = (game, now) => {
  const total = levelOf(game.level).pieces;
  const found = game.done.length;
  return {
    level: game.level, total, found, left: total - found, score: Math.floor((found * 100) / total),
    seconds: Math.max(0, Math.round((now - game.startedAt) / 1000)),
    jokers: game.used.light + game.used.ghost, jokersTotal: levelOf(game.level).jokers,
    moves: game.moves, misses: game.misses,
  };
};

// The picture, its pieces and the table around it. `ratio` is the picture's width / height.
export function layoutOf(ratio, level) {
  const { cols: wide, rows: high } = levelOf(level);
  // 120 pieces are 12 × 10 across a lying picture, 10 × 12 down a standing one.
  const [cols, rows] = ratio < 1 && wide !== high ? [high, wide] : [wide, high];
  const bw = ratio >= 1 ? 1000 : 1000 * ratio;
  const bh = ratio >= 1 ? 1000 / ratio : 1000;
  const height = bh * 1.2;
  const cw = bw / cols;
  const ch = bh / rows;
  // Each side has room for about two columns, so even the nine large pieces lie apart.
  const width = Math.max(height * 1.6, bw * 1.95, bw + cw * 4.3);
  return { cols, rows, count: cols * rows, bw, bh, cw, ch, width, height, bx: (width - bw) / 2, by: (height - bh) / 2, tab: Math.min(cw, ch) * 0.22 };
}

export const homeOf = (layout, piece) => ({
  x: layout.bx + (piece % layout.cols) * layout.cw,
  y: layout.by + Math.floor(piece / layout.cols) * layout.ch,
});

// A knob, as cubic curves: along the edge (0 to 1) and out of it (in shorter-side units).
const knob = [
  [0.35, 0, 0.41, 0.03, 0.39, 0.07],
  [0.34, 0.12, 0.38, 0.2, 0.5, 0.2],
  [0.62, 0.2, 0.66, 0.12, 0.61, 0.07],
  [0.59, 0.03, 0.65, 0, 1, 0],
];

// The outline of every piece, as SVG paths starting at the piece's own top left corner.
// Two neighbours share an edge: what sticks out of one is cut from the other.
export function outlines(layout, seed) {
  const { cols, rows, cw, ch } = layout;
  const random = randomFrom(seed);
  const edge = () => ({ out: random() < 0.5 ? 1 : -1, shift: (random() - 0.5) * 0.08 });
  const under = Array.from({ length: (rows - 1) * cols }, edge);
  const beside = Array.from({ length: rows * (cols - 1) }, edge);
  const size = Math.min(cw, ch);
  const round = (n) => Math.round(n * 100) / 100;

  const side = (from, to, normal, bump) => {
    if (!bump) return `L${round(to[0])} ${round(to[1])}`;
    const point = (u, v) => {
      const along = u === 0 || u === 1 ? u : u + bump.shift;
      const out = v * size * bump.out;
      return `${round(from[0] + (to[0] - from[0]) * along + normal[0] * out)} ${round(from[1] + (to[1] - from[1]) * along + normal[1] * out)}`;
    };
    return knob.map(([a, b, c, d, e, f]) => `C${point(a, b)} ${point(c, d)} ${point(e, f)}`).join("");
  };
  // Seen from the other piece the edge sticks the opposite way.
  const flipped = (bump) => bump && { out: -bump.out, shift: bump.shift };
  // The bottom and left sides are drawn backwards, so their shift is mirrored too.
  const backwards = (bump) => bump && { out: bump.out, shift: -bump.shift };

  return Array.from({ length: layout.count }, (_, piece) => {
    const c = piece % cols;
    const r = Math.floor(piece / cols);
    const top = r ? flipped(under[(r - 1) * cols + c]) : null;
    const right = c < cols - 1 ? beside[r * (cols - 1) + c] : null;
    const bottom = r < rows - 1 ? backwards(under[r * cols + c]) : null;
    const left = c ? backwards(flipped(beside[r * (cols - 1) + c - 1])) : null;
    return `M0 0${side([0, 0], [cw, 0], [0, -1], top)}${side([cw, 0], [cw, ch], [1, 0], right)}${side([cw, ch], [0, ch], [0, 1], bottom)}${side([0, ch], [0, 0], [-1, 0], left)}Z`;
  });
}

// Where the loose pieces lie at the start: shuffled, half on each side of the board.
export function scatter(layout, seed) {
  const random = randomFrom(seed + 7);
  const { count, cw, ch, bx, width, height, tab } = layout;
  const order = shuffled(Array.from({ length: count }, (_, i) => i), random);
  const places = [];
  [Math.ceil(count / 2), Math.floor(count / 2)].forEach((many, half) => {
    const roomX = Math.max(0, bx - cw - tab * 2);
    const roomY = Math.max(0, height - ch - tab * 2);
    // The number of columns that makes the pieces cover each other least.
    let cols = 1;
    let best = -1;
    for (let n = 1; n <= many; n += 1) {
      const rows = Math.ceil(many / n);
      const open = Math.min(n > 1 ? roomX / (n - 1) / cw : 9, rows > 1 ? roomY / (rows - 1) / ch : 9);
      if (open > best) [best, cols] = [open, n];
    }
    const rows = Math.ceil(many / cols);
    for (let i = 0; i < many; i += 1) {
      const x = cols > 1 ? ((i % cols) * roomX) / (cols - 1) : roomX / 2;
      const y = rows > 1 ? (Math.floor(i / cols) * roomY) / (rows - 1) : roomY / 2;
      places.push({
        x: (half ? width - bx : 0) + tab + x + (random() - 0.5) * tab,
        y: tab + y + (random() - 0.5) * tab,
      });
    }
  });
  const result = [];
  order.forEach((piece, at) => { result[piece] = keepIn(layout, places[at].x, places[at].y); });
  return result;
}

// No piece leaves the table.
export const keepIn = (layout, x, y) => ({
  x: Math.round(Math.max(0, Math.min(layout.width - layout.cw, x)) * 10) / 10,
  y: Math.round(Math.max(0, Math.min(layout.height - layout.ch, y)) * 10) / 10,
});

// What letting go of `piece` at (x, y) does: it clicks into its place when close enough;
// left on another empty place it counts as a miss.
export function drop(game, layout, piece, x, y) {
  const reach = Math.min(layout.cw, layout.ch) * 0.3;
  const home = homeOf(layout, piece);
  const next = { ...game, moves: game.moves + 1, order: [...game.order.filter((i) => i !== piece), piece] };
  if (Math.hypot(x - home.x, y - home.y) <= reach) {
    const pos = { ...game.pos };
    delete pos[piece];
    return { game: { ...next, pos, order: next.order.filter((i) => i !== piece), done: [...game.done, piece] }, placed: true };
  }
  const wrong = Array.from({ length: layout.count }, (_, i) => i).some((i) => {
    if (i === piece || game.done.includes(i)) return false;
    const other = homeOf(layout, i);
    return Math.hypot(x - other.x, y - other.y) <= reach;
  });
  const kept = keepIn(layout, x, y);
  return { game: { ...next, pos: { ...game.pos, [piece]: [kept.x, kept.y] }, misses: game.misses + (wrong ? 1 : 0) }, placed: false };
}

export const clock = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
