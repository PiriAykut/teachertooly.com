// flame: the colour seen. lines: the strongest in the visible part, nm (for Ca, Sr, Ba, Cu and B
// also the middles of bands), with a strength from 0 to 1.
export const salts = {
  li: { formula: "LiCl", symbol: "Li", names: ["Lityum", "Lithium"], colour: ["Koyu Kırmızı", "Crimson"], flame: ["#e11d48", "#fb5b7a", "#ffd3dc"], lines: [[610, 0.5], [671, 1]], use: ["Pillerin de temel maddesidir.", "It is also what batteries are made of."] },
  na: { formula: "NaCl", symbol: "Na", names: ["Sodyum", "Sodium"], colour: ["Parlak Sarı", "Bright Yellow"], flame: ["#f59e0b", "#fcc419", "#fff3bf"], lines: [[589, 1]], use: ["Sarı-turuncu sokak lambalarının rengi budur.", "This is the colour of yellow-orange street lamps."] },
  k: { formula: "KCl", symbol: "K", names: ["Potasyum", "Potassium"], colour: ["Açık Mor (Leylak)", "Lilac"], flame: ["#a855f7", "#c9a0fb", "#f3e8ff"], lines: [[404, 0.4], [767, 1]], use: ["Azıcık sodyum bile bu rengi örter; kobalt camı sarıyı süzer.", "Even a trace of sodium hides it; cobalt glass filters the yellow out."] },
  ca: { formula: "CaCl2", symbol: "Ca", names: ["Kalsiyum", "Calcium"], colour: ["Tuğla Kırmızısı", "Brick Red"], flame: ["#ea4b1f", "#fb8a5a", "#ffdccb"], lines: [[423, 0.35], [554, 0.6], [622, 1]], use: ["Turuncu havai fişeklerde kullanılır.", "It is used in orange fireworks."] },
  sr: { formula: "SrCl2", symbol: "Sr", names: ["Stronsiyum", "Strontium"], colour: ["Kırmızı", "Red"], flame: ["#ef2b2b", "#ff6b5e", "#ffd5d0"], lines: [[461, 0.4], [606, 0.7], [636, 0.9], [661, 1]], use: ["Kırmızı havai fişek ve işaret fişeklerinin rengidir.", "It gives red fireworks and flares their colour."] },
  ba: { formula: "BaCl2", symbol: "Ba", names: ["Baryum", "Barium"], colour: ["Sarımsı Yeşil", "Apple Green"], flame: ["#84cc16", "#b5e550", "#f1fbd2"], lines: [[514, 0.7], [524, 1], [554, 0.8]], use: ["Yeşil havai fişeklerde kullanılır; tuzları zehirlidir.", "It is used in green fireworks; its salts are poisonous."] },
  cu: { formula: "CuCl2", symbol: "Cu", names: ["Bakır", "Copper"], colour: ["Mavi-Yeşil", "Blue-Green"], flame: ["#0ea5a8", "#3dd6c0", "#d2fbf0"], lines: [[435, 0.7], [443, 0.7], [488, 0.5], [535, 0.9], [550, 0.8]], use: ["Mavi havai fişeklerin rengi bakırdan gelir.", "Blue fireworks get their colour from copper."] },
  b: { formula: "H3BO3", symbol: "B", names: ["Bor", "Boron"], colour: ["Parlak Yeşil", "Bright Green"], flame: ["#22c55e", "#6ee79a", "#dcfce7"], lines: [[493, 0.5], [518, 0.9], [548, 1], [580, 0.5]], use: ["Bilinen bor yataklarının en büyük bölümü Türkiye'dedir.", "Most of the known boron deposits are in Türkiye."] },
};
// About the colour of light of a wavelength, nm.
export function lightOf(nm) {
  const at = (from, to) => Math.min(1, Math.max(0, (nm - from) / (to - from)));
  const r = nm < 440 ? 0.55 * (1 - at(400, 440)) + 0.12 : nm < 510 ? 0.05 : at(510, 580);
  const g = nm < 440 ? 0.05 : nm < 490 ? at(440, 490) : nm < 580 ? 1 : 1 - at(580, 645);
  const b = nm < 490 ? 1 : 1 - at(490, 510);
  const dim = nm > 700 ? 1 - at(700, 790) * 0.65 : nm < 420 ? 0.6 + at(395, 420) * 0.4 : 1;
  return `rgb(${[r, g, b].map((one) => Math.round(255 * Math.min(1, one) * dim)).join(" ")})`;
}
