// What is mixed, and how each way of parting works on it. good: does it do the job ("partly": it
// works, but something is lost), run: is there anything to see happening.
export const mixtures = { sand: ["Kum + Su", "Sand + Water"], salt: ["Tuzlu Su", "Salt Water"], alcohol: ["Alkol + Su", "Alcohol + Water"], oil: ["Zeytinyağı + Su", "Olive Oil + Water"], iron: ["Demir Tozu + Kükürt", "Iron Filings + Sulfur"] };
export const methods = { filter: ["Süzme", "Filtering"], evaporate: ["Buharlaştırma", "Evaporating"], distil: ["Damıtma", "Distilling"], funnel: ["Ayırma Hunisi", "Separating Funnel"], magnet: ["Mıknatıs", "Magnet"] };
export const properties = { filter: ["Tanecik Boyutu", "Particle Size"], evaporate: ["Kaynama Noktası", "Boiling Point"], distil: ["Kaynama Noktası", "Boiling Point"], funnel: ["Yoğunluk", "Density"], magnet: ["Mıknatıslanma", "Magnetism"] };
const r = (good, run, tr, en) => ({ good, run, text: [tr, en] });
export const results = {
  sand: {
    filter: r("yes", true, "Su süzgeç kâğıdından geçer, kum tanecikleri büyük olduğu için kâğıtta kalır.", "Water passes through the paper; the grains of sand are too big and stay behind."),
    evaporate: r("partly", true, "Su uçar, kum kalır; ama su kaybolur. Süzmek daha kolaydır.", "The water goes and sand is left, but the water is lost. Filtering is easier."),
    distil: r("partly", true, "Su temiz olarak toplanır, kum balonda kalır; ama süzmek çok daha ucuzdur.", "Clean water is collected and the sand stays, but filtering is far cheaper."),
    funnel: r("no", false, "Kum dibe çöker ve musluğu tıkar. Bu alet karışmayan iki sıvı içindir.", "The sand sinks and blocks the tap. This is for two liquids that do not mix."),
    magnet: r("no", true, "Mıknatıs ne kumu ne suyu çeker.", "A magnet attracts neither sand nor water."),
  },
  salt: {
    filter: r("no", true, "Tuz çözünmüştür: tanecikleri kâğıttan suyla birlikte geçer.", "The salt is dissolved: its particles pass through the paper with the water."),
    evaporate: r("yes", true, "Su buharlaşır, tuz kristalleri kapta kalır. Tuzlalarda tuz böyle elde edilir.", "The water evaporates and salt crystals are left. Salt works get salt this way."),
    distil: r("yes", true, "Su buharlaşıp soğuyunca damıtık su olarak toplanır, tuz balonda kalır.", "The water boils off, cools and is collected as distilled water; the salt stays."),
    funnel: r("no", false, "Tuzlu su homojendir, katmanlara ayrılmaz.", "Salt water is the same throughout and forms no layers."),
    magnet: r("no", true, "Tuz da su da mıknatısla çekilmez.", "Neither salt nor water is attracted by a magnet."),
  },
  alcohol: {
    filter: r("no", true, "İkisi de sıvıdır ve süzgeçten birlikte geçer.", "Both are liquids and pass through the paper together."),
    evaporate: r("no", false, "Alkol önce uçar ve kaybolur, buharı yanıcıdır. İkisini de kazanmak için damıtın.", "The alcohol leaves first and is lost, and its vapour burns. Distil to keep both."),
    distil: r("yes", true, "Alkol 78 °C'ta, su 100 °C'ta kaynar: önce alkol buharlaşır ve toplanır.", "Alcohol boils at 78 °C and water at 100 °C: the alcohol comes over first."),
    funnel: r("no", false, "Alkol suda çözünür, iki katman oluşmaz.", "Alcohol dissolves in water, so there are no two layers."),
    magnet: r("no", true, "Alkol de su da mıknatısla çekilmez.", "Neither alcohol nor water is attracted by a magnet."),
  },
  oil: {
    filter: r("no", true, "İkisi de sıvıdır; süzgeç kâğıdı onları ayıramaz.", "Both are liquids; the filter paper cannot part them."),
    evaporate: r("partly", true, "Su uçar, yağ kalır; ama su kaybolur ve kızgın yağ tehlikelidir.", "The water goes and the oil stays, but the water is lost and hot oil is dangerous."),
    distil: r("partly", true, "Su buharlaşıp toplanabilir; ama zaten katman olan sıvılar için gereksizdir.", "The water can be boiled off and collected, but the liquids are already in layers."),
    funnel: r("yes", true, "Yağ daha az yoğundur, üstte durur. Musluk açılınca önce su akar.", "Oil is less dense and floats. When the tap opens the water runs out first."),
    magnet: r("no", true, "Yağ da su da mıknatısla çekilmez.", "Neither oil nor water is attracted by a magnet."),
  },
  iron: {
    filter: r("no", false, "İkisi de kuru katıdır; kâğıtta birlikte kalırlar.", "Both are dry solids and stay on the paper together."),
    evaporate: r("no", false, "Buharlaşacak bir sıvı yok. Üstelik ısıtılırsa demir ile kükürt tepkimeye girer!", "There is no liquid to evaporate. And if heated, iron and sulfur react!"),
    distil: r("no", false, "Katı karışım damıtılmaz; ısıtılırsa demir ile kükürt tepkimeye girer.", "A dry mixture is not distilled; if heated, iron and sulfur react."),
    funnel: r("no", false, "Ayırma hunisi sıvılar içindir.", "A separating funnel is for liquids."),
    magnet: r("yes", true, "Demir tozu mıknatısa yapışır, kükürt tabakta kalır.", "The iron filings cling to the magnet and the sulfur stays."),
  },
};
