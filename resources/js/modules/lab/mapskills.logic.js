// A town drawn on paper: 40 units of the drawing are a centimetre of the map. 18 × 10 cm.
export const WIDTH = 720;
export const HEIGHT = 400;
export const CM = 40;
export const COLS = 6;
export const ROWS = 4;

export const places = {
  museum: [60, 50], mosque: [300, 50], hospital: [420, 50], stadium: [660, 50], school: [180, 150], park: [300, 150], library: [540, 150],
  home: [60, 250], market: [420, 250], post: [180, 350], fire: [420, 350], station: [660, 350],
};
export const placeIds = Object.keys(places);
export const near = ({ x, y }, reach = 44) => placeIds.find((id) => Math.hypot(places[id][0] - x, places[id][1] - y) <= reach) ?? null;

// --- Directions -----------------------------------------------------------
export const ways = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];
// From the north, clockwise; the drawing's y goes down.
export const bearing = ([ax, ay], [bx, by]) => ((Math.atan2(bx - ax, ay - by) * 180) / Math.PI + 360) % 360;
export const wayOf = (degrees) => ways[Math.round(degrees / 45) % 8];
const offBy = (degrees) => Math.abs(degrees - Math.round(degrees / 45) * 45);

// --- Scale ----------------------------------------------------------------
export const scales = [5000, 10000, 25000, 50000];
export const centimetres = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay) / CM;
// Metres on the ground for centimetres on the map.
export const metres = (cm, scale) => (cm * scale) / 100;
export const WALK = 75; // metres a minute, about 4.5 km/h

// --- Squares --------------------------------------------------------------
export const cellOf = ([x, y]) => `${"ABCDEF"[Math.min(COLS - 1, Math.max(0, Math.floor(x / (WIDTH / COLS))))]}${Math.min(ROWS, Math.max(1, Math.floor(y / (HEIGHT / ROWS)) + 1))}`;

// --- Latitude and longitude -----------------------------------------------
export const cities = { ankara: [33, 40], istanbul: [29, 41], london: [0, 52], newyork: [-74, 41], rio: [-43, -23], sydney: [151, -34], tokyo: [140, 36], cairo: [31, 30], nairobi: [37, -1], moscow: [38, 56], mecca: [40, 21], buenosaires: [-58, -35] };
export const cityIds = Object.keys(cities);
export const KM_A_DEGREE = 111;
// Minutes the local (sun) time is ahead of Greenwich: 4 for each degree.
export const minutesAhead = (lon) => lon * 4;

// --- Tasks ----------------------------------------------------------------
const pick = (list, random) => list[Math.floor(random() * list.length)];
export const mixed = (list, random = Math.random) => { const out = [...list]; for (let n = out.length - 1; n > 0; n -= 1) { const m = Math.floor(random() * (n + 1)); [out[n], out[m]] = [out[m], out[n]]; } return out; };
const pairs = placeIds.flatMap((a) => placeIds.filter((b) => b !== a).map((b) => [a, b]));
// Only pairs whose direction nobody can argue about.
export const clearPairs = pairs.filter(([a, b]) => offBy(bearing(places[a], places[b])) <= 9);
const evenPairs = pairs.filter(([a, b]) => { const cm = centimetres(places[a], places[b]); return Math.abs(cm * 2 - Math.round(cm * 2)) < 1e-9; });

// { mode, kind, a, b, scale, options: […], right: the option that is the answer }
export function makeTask(mode, scale, random = Math.random) {
  if (mode === "directions") {
    const [a, b] = pick(clearPairs, random);
    const right = wayOf(bearing(places[a], places[b]));
    const opposite = ways[(ways.indexOf(right) + 4) % 8];
    return { mode, kind: "way", a, b, scale, options: mixed([right, opposite, ...mixed(ways.filter((one) => one !== right && one !== opposite), random).slice(0, 2)], random), right };
  }
  if (mode === "scale") {
    const [a, b] = pick(evenPairs, random);
    const right = metres(centimetres(places[a], places[b]), scale);
    return { mode, kind: "length", a, b, scale, options: mixed([right, right * 10, right / 10, right * 2], random), right };
  }
  if (mode === "grid") {
    const a = pick(placeIds, random);
    if (random() < 0.5) return { mode, kind: "find", a, b: a, scale, options: mixed([a, ...mixed(placeIds.filter((id) => id !== a), random).slice(0, 3)], random), right: a };
    const right = cellOf(places[a]);
    const others = mixed(["A", "B", "C", "D", "E", "F"].flatMap((col) => [1, 2, 3, 4].map((row) => `${col}${row}`)).filter((cell) => cell !== right && (cell[0] === right[0] || cell[1] === right[1])), random).slice(0, 3);
    return { mode, kind: "cell", a, b: a, scale, options: mixed([right, ...others], random), right };
  }
  const lon = pick([30, 60, 90, 120], random);
  const lat = pick([30, 60], random);
  // The same numbers in the four quarters of the world.
  const options = mixed([[lon, lat], [-lon, lat], [lon, -lat], [-lon, -lat]].map((one) => one.join(",")), random);
  return { mode, kind: "point", a: "school", b: "school", scale, options, right: pick(options, random) };
}
// A task kept or sent by others is worked out again.
export function goodTask(t) {
  if (!t || !placeIds.includes(t.a) || !placeIds.includes(t.b) || !scales.includes(t.scale) || !Array.isArray(t.options) || t.options.length !== 4 || new Set(t.options).size !== 4 || !t.options.includes(t.right)) return false;
  if (t.kind === "way") return t.mode === "directions" && t.a !== t.b && t.options.every((one) => ways.includes(one)) && t.right === wayOf(bearing(places[t.a], places[t.b]));
  if (t.kind === "length") return t.mode === "scale" && t.options.every(Number.isFinite) && t.right === metres(centimetres(places[t.a], places[t.b]), t.scale);
  if (t.kind === "find") return t.mode === "grid" && t.options.every((one) => placeIds.includes(one)) && t.right === t.a;
  if (t.kind === "cell") return t.mode === "grid" && t.options.every((one) => /^[A-F][1-4]$/.test(one)) && t.right === cellOf(places[t.a]);
  return t.kind === "point" && t.mode === "coords" && t.options.every((one) => /^-?(30|60|90|120),-?(30|60)$/.test(one));
}
