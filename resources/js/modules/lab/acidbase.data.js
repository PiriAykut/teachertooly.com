// Typical values at 25 °C; real samples differ a little.
export const substances = {
  drain: [13.8, "#eef3f5", "Lavabo Açıcı", "Drain Cleaner"], lime: [12.4, "#f2f6f7", "Kireç Suyu", "Limewater"], ammonia: [11.5, "#eef6f6", "Amonyaklı Temizleyici", "Ammonia Cleaner"], soap: [10, "#f0f3ee", "Sabunlu Su", "Soapy Water"],
  soda: [8.3, "#f1f6fa", "Karbonatlı Su", "Baking Soda In Water"], sea: [8.1, "#dff0f8", "Deniz Suyu", "Sea Water"], water: [7, "#e6f4fb", "Saf Su", "Pure Water"], milk: [6.6, "#fbfaf4", "Süt", "Milk"], rain: [5.6, "#e6f2f8", "Yağmur Suyu", "Rain Water"],
  apple: [3.5, "#f6ecc4", "Elma Suyu", "Apple Juice"], fizzy: [3, "#eef6f4", "Gazoz", "Lemonade (Fizzy)"], vinegar: [2.5, "#f5efd6", "Sirke", "Vinegar"], lemon: [2.2, "#f7f3c8", "Limon Suyu", "Lemon Juice"], stomach: [1.5, "#f1f2e4", "Mide Asidi", "Stomach Acid"],
};
// stops: the colour at a pH. bands: up to which pH the eye calls it so.
export const indicators = {
  universal: { stops: [[1, "#d7263d"], [3, "#f0532d"], [4, "#f58a1f"], [5, "#fbb41a"], [6, "#f5dd2e"], [7, "#58b947"], [8, "#1f9d6b"], [9, "#1a8f9c"], [10, "#2a6fc4"], [11, "#3b4bb3"], [12.5, "#5b2d91"]], bands: null },
  litmus: { stops: [[5, "#e5484d"], [6.5, "#a65fae"], [7.3, "#8a62c4"], [8, "#3f6fd8"]], bands: [[5, "Kırmızı", "Red"], [8, "Mor", "Purple"], [14, "Mavi", "Blue"]] },
  phenol: { stops: [[8.2, "#f3f8fb"], [9, "#f3a0cd"], [10, "#e0218a"]], bands: [[8.2, "Renksiz", "Colourless"], [14, "Pembe", "Pink"]] },
  methyl: { stops: [[3.1, "#e5402a"], [3.8, "#f28c28"], [4.4, "#f6c72c"]], bands: [[3.1, "Kırmızı", "Red"], [4.4, "Turuncu", "Orange"], [14, "Sarı", "Yellow"]] },
  bromo: { stops: [[6, "#f2c81e"], [6.8, "#8cbf3f"], [7.6, "#2569c9"]], bands: [[6, "Sarı", "Yellow"], [7.6, "Yeşil", "Green"], [14, "Mavi", "Blue"]] },
  cabbage: { stops: [[2, "#d81f4a"], [4, "#c94a8f"], [6, "#9457b0"], [7, "#6a5acd"], [8, "#3e7fd1"], [9.5, "#2aa39a"], [11.5, "#4fae4a"], [13, "#d6c52b"]], bands: [[3, "Kırmızı", "Red"], [6, "Pembe", "Pink"], [7.5, "Mor", "Purple"], [9, "Mavi", "Blue"], [12, "Yeşil", "Green"], [14, "Sarı", "Yellow"]] },
};
export const bandOf = (id, ph) => { const { bands } = indicators[id]; if (!bands) return null; const n = bands.findIndex(([to]) => ph <= to); return { n, from: n ? bands[n - 1][0] : 0, to: bands[n][0], name: bands[n].slice(1) }; };
export const characterOf = (ph) => (ph < 6.95 ? "acid" : ph > 7.05 ? "base" : "neutral");
