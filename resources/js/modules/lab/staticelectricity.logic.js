// Static electricity, counted in "pieces of charge": a drawing model, not coulombs.
export const MOST = 12; // electrons a balloon can take from the sweater
export const SWEATER = { x: 118, y: 196, w: 92, h: 128 }; // middle and half sizes
export const WALL = 664; // its face
export const BALLOON = { w: 52, h: 64 };
export const onSweater = ({ x, y }) => Math.abs(x - SWEATER.x) < SWEATER.w + 26 && Math.abs(y - SWEATER.y) < SWEATER.h + 20;
export const farFromWall = (x) => Math.max(0, WALL - (x + BALLOON.w));
// How far a charged balloon reaches with its pull on the wall.
const reach = (charge) => 20 + charge * 17;
// Where a balloon goes when the hand lets go: to the sweater, to the wall, or nowhere.
export function letGo({ x, y }, charge) {
  if (!charge) return { x, y, to: "rest" };
  if (farFromWall(x) <= reach(charge)) return { x: WALL - BALLOON.w, y, to: "wall" };
  const sweater = { x: SWEATER.x + SWEATER.w + 20, y: SWEATER.y, to: "sweater" };
  return x - sweater.x < reach(charge) * 1.5 ? { ...sweater, x: Math.min(x, sweater.x), y: Math.min(300, Math.max(110, y)) } : { x, y, to: "rest" };
}
// How far the wall's electrons step back (in units of the drawing) at the height y.
export const shiftAt = (charge, balloon, y) => { const d = Math.hypot(farFromWall(balloon.x) + 34, y - balloon.y); return Math.min(13, (charge * 3400) / (d * d)); };

// Two balloons on strings of the same length hung 2·half apart: how far each swings out (+) or in (−), in degrees.
export const STRING = 190;
export function hang(a, b, half = 80) {
  // A neutral one is drawn too, a little: its charges shift.
  const force = a && b ? a * b : -Math.abs(a || b) * 0.5;
  if (!force) return 0;
  const closest = BALLOON.w; // they touch: no nearer than this from the middle
  let [low, high] = [-Math.asin((half - closest) / STRING), 1.2];
  const push = (angle) => (force * 130) / (half + STRING * Math.sin(angle)) ** 2 - Math.tan(angle);
  if (push(low) < 0) return (low * 180) / Math.PI;
  // From straight down outwards (repelling) or inwards (attracting) to the first balance.
  if (force > 0) low = 0;
  else {
    let angle = 0;
    while (angle > low && push(angle) < 0) angle -= 0.002;
    return (Math.max(low, angle) * 180) / Math.PI;
  }
  for (let n = 0; n < 50; n += 1) { const middle = (low + high) / 2; if (push(middle) > 0) low = middle; else high = middle; }
  return (low * 180) / Math.PI;
}

// Electroscope. rod: -1, 0, 1. near: 0 far, 1 near. own: charge it has itself, from -6 to 6.
export function scopeAt({ rod, near, own }) {
  const driven = near ? rod * 4 : 0; // pushed from the knob to the leaves
  return { knob: own / 2 - driven, leaves: own / 2 + driven };
}
export const leafAngle = (leaves) => Math.min(48, Math.abs(leaves) * 8);
// Joined to the ground while the rod is near, the leaves end up neutral.
export const grounded = ({ rod, near }) => (near ? -rod * 8 : 0);
