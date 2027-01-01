import { remembered, rng, shuffle } from "./seeded";

// Mazes made from a number. Every cell of the shape is reached by exactly one way, so there is
// always a solution, and only one.
export const SHAPES = ["square", "circle", "heart", "diamond"];
export const MAZE_LEVELS = ["first", "easy", "normal", "hard", "expert"];
export const sizes = { first: 7, easy: 11, normal: 16, hard: 22, expert: 30 };
const ways = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]];
const across = { 1: 4, 2: 8, 4: 1, 8: 2 };

const inside = {
  square: () => true,
  circle: (x, y) => x * x + y * y <= 1.02,
  diamond: (x, y) => Math.abs(x) + Math.abs(y) <= 1.04,
  // Two round tops and a point.
  heart: (x, y) => { const [u, v] = [x * 1.18, -y * 1.18 + 0.12]; return (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0.02; },
};

export const makeMaze = remembered((shape, level, seed) => {
  // Round shapes lose their corners: a few more cells make up for it.
  const side = sizes[level] + (shape === "square" ? 0 : Math.ceil(sizes[level] / 5));
  const at = (column, row) => row * side + column;
  const part = (n) => ((n + 0.5) / side) * 2 - 1;
  let cells = new Array(side * side).fill(false).map((_, n) => inside[shape](part(n % side), part(Math.floor(n / side))));
  const near = (n, test) => ways.map(([dx, dy, bit]) => [n % side + dx, Math.floor(n / side) + dy, bit]).filter(([x, y]) => x >= 0 && y >= 0 && x < side && y < side && test(at(x, y))).map(([x, y, bit]) => [at(x, y), bit]);
  // Only the largest piece of the shape counts.
  const seen = new Set();
  let largest = [];
  cells.forEach((on, n) => {
    if (!on || seen.has(n)) return;
    const piece = [n];
    seen.add(n);
    for (let k = 0; k < piece.length; k += 1) for (const [m] of near(piece[k], (one) => cells[one] && !seen.has(one))) { seen.add(m); piece.push(m); }
    if (piece.length > largest.length) largest = piece;
  });
  const set = new Set(largest);
  cells = cells.map((_, n) => set.has(n));

  const random = rng(seed * 17 + side);
  const open = new Array(side * side).fill(0);
  const visited = new Set([largest[0]]);
  const trail = [largest[0]];
  while (trail.length) {
    const here = trail[trail.length - 1];
    const next = shuffle(random, near(here, (one) => cells[one] && !visited.has(one)))[0];
    if (!next) { trail.pop(); continue; }
    open[here] |= next[1];
    open[next[0]] |= across[next[1]];
    visited.add(next[0]);
    trail.push(next[0]);
  }
  const maze = { side, cells, open, start: 0, end: 0 };
  // Corner to corner in a square; elsewhere from the top to the place furthest from it.
  const sorted = largest.toSorted ? largest.toSorted((a, b) => a - b) : [...largest].sort((a, b) => a - b);
  maze.start = shape === "square" ? 0 : sorted[0];
  const far = distances(maze, maze.start);
  maze.end = shape === "square" ? side * side - 1 : sorted.reduce((best, n) => (far[n] > far[best] ? n : best), maze.start);
  return maze;
}, 30);

export const neighbours = (maze, n) => ways.filter(([,, bit]) => maze.open[n] & bit).map(([dx, dy]) => n + dx + dy * maze.side);
function distances(maze, from) {
  const far = new Array(maze.cells.length).fill(-1);
  far[from] = 0;
  const row = [from];
  for (let k = 0; k < row.length; k += 1) for (const m of neighbours(maze, row[k])) if (far[m] < 0) { far[m] = far[row[k]] + 1; row.push(m); }
  return far;
}
// The way from the start to the end, both included.
export function solveMaze(maze) {
  const far = distances(maze, maze.end);
  const path = [maze.start];
  while (path[path.length - 1] !== maze.end) path.push(neighbours(maze, path[path.length - 1]).find((n) => far[n] === far[path[path.length - 1]] - 1));
  return path;
}
// Its walls as one line for an SVG path, each wall once, with `size` a cell.
export function wallsOf(maze, size) {
  const { side, cells, open } = maze;
  let line = "";
  cells.forEach((on, n) => {
    if (!on) return;
    const [x, y] = [(n % side) * size, Math.floor(n / side) * size];
    const alone = (dx, dy) => { const [c, r] = [n % side + dx, Math.floor(n / side) + dy]; return c < 0 || r < 0 || c >= side || r >= side || !cells[r * side + c]; };
    if (!(open[n] & 1)) line += `M${x} ${y}h${size}`;
    if (!(open[n] & 8)) line += `M${x} ${y}v${size}`;
    if (!(open[n] & 4) && alone(0, 1)) line += `M${x} ${y + size}h${size}`;
    if (!(open[n] & 2) && alone(1, 0)) line += `M${x + size} ${y}v${size}`;
  });
  return line;
}
