// Perspective by projective geometry: a picture of a space with three directions at right
// angles, each with its vanishing point (or none: then its lines stay parallel).
//   picture of (x, y, z) = corner + x·X + y·Y + z·Z, in coordinates [x, y, weight]

export const WIDTH = 760;
export const HEIGHT = 470;
export const limits = { horizon: [60, 410], x: [54, WIDTH - 24], third: [20, HEIGHT - 20] };

const far = (v, p) => Math.hypot(v[0] - p[0], v[1] - p[1]);
// Where the eye looks straight ahead, and how far it is from the picture: from the vanishing
// points themselves, since their directions are at right angles to one another.
export function eyeOf(mode, left, right, horizon, third) {
  if (mode === 1) return { at: [left, horizon], f: 420 };
  const middle = WIDTH / 2;
  const inside = Math.min(right - 30, Math.max(left + 30, middle));
  if (mode === 2) return { at: [inside, horizon], f: Math.sqrt((inside - left) * (right - inside)) };
  // The feet of the heights of the triangle meet in the point looked at.
  const [x, y] = third;
  const clear = Math.min(right - 30, Math.max(left + 30, x));
  const drop = Math.abs(y - horizon) || 1;
  const height = ((clear - left) * (right - clear)) / drop;
  const at = [clear, horizon + Math.sign(y - horizon) * Math.min(height, drop * 0.9)];
  return { at, f: Math.sqrt(Math.max(3600, (clear - left) * (right - clear) - (at[1] - horizon) ** 2)) };
}

// { mode, horizon, left, right, third: [x, y], corner: [x, y], unit: pixels for 1 at the corner }
export function camera({ mode, horizon, left, right, third, corner, unit }) {
  const { at, f } = eyeOf(mode, left, right, horizon, third);
  // A direction with a vanishing point: the nearer that point is to the middle, the more straight away it goes.
  const away = (v) => { const k = (unit / Math.hypot(f, far(v, at))); return [v[0] * k, v[1] * k, k]; };
  const X = mode === 1 ? [unit, 0, 0] : away([right, horizon]);
  const Z = away([left, horizon]);
  const up = mode === 3 ? away(third) : null;
  // With the third point below, "up" goes away from it; with it above, towards it.
  const Y = !up ? [0, -unit, 0] : third[1] > corner[1] ? up.map((v) => -v) : up;
  return ([x, y, z]) => {
    const weight = 1 + x * X[2] + y * Y[2] + z * Z[2];
    return { x: (corner[0] + x * X[0] + y * Y[0] + z * Z[0]) / weight, y: (corner[1] + x * X[1] + y * Y[1] + z * Z[1]) / weight, near: weight };
  };
}
const corners = { front: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], back: [[1, 0, 1], [0, 0, 1], [0, 1, 1], [1, 1, 1]], left: [[0, 0, 1], [0, 0, 0], [0, 1, 0], [0, 1, 1]], right: [[1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0]], top: [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], bottom: [[0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0]] };
export const sides = Object.keys(corners);
const area = (list) => list.reduce((sum, { x, y }, n) => { const b = list[(n + 1) % list.length]; return sum + x * b.y - b.x * y; }, 0) / 2;
// The sides of a box that can be seen: those drawn against the clock. `side` gives points on it
// by (u, v) from 0 to 1, for windows and doors that lie in its plane.
export function boxOf(put, [x, y, z], [w, h, d]) {
  const at = ([a, b, c]) => put([x + a * w, y + b * h, z + c * d]);
  const all = sides.map((side) => ({ side, points: corners[side].map(at) }));
  if (all.some(({ points }) => points.some(({ near }) => near < 0.12))) return null;
  const seen = all.filter(({ points }) => area(points) < -0.5);
  const spot = (side) => { const [p, q, , s] = corners[side]; return (u, v) => at([0, 1, 2].map((n) => p[n] + (q[n] - p[n]) * u + (s[n] - p[n]) * v)); };
  return { seen, spot, all: corners, at, depth: at([0.5, 0.5, 0.5]).near };
}
export const pathOf = (points) => `M${points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
// Places for things along a side, in parts of its length: [from, to].
export const spread = (count, gap = 0.35) => Array.from({ length: count }, (_, n) => [(n + gap / 2) / count, (n + 1 - gap / 2) / count]);
