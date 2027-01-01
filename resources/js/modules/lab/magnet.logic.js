// A bar magnet as two point poles: good enough for the shape of the field outside it.
// turn: quarter turns; with 0 the north pole is on the right.
export const HALF = 70; // half the length of a magnet
export const THICK = 24; // half its thickness
const IN = 58; // the poles sit a little inside the ends
const ways = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const polesOf = (magnets) => magnets.flatMap(({ x, y, turn }) => { const [dx, dy] = ways[turn]; return [{ x: x + dx * IN, y: y + dy * IN, q: 1 }, { x: x - dx * IN, y: y - dy * IN, q: -1 }]; });
export function fieldAt(poles, x, y) {
  let [bx, by] = [0, 0];
  for (const pole of poles) {
    const [dx, dy] = [x - pole.x, y - pole.y];
    const r = Math.max(6, Math.hypot(dx, dy));
    bx += (pole.q * dx) / r ** 3;
    by += (pole.q * dy) / r ** 3;
  }
  return [bx, by];
}
// Field lines from every north pole (and, for those that come from far away, back from the souths).
export function linesOf(poles, width, height, count = 16) {
  const lines = [];
  const trace = (start, sense) => {
    const points = [start];
    let [x, y] = start;
    for (let n = 0; n < 900; n += 1) {
      const [a, b] = fieldAt(poles, x, y);
      const size = Math.hypot(a, b);
      if (!size) break;
      // Half a step first, then the whole step in the direction found there.
      const [mx, my] = [x + (a / size) * sense * 2.5, y + (b / size) * sense * 2.5];
      const [c, d] = fieldAt(poles, mx, my);
      const far = Math.hypot(c, d) || 1;
      x += (c / far) * sense * 5;
      y += (d / far) * sense * 5;
      points.push([x, y]);
      if (poles.some((pole) => pole.q === -sense && Math.hypot(x - pole.x, y - pole.y) < 9)) return { points, ends: true };
      if (x < -width || x > width * 2 || y < -height * 1.5 || y > height * 2.5) break;
    }
    return { points, ends: false };
  };
  for (const sense of [1, -1]) {
    for (const pole of poles.filter((one) => one.q === sense)) {
      for (let n = 0; n < count; n += 1) {
        const angle = ((n + 0.5) / count) * 2 * Math.PI;
        const line = trace([pole.x + 9 * Math.cos(angle), pole.y + 9 * Math.sin(angle)], sense);
        // Lines that reach a south pole are already drawn from the north.
        if (sense === 1) lines.push(line.points);
        else if (!line.ends) lines.push(line.points.reverse());
      }
    }
  }
  return lines;
}
// The pull of the second magnet on the first: above 0 they attract.
export function pullBetween(a, b) {
  const [mine, theirs] = [polesOf([a]), polesOf([b])];
  let [fx, fy] = [0, 0];
  for (const one of mine) for (const other of theirs) {
    const [dx, dy] = [one.x - other.x, one.y - other.y];
    const r = Math.max(20, Math.hypot(dx, dy));
    fx += (one.q * other.q * dx) / r ** 3;
    fy += (one.q * other.q * dy) / r ** 3;
  }
  const [x, y] = [b.x - a.x, b.y - a.y];
  const far = Math.hypot(x, y) || 1;
  return { force: (fx * x + fy * y) / far, strength: Math.hypot(fx, fy) };
}
const box = ({ x, y, turn }) => (turn % 2 ? [x, y, THICK, HALF] : [x, y, HALF, THICK]);
export const overlap = (a, b) => { const [p, q] = [box(a), box(b)]; return Math.abs(p[0] - q[0]) < p[2] + q[2] + 4 && Math.abs(p[1] - q[1]) < p[3] + q[3] + 4; };
export const materials = { nail: true, clip: true, nickel: true, copper: false, can: false, wood: false, brick: false, glass: false };
