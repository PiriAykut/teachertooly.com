// How letters are written by hand: upright print letters, each a list of strokes in the order
// they are made. The paper: 0 is the top of capitals, 40 the top of small letters, 100 the line
// they stand on, 140 as far down as they go. Strokes: "M x y", then "L x y", "Q cx cy x y",
// "C ax ay bx by x y" and "A cx cy rx ry from to" (an arc; degrees, 0 right, 90 down).

const dot = (x, y) => `M${x} ${y - 1} L${x} ${y + 2}`;
const breve = (x, y) => `M${x - 14} ${y} Q${x} ${y + 17} ${x + 14} ${y}`;
const tail = (x) => `M${x} 101 Q${x + 13} 108 ${x + 8} 117 Q${x + 2} 124 ${x - 9} 120`;
const O = "M46 0 A46 50 38 50 -90 -450";
const C = "M74 18 A46 50 36 50 -40 -320";
const G = "M74 18 A46 50 36 50 -40 -360 L54 50";
const S = "M60 16 C52 -5 10 -6 10 24 C10 54 64 44 64 74 C64 106 14 106 6 82";
const U = "M10 0 L10 66 A36 66 26 34 180 0 L62 0";
const o = "M34 40 A34 70 26 30 -90 -450";
const c = "M54 50 A34 70 26 30 -42 -318";
const g = "M53 49 A34 70 26 30 -45 -360 L60 40 L60 112 A34 112 26 26 0 150";
const s = "M46 50 C40 36 10 35 10 54 C10 73 48 65 48 84 C48 105 12 104 5 90";
const u = "M10 40 L10 74 A34 74 24 26 180 0 L58 40 L58 100";

