// Surfaces of the bodies of the solar system, made by rule (no photographs): RGBA pixels of a
// map with the longitudes -180…180 across and the north pole above. Each is made once.

const P = new Uint8Array(512);
{ let seed = 20260; for (let n = 0; n < 256; n += 1) P[n] = n; for (let n = 255; n > 0; n -= 1) { seed = (seed * 16807) % 2147483647; const k = seed % (n + 1); [P[n], P[k]] = [P[k], P[n]]; } for (let n = 0; n < 256; n += 1) P[n + 256] = P[n]; }
// Smooth noise in space, 0…1: on a ball it has no seam.
export function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const X = xi & 255, Y = yi & 255, Z = zi & 255;
  const a = P[X] + Y, b = P[X + 1] + Y, aa = P[a & 511] + Z, ab = P[(a + 1) & 511] + Z, ba = P[b & 511] + Z, bb = P[(b + 1) & 511] + Z;
  const at = (k) => P[k & 511];
  const l = (p, q, t) => p + (q - p) * t;
  return l(l(l(at(aa), at(ba), u), l(at(ab), at(bb), u), v), l(l(at(aa + 1), at(ba + 1), u), l(at(ab + 1), at(bb + 1), u), v), w) / 255;
}
export function cloudy(x, y, z, turns = 4) {
  let sum = 0, size = 0.5, all = 0;
  for (let n = 0; n < turns; n += 1) { sum += noise(x, y, z) * size; all += size; size *= 0.5; x = x * 2.03 + 11.7; y = y * 2.03 + 5.1; z = z * 2.03 + 7.3; }
  return sum / all;
}
const rad = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = (text) => [1, 3, 5].map((k) => parseInt(text.slice(k, k + 2), 16));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// paint(x, y, z on the ball, longitude, latitude, place) → [r, g, b, a?]
export function mapOf(width, paint) {
  const height = width / 2, data = new Uint8ClampedArray(width * height * 4);
  const turns = Array.from({ length: width }, (_, i) => { const lon = ((i + 0.5) / width) * 360 - 180; return [lon, Math.cos(lon * rad), Math.sin(lon * rad)]; });
  for (let j = 0; j < height; j += 1) {
    const lat = 90 - ((j + 0.5) / height) * 180, c = Math.cos(lat * rad), z = Math.sin(lat * rad);
    for (let i = 0; i < width; i += 1) {
      const [lon, cx, cy] = turns[i], k = (j * width + i) * 4, [r, g, b, a = 255] = paint(c * cx, c * cy, z, lon, lat, j * width + i);
      data[k] = r; data[k + 1] = g; data[k + 2] = b; data[k + 3] = a;
    }
  }
  return { width, height, data };
}

