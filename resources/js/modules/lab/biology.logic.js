// What the living-things tools share and what has no picture: easing, colours, and a line that
// something can travel along.
export const between = (a, b, part) => a + (b - a) * part;
// 0 before `from`, 1 after `to`, smooth in between.
export const ease = (value, from = 0, to = 1) => {
  const x = Math.min(1, Math.max(0, (value - from) / (to - from || 1)));
  return x * x * (3 - 2 * x);
};
export const fraction = (value) => ((value % 1) + 1) % 1;
// Colours are "#rrggbb".
const parts = (color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
export const blend = (a, b, part) => {
  const [from, to] = [parts(a), parts(b)];
  return `#${from.map((value, n) => Math.round(between(value, to[n], Math.min(1, Math.max(0, part)))).toString(16).padStart(2, "0")).join("")}`;
};
// A smooth line through the points. at(0…1) gives [x, y, the way it goes in degrees].
export function track(points, steps = 14) {
  const line = [];
  for (let n = 0; n < points.length - 1; n += 1) {
    const [a, b, c, d] = [points[n - 1] ?? points[n], points[n], points[n + 1], points[n + 2] ?? points[n + 1]];
    for (let m = n ? 1 : 0; m <= steps; m += 1) {
      const t = m / steps;
      line.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
    }
  }
  const far = [0];
  for (let n = 1; n < line.length; n += 1) far.push(far[n - 1] + Math.hypot(line[n][0] - line[n - 1][0], line[n][1] - line[n - 1][1]));
  const long = far[far.length - 1];
  const find = (want) => {
    let [low, high] = [0, far.length - 1];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (far[middle] <= want) low = middle; else high = middle;
    }
    return low;
  };
  return {
    long,
    d: `M${line.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`,
    at(part) {
      const want = Math.min(1, Math.max(0, part)) * long;
      const n = find(want);
      const [a, b] = [line[n], line[n + 1]];
      const t = (want - far[n]) / (far[n + 1] - far[n] || 1);
      return [between(a[0], b[0], t), between(a[1], b[1], t), (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI];
    },
  };
}
// The same "random" numbers every time: 0…1 for a whole number.
export const chance = (n) => fraction(Math.sin(n * 127.1 + 11.7) * 43758.5453);
