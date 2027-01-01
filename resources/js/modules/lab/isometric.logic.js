// Buildings of unit cubes on a 5 × 5 board: how many cubes stand on each place, row by row from the
// back (z = 0) to the front, in each row from left to right (x = 0…4). Cubes stand on each other; none floats.
export const SIDE = 5;
export const TALL = 5;
export const at = (h, x, z) => (x < 0 || z < 0 || x >= SIDE || z >= SIDE ? 0 : h[z * SIDE + x]);
const range = Array.from({ length: SIDE }, (_, n) => n);
export const empty = () => Array(SIDE * SIDE).fill(0);
export const from = (rows) => { const h = empty(); rows.forEach((row, z) => [...row].forEach((v, x) => { h[z * SIDE + x] = Number(v); })); return h; };
export const good = (h) => Array.isArray(h) && h.length === SIDE * SIDE && h.every((v) => Number.isInteger(v) && v >= 0 && v <= TALL);
export const count = (h) => h.reduce((all, v) => all + v, 0);

export const BUILDS = {
  stairs: from(["00000", "03210", "03210", "00000", "00000"]), corner: from(["00000", "03110", "02000", "01000", "00000"]), pyramid: from(["11111", "12221", "12321", "12221", "11111"]),
  tower: from(["00000", "02020", "00400", "02020", "00000"]), castle: from(["32223", "20002", "20002", "20002", "31013"]), chair: from(["00000", "04400", "02200", "02200", "00000"]),
};

// The surface in unit squares, the floor of the building included.
export function surface(h) {
  let all = 0;
  for (const z of range) for (const x of range) {
    const v = at(h, x, z);
    if (!v) continue;
    all += 2;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) all += Math.max(0, v - at(h, x + dx, z + dz));
  }
  return all;
}
// Views as rows of squares from top to bottom. From the front the left of the building is on the left;
// from the right the front of it is on the left.
const standing = (tops) => Array.from({ length: TALL }, (_, n) => tops.map((v) => v >= TALL - n));
const column = (pick) => Math.max(...range.map(pick));
export const SIDES = ["front", "right", "top", "left", "back"];
export const view = (h, side) => ({
  front: () => standing(range.map((x) => column((z) => at(h, x, z)))),
  back: () => standing(range.map((x) => column((z) => at(h, SIDE - 1 - x, z)))),
  right: () => standing(range.map((z) => column((x) => at(h, x, SIDE - 1 - z)))),
  left: () => standing(range.map((z) => column((x) => at(h, x, z)))),
  top: () => range.map((z) => range.map((x) => at(h, x, z) > 0)),
}[side]());
// A view as a short text, moved to the corner: where on the board the building stands does not count.
export function code(rows) {
  const xs = range.filter((x) => rows.some((row) => row[x]));
  const ys = rows.map((row, n) => (row.some(Boolean) ? n : -1)).filter((n) => n >= 0);
  if (!xs.length) return "";
  return rows.slice(ys[0], ys.at(-1) + 1).map((row) => row.slice(xs[0], xs.at(-1) + 1).map(Number).join("")).join("/");
}
export const decode = (text) => text.split("/").map((row) => [...row].map((v) => v === "1"));
export const goodCode = (text) => typeof text === "string" && /^[01]{1,5}(\/[01]{1,5}){0,4}$/.test(text);

// Cubes do not float: in a view from the side everything stands on something.
export const stands = (text) => { const rows = text.split("/"); return rows.every((row, y) => y === rows.length - 1 || [...row].every((v, x) => v === "0" || rows[y + 1][x] === "1")); };
const roll = (n) => Math.floor(Math.random() * n);
const mix = (list) => { const out = [...list]; for (let n = out.length - 1; n > 0; n -= 1) { const m = roll(n + 1); [out[n], out[m]] = [out[m], out[n]]; } return out; };
// A building in one piece, of `cubes` cubes, that is not the same from both sides.
export function random(cubes) {
  for (let tries = 0; ; tries += 1) {
    const h = empty();
    h[2 * SIDE + 2] = 1;
    while (count(h) < cubes) {
      const open = [];
      h.forEach((v, n) => {
        const [x, z] = [n % SIDE, Math.floor(n / SIDE)];
        const near = at(h, x + 1, z) + at(h, x - 1, z) + at(h, x, z + 1) + at(h, x, z - 1) > 0;
        if ((v && v < 4) || (!v && near && x > 0 && x < SIDE - 1 && z > 0)) open.push(n);
      });
      h[open[roll(open.length)]] += 1;
    }
    if (tries > 40 || new Set(["front", "right", "top"].map((side) => code(view(h, side)))).size === 3) return h;
  }
}
// Four different pictures, one of them the view asked for; the others are mirrored, of another side, or a cube off.
export function options(h, side) {
  const right = code(view(h, side));
  const flip = (text) => text.split("/").map((row) => [...row].reverse().join("")).join("/");
  const others = [flip(right), ...SIDES.map((one) => code(view(h, one)))];
  for (let n = 0; n < 30; n += 1) {
    const other = [...h];
    const spot = mix(h.map((v, i) => (v ? i : -1)).filter((i) => i >= 0))[0];
    other[spot] = Math.max(0, Math.min(TALL - 1, other[spot] + (Math.random() > 0.5 ? 1 : -1)));
    const next = spot + (spot % SIDE < SIDE - 1 ? 1 : -1);
    if (n % 2) other[next] = Math.min(TALL - 1, other[next] + 1);
    others.push(code(view(other, side)));
  }
  const wrong = [...new Set(others)].filter((text) => text && text !== right && (side === "top" || stands(text)));
  // The first ones are the likely mistakes; they are kept.
  return mix([right, ...wrong.slice(0, 3)]);
}
export const matches = (h, goal) => Object.fromEntries(["front", "right", "top"].map((side) => [side, code(view(h, side)) === goal[side]]));

// Where a cube goes that is put against a face: on the same place, or on the next one.
const STEPS = { top: [0, 0], floor: [0, 0], front: [0, 1], back: [0, -1], right: [1, 0], left: [-1, 0] };
export function change(h, { x, z, face }, remove) {
  const [dx, dz] = remove ? [0, 0] : STEPS[face] ?? [0, 0];
  const [cx, cz] = [x + dx, z + dz];
  if (![cx, cz].every((v) => Number.isInteger(v) && v >= 0 && v < SIDE)) return h;
  const v = at(h, cx, cz) + (remove ? -1 : 1);
  if (v < 0 || v > TALL) return h;
  const next = [...h];
  next[cz * SIDE + cx] = v;
  return next;
}
// Every face that can be seen or touched from outside: { x, y, z, face }.
export function faces(h) {
  const out = [];
  for (const z of range) for (const x of range) {
    const v = at(h, x, z);
    out.push(v ? { x, y: v - 1, z, face: "top" } : { x, y: 0, z, face: "floor" });
    for (const face of ["front", "back", "right", "left"]) for (let y = at(h, x + STEPS[face][0], z + STEPS[face][1]); y < v; y += 1) out.push({ x, y, z, face });
  }
  return out;
}
export const idOf = ({ x, y, z, face }) => `${face}:${x}:${y}:${z}`;
export const placeOf = (id) => { const [face, x, y, z] = id.split(":"); return { face, x: Number(x), y: Number(y), z: Number(z) }; };