// Craters pressed into a field of heights; each [longitude, latitude, radius in degrees, depth].
function press(field, width, list) {
  const height = width / 2;
  for (const [lon, lat, r, deep] of list) {
    const reach = r * 1.7, c = Math.max(0.05, Math.cos(lat * rad));
    for (let j = Math.max(0, Math.floor(((90 - lat - reach) / 180) * height)); j < Math.min(height, ((90 - lat + reach) / 180) * height); j += 1) {
      const dy = 90 - ((j + 0.5) / height) * 180 - lat, half = Math.min(180, reach / c);
      for (let i = Math.floor(((lon + 180 - half) / 360) * width); i < ((lon + 180 + half) / 360) * width; i += 1) {
        const dx = (((i + 0.5) / width) * 360 - 180 - lon) * c, d = Math.hypot(dx, dy) / r;
        if (d > 1.7) continue;
        // A bowl with a raised edge that falls away outside.
        field[j * width + ((i % width) + width) % width] += deep * (d < 1 ? -0.75 + 1.25 * d ** 3 : 0.5 * ((1.7 - d) / 0.7) ** 2);
      }
    }
  }
}
function scattered(count, seed, [least, most], deep) {
  let state = seed;
  const random = () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
  return Array.from({ length: count }, () => { const r = least + (most - least) * random() ** 5; return [random() * 360 - 180, Math.asin(random() * 2 - 1) / rad, r, deep * (0.5 + random() * 0.7) * Math.min(1.4, 0.6 + r / 5)]; });
}
// The dark plains and the bright young craters of the Moon, where they really are.
const seas = [[-16, 33, 17, 15], [18, 28, 11, 9], [31, 8, 13, 10], [59, 17, 8, 6], [51, -8, 9, 12], [35, -15, 6, 6], [-16, -21, 12, 9], [-39, -24, 7, 6.5], [-56, 20, 14, 24], [-23, -10, 8, 6], [4, 13, 5, 4], [-31, 7, 11, 8], [87, -2, 5, 5], [-93, -20, 5, 5]];
const rays = [[-11, -43, 1.6, 26], [-20, 10, 1.7, 11], [-38, 8, 1, 7], [-47, 24, 1.1, 6], [61, -9, 1.2, 8], [-3, 51.6, 1.8, 0], [-4, 14, 1.3, 0]];
function rocky(width, { count, seed, tone, bright = [], dark = null }) {
  const field = new Float32Array(width * width / 2);
  press(field, width, scattered(count, seed, [0.7, 9], 0.55));
  press(field, width, bright.map(([a, b, r]) => [a, b, r, 1.1]));
  const plain = new Float32Array(field.length);
  const ground = mapOf(width, (x, y, z, lon, lat, k) => {
    const rough = cloudy(x * 3.2, y * 3.2, z * 3.2, 5), fine = cloudy(x * 17 + 3, y * 17, z * 17, 3);
    let sea = 0;
    if (dark) for (const [a, b, rx, ry] of dark) { const dx = ((lon - a + 540) % 360) - 180; sea = Math.max(sea, 1 - smooth(0.7, 1.3, Math.hypot((dx * Math.cos(lat * rad)) / rx, (lat - b) / ry) * 0.86 + (rough - 0.5) * 2.1)); }
    plain[k] = sea;
    let glow = 0;
    for (const [a, b, r, far] of bright) {
      if (!far) continue;
      const dx = (((lon - a + 540) % 360) - 180) * Math.cos(lat * rad), dy = lat - b, d = Math.hypot(dx, dy);
      if (d < far) glow = Math.max(glow, (1 - d / far) ** 1.4 * (d < r * 1.5 ? 1 : 0.15 + 0.85 * smooth(0.5, 0.78, noise(Math.atan2(dy, dx) * 5 + 40, a, d * 0.1))));
    }
    field[k] = field[k] * (1 - sea * 0.8) + (rough - 0.5) * 0.5 * (1 - sea) + (fine - 0.5) * 0.16;
    const light = clamp(0.62 + (rough - 0.5) * 0.5 + (fine - 0.5) * 0.28 - sea * 0.27 + glow * 0.3, 0, 1.1);
    return mix(tone[0], tone[1], light);
  });
  // Shading by the slope makes the craters readable under any light.
  for (let k = 0; k < field.length; k += 1) { const slope = clamp(1 + (field[k] - field[k >= 1 ? k - 1 : k]) * 0.9 + field[k] * 0.16, 0.6, 1.3); for (let c = 0; c < 3; c += 1) ground.data[k * 4 + c] *= slope; }
  return ground;
}

