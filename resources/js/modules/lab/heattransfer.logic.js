// Heat on its three ways. Times are seconds of the experiment (it is shown faster than it is).
export const ROOM = 20;
export const HOT = 200; // the block the rods stand in
export const WAX = 60; // wax that holds the pins melts
export const LONG = 0.3; // metres
export const PINS = [0.05, 0.1, 0.15, 0.2, 0.25];
// Thermal diffusivity (m²/s) and conductivity (W/m·K) near room temperature.
export const rods = { copper: { a: 1.15e-4, k: 400 }, aluminium: { a: 9.7e-5, k: 237 }, iron: { a: 2.3e-5, k: 80 }, glass: { a: 3.4e-7, k: 1 } };

const erfc = (x) => {
  const t = 1 / (1 + 0.3275911 * x);
  return t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x);
};
// A rod kept hot at one end, its sides and its other end losing nothing.
export function rodAt(a, x, time) {
  if (x <= 0) return HOT;
  if (time <= 0) return ROOM;
  const reach = (a * time) / LONG ** 2;
  let part = 0;
  if (reach < 0.3) {
    const wide = 2 * Math.sqrt(a * time);
    part = erfc(x / wide) + erfc((2 * LONG - x) / wide);
  } else {
    part = 1;
    for (let n = 1; n < 12; n += 2) part -= (4 / (n * Math.PI)) * Math.sin((n * Math.PI * x) / (2 * LONG)) * Math.exp(-((n * Math.PI) ** 2 / 4) * reach);
  }
  return ROOM + (HOT - ROOM) * Math.min(1, Math.max(0, part));
}
// When the wax under a pin has melted.
export function meltsAt(a, x) {
  let [low, high] = [0, 1e6];
  for (let n = 0; n < 50; n += 1) {
    const middle = (low + high) / 2;
    if (rodAt(a, x, middle) < WAX) low = middle;
    else high = middle;
  }
  return high;
}

// Three cans under a heat lamp: what they take in of its light, what they give off as heat rays.
export const cans = { black: { takes: 0.95, gives: 0.95 }, white: { takes: 0.4, gives: 0.9 }, shiny: { takes: 0.1, gives: 0.1 } };
const AIR = 5; // W/m²K lost to the air
const RAYS = 6; // W/m²K a perfectly black can gives off by radiation near room temperature
const STORE = 6000; // J/m²K
export function canAt(kind, distance, time) {
  const { takes, gives } = cans[kind];
  const light = 400 * (20 / distance) ** 2;
  const loss = AIR + RAYS * gives;
  return ROOM + ((takes * light) / loss) * (1 - Math.exp((-loss * time) / STORE));
}

// Currents in a fluid, in a box of 1 × 1 (y downwards). Two rolls for a pot heated in the middle.
export function flowAt(scene, night, x, y) {
  const rolls = scene === "pot" ? 2 : 1;
  const way = scene === "pot" || (scene === "coast" && night) ? -1 : 1;
  return [way * Math.sin(rolls * Math.PI * x) * Math.cos(Math.PI * y), -way * rolls * Math.cos(rolls * Math.PI * x) * Math.sin(Math.PI * y)];
}
export const makeDrops = (count = 90, random = Math.random) => Array.from({ length: count }, () => ({ x: random(), y: random(), heat: 0.5 }));
export function moveDrops(drops, { scene, night, power, wide = 1 }, seconds) {
  const speed = power * 0.11;
  for (const drop of drops) {
    const [u, v] = flowAt(scene, night, drop.x, drop.y);
    drop.x = Math.min(0.985, Math.max(0.015, drop.x + (u * speed * seconds) / wide));
    drop.y = Math.min(0.98, Math.max(0.02, drop.y + (v * speed * seconds) / (scene === "pot" ? 2 : 1)));
    const aim = power ? 0.5 - 0.5 * (v / (scene === "pot" ? 2 : 1)) : 0.35;
    drop.heat += (aim - drop.heat) * Math.min(1, seconds * 1.6);
  }
}
