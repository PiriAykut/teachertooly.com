// The Earth: the map's projection and its inverse, the globe as seen from far away, distances,
// and where the sun stands.
const R = Math.PI / 180;
export const RADIUS = 6371;

// Natural Earth projection (Šavrič, Patterson, Jenny). The map's drawing fills 960 × 480 with it:
// scale and middle were measured from that drawing (see tests/js/visual.test.mjs).
export const SCALE = 176.2;
export const MIDDLE = [480, 275.6];
const across = (p) => { const a = p * p; const b = a * a; return 0.8707 - 0.131979 * a + b * (-0.013791 + b * (0.003971 * a - 0.001529 * b)); };
const upward = (p) => { const a = p * p; const b = a * a; return p * (1.007226 + a * (0.015085 + b * (-0.044475 + 0.028874 * a - 0.005916 * b))); };
const slope = (p) => { const a = p * p; const b = a * a; return 1.007226 + a * (0.045255 + b * (-0.311325 + 0.259866 * a - 0.065076 * b)); };
export const project = (lon, lat) => [MIDDLE[0] + SCALE * lon * R * across(lat * R), MIDDLE[1] - SCALE * upward(lat * R)];
export function invert(x, y) {
  const goal = (MIDDLE[1] - y) / SCALE;
  let p = goal;
  for (let n = 0; n < 12; n += 1) p -= (upward(p) - goal) / slope(p);
  return [(x - MIDDLE[0]) / SCALE / across(p) / R, p / R];
}
export const onEarth = ([lon, lat]) => Math.abs(lon) <= 180.5 && Math.abs(lat) <= 90;

// "M…L…Z" → rings of [x, y].
export const rings = (path) => path.split("M").filter(Boolean).map((part) => part.replace("Z", "").split("L").map((pair) => pair.split(",").map(Number)));
export function within([x, y], ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}
export function gapTo([x, y], ring) {
  let least = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [[ax, ay], [bx, by]] = [ring[i], ring[j]];
    const [dx, dy] = [bx - ax, by - ay];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    least = Math.min(least, Math.hypot(ax + t * dx - x, ay + t * dy - y));
  }
  return least;
}
// The country at a place, or the nearest one within `reach`. `first`: taken when it is near enough.
export function countryAt(shapes, point, reach = 0, first = null) {
  if (first && shapes[first]?.some((ring) => within(point, ring) || gapTo(point, ring) < reach)) return first;
  const ids = Object.keys(shapes);
  const inside = ids.find((id) => shapes[id].some((ring) => within(point, ring)));
  if (inside) return inside;
  let best = null;
  let least = reach;
  for (const id of ids) for (const ring of shapes[id]) { const gap = gapTo(point, ring); if (gap < least) { least = gap; best = id; } }
  return best;
}

export const vector = (lon, lat) => [Math.cos(lat * R) * Math.cos(lon * R), Math.cos(lat * R) * Math.sin(lon * R), Math.sin(lat * R)];
export function distance([lonA, latA], [lonB, latB]) {
  const h = Math.sin(((latB - latA) * R) / 2) ** 2 + Math.cos(latA * R) * Math.cos(latB * R) * Math.sin(((lonB - lonA) * R) / 2) ** 2;
  return 2 * RADIUS * Math.asin(Math.min(1, Math.sqrt(h)));
}
// Places along the shortest way between two others.
export function shortest(a, b, steps = 48) {
  const [p, q] = [vector(...a), vector(...b)];
  const angle = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
  if (angle < 1e-6) return [a];
  return Array.from({ length: steps + 1 }, (_, n) => {
    const [u, v] = [Math.sin(angle * (1 - n / steps)) / Math.sin(angle), Math.sin((angle * n) / steps) / Math.sin(angle)];
    const [x, y, z] = [0, 1, 2].map((k) => u * p[k] + v * q[k]);
    return [Math.atan2(y, x) / R, Math.asin(Math.max(-1, Math.min(1, z))) / R];
  });
}

// The globe from far away with [lon0, lat0] in the middle: x right, y down, z towards us (radius 1).
export function turnedBy(lon0, lat0) {
  const [s, c] = [Math.sin(lat0 * R), Math.cos(lat0 * R)];
  return (lon, lat) => {
    const l = (lon - lon0) * R;
    const [sp, cp] = [Math.sin(lat * R), Math.cos(lat * R)];
    return [cp * Math.sin(l), -(c * sp - s * cp * Math.cos(l)), s * sp + c * cp * Math.cos(l)];
  };
}
export function seenAt(x, y, lon0, lat0) {
  const far = Math.hypot(x, y);
  if (far > 1) return null;
  const z = Math.sqrt(1 - far * far);
  const [s, c] = [Math.sin(lat0 * R), Math.cos(lat0 * R)];
  return [wrap(lon0 + Math.atan2(x, z * c + y * s) / R), Math.asin(z * s - y * c) / R];
}
export const wrap = (lon) => ((((lon + 180) % 360) + 360) % 360) - 180;

// Where the sun is overhead at a moment (Astronomical Almanac's short formula; good to 0.01°).
export function sunAt(ms) {
  const n = ms / 86400000 - 10957.5;
  const g = (357.528 + 0.9856003 * n) * R;
  const l = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R;
  const tilt = (23.439 - 0.0000004 * n) * R;
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(l), Math.cos(l)) / R;
  return [wrap(ascension - 15 * (18.697374558 + 24.06570982441908 * n)), Math.asin(Math.sin(tilt) * Math.sin(l)) / R];
}
// Height of the sun over the horizon at a place, in degrees.
export function sunHeight([lon, lat], sun) {
  const [p, q] = [vector(lon, lat), vector(...sun)];
  return Math.asin(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) / R;
}
// Hours of day at a latitude; the sun's size and the air's bending are counted (−0.833°).
export function dayLength(lat, declination) {
  const c = (Math.sin(-0.833 * R) - Math.sin(lat * R) * Math.sin(declination * R)) / (Math.cos(lat * R) * Math.cos(declination * R));
  return c <= -1 ? 24 : c >= 1 ? 0 : (2 * Math.acos(c)) / R / 15;
}
