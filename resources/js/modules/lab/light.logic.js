// Rays. Angles in degrees from the normal; lengths in cm.
export const media = { air: 1, water: 1.33, glass: 1.5, diamond: 2.42 };
const rad = Math.PI / 180;
export function refract(n1, n2, angle) {
  const sin = (n1 / n2) * Math.sin(angle * rad);
  const critical = n1 > n2 ? Math.asin(n2 / n1) / rad : null;
  if (sin > 1) return { total: true, angle: null, critical, mirrored: 1 };
  const out = Math.asin(sin);
  const [c1, c2] = [Math.cos(angle * rad), Math.cos(out)];
  // How much of unpolarised light is thrown back (Fresnel).
  const s = ((n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2)) ** 2;
  const p = ((n1 * c2 - n2 * c1) / (n1 * c2 + n2 * c1)) ** 2;
  return { total: false, angle: out / rad, critical, mirrored: (s + p) / 2 };
}
// A thin lens or a mirror: f > 0 gathers, f < 0 spreads, Infinity is a plane mirror.
// `at`: image distance, above 0 on the side where the light goes on; m: size, below 0 upside down.
export function imageOf(f, distance) {
  const inverse = (Number.isFinite(f) ? 1 / f : 0) - 1 / distance;
  if (Math.abs(inverse) < 1e-9) return { at: Infinity, m: Infinity, real: false };
  const at = 1 / inverse;
  return { at, m: -at / distance, real: at > 0 };
}
// The three rays one can draw without calculating, from the tip: where each meets the lens or
// mirror and how steeply it goes on (rise for each cm).
export function raysOf(f, distance, height) {
  const meets = [height, 0];
  if (!Number.isFinite(f)) meets.push(height / 2);
  else if (Math.abs(distance - f) > 1e-9) meets.push((-height * f) / (distance - f));
  return meets.map((y) => ({ y, slope: (y - height) / distance - (Number.isFinite(f) ? y / f : 0) }));
}
