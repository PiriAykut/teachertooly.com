// Solids: their corners and faces, how each face folds on its neighbour, and their sums.
// A face lists its corners anticlockwise seen from outside; x right, y up, z towards us.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => times(a, 1 / (Math.hypot(...a) || 1));
export const normal = (points) => {
  // Newell's way: also right for a face with many corners.
  const n = [0, 0, 0];
  points.forEach((p, k) => {
    const q = points[(k + 1) % points.length];
    n[0] += (p[1] - q[1]) * (p[2] + q[2]);
    n[1] += (p[2] - q[2]) * (p[0] + q[0]);
    n[2] += (p[0] - q[0]) * (p[1] + q[1]);
  });
  return unit(n);
};

export const ROUND = 48;
export const SOLIDS = ["cube", "box", "prism", "pyramid", "cylinder", "cone", "sphere"];
// What of its measures each solid has, with the name of each.
export const sizesOf = (solid) => ({ cube: ["a"], box: ["a", "b", "h"], prism: ["n", "a", "h"], pyramid: ["n", "a", "h"], cylinder: ["r", "h"], cone: ["r", "h"], sphere: ["r"] })[solid];

const ring = (n, r, y) => Array.from({ length: n }, (_, k) => { const t = (2 * Math.PI * (k + 0.5)) / n - Math.PI / 2; return [r * Math.cos(t), y, -r * Math.sin(t)]; });

// { points, faces: [{ at: [corner…], kind, smooth }], tree: [parent face or -1], root }
export function shape({ solid, n, a, b, h, r }) {
  if (solid === "sphere") return null;
  const round = solid === "cylinder" || solid === "cone";
  const sides = round ? ROUND : solid === "cube" || solid === "box" ? 4 : n;
  const height = solid === "cube" ? a : h;
  const wide = round ? r : a / (2 * Math.sin(Math.PI / sides));
  let low = ring(sides, wide, -height / 2);
  if (solid === "box") low = [[-a / 2, -height / 2, b / 2], [a / 2, -height / 2, b / 2], [a / 2, -height / 2, -b / 2], [-a / 2, -height / 2, -b / 2]];
  const faces = [];
  const tree = [];
  const next = (k) => (k + 1) % sides;
  const pointed = solid === "pyramid" || solid === "cone";
  const points = pointed ? [...low, [0, height / 2, 0]] : [...low, ...low.map(([x, , z]) => [x, height / 2, z])];
  for (let k = 0; k < sides; k += 1) faces.push({ at: pointed ? [k, next(k), sides] : [k, next(k), sides + next(k), sides + k], kind: "side" });
  faces.push({ at: Array.from({ length: sides }, (_, k) => sides - 1 - k), kind: "base" });
  if (!pointed) faces.push({ at: Array.from({ length: sides }, (_, k) => sides + k), kind: "base" });
  if (solid === "pyramid") {
    // The base lies in the middle and the triangles open around it.
    for (let k = 0; k < sides; k += 1) tree.push(sides);
    tree.push(-1);
    return { points, faces, tree, root: sides, round };
  }
  // The sides open to a strip; the bases hang on its middle one.
  const middle = round ? Math.floor(sides / 2) : 0;
  const order = Array.from({ length: sides }, (_, k) => k);
  if (round) for (const k of order) tree.push(k === middle ? -1 : k < middle ? k + 1 : k - 1);
  else { const half = Math.floor(sides / 2); for (const k of order) tree.push(k === 0 ? -1 : k <= half ? k - 1 : next(k)); }
  tree.push(middle);
  if (!pointed) tree.push(middle);
  return { points, faces, tree, root: middle, round };
}