const shapes = {
  A: [76, "M38 0 L4 100", "M38 0 L72 100", "M17 64 L59 64"],
  B: [70, "M10 0 L10 100", "M10 0 L34 0 A34 24 22 24 -90 90 L10 48 L36 48 A36 74 26 26 -90 90 L10 100"],
  C: [80, C], Ç: [80, C, tail(44)],
  D: [78, "M10 0 L10 100", "M10 0 L28 0 A28 50 42 50 -90 90 L10 100"],
  E: [64, "M10 0 L10 100", "M10 0 L58 0", "M10 48 L50 48", "M10 100 L58 100"],
  F: [62, "M10 0 L10 100", "M10 0 L58 0", "M10 48 L50 48"],
  G: [88, G], Ğ: [88, G, breve(46, -26)],
  H: [72, "M10 0 L10 100", "M62 0 L62 100", "M10 48 L62 48"],
  I: [24, "M12 0 L12 100"], İ: [24, "M12 0 L12 100", dot(12, -18)],
  J: [56, "M46 0 L46 72 A24 72 22 28 0 170"],
  K: [68, "M10 0 L10 100", "M60 0 L10 56", "M27 40 L64 100"],
  L: [60, "M10 0 L10 100 L56 100"],
  M: [88, "M10 0 L10 100", "M10 0 L44 72 L78 0 L78 100"],
  N: [76, "M10 0 L10 100", "M10 0 L66 100 L66 0"],
  O: [92, O], Ö: [92, O, dot(32, -18), dot(60, -18)],
  P: [66, "M10 0 L10 100", "M10 0 L34 0 A34 27 26 27 -90 90 L10 54"],
  Q: [92, O, "M56 72 L84 104"],
  R: [68, "M10 0 L10 100", "M10 0 L34 0 A34 26 25 26 -90 90 L10 52", "M30 52 L62 100"],
  S: [70, S], Ş: [70, S, tail(34)],
  T: [72, "M36 0 L36 100", "M4 0 L68 0"],
  U: [72, U], Ü: [72, U, dot(24, -18), dot(48, -18)],
  V: [72, "M4 0 L36 100 L68 0"], W: [98, "M4 0 L27 100 L49 10 L71 100 L94 0"],
  X: [70, "M6 0 L64 100", "M64 0 L6 100"], Y: [70, "M4 0 L34 50", "M64 0 L34 50 L34 100"],
  Z: [68, "M6 0 L62 0 L6 100 L62 100"],
  a: [70, "M53 49 A34 70 26 30 -45 -360 L60 40 L60 100"],
  b: [70, "M10 0 L10 100 L10 70 A36 70 26 30 -180 165"],
  c: [60, c], ç: [60, c, tail(34)],
  d: [70, "M53 49 A34 70 26 30 -45 -360 L60 0 L60 100"],
  e: [68, "M8 70 L60 70 A34 70 26 30 0 -315"],
  f: [48, "M46 10 C40 -3 22 -3 22 18 L22 100", "M6 42 L42 42"],
  g: [70, g], ğ: [70, g, breve(36, 12)],
  h: [68, "M10 0 L10 100 L10 66 A34 66 24 26 -180 0 L58 100"],
  ı: [20, "M10 40 L10 100"], i: [20, "M10 40 L10 100", dot(10, 20)],
  j: [36, "M26 40 L26 116 A8 116 18 22 0 110", dot(26, 20)],
  k: [58, "M10 0 L10 100", "M48 40 L10 76", "M25 64 L52 100"],
  l: [20, "M10 0 L10 100"],
  m: [92, "M10 40 L10 100 L10 62 A28 62 18 22 -180 0 L46 100 L46 62 A64 62 18 22 -180 0 L82 100"],
  n: [68, "M10 40 L10 100 L10 66 A34 66 24 26 -180 0 L58 100"],
  o: [68, o], ö: [68, o, dot(23, 20), dot(45, 20)],
  p: [70, "M10 40 L10 140 L10 70 A36 70 26 30 -180 165"],
  q: [70, "M53 49 A34 70 26 30 -45 -360 L60 40 L60 140"],
  r: [50, "M10 40 L10 100 L10 66 A32 66 22 26 -180 -50"],
  s: [56, s], ş: [56, s, tail(28)],
  t: [46, "M22 12 L22 84 Q22 101 40 99", "M6 40 L40 40"],
  u: [68, u], ü: [68, u, dot(22, 20), dot(46, 20)],
  v: [56, "M4 40 L28 100 L52 40"], w: [80, "M4 40 L22 100 L40 46 L58 100 L76 40"],
  x: [56, "M6 40 L50 100", "M50 40 L6 100"], y: [60, "M6 40 L32 98", "M55 40 L22 140"],
  z: [56, "M6 40 L50 40 L6 100 L50 100"],
  0: [72, "M36 0 A36 50 30 50 -90 -450"], 1: [46, "M10 24 L34 0 L34 100"],
  2: [68, "M8 26 C8 -8 62 -8 62 26 C62 50 20 76 6 100 L62 100"],
  3: [70, "M10 12 C20 -6 58 -6 58 24 C58 44 40 48 28 48 C44 48 62 54 62 74 C62 106 16 108 6 86"],
  4: [72, "M40 0 L6 64 L66 64", "M50 34 L50 100"],
  5: [68, "M14 0 L12 44 C30 32 62 38 62 68 C62 106 18 106 6 86", "M14 0 L56 0"],
  6: [70, "M52 4 C24 12 8 44 8 70 A35 70 27 30 180 -180"], 7: [66, "M6 0 L62 0 L24 100"],
  8: [68, "M58 20 C50 -6 12 -4 12 24 C12 50 60 48 60 76 C60 106 8 106 8 76 C8 48 56 50 58 20"],
  9: [68, "M60 30 A34 30 26 30 0 -360 L54 100"],
};
export const glyphNames = Object.keys(shapes);
export const isGlyph = (char) => char in shapes;
export const alphabets = {
  tr: { small: [..."abcçdefgğhıijklmnoöprsştuüvyz"], big: [..."ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ"] },
  en: { small: [..."abcdefghijklmnopqrstuvwxyz"], big: [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"] },
  digits: [..."0123456789"],
};

// A stroke as points close to one another.
export function pointsOf(stroke) {
  const out = [];
  let at = [0, 0];
  const go = (length, place) => {
    const steps = Math.max(1, Math.round(length / 3));
    for (let n = 1; n <= steps; n += 1) out.push(place(n / steps));
    at = out[out.length - 1];
  };
  for (const [, kind, rest] of stroke.matchAll(/([MLQCA])([^MLQCA]*)/g)) {
    const v = rest.trim().split(/\s+/).map(Number);
    const [x, y] = at;
    if (kind === "M") {
      at = [v[0], v[1]];
      out.push(at);
    } else if (kind === "L") go(Math.hypot(v[0] - x, v[1] - y), (t) => [x + (v[0] - x) * t, y + (v[1] - y) * t]);
    else if (kind === "Q") go(Math.hypot(v[2] - x, v[3] - y) * 1.3, (t) => [0, 1].map((n) => (1 - t) ** 2 * [x, y][n] + 2 * t * (1 - t) * v[n] + t * t * v[2 + n]));
    else if (kind === "C") go(Math.hypot(v[4] - x, v[5] - y) * 1.6 + 10, (t) => [0, 1].map((n) => (1 - t) ** 3 * [x, y][n] + 3 * t * (1 - t) ** 2 * v[n] + 3 * t * t * (1 - t) * v[2 + n] + t ** 3 * v[4 + n]));
    else {
      const [cx, cy, rx, ry, from, to] = v;
      go((Math.abs(to - from) * Math.PI * (rx + ry)) / 360, (t) => {
        const angle = ((from + (to - from) * t) * Math.PI) / 180;
        return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)];
      });
    }
  }
  return out;
}
const made = {};
export const glyphOf = (char) => {
  if (!isGlyph(char)) return null;
  made[char] ??= { width: shapes[char][0], strokes: shapes[char].slice(1).map(pointsOf) };
  return made[char];
};
export const pathOf = (points) => points.map(([x, y], n) => `${n ? "L" : "M"}${Number(x.toFixed(1))} ${Number(y.toFixed(1))}`).join("");

