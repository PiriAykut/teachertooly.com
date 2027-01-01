// The field of point charges. Lengths in units of the drawing (1 unit = 1 mm), charges in nC.
export const [WIDTH, HEIGHT] = [720, 420];
const K = 8.988e9;
export const SIZE = 17; // how big a charge is drawn
export const MOST = 10;

// E in N/C (y down, as in the drawing), V in volts.
export function fieldAt(charges, x, y) {
  let [ex, ey, V] = [0, 0, 0];
  for (const one of charges) {
    const [dx, dy] = [(x - one.x) / 1000, (y - one.y) / 1000];
    const r = Math.max(0.004, Math.hypot(dx, dy));
    const k = (K * one.q * 1e-9) / r;
    V += k;
    ex += (k * dx) / r / r;
    ey += (k * dy) / r / r;
  }
  return { ex, ey, E: Math.hypot(ex, ey), V };
}

const STEP = 4;
const ROOM = 9000; // how far outside the drawing a line is followed
// One line from (x, y), with the field or against it, until it reaches a charge or is far away.
function follow(charges, x, y, way) {
  const points = [[x, y]];
  for (let n = 0; n < 1500; n += 1) {
    const a = fieldAt(charges, x, y);
    if (a.E < 1e-3) return { points, end: null };
    const b = fieldAt(charges, x + (way * a.ex / a.E) * STEP / 2, y + (way * a.ey / a.E) * STEP / 2);
    if (b.E < 1e-3) return { points, end: null };
    const outside = x < 0 || x > WIDTH || y < 0 || y > HEIGHT;
    const long = outside ? Math.max(STEP * 3, Math.hypot(x - WIDTH / 2, y - HEIGHT / 2) * 0.03) : STEP;
    x += (way * b.ex / b.E) * long;
    y += (way * b.ey / b.E) * long;
    points.push([x, y]);
    const end = charges.findIndex((one) => Math.sign(one.q) === -way && Math.hypot(one.x - x, one.y - y) < SIZE * 0.8);
    if (end >= 0) return { points, end };
    if (x < -ROOM || x > WIDTH + ROOM || y < -ROOM || y > HEIGHT + ROOM) return { points, end: null };
  }
  return { points, end: null };
}
// Lines of force: as many at each charge as it is strong (`per` for a nC).
export function fieldLines(charges, per = 3) {
  const found = [];
  const arrived = charges.map(() => []);
  const start = (one, angle, way) => follow(charges, one.x + Math.cos(angle) * SIZE, one.y + Math.sin(angle) * SIZE, way);
  const plus = charges.reduce((sum, one) => sum + Math.max(0, one.q), 0), minus = charges.reduce((sum, one) => sum - Math.min(0, one.q), 0);
  // Begun at the stronger sign; the other gets what did not reach it.
  const first = plus >= minus ? 1 : -1;
  charges.forEach((one) => {
    if (Math.sign(one.q) !== first) return;
    const count = Math.round(Math.abs(one.q) * per);
    // Turned a little, so that no line runs exactly into an equal charge.
    for (let n = 0; n < count; n += 1) {
      const { points, end } = start(one, ((n + 0.5) / count) * 2 * Math.PI, first);
      if (end !== null) arrived[end].push(Math.atan2(points.at(-1)[1] - charges[end].y, points.at(-1)[0] - charges[end].x));
      found.push(first > 0 ? points : points.reverse());
    }
  });
  charges.forEach((one, k) => {
    if (Math.sign(one.q) !== -first) return;
    for (let left = Math.round(Math.abs(one.q) * per) - arrived[k].length; left > 0; left -= 1) {
      const list = [...arrived[k]].sort((a, b) => a - b);
      let [best, wide] = [0.2, list.length ? 0 : 1];
      list.forEach((angle, n) => { const next = n + 1 < list.length ? list[n + 1] : list[0] + 2 * Math.PI; if (next - angle > wide) { wide = next - angle; best = angle + wide / 2; } });
      arrived[k].push(Math.atan2(Math.sin(best), Math.cos(best)));
      const { points } = start(one, best, -first);
      found.push(-first > 0 ? points : points.reverse());
    }
  });
  return found;
}
// Lines of equal potential: pieces [x1, y1, x2, y2] for each level, by marching squares.
export const LEVELS = [50, 100, 200, 400, 800];
export function equals(charges, grid = 10) {
  const [cols, rows] = [Math.ceil(WIDTH / grid), Math.ceil(HEIGHT / grid)];
  const V = Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols + 1 }, (__, c) => fieldAt(charges, c * grid, r * grid).V));
  return [...LEVELS.map((v) => -v), 0, ...LEVELS].map((level) => {
    const pieces = [];
    for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
      const corners = [[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]];
      const cuts = [];
      for (let n = 0; n < 4; n += 1) {
        const [a, b] = [corners[n], corners[(n + 1) % 4]];
        const [va, vb] = [V[a[1]][a[0]] - level, V[b[1]][b[0]] - level];
        if (va > 0 !== vb > 0) { const u = va / (va - vb); cuts.push([(a[0] + (b[0] - a[0]) * u) * grid, (a[1] + (b[1] - a[1]) * u) * grid]); }
      }
      for (let n = 0; n + 1 < cuts.length; n += 2) pieces.push([...cuts[n], ...cuts[n + 1]]);
    }
    return { level, pieces };
  }).filter((one) => one.pieces.length);
}
// The way of a let-go test charge (q in nC, 1 mg, no friction, no gravity): places every `dt` seconds.
export function flight(charges, { x, y, q }, dt = 0.002, last = 3) {
  const way = [{ x, y, v: 0 }];
  let [vx, vy] = [0, 0];
  for (let t = 0; t < last; t += dt) {
    for (let n = 0; n < 8; n += 1) {
      const { ex, ey } = fieldAt(charges, x, y);
      const a = (q * 1e-9) / 1e-6;
      vx += (a * ex * dt) / 8;
      vy += (a * ey * dt) / 8;
      x += (vx * 1000 * dt) / 8;
      y += (vy * 1000 * dt) / 8;
    }
    way.push({ x, y, v: Math.hypot(vx, vy) });
    if (x < -20 || x > WIDTH + 20 || y < -20 || y > HEIGHT + 20 || charges.some((one) => Math.hypot(one.x - x, one.y - y) < SIZE + 7)) break;
  }
  return way;
}
const row = (q, y, count = 5) => Array.from({ length: count }, (_, n) => ({ q, x: 170 + n * 95, y }));
export const layouts = {
  dipole: [{ q: 4, x: 240, y: 210 }, { q: -4, x: 480, y: 210 }],
  single: [{ q: 4, x: 360, y: 210 }],
  same: [{ q: 4, x: 240, y: 210 }, { q: 4, x: 480, y: 210 }],
  uneven: [{ q: 6, x: 240, y: 210 }, { q: -2, x: 480, y: 210 }],
  plates: [...row(2, 90), ...row(-2, 330)],
};
