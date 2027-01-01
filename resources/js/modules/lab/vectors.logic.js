// Vectors in the plane as [x, y].
export const add = (u, v) => [u[0] + v[0], u[1] + v[1]];
export const less = (u, v) => [u[0] - v[0], u[1] - v[1]];
export const times = (k, u) => [k * u[0] || 0, k * u[1] || 0];
export const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
export const size = (u) => Math.hypot(u[0], u[1]);
export const none = (u) => u[0] === 0 && u[1] === 0;
const DEG = 180 / Math.PI;
// From the x-axis, turning left: 0 to 360.
export const heading = (u) => (none(u) ? null : ((Math.atan2(u[1], u[0]) * DEG) + 360) % 360);
// Between two: 0 to 180; null with a zero vector.
export const between = (u, v) => (none(u) || none(v) ? null : Math.acos(Math.min(1, Math.max(-1, dot(u, v) / size(u) / size(v)))) * DEG);
// What of u lies along v.
export const along = (u, v) => (none(v) ? null : times(dot(u, v) / dot(v, v), v));
// √52 = 2√13: [2, 13]; null when the square of the length is not whole.
export function root(u) {
  const square = dot(u, u);
  if (!Number.isInteger(square) || !square) return null;
  let out = 1, left = square;
  for (let d = 2; d * d <= left; d += 1) while (left % (d * d) === 0) { left /= d * d; out *= d; }
  return [out, left];
}
export const rootText = (u) => { const r = root(u); return r && (r[1] === 1 ? String(r[0]) : `${r[0] === 1 ? "" : r[0]}√${r[1]}`); };

// Walking along a path of points: where one is after `part` (0…1) of it, and which way one looks.
export function walk(points, part) {
  const legs = points.slice(1).map((p, n) => less(p, points[n]));
  const whole = legs.reduce((all, leg) => all + size(leg), 0);
  let left = Math.min(1, Math.max(0, part)) * whole;
  for (let n = 0; n < legs.length; n += 1) {
    const long = size(legs[n]);
    if (left <= long && long > 0) return { at: add(points[n], times(left / long, legs[n])), leg: n, way: heading(legs[n]) };
    left -= long;
  }
  return { at: points.at(-1), leg: legs.length - 1, way: heading(legs.at(-1) ?? [1, 0]) ?? 0 };
}
