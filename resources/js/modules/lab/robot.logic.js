// Robot coding: levels, programs and what the robot does with them.
// A map: > ^ < v the robot's start, . path, * battery, G goal; everything else is grass.
// `most`: blocks allowed (a loop counts as one, and so does each block in it). `answer`: one that works.
const F = "forward";
const L = "left";
const R = "right";
const loop = (times, ...body) => ({ times, body });
export const LEVELS = [
  { map: [">..G"], most: 8, answer: [F, F, F] },
  { map: [">..", "  .", "  G"], most: 10, answer: [F, F, R, F, F] },
  { map: ["  .G", "  . ", ">.. "], most: 12, answer: [F, F, L, F, F, R, F] },
  { map: [">.* ", "  . ", "G*. "], most: 14, answer: [F, F, R, F, F, R, F, F] },
  { map: [">.....G"], most: 2, answer: [loop(6, F)] },
  { map: [">....", "    .", "    .", "    G"], most: 5, answer: [loop(4, F), R, loop(3, F)] },
  { map: [">.   ", " *.  ", "  *. ", "   *G"], most: 6, answer: [loop(3, F, R, F, L), F] },
  { map: [">..*", "   .", "   .", "G..*"], most: 5, answer: [loop(3, F, F, F, R)] },
  { map: ["  G  ", "  .  ", "*...*", "  ^  "], most: 15, answer: [F, L, F, F, R, R, loop(4, F), L, L, F, F, R, F, F] },
  { map: [">..    ", "  .    ", "  *..  ", "    .  ", "    *.G"], most: 9, answer: [loop(2, F, F, R, F, F, L), F, F] },
  { map: ["....*", ".   .", ".   .", "^   .", "G...*"], most: 8, answer: [loop(3, F), loop(3, R, F, F, F, F)] },
  { map: ["*..*..G", ".  .  .", "*  *  *", ".  .  .", "^..*..*"], most: 14, answer: [loop(4, F), R, loop(3, F), R, loop(4, F), L, loop(3, F), L, loop(4, F)] },
];
export const COLS = 7;
export const ROWS = 5;
const ways = { ">": 0, v: 1, "<": 2, "^": 3 };
export const step = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export function readLevel(map) {
  const cells = map.map((row) => [...row]);
  const out = { cells: {}, width: Math.max(...map.map((row) => row.length)), height: map.length, batteries: [], start: null, goal: null };
  cells.forEach((row, y) => row.forEach((one, x) => {
    if (one === " ") return;
    out.cells[`${x},${y}`] = true;
    if (one in ways) out.start = { x, y, turn: ways[one] };
    if (one === "*") out.batteries.push(`${x},${y}`);
    if (one === "G") out.goal = `${x},${y}`;
  }));
  return out;
}
export const count = (program) => program.reduce((sum, one) => sum + 1 + (one.body ? one.body.length : 0), 0);
// Every moment of a run: where the robot is and which block brought it there ("2" or "2.1").
// `turn` keeps growing, so that it turns the short way in the picture.
export const LONGEST = 400;
export function runOf(level, program) {
  const world = readLevel(level.map);
  const left = new Set(world.batteries);
  let at = { ...world.start };
  const out = [{ ...at, block: null, left: left.size, got: [], event: null }];
  const got = [];
  const act = (what, block, round) => {
    let event = null;
    if (what === "forward") {
      const [dx, dy] = step[((at.turn % 4) + 4) % 4];
      const next = `${at.x + dx},${at.y + dy}`;
      if (!world.cells[next]) event = "crash";
      else {
        at = { ...at, x: at.x + dx, y: at.y + dy };
        if (left.delete(next)) { got.push(next); event = "battery"; }
        if (next === world.goal) event = left.size ? "early" : "goal";
      }
    } else at = { ...at, turn: at.turn + (what === "left" ? -1 : 1) };
    out.push({ ...at, block, round, left: left.size, got: [...got], event });
    return event === "crash" || event === "goal" || out.length > LONGEST;
  };
  for (const [n, one] of program.entries()) {
    if (!one.body) { if (act(one, String(n))) return out; continue; }
    for (let round = 1; round <= one.times; round += 1) for (const [m, inner] of one.body.entries()) if (act(inner, `${n}.${m}`, round)) return out;
  }
  return out;
}
export const won = (trace) => trace[trace.length - 1].event === "goal";

// --- Writing the program. `at`: the block after which the next one goes: [n] or [n, m]; n or m is -1 at the start. ---
export const MOVES = [F, L, R];
export function addBlock({ program, at }, block) {
  const [n, m] = at;
  const next = [...program];
  if (m !== undefined) {
    if (block.body) return { program, at }; // one loop is not put in another
    next[n] = { ...next[n], body: [...next[n].body.slice(0, m + 1), block, ...next[n].body.slice(m + 1)] };
    return { program: next, at: [n, m + 1] };
  }
  next.splice(n + 1, 0, block);
  return { program: next, at: block.body ? [n + 1, -1] : [n + 1] };
}
// Takes away the block the cursor is on.
export function dropBlock({ program, at }) {
  const [n, m] = at;
  if (n < 0) return { program, at };
  const next = [...program];
  if (m === undefined || m < 0) {
    next.splice(n, 1);
    return { program: next, at: [n - 1] };
  }
  next[n] = { ...next[n], body: next[n].body.filter((_, k) => k !== m) };
  return { program: next, at: [n, m - 1] };
}
export const goodAt = (program, at) => Array.isArray(at) && at.length >= 1 && at.length <= 2 && at.every(Number.isInteger) && at[0] >= -1 && at[0] < program.length && (at.length === 1 || (at[0] >= 0 && Boolean(program[at[0]].body) && at[1] >= -1 && at[1] < program[at[0]].body.length));
export const goodProgram = (program) => Array.isArray(program) && program.length <= 40 && count(program) <= 40 && program.every((one) => MOVES.includes(one) || (one && Number.isInteger(one.times) && one.times >= 2 && one.times <= 9 && Array.isArray(one.body) && one.body.every((inner) => MOVES.includes(inner))));
