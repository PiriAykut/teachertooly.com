// Two or three sets: where the circles are, which region a point is in (bit 1: A, 2: B, 4: C),
// and the operations between them.
export const W = 720;
export const H = 430;
export const circles = (n) => (n === 2 ? [{ x: 268, y: 222, r: 168 }, { x: 452, y: 222, r: 168 }] : [{ x: 282, y: 158, r: 130 }, { x: 438, y: 158, r: 130 }, { x: 360, y: 282, r: 130 }]);
export const regionAt = (n, x, y) => circles(n).reduce((sum, c, k) => sum + (Math.hypot(x - c.x, y - c.y) < c.r ? 1 << k : 0), 0);
export const regions = (n) => Array.from({ length: 1 << n }, (_, m) => m);
const has = (m, k) => Boolean(m & (1 << k));

export const OPS = {
  union: { sign: "A ∪ B", of: (m) => has(m, 0) || has(m, 1) },
  inter: { sign: "A ∩ B", of: (m) => has(m, 0) && has(m, 1) },
  aMinus: { sign: "A \\ B", of: (m) => has(m, 0) && !has(m, 1) },
  bMinus: { sign: "B \\ A", of: (m) => has(m, 1) && !has(m, 0) },
  sym: { sign: "(A ∪ B) \\ (A ∩ B)", of: (m) => has(m, 0) !== has(m, 1) },
  outA: { sign: "A′", of: (m) => !has(m, 0) },
  outside: { sign: "(A ∪ B)′", of: (m) => !has(m, 0) && !has(m, 1) },
  union3: { sign: "A ∪ B ∪ C", of: (m) => m > 0, three: true },
  inter3: { sign: "A ∩ B ∩ C", of: (m) => m === 7, three: true },
  only3: { sign: "A \\ (B ∪ C)", of: (m) => m === 1, three: true },
  outside3: { sign: "(A ∪ B ∪ C)′", of: (m) => m === 0, three: true },
};
export const opsOf = (n) => Object.keys(OPS).filter((id) => n === 3 || !OPS[id].three);

export const chipWidth = (text) => Math.max(44, String(text).length * 8.6 + 24);
// A free place for a card inside a region: clear of the edges and of the cards already there.
export function spot(n, region, width, taken) {
  const round = circles(n);
  const fits = (x, y, edge) => {
    for (const [dx, dy] of [[0, 0], [-width / 2, 0], [width / 2, 0], [0, -14], [0, 14]]) if (regionAt(n, x + dx * edge, y + dy * edge) !== region) return false;
    return true;
  };
  for (const [edge, apart] of [[1, 1], [0.6, 1], [0, 1], [0, 0.5], [0, 0]]) {
    const points = [];
    for (let y = 30; y <= H - 24; y += 9) for (let x = width / 2 + 6; x <= W - width / 2 - 6; x += 9) if (fits(x, y, edge) && !(y < 62 && round.some((c) => Math.abs(x - c.x) < 110) && n === 2)) points.push([x, y]);
    const open = points.filter(([x, y]) => !taken.some((one) => Math.abs(one.x - x) < ((one.w + width) / 2 + 5) * apart && Math.abs(one.y - y) < 46 * apart));
    if (!open.length) continue;
    const middle = [0, 1].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length);
    if (!region) middle[1] = H;
    open.sort((a, b) => Math.hypot(a[0] - middle[0], a[1] - middle[1]) - Math.hypot(b[0] - middle[0], b[1] - middle[1]));
    return { x: Math.round(open[0][0]), y: Math.round(open[0][1]) };
  }
  return { x: 40, y: H - 30 };
}
// The cards still waiting, in rows under the drawing; `k` times as large on a narrow screen.
export function trayPlaces(items, k = 1) {
  const rows = [[]];
  let wide = 0;
  for (const one of items) {
    const w = chipWidth(one.text) * k;
    if (wide + w + 10 > W - 20 && rows[rows.length - 1].length) { rows.push([]); wide = 0; }
    rows[rows.length - 1].push({ id: one.id, w });
    wide += w + 10;
  }
  const out = new Map();
  rows.forEach((row, r) => { let x = (W - row.reduce((sum, one) => sum + one.w + 10, -10)) / 2; row.forEach((one) => { out.set(one.id, { x: x + one.w / 2, y: H + (30 + r * 42) * k }); x += one.w + 10; }); });
  return { at: out, height: (Math.max(1, rows.length) * 42 + 18) * k };
}
