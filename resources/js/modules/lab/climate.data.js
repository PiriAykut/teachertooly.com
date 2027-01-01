// Monthly mean temperature (°C) and rainfall (mm), January to December: long-term averages (about
// 1991–2020), rounded; compared in January 2027 with the tables of the cities' English Wikipedia
// pages (not with the weather services themselves). Meant for reading the shape of a graph.
export const places = {
  antalya: { kind: "mediterranean", plant: "maquis", t: [10, 10, 13, 16, 20, 25, 28, 28, 25, 20, 15, 11], p: [211, 113, 95, 63, 37, 10, 4, 5, 22, 77, 152, 262] },
  istanbul: { kind: "transition", plant: "mixed", t: [6, 6, 8, 12, 17, 22, 24, 25, 21, 16, 12, 8], p: [96, 88, 70, 45, 37, 45, 36, 44, 81, 98, 101, 125] },
  rize: { kind: "blacksea", plant: "forest", t: [7, 7, 8, 12, 16, 20, 23, 23, 20, 16, 12, 9], p: [220, 180, 160, 95, 100, 135, 150, 185, 250, 295, 250, 240] },
  konya: { kind: "continental", plant: "steppe", t: [0, 2, 6, 11, 16, 20, 24, 24, 19, 13, 6, 2], p: [36, 27, 28, 33, 43, 26, 7, 6, 13, 30, 33, 44] },
  erzurum: { kind: "harsh", plant: "meadow", t: [-10, -9, -3, 5, 11, 15, 19, 20, 15, 8, 0, -7], p: [18, 22, 33, 55, 70, 45, 26, 16, 22, 45, 30, 22] },
  london: { kind: "oceanic", plant: "forest", t: [6, 6, 8, 11, 14, 17, 19, 19, 16, 12, 9, 6], p: [59, 45, 41, 43, 46, 48, 46, 53, 50, 65, 67, 57] },
  cairo: { kind: "desert", plant: "sand", t: [14, 15, 18, 22, 26, 28, 29, 29, 27, 24, 19, 15], p: [5, 4, 4, 1, 0, 0, 0, 0, 0, 1, 4, 6] },
  manaus: { kind: "equatorial", plant: "jungle", t: [26, 26, 26, 27, 27, 27, 27, 28, 28, 28, 28, 27], p: [285, 290, 320, 310, 245, 115, 75, 60, 80, 115, 175, 235] },
  mumbai: { kind: "monsoon", plant: "jungle", t: [24, 25, 27, 29, 31, 29, 28, 28, 28, 29, 28, 26], p: [0, 0, 0, 0, 12, 535, 845, 560, 380, 70, 10, 2] },
  nuuk: { kind: "tundra", plant: "moss", t: [-8, -8, -8, -3, 1, 5, 7, 7, 4, 0, -3, -6], p: [67, 51, 59, 53, 57, 62, 69, 91, 105, 81, 79, 75] },
};
export const ids = Object.keys(places);
export const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;
// A month is counted as dry when it has less rain (mm) than twice its temperature (Gaussen).
export const isDry = (t, p) => p < 2 * t;
export function summary(id) {
  const { t, p } = places[id];
  return { mean: mean(t), span: Math.max(...t) - Math.min(...t), rain: p.reduce((sum, v) => sum + v, 0), dry: t.filter((v, n) => isDry(v, p[n])).length };
}