const about = (p, at, axis, angle) => {
  const v = sub(p, at);
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return add(at, add(add(times(v, c), times(cross(axis, v), s)), times(axis, dot(axis, v) * (1 - c))));
};
// The faces in space when the solid is opened by `open` (0 closed … 1 flat).
export function unfold({ points, faces, tree }, open) {
  const flat = faces.map((face) => face.at.map((k) => points[k]));
  const out = normal;
  const moves = new Map();
  const moveOf = (f) => {
    if (moves.has(f)) return moves.get(f);
    let list = [];
    if (tree[f] >= 0) {
      const parent = tree[f];
      const shared = faces[f].at.filter((k) => faces[parent].at.includes(k)).slice(0, 2);
      const [one, two] = [out(flat[f]), out(flat[parent])];
      const axis = cross(one, two);
      const size = Math.hypot(...axis);
      const angle = Math.atan2(size, dot(one, two));
      // First this fold, then all those of the faces before it.
      list = [...(size > 1e-9 ? [[points[shared[0]], times(axis, 1 / size), angle * open]] : []), ...moveOf(parent)];
    }
    moves.set(f, list);
    return list;
  };
  return flat.map((corners, f) => { const list = moveOf(f); return corners.map((p) => list.reduce((q, [at, axis, angle]) => about(q, at, axis, angle), p)); });
}

// Turned by `yaw` about the upright axis, then tipped by `pitch` (degrees).
export function look(p, yaw, pitch) {
  const [cy, sy, cp, sp] = [Math.cos((yaw * Math.PI) / 180), Math.sin((yaw * Math.PI) / 180), Math.cos((pitch * Math.PI) / 180), Math.sin((pitch * Math.PI) / 180)];
  const [x, y, z] = [p[0] * cy + p[2] * sy, p[1], -p[0] * sy + p[2] * cy];
  return [x, y * cp - z * sp, y * sp + z * cp];
}
// How to look so that the opened net lies flat before us.
export function rootView(model) {
  const [x, y, z] = normal(model.faces[model.root].at.map((k) => model.points[k]));
  return { yaw: (-Math.atan2(x, z) * 180) / Math.PI, pitch: (Math.atan2(y, Math.hypot(x, z)) * 180) / Math.PI };
}

// Faces, edges and corners as schools count them; curved ones are told apart.
export function counts({ solid, n }) {
  switch (solid) {
    case "cube": case "box": return { faces: 6, edges: 12, corners: 8 };
    case "prism": return { faces: n + 2, edges: 3 * n, corners: 2 * n };
    case "pyramid": return { faces: n + 1, edges: 2 * n, corners: n + 1 };
    case "cylinder": return { faces: 3, curvedFaces: 1, edges: 2, curvedEdges: 2, corners: 0 };
    case "cone": return { faces: 2, curvedFaces: 1, edges: 1, curvedEdges: 1, corners: 1 };
    default: return { faces: 1, curvedFaces: 1, edges: 0, corners: 0 };
  }
}
// Base, lateral and whole surface, volume; `slant`: the height of a side of a pyramid or cone.
export function sums({ solid, n, a, b, h, r }) {
  const base = (k) => (k * a * a) / (4 * Math.tan(Math.PI / k));
  switch (solid) {
    case "cube": return { base: a * a, side: 4 * a * a, surface: 6 * a * a, volume: a ** 3 };
    case "box": return { base: a * b, side: 2 * (a + b) * h, surface: 2 * (a * b + a * h + b * h), volume: a * b * h };
    case "prism": return { base: base(n), side: n * a * h, surface: 2 * base(n) + n * a * h, volume: base(n) * h };
    case "pyramid": {
      const slant = Math.hypot(h, a / (2 * Math.tan(Math.PI / n)));
      return { base: base(n), slant, side: (n * a * slant) / 2, surface: base(n) + (n * a * slant) / 2, volume: (base(n) * h) / 3 };
    }
    case "cylinder": return { base: Math.PI * r * r, side: 2 * Math.PI * r * h, surface: 2 * Math.PI * r * (r + h), volume: Math.PI * r * r * h };
    case "cone": { const slant = Math.hypot(r, h); return { base: Math.PI * r * r, slant, side: Math.PI * r * slant, surface: Math.PI * r * (r + slant), volume: (Math.PI * r * r * h) / 3 }; }
    default: return { surface: 4 * Math.PI * r * r, volume: (4 * Math.PI * r ** 3) / 3 };
  }
}
