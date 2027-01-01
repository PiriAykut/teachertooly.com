// Bands on the pegs of a geoboard. A peg is [column, row]; on the triangle grid every other row
// is moved half a step, and the distance between neighbouring pegs is 1 in both.
const ROW = Math.sqrt(3) / 2;
export const place = (grid, [i, j]) => (grid === "triangle" ? [i + (j % 2) / 2, j * ROW] : [i, j]);
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const EPS = 1e-9;

// Corners only: no peg twice in a row, none in the middle of a straight side.
export function corners(grid, pegs) {
  let out = pegs.filter((peg, n) => !same(peg, pegs[(n + 1) % pegs.length]) || pegs.length === 1);
  for (let again = true; again && out.length > 2;) {
    again = false;
    const at = out.map((peg) => place(grid, peg));
    const flat = at.findIndex((point, n) => Math.abs(cross(at[(n + at.length - 1) % at.length], point, at[(n + 1) % at.length])) < EPS);
    if (flat >= 0) {
      out = out.filter((_, n) => n !== flat);
      again = true;
    }
  }
  return out;
}
const onSide = (p, a, b) => Math.abs(cross(a, b, p)) < EPS && (p[0] - a[0]) * (p[0] - b[0]) + (p[1] - a[1]) * (p[1] - b[1]) < EPS;
export function crosses(points) {
  const n = points.length;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const [a, b, c, d] = [points[i], points[(i + 1) % n], points[j], points[(j + 1) % n]];
      if (j === i + 1 || (i === 0 && j === n - 1)) continue;
      if (onSide(c, a, b) || onSide(d, a, b) || onSide(a, c, d) || onSide(b, c, d)) return true;
      if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return true;
    }
  }
  return false;
}
export const areaOf = (points) => Math.abs(points.reduce((sum, [x, y], n) => {
  const [a, b] = points[(n + 1) % points.length];
  return sum + x * b - a * y;
}, 0)) / 2;

const near = (a, b) => Math.abs(a - b) < 1e-6;
export function shapeName(points) {
  const n = points.length;
  const side = points.map((p, k) => Math.hypot(points[(k + 1) % n][0] - p[0], points[(k + 1) % n][1] - p[1]));
  const dot = points.map((p, k) => {
    const a = points[(k + n - 1) % n];
    const b = points[(k + 1) % n];
    return (a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1]);
  });
  const right = dot.filter((v) => near(v, 0)).length;
  if (n === 3) {
    const equal = new Set(side.map((v) => v.toFixed(6))).size;
    if (equal === 1) return "equilateral";
    if (right) return equal === 2 ? "rightIsosceles" : "rightTriangle";
    return equal === 2 ? "isosceles" : "scalene";
  }
  if (n === 4) {
    const parallel = (a, b) => near((points[(a + 1) % 4][0] - points[a][0]) * (points[(b + 1) % 4][1] - points[b][1]), (points[(a + 1) % 4][1] - points[a][1]) * (points[(b + 1) % 4][0] - points[b][0]));
    const first = parallel(0, 2);
    const second = parallel(1, 3);
    const all = side.every((v) => near(v, side[0]));
    if (right === 4) return all ? "square" : "rectangle";
    if (first && second) return all ? "rhombus" : "parallelogram";
    if (first || second) return "trapezoid";
    if ((near(side[0], side[1]) && near(side[2], side[3])) || (near(side[1], side[2]) && near(side[3], side[0]))) return "kite";
    return "quadrilateral";
  }
  return { 5: "pentagon", 6: "hexagon", 7: "heptagon", 8: "octagon" }[n] ?? "polygon";
}

// Everything the board says of a closed band; null when it is no polygon.
// `pieces`: the area counted in the grid's own unit (a unit square, or a unit triangle).
export function measure(grid, pegs) {
  const turn = corners(grid, pegs);
  if (turn.length < 3) return null;
  const points = turn.map((peg) => place(grid, peg));
  const sides = points.map((p, n) => Math.hypot(points[(n + 1) % points.length][0] - p[0], points[(n + 1) % points.length][1] - p[1]));
  if (crosses(points)) return { crossed: true, sides, corners: turn };
  const area = areaOf(points);
  const pieces = Math.round((grid === "triangle" ? (area / ROW) * 2 : area) * 2) / 2;
  // Pegs on the band: on each side as many as the step divides; the rest by Pick's theorem.
  const steps = turn.map((a, n) => {
    const b = turn[(n + 1) % turn.length];
    const skew = ([i, j]) => (grid === "triangle" ? [i - Math.floor(j / 2), j] : [i, j]);
    const [p, q] = [skew(a), skew(b)];
    return gcd(q[0] - p[0], q[1] - p[1]);
  });
  const border = steps.reduce((sum, n) => sum + n, 0);
  const inside = Math.round((grid === "triangle" ? pieces / 2 : pieces) - border / 2 + 1);
  return { crossed: false, sides, corners: turn, area, pieces, perimeter: sides.reduce((sum, v) => sum + v, 0), border, inside, name: shapeName(points) };
}
