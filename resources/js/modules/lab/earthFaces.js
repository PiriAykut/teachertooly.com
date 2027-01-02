import { cloudy, mapOf } from "./spaceMaps.js";

// Colours of the land, the sea and the clouds by rule: RGBA pixels, as in ./spaceMaps.js.

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const C = { jungle: [34, 84, 42], wood: [74, 110, 56], steppe: [150, 148, 92], sand: [214, 184, 132], taiga: [58, 86, 60], tundra: [134, 130, 106], ice: [240, 246, 250], rock: [146, 126, 102] };
// Longitude, latitude and half-widths in degrees.
const deserts = [[0, 23, 17, 9], [22, 24, 15, 8.5], [46, 23, 9, 9], [58, 31, 9, 6], [62, 42, 12, 5], [84, 39, 8, 4], [103, 42, 11, 5], [71, 27, 5, 4], [133, -25, 14, 8], [121, -24, 7, 6], [18, -25, 6, 7], [-69, -23, 3, 8], [-112, 33, 8, 7], [-103, 28, 5, 5], [-69, -45, 4, 7], [45, 7, 6, 6]];
const jungles = [[-62, -4, 13, 9], [-75, 2, 5, 8], [-50, -5, 6, 6], [-85, 13, 7, 5], [20, 0, 11, 6], [0, 7, 14, 3.5], [102, 14, 9, 9], [113, 0, 9, 7], [103, 0, 6, 7], [122, 11, 5, 8], [122, -2, 5, 4], [141, -5, 11, 5], [92, 25, 6, 4], [75, 12, 2.5, 7], [49, -18, 2, 7]];
const heights = [[88, 32, 13, 4.5], [72, 38, 6, 4], [-71, -17, 4, 11], [-112, 42, 7, 9], [-122, 55, 6, 8], [10, 46.5, 4, 1.6], [43, 42, 6, 1.6], [41, 39, 4, 2], [39, 9, 4, 5], [44, 33, 5, 3]];
const inside = (list, lon, lat) => { let most = 0; for (const [x, y, a, b] of list) { const d = Math.hypot((((lon - x + 540) % 360) - 180) / a, (lat - y) / b); if (d < 1.5) most = Math.max(most, 1 - smooth(0.55, 1.5, d)); } return most; };
const ground = (x, y, z, lon, lat) => {
  const a = cloudy(x * 5, y * 5, z * 5, 4), b = cloudy(x * 21, y * 21, z * 21 + 4, 3), far = Math.abs(lat) + (a - 0.5) * 12;
  let color = mix(C.jungle, C.wood, smooth(8, 30, far));
  color = mix(color, C.steppe, smooth(0.42, 0.68, a) * 0.75 * (1 - smooth(50, 60, far)));
  color = mix(color, C.steppe, 0.55 * smooth(10, 16, far) * (1 - smooth(20, 34, far)));
  color = mix(color, C.taiga, smooth(50, 57, far));
  color = mix(color, C.tundra, smooth(64, 71, far));
  color = mix(color, C.jungle, inside(jungles, lon, lat) * 0.95);
  color = mix(color, C.sand, Math.min(1, inside(deserts, lon, lat) * (0.85 + a * 0.5)));
  const up = inside(heights, lon, lat) * (0.45 + b * 0.8);
  color = mix(color, C.rock, Math.min(1, up) * 0.85);
  color = mix(color, C.ice, Math.max(smooth(76, 82, far), 1 - smooth(0.9, 1.12, Math.hypot((lon + 41) / 16, (lat - 73) / 11.5) + (a - 0.5) * 0.25), smooth(0.78, 1, up) * 0.5, lat < -62 ? 1 : 0));
  const grain = 0.86 + b * 0.28;
  return [color[0] * grain, color[1] * grain, color[2] * grain];
};
const sea = (x, y, z, lon, lat) => { const a = cloudy(x * 2.6 + 9, y * 2.6, z * 2.6, 4), b = cloudy(x * 9, y * 9, z * 9, 3); return mix(mix([9, 42, 92], [24, 82, 142], a * 1.1), [58, 112, 150], smooth(58, 82, Math.abs(lat)) * 0.6 + (b - 0.5) * 0.2); };
const veil = (x, y, z, lon, lat) => {
  const a = cloudy(x * 2.2 + 3, y * 2.2, z * 2.8, 4), b = cloudy(x * 5 + a * 2.4, y * 5 - a * 2.4, z * 5.6 + a, 5);
  // Much cloud at the equator and where the westerlies blow, little over the deserts.
  const belt = 0.1 * Math.exp(-((lat - 5) ** 2) / 60) - 0.09 * Math.exp(-((Math.abs(lat) - 23) ** 2) / 110) + 0.08 * smooth(38, 58, Math.abs(lat));
  return [255, 255, 255, 235 * smooth(0.5, 0.78, b * 0.65 + a * 0.35 + belt)];
};
export const faces = { ground: () => mapOf(1024, ground), sea: () => mapOf(512, sea), clouds: () => mapOf(1024, veil) };
