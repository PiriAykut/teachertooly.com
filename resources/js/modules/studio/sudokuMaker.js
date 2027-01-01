import { remembered, rng, shuffle } from "./seeded";

// Sudokus with exactly one solution, made from a number. Cells are 0 (empty) to `size`, row by row.
export const SIZES = { 4: [2, 2], 6: [2, 3], 9: [3, 3] };
export const LEVELS = ["easy", "normal", "hard"];
// How many numbers stay, at least; a puzzle may keep more when taking another would open a second way.
const kept = { 4: { easy: 9, normal: 7, hard: 5 }, 6: { easy: 21, normal: 16, hard: 12 }, 9: { easy: 42, normal: 33, hard: 27 } };

const boxOf = (size, row, column) => {
  const [tall, wide] = SIZES[size];
  return Math.floor(row / tall) * (size / wide) + Math.floor(column / wide);
};
// Solves `cells`; stops after `limit` solutions. Gives back how many there are and the first.
export function solve(cells, size, limit = 2, order = null) {
  const rows = new Array(size).fill(0);
  const columns = new Array(size).fill(0);
  const boxes = new Array(size).fill(0);
  const grid = [...cells];
  const all = (1 << (size + 1)) - 2;
  for (let n = 0; n < grid.length; n += 1) {
    if (!grid[n]) continue;
    const [row, column] = [Math.floor(n / size), n % size];
    const bit = 1 << grid[n];
    const box = boxOf(size, row, column);
    if ((rows[row] | columns[column] | boxes[box]) & bit) return { count: 0, first: null };
    rows[row] |= bit; columns[column] |= bit; boxes[box] |= bit;
  }
  let count = 0;
  let first = null;
  const step = () => {
    // The empty cell with the fewest possibilities comes first.
    let best = -1;
    let choices = 0;
    let fewest = size + 1;
    for (let n = 0; n < grid.length; n += 1) {
      if (grid[n]) continue;
      const [row, column] = [Math.floor(n / size), n % size];
      const free = all & ~(rows[row] | columns[column] | boxes[boxOf(size, row, column)]);
      let many = 0;
      for (let bits = free; bits; bits &= bits - 1) many += 1;
      if (many < fewest) { fewest = many; best = n; choices = free; }
      if (many < 2) break;
    }
    if (best < 0) {
      count += 1;
      first ??= [...grid];
      return count >= limit;
    }
    const [row, column] = [Math.floor(best / size), best % size];
    const box = boxOf(size, row, column);
    for (const value of order ?? Array.from({ length: size }, (_, n) => n + 1)) {
      const bit = 1 << value;
      if (!(choices & bit)) continue;
      grid[best] = value; rows[row] |= bit; columns[column] |= bit; boxes[box] |= bit;
      const done = step();
      grid[best] = 0; rows[row] &= ~bit; columns[column] &= ~bit; boxes[box] &= ~bit;
      if (done) return true;
    }
    return false;
  };
  step();
  return { count, first };
}

export const makeSudoku = remembered((size, level, seed) => {
  const random = rng(seed * 31 + size);
  const empty = new Array(size * size).fill(0);
  // A first row at random, then the rest solved in a random order of numbers.
  shuffle(random, Array.from({ length: size }, (_, n) => n + 1)).forEach((value, n) => { empty[n] = value; });
  const solution = solve(empty, size, 1, shuffle(random, Array.from({ length: size }, (_, n) => n + 1))).first;
  const puzzle = [...solution];
  let left = puzzle.length;
  for (const n of shuffle(random, puzzle.map((_, at) => at))) {
    if (left <= kept[size][level]) break;
    const value = puzzle[n];
    puzzle[n] = 0;
    if (solve(puzzle, size, 2).count === 1) left -= 1;
    else puzzle[n] = value;
  }
  return { puzzle, solution };
}, 60);

// The cells that break the rules among themselves (not: differ from the solution).
export function clashes(cells, size) {
  const bad = new Set();
  cells.forEach((value, n) => {
    if (!value) return;
    for (let m = 0; m < n; m += 1) {
      if (cells[m] !== value) continue;
      const [a, b, c, d] = [Math.floor(n / size), n % size, Math.floor(m / size), m % size];
      if (a === c || b === d || boxOf(size, a, b) === boxOf(size, c, d)) { bad.add(n); bad.add(m); }
    }
  });
  return bad;
}
