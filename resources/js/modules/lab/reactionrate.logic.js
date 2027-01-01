// Zinc and hydrochloric acid, with so much zinc that 100 mL of hydrogen forms. A model of first
// order: twice as fast for each 10 °C, with twice the acid, and with twice the surface.
export const GAS = 100;
export const LAST = 120; // seconds shown
export const surfaces = { lump: 1, chips: 2, powder: 5 };
export const rateOf = ({ temp, conc, size, cat }) => 0.016 * conc * surfaces[size] * 2 ** ((temp - 20) / 10) * (cat ? 3 : 1);
export const gasAt = (s, t) => GAS * (1 - Math.exp(-rateOf(s) * t));
// The share of hits that lead to a reaction; for the picture only.
export const luck = ({ temp, cat }) => Math.min(0.9, 0.28 * 1.4 ** ((temp - 20) / 10) * (cat ? 2.4 : 1));

export const VIEW = { w: 390, h: 150 };
// The pieces of zinc: the same amount, cut smaller.
export const pieces = {
  lump: [[145, 96, 100, 46]], chips: [[28, 112, 50, 30], [112, 118, 46, 28], [196, 112, 50, 30], [292, 116, 50, 28]],
  powder: Array.from({ length: 22 }, (_, n) => [10 + (n % 11) * 34 + (n > 10 ? 15 : 0), n > 10 ? 108 : 131, 15, 13]),
};
export const makeAcid = (random = Math.random) => Array.from({ length: 72 }, () => { const turn = random() * 6.283; return { x: random() * VIEW.w, y: random() * 88, dx: Math.cos(turn), dy: Math.sin(turn), own: 0.6 + random() * 0.8 }; });
export function moveAcid(list, { count, speed, blocks }, dt, hit) {
  list.slice(0, count).forEach((p) => {
    p.x += p.dx * speed * p.own * dt;
    p.y += p.dy * speed * p.own * dt;
    if (p.x < 6) { p.x = 6; p.dx = Math.abs(p.dx); } else if (p.x > VIEW.w - 6) { p.x = VIEW.w - 6; p.dx = -Math.abs(p.dx); }
    if (p.y < 6) { p.y = 6; p.dy = Math.abs(p.dy); } else if (p.y > VIEW.h - 6) { p.y = VIEW.h - 6; p.dy = -Math.abs(p.dy); }
    for (const [x, y, w, h] of blocks) {
      if (p.x < x - 5 || p.x > x + w + 5 || p.y < y - 5 || p.y > y + h + 5) continue;
      const out = [[p.x - x + 5, -1, 0], [x + w + 5 - p.x, 1, 0], [p.y - y + 5, 0, -1], [y + h + 5 - p.y, 0, 1]].sort((a, b) => a[0] - b[0])[0];
      if (out[1]) { p.x += out[1] * out[0]; p.dx = out[1] * Math.abs(p.dx); } else { p.y += out[2] * out[0]; p.dy = out[2] * Math.abs(p.dy); }
      hit(p);
      break;
    }
  });
}
