// The saltiness of a solution is given as % of salt (NaCl) with the same osmotic pull.
export const INSIDE = 0.9;
export const BURST = 1.6; // a red blood cell bursts when its volume is this many times the normal one
const SOLID = { animal: 0.4, plant: 0.3 }; // the part of a cell that is not water able to leave
const TAU = 3; // seconds in which two thirds of the way is done
export const solution = (out) => (Math.abs(out - INSIDE) < 0.051 ? "iso" : out < INSIDE ? "hypo" : "hyper");
// The volume a cell settles at (1 = normal): water moves until both sides pull equally. A plant
// cell is held by its wall.
export function settled(kind, out) {
  if (solution(out) === "iso") return 1;
  const size = SOLID[kind] + (1 - SOLID[kind]) * (INSIDE / Math.max(out, 0.02));
  return kind === "plant" ? Math.min(1.05, size) : Math.min(4, size);
}
export const volumeAt = (kind, out, from, seconds) => { const end = settled(kind, out); return end + (from - end) * Math.exp(-seconds / TAU); };
// When an animal cell in this solution bursts (seconds), or null.
export function burstAt(kind, out, from) {
  const end = settled(kind, out);
  return kind === "animal" && end > BURST ? Math.max(0, TAU * Math.log((end - from) / (end - BURST))) : null;
}
// --- Particles in a box with a membrane in the middle ---
export const TANK = { width: 560, height: 270, wall: 280 };
export const PORES = [34, 101, 168, 235]; // the middle of each opening
export const PORE = 12; // half of its height
const sizes = { small: 5.5, big: 14 };
export function release(small, big, random = Math.random) {
  const put = (kind, count) => Array.from({ length: count }, () => { const r = sizes[kind]; const turn = random() * Math.PI * 2; return { kind, r, x: r + 4 + random() * (TANK.wall - 2 * r - 16), y: r + random() * (TANK.height - 2 * r), vx: Math.cos(turn), vy: Math.sin(turn) }; });
  return [...put("big", big), ...put("small", small)];
}
export function wander(list, seconds, speed, random = Math.random) {
  for (const p of list) {
    const turn = (random() - 0.5) * 5 * seconds;
    [p.vx, p.vy] = [p.vx * Math.cos(turn) - p.vy * Math.sin(turn), p.vx * Math.sin(turn) + p.vy * Math.cos(turn)];
    const go = (speed * (p.kind === "big" ? 0.55 : 1)) * seconds;
    let [x, y] = [p.x + p.vx * go, p.y + p.vy * go];
    if (x < p.r || x > TANK.width - p.r) { p.vx = -p.vx; x = Math.min(TANK.width - p.r, Math.max(p.r, x)); }
    if (y < p.r || y > TANK.height - p.r) { p.vy = -p.vy; y = Math.min(TANK.height - p.r, Math.max(p.r, y)); }
    // The membrane is only open to what fits through a pore.
    const fits = PORES.some((at) => Math.abs(y - at) + p.r <= PORE + 1);
    const left = p.x < TANK.wall;
    if (!fits && Math.abs(x - TANK.wall) < p.r + 5) { p.vx = (left ? -1 : 1) * Math.abs(p.vx || 0.5); x = TANK.wall + (left ? -1 : 1) * (p.r + 5); }
    p.x = x; p.y = y;
  }
}
export function sides(list) {
  const out = { small: [0, 0], big: [0, 0] };
  for (const p of list) out[p.kind][p.x < TANK.wall ? 0 : 1] += 1;
  return out;
}
