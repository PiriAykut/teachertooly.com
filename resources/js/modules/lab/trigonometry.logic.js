// Sine, cosine and tangent by degrees, with their exact values where there are some.
const roots = { 0: "0", 30: "1/2", 45: "√2/2", 60: "√3/2", 90: "1" };
const slopes = { 0: "0", 30: "√3/3", 45: "1", 60: "√3" };
export const turned = (deg) => ((deg % 360) + 360) % 360;
const signed = (value, text) => (text === undefined ? null : value < -1e-9 ? `−${text}` : text);
const rest = (deg) => { const at = turned(deg) % 180; return at > 90 ? 180 - at : at; }; // the angle with the x axis
export function trig(deg) {
  const t = (turned(deg) * Math.PI) / 180;
  const flat = rest(deg);
  const clean = (value) => (Math.abs(value) < 1e-12 ? 0 : value);
  const [sin, cos] = [clean(Math.sin(t)), clean(Math.cos(t))];
  const tan = cos === 0 ? null : clean(sin / cos);
  return { sin, cos, tan, exact: { sin: signed(sin, roots[flat]), cos: signed(cos, roots[90 - flat]), tan: tan === null ? null : signed(tan, slopes[flat]) } };
}
// 1–4, or 0 on an axis.
export const quadrant = (deg) => { const at = turned(deg); return at % 90 === 0 ? 0 : Math.floor(at / 90) + 1; };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
// 150 → "5π/6"
export function radians(deg) {
  if (deg === 0) return "0";
  const g = gcd(deg, 180);
  const [up, down] = [deg / g, 180 / g];
  return `${up === 1 ? "" : up}π${down === 1 ? "" : `/${down}`}`;
}
export const SPECIAL = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360];
// A dragged angle settles on a special one close by.
export const settle = (deg) => SPECIAL.find((one) => Math.abs(one - deg) <= 2) ?? Math.round(deg);
