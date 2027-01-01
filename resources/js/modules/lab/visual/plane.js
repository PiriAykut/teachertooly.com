// Plane geometry shared by the compass and the construction tools. Points are [x, y].
export const EPS = 1e-9;
export const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const rad = (deg) => (deg * Math.PI) / 180;
export const deg = (r) => (r * 180) / Math.PI;
export const turn = (v) => ((v % 360) + 360) % 360;
export const polar = ([x, y], r, angle) => [x + r * Math.cos(rad(angle)), y + r * Math.sin(rad(angle))];
// The direction from one point to another, in degrees, counted as the drawing counts (y down).
export const heading = (a, b) => turn(deg(Math.atan2(b[1] - a[1], b[0] - a[0])));
// The angle at b, 0–180.
export const angleAt = (a, b, c) => {
  const d = turn(heading(b, a) - heading(b, c));
  return d > 180 ? 360 - d : d;
};

// Where two endless lines meet, as [point] or [].
export function lineLine([a, b], [c, d]) {
  const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]];
  const base = ux * vy - uy * vx;
  if (Math.abs(base) < 1e-9 * (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1)) return [];
  const t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / base;
  return [[a[0] + ux * t, a[1] + uy * t]];
}
// A line and a circle: 0, 1 or 2 points, first the one met first going from a to b.
export function lineCircle([a, b], { p, r }) {
  const d = [b[0] - a[0], b[1] - a[1]];
  const long = Math.hypot(...d);
  if (long < EPS) return [];
  const u = [d[0] / long, d[1] / long];
  const along = (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1];
  const foot = [a[0] + u[0] * along, a[1] + u[1] * along];
  const left = r * r - far(foot, p) ** 2;
  if (left < -1e-9 * r * r - 1e-12) return [];
  const half = Math.sqrt(Math.max(0, left));
  if (half < 1e-6) return [foot];
  return [[foot[0] - u[0] * half, foot[1] - u[1] * half], [foot[0] + u[0] * half, foot[1] + u[1] * half]];
}
// Two circles: the points on the one and the other side of the line of centres, always in that order.
export function circleCircle(one, two) {
  const d = far(one.p, two.p);
  if (d < EPS || d > one.r + two.r + 1e-9 || d < Math.abs(one.r - two.r) - 1e-9) return [];
  const u = [(two.p[0] - one.p[0]) / d, (two.p[1] - one.p[1]) / d];
  const along = (one.r ** 2 - two.r ** 2 + d * d) / (2 * d);
  const half = Math.sqrt(Math.max(0, one.r ** 2 - along ** 2));
  const foot = [one.p[0] + u[0] * along, one.p[1] + u[1] * along];
  if (half < 1e-6) return [foot];
  return [[foot[0] - u[1] * half, foot[1] + u[0] * half], [foot[0] + u[1] * half, foot[1] - u[0] * half]];
}
export const foot = (p, [a, b]) => {
  const d = [b[0] - a[0], b[1] - a[1]];
  const t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2);
  return { t, p: [a[0] + d[0] * t, a[1] + d[1] * t] };
};
export const polygonArea = (points) => Math.abs(points.reduce((sum, [x, y], n) => {
  const [a, b] = points[(n + 1) % points.length];
  return sum + x * b - a * y;
}, 0)) / 2;
export function inside([x, y], points) {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [[ax, ay], [bx, by]] = [points[i], points[j]];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}
// An arc of a drawing (y down); `sweep` in degrees, either way round.
export function arcPath(p, r, from, sweep) {
  if (Math.abs(sweep) >= 359.99) return `M${p[0] - r},${p[1]}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`;
  const [ax, ay] = polar(p, r, from);
  const [bx, by] = polar(p, r, from + sweep);
  return `M${ax},${ay}A${r},${r} 0 ${Math.abs(sweep) > 180 ? 1 : 0} ${sweep > 0 ? 1 : 0} ${bx},${by}`;
}