const bands = (stops) => (lat) => { let n = 0; while (n < stops.length - 2 && lat < stops[n + 1][0]) n += 1; const [a, b] = [stops[n], stops[n + 1]]; return mix(a[1], b[1], smooth(a[0], b[0], lat)); };
const strip = (text) => bands(text.split(" ").map((one) => { const [lat, color] = one.split(":"); return [Number(lat), hex(color)]; }));
const jove = strip("90:#9c8f86 62:#a89a8c 48:#cbb9a1 38:#b99c7d 30:#e6d7bd 21:#dcc7a5 17:#a8704a 9:#b27a52 6:#efe4cf -2:#f3ead8 -7:#e3cfae -10:#9c6241 -19:#b07b57 -24:#eadcc3 -36:#d2bd9d -42:#b99e80 -52:#cbb8a0 -64:#a6988b -90:#948a84");
const golden = strip("90:#a99f74 72:#b9a878 56:#d3bd88 44:#c9b07c 33:#e2cd9b 22:#d8c08b 12:#ecdcb0 0:#f3e6c0 -12:#e6d2a0 -24:#d6bd88 -38:#dcc695 -55:#c4ac79 -90:#a8976b");
const makers = {
  moon: () => rocky(768, { count: 900, seed: 77, tone: [hex("#4a4845"), hex("#e9e5dc")], bright: rays, dark: seas }),
  mercury: () => rocky(512, { count: 620, seed: 991, tone: [hex("#4f4843"), hex("#cfc2b4")], bright: [[30, 20, 1.5, 22], [-80, -35, 1.4, 18], [130, -10, 1.3, 20], [-20, 50, 1.2, 14]] }),
  venus: () => mapOf(512, (x, y, z, lon, lat) => { const a = cloudy(x * 1.6 + z * 2.2, y * 1.6, z * 4.5, 4), b = cloudy(x * 2.4 + a * 2.6, y * 2.4 - a * 1.6 + Math.abs(lat) * 0.02, z * 7 + a * 2, 5); return mix(mix(hex("#bf8b4d"), hex("#ecd09a"), smooth(0.25, 0.68, b)), hex("#fbf0d2"), smooth(0.52, 0.8, a * 0.5 + b * 0.5)); }),
  mars: () => mapOf(512, (x, y, z, lon, lat) => {
    const a = cloudy(x * 2.1 + 4, y * 2.1, z * 2.4, 5), b = cloudy(x * 8, y * 8 + 2, z * 8, 4);
    const belt = smooth(50, 12, Math.abs(lat + 18)), dust = smooth(0.52, 0.7, a + belt * 0.08);
    let color = mix(mix(hex("#a04a22"), hex("#dd8a52"), b * 1.1), hex("#6b3b27"), dust * 0.72);
    // The long canyon.
    color = mix(color, hex("#4f2718"), 0.75 * smooth(2.6, 0.6, Math.abs(lat + 9 + Math.sin(lon * 0.09) * 2.5 + (b - 0.5) * 5)) * smooth(44, 30, Math.abs(lon + 65)));
    return mix(color, hex("#f6f2ee"), Math.max(smooth(76, 82, lat + (b - 0.5) * 14), smooth(-80, -85, lat + (b - 0.5) * 12)));
  }),
  jupiter: () => mapOf(1024, (x, y, z, lon, lat) => {
    const dx = (((lon + 40 + 540) % 360) - 180) / 11, dy = (lat + 21) / 6.2, spot = Math.hypot(dx, dy), swirl = smooth(2.3, 0.9, spot);
    const a = cloudy(x * 3 + 2, y * 3, z * 16, 4), b = cloudy(x * 9 + a * 5, y * 9 - a * 4, z * 34 + a * 3, 4);
    const color = mix(jove(lat + (a - 0.5) * 7 + (b - 0.5) * 5 + swirl * Math.sin(Math.atan2(dy, dx) * 2 + spot * 3) * 4), b > 0.5 ? hex("#fff6e4") : hex("#7c4a2e"), Math.abs(b - 0.5) * 0.85);
    return spot < 1.25 ? mix(mix(hex("#c4593a"), hex("#dc8660"), noise(spot * 5, Math.atan2(dy, dx) * 1.5 + spot * 4 + 9, 3)), color, smooth(0.82, 1.2, spot)) : spot < 1.6 ? mix(color, hex("#f4e8d4"), 0.55 * smooth(1.6, 1.25, spot)) : color;
  }),
  saturn: () => mapOf(512, (x, y, z, lon, lat) => { const a = cloudy(x * 2, y * 2, z * 20, 3); return mix(golden(lat + (a - 0.5) * 4), hex("#fff3cf"), (a - 0.5) * 0.35 + 0.06); }),
  uranus: () => mapOf(256, (x, y, z, lon, lat) => mix(mix(hex("#8ccfd6"), hex("#b9e9ea"), smooth(-10, 75, lat)), hex("#e8fbfa"), cloudy(x * 1.5, y * 1.5, z * 8, 3) * 0.16)),
  neptune: () => mapOf(512, (x, y, z, lon, lat) => {
    const a = cloudy(x * 1.4, y * 1.4, z * 5, 4), b = cloudy(x * 3 + 8, y * 3, z * 22, 4), dx = (((lon - 20 + 540) % 360) - 180) / 13, spot = Math.hypot(dx, (lat + 20) / 7);
    const color = mix(mix(hex("#3f6fc4"), hex("#6d9fe2"), smooth(0.3, 0.7, a)), hex("#dbe8ff"), 0.45 * smooth(0.64, 0.8, b));
    return mix(hex("#1d3d8c"), color, 0.35 + 0.65 * smooth(0.7, 1.15, spot));
  }),
};
const made = {};
export const surface = (id) => (made[id] ??= makers[id]());
// A picture made elsewhere (./mapMaker.js) is kept for surface().
export const keep = (id, map) => (made[id] ??= map);
export const has = (id) => Boolean(made[id]);

// How bright and how clear Saturn's rings are, by the distance from its middle in radii of the planet.
export function ringAt(far) {
  if (far < 1.24 || far > 2.27) return [0, 0];
  const grain = noise(far * 60, 3, 3) * 0.3 + noise(far * 150, 7, 1) * 0.2;
  if (far < 1.53) return [0.45 + grain * 0.5, 0.22 + grain * 0.4];
  if (far < 1.95) return [0.78 + grain * 0.5, 0.82 + grain * 0.3];
  if (far < 2.03) return [0.3, 0.08];
  return [0.66 + grain * 0.4, Math.abs(far - 2.21) < 0.008 ? 0.1 : 0.62 + grain * 0.3];
}