const near = (point, points) => Math.min(...points.map(([x, y]) => Math.hypot(point[0] - x, point[1] - y)));
const ends = (points) => [points[0], points[points.length - 1]];
const away = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const long = (points) => points.slice(1).reduce((sum, point, n) => sum + away(point, points[n]), 0);

// How a child's strokes compare with the letter. Kind on purpose: a finger on a board is not a
// pen on paper. "good"; "start" (the shape is right, but some stroke ran the other way);
// "close" (something is missing or goes astray); "again".
export function judge(char, ink, room = 15) {
  const { strokes } = glyphOf(char);
  const drawn = ink.filter((points) => points.length);
  if (!drawn.length) return null;
  const all = drawn.flat();
  const model = strokes.flat();
  // A dot needs a little mark of its own near its place (the letter itself ends close by);
  // of every other line the share that was gone over counts, and the worst line decides.
  const marks = drawn.filter((points) => long(points) < 30).flat();
  const share = (points) => (long(points) < 5 ? Number(near(points[0], marks) <= 20 || near(points[0], all) <= 9) : points.filter((point) => near(point, all) <= room).length / points.length);
  const covered = Math.min(...strokes.map(share));
  const inside = all.filter((point) => near(point, model) <= room).length / all.length;
  const length = (list) => list.reduce((sum, points) => sum + long(points), 0);
  // The bar of an A lies near its legs: a line left out shows in how much was written.
  const whole = drawn.length >= strokes.length || length(drawn) >= 0.88 * length(strokes);
  if (covered >= 0.8 && inside >= 0.8 && whole) {
    if (drawn.length !== strokes.length) return "good";
    const turned = strokes.some((points, n) => {
      const [start, end] = ends(points);
      // A ring, or a dot, has no wrong end.
      if (long(points) < 12 || away(start, end) < 25) return false;
      return away(drawn[n][0], end) < away(drawn[n][0], start) && away(drawn[n][drawn[n].length - 1], start) < away(drawn[n][drawn[n].length - 1], end);
    });
    return turned ? "start" : "good";
  }
  return covered >= 0.45 && inside >= 0.5 ? "close" : "again";
}
