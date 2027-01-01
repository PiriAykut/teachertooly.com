// Shapes moved over the coordinate plane: each way of moving is a map of points, with a part t
// from 0 (the shape) to 1 (its image) for showing it on the way.
export const shapes = {
  triangle: [[2, 1], [7, 1], [2, 4]],
  ell: [[2, 1], [5, 1], [5, 2], [3, 2], [3, 5], [2, 5]],
  flag: [[2, 1], [2, 5], [5, 4], [2, 3]],
  arrow: [[2, 2], [5, 2], [5, 1], [7, 3], [5, 5], [5, 4], [2, 4]],
  trapezoid: [[2, 1], [7, 1], [5, 4], [3, 4]],
};
const clean = (value) => { const near = Math.round(value * 1e6) / 1e6; return near === 0 ? 0 : near; };
export function mapPoint(s, [x, y], t = 1) {
  const { kind, dx, dy, axis, cx, cy, turn, factor } = s;
  if (kind === "slide") return [clean(x + dx * t), clean(y + dy * t)];
  if (kind === "reflect") {
    const [X, Y] = axis === "x" ? [x, -y] : axis === "y" ? [-x, y] : [y, x];
    return [clean(x + (X - x) * t), clean(y + (Y - y) * t)];
  }
  if (kind === "turn") {
    const r = (turn * t * Math.PI) / 180;
    return [clean(cx + (x - cx) * Math.cos(r) - (y - cy) * Math.sin(r)), clean(cy + (x - cx) * Math.sin(r) + (y - cy) * Math.cos(r))];
  }
  const k = 1 + (factor - 1) * t;
  return [clean(cx + (x - cx) * k), clean(cy + (y - cy) * k)];
}
// Twice the area with its sign: the sign changes when the order of the corners turns round.
const doubled = (points) => points.reduce((sum, [x, y], n) => { const [X, Y] = points[(n + 1) % points.length]; return sum + x * Y - X * y; }, 0);
export const areaOf = (points) => Math.abs(doubled(points)) / 2;
export const flipped = (a, b) => Math.sign(doubled(a)) !== Math.sign(doubled(b));
export const ruleOf = ({ kind, dx, dy, axis, cx, cy, turn, factor }, number) => {
  const add = (name, by) => (by ? `${name} ${by > 0 ? "+" : "−"} ${number(Math.abs(by))}` : name);
  if (kind === "slide") return `(${add("x", dx)}, ${add("y", dy)})`;
  if (kind === "reflect") return { x: "(x, −y)", y: "(−x, y)", xy: "(y, x)" }[axis];
  if (cx || cy) return null;
  if (kind === "grow") return factor === 1 ? "(x, y)" : `(${number(factor)}x, ${number(factor)}y)`;
  return { 0: "(x, y)", 90: "(−y, x)", "-270": "(−y, x)", 180: "(−x, −y)", "-180": "(−x, −y)", "-90": "(y, −x)", 270: "(y, −x)" }[turn] ?? null;
};
