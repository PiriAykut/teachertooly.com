import { clamp, elapsed, stopped, within } from "./science.logic.js";

// An ideal gas in a cylinder: P in atm, V in litres, T in kelvin, n in moles.
export const R = 0.082057;
export const SPAN = { V: [10, 40], T: [150, 600], n: [0.5, 2] };
export const gases = { he: 4.0026, n2: 28.014, o2: 31.998, ar: 39.95, co2: 44.009 };
export const pressure = ({ n, T, V }) => (n * R * T) / V;
export const volume = ({ n, T, P }) => (n * R * T) / P;
// Root mean square speed in m/s.
export const speedOf = (gas, T) => Math.sqrt((3 * 8.3145 * T) / (gases[gas] / 1000));

// With the pressure held, the piston's stops bound the temperature and the amount.
export function limits(s, { T = s.T, n = s.n } = {}) {
  if (s.hold !== "P") return SPAN;
  const fit = ([low, high], other) => [Math.max(low, (SPAN.V[0] * s.press) / (R * other)), Math.min(high, (SPAN.V[1] * s.press) / (R * other))];
  return { V: SPAN.V, T: fit(SPAN.T, n), n: fit(SPAN.n, T) };
}
// What is moving is the volume with the temperature held, and else the temperature.
export const moves = (s) => (s.hold === "T" ? "V" : "T");
const RATE = { V: 5, T: 45 };
export function live(s, now) {
  const key = moves(s);
  const [low, high] = limits(s)[key];
  const at = { V: s.V, T: s.T, n: s.n, [key]: s.way ? clamp(elapsed(s.clock, now, RATE[key] * s.way), low, high) : s[key] };
  if (s.hold === "P") at.V = clamp(volume({ ...at, P: s.press }), ...SPAN.V);
  return { ...at, P: pressure(at), low, high, end: s.way > 0 ? at[key] >= high - 1e-6 : at[key] <= low + 1e-6 };
}
export const settled = (s, now) => { const { V, T } = live(s, now); return { ...s, V, T, way: 0, clock: stopped(0) }; };
// What stays the same: P × V, P ÷ T or V ÷ T.
export const constantOf = (hold, { P, V, T }) => (hold === "T" ? P * V : hold === "V" ? P / T : V / T);
export const goodMark = (m) => m && within(m.V, 9.9, 40.1) && within(m.T, 149, 601) && within(m.n, 0.49, 2.01);

// --- Particles ----------------------------------------------------------------
// The cylinder of the picture: 1 wide (radius), and so high for a litre.
export const LITRE = 0.066;
export const MOST = 240; // particles for 2 mol
const bell = (random) => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
// x and z across, y up as a part of the height; the speeds are spread as in a real gas (each
// direction follows the bell curve), so some are slow and some fast.
export const makeGas = (count = MOST, random = Math.random) => Array.from({ length: count }, () => {
  const turn = random() * 2 * Math.PI, far = Math.sqrt(random()) * 0.92;
  return { x: Math.cos(turn) * far, z: Math.sin(turn) * far, y: random(), dx: bell(random), dy: bell(random), dz: bell(random) };
});
// How fast the picture moves: as the real gas does, slowed down to be seen.
export const pace = (gas, T) => 0.62 * speedOf(gas, T) / speedOf("n2", 300);
// y is in units of the picture. `hits` is given [x, y, z, 0 wall | 1 floor or piston] where a wall was struck.
export function moveGas(list, { count, high, speed, r }, seconds, hits = []) {
  for (let n = 0; n < count; n++) {
    const p = list[n], wall = 1 - r;
    p.x += p.dx * speed * seconds;
    p.y += p.dy * speed * seconds;
    p.z += p.dz * speed * seconds;
    const far = Math.hypot(p.x, p.z);
    if (far > wall) {
      const nx = p.x / far, nz = p.z / far, out = p.dx * nx + p.dz * nz;
      p.x = nx * wall;
      p.z = nz * wall;
      if (out > 0) { p.dx -= 2 * out * nx; p.dz -= 2 * out * nz; hits.push([nx, p.y, nz, 0]); }
    }
    if (p.y < r) { p.y = r; p.dy = Math.abs(p.dy); hits.push([p.x, 0, p.z, 1]); } else if (p.y > high - r) { p.y = high - r; p.dy = -Math.abs(p.dy); hits.push([p.x, high, p.z, 1]); }
  }
  return list;
}
// The share of particles at a speed v (m/s), for each m/s: the Maxwell-Boltzmann curve.
export function spread(gas, T, v) {
  const a = gases[gas] / 1000 / (8.3145 * T);
  return Math.sqrt(2 / Math.PI) * a ** 1.5 * v * v * Math.exp(-a * v * v / 2);
}
