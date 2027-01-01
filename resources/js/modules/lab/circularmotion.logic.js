// A body kept on a circle: on a string on a smooth table, or a car held on a bend by friction.
export const G = 9.81;
export const grip = { dry: 0.8, wet: 0.5, snow: 0.2 };
// v in m/s, r in m, m in kg.
export function circle({ v, r, m }) {
  const turn = v / r;
  return { turn, a: (v * v) / r, F: (m * v * v) / r, T: (2 * Math.PI) / turn, f: turn / (2 * Math.PI) };
}
// What friction can give, the fastest the bend can be taken, and the circle a car that is too fast takes.
export function bend({ v, r, m, road }) {
  const most = grip[road] * m * G;
  return { most, top: Math.sqrt(grip[road] * G * r), holds: (m * v * v) / r <= most, wide: Math.max(r, (v * v) / (grip[road] * G)) };
}
// Where the body is, its heading and the way to the middle of its circle, counted from the middle of
// the picture with y up. `angle`: radians gone round so far. `cut`: the angle it was let go at.
export function onString(angle, r, cut = null) {
  const at = cut ?? angle;
  const [c, s] = [Math.cos(at), Math.sin(at)];
  const far = cut === null ? 0 : (angle - cut) * r;
  return { x: c * r - s * far, y: s * r + c * far, far, heading: [-s, c], inward: cut === null ? [-c, -s] : null };
}
// The car goes round; one that is too fast leaves from angle 0 on its own wider circle.
export function onBend(angle, r, wide) {
  if (wide <= r) return { ...onString(angle, r), out: 0 };
  const own = (angle * r) / wide;
  const x = r - wide + Math.cos(own) * wide;
  const y = Math.sin(own) * wide;
  return { x, y, heading: [-Math.sin(own), Math.cos(own)], inward: [-Math.cos(own), -Math.sin(own)], out: Math.hypot(x, y) - r };
}
