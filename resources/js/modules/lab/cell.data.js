// The parts of a cell: [Turkish name, English name, Turkish text, English text], and where they occur.
export const organelles = {
  membrane: ["Hücre Zarı", "Cell Membrane", "Hücreyi sarar; madde giriş çıkışını denetler. Seçici geçirgendir.", "Surrounds the cell and controls what goes in and out."],
  wall: ["Hücre Duvarı", "Cell Wall", "Selülozdan oluşur; bitki hücresine sağlamlık ve biçim verir.", "Made of cellulose; gives a plant cell strength and shape."],
  cytoplasm: ["Sitoplazma", "Cytoplasm", "Hücreyi dolduran jöle kıvamında yapı. Organeller içinde bulunur, birçok tepkime burada olur.", "The jelly that fills the cell. Organelles lie in it and many reactions take place here."],
  nucleus: ["Çekirdek", "Nucleus", "DNA’yı taşır ve hücreyi yönetir. Zarındaki gözeneklerden haberci RNA çıkar.", "Holds the DNA and runs the cell. Messenger RNA leaves through pores in its envelope."],
  nucleolus: ["Çekirdekçik", "Nucleolus", "Çekirdeğin içindedir; ribozomların parçaları burada yapılır.", "Lies in the nucleus; parts of ribosomes are made here."],
  mitochondrion: ["Mitokondri", "Mitochondrion", "Oksijenli solunumla besinden enerji (ATP) üretir. Bitki hücrelerinde de vardır.", "Releases energy from food (as ATP) by aerobic respiration. Plant cells have them too."],
  roughER: ["Granüllü Endoplazmik Retikulum", "Rough Endoplasmic Reticulum", "Üzerinde ribozomlar bulunur; yapılan proteinleri işler ve taşır.", "Carries ribosomes; folds and transports the proteins they make."],
  smoothER: ["Granülsüz Endoplazmik Retikulum", "Smooth Endoplasmic Reticulum", "Ribozomu yoktur; yağ üretir, zararlı maddeleri etkisizleştirir.", "Has no ribosomes; makes fats and breaks down harmful substances."],
  golgi: ["Golgi Aygıtı", "Golgi Apparatus", "Protein ve yağları işler, paketler ve gidecekleri yere gönderir.", "Finishes, packs and sends off proteins and fats."],
  ribosome: ["Ribozom", "Ribosome", "Protein üretir. Zarsızdır; bütün hücrelerde bulunur.", "Makes proteins. It has no membrane and is found in every cell."],
  lysosome: ["Lizozom", "Lysosome", "İçindeki enzimlerle besinleri ve yıpranmış parçaları sindirir.", "Digests food and worn-out parts with its enzymes."],
  vacuole: ["Koful", "Vacuole", "Su, besin ve atık depolar. Bitkide büyük ve tektir, hayvanda küçük ve çok sayıdadır.", "Stores water, food and waste. One large one in plants, several small ones in animals."],
  chloroplast: ["Kloroplast", "Chloroplast", "Fotosentez yapar: ışık enerjisiyle besin ve oksijen üretir. Yeşil rengi klorofilden gelir.", "Carries out photosynthesis: makes food and oxygen with light. Chlorophyll makes it green."],
  centrosome: ["Sentrozom", "Centrosome", "İki sentriyolden oluşur; hücre bölünürken iğ ipliklerini düzenler.", "Has two centrioles; arranges the spindle fibres when the cell divides."],
};
const all = Object.keys(organelles);
export const inCell = { animal: all.filter((id) => id !== "wall" && id !== "chloroplast"), plant: all.filter((id) => id !== "lysosome" && id !== "centrosome") };
// Where the parts lie in the 3D model (./cell3d.js), and the point of each that its name is for.
// [x, y, z, turn]; y is up, z to the front; the cut lies at y = 0.
export const layout = {
  animal: {
    nucleus: [[-0.3, 0.16, -0.3, 1.0]], roughER: [[-0.3, 0.16, -0.3]], smoothER: [[-2.0, 0.12, -0.45]], golgi: [[1.25, 0.2, 1.35, -0.5]], mitochondrion: [[-1.45, 0.1, 1.3, 0.5, true], [2.45, 0.1, 0.35, 1.2, true], [-1.1, 0.06, -1.95, 0.25, false], [1.55, 0.06, -1.75, -0.5, false]],
    lysosome: [[2.2, 0.16, 1.35, 0.27], [-2.55, 0.14, 0.75, 0.22], [0.3, 0.14, -1.95, 0.21]], vacuole: [[0.25, 0.16, 2.1, 0.32], [-2.15, 0.16, -1.35, 0.3]], centrosome: [[-0.25, 0.26, 1.35]], ribosome: [],
  },
  plant: {
    nucleus: [[-2.25, 0.16, -0.75, 0.82]], roughER: [[-2.25, 0.16, -0.75]], smoothER: [[-2.5, 0.12, 1.45]], vacuole: [[0.85, 0, 0.05]], golgi: [[-1.15, 0.18, 1.75, 0.25]], mitochondrion: [[1.35, 0.1, 1.85, 0.1, true], [-0.9, 0.06, -1.85, -0.2, false], [3.05, 0.06, 0.55, 1.45, false]],
    chloroplast: [[0.5, 0.1, -1.85, 0.1, true], [2.55, 0.1, 1.72, 0.35, true], [2.2, 0.08, -1.75, -0.2, false], [3.05, 0.08, -0.75, 1.35, false], [0.1, 0.08, 1.95, -0.15, false]], ribosome: [],
  },
};
export const pointed = {
  animal: { membrane: [2.88, 0.02, -1.25], cytoplasm: [1.6, 0.0, 0.5], nucleus: [-0.95, 0.85, -0.5], nucleolus: [-0.3, 0.5, 0.1], roughER: [1.15, 0.45, -0.3], smoothER: [-2.1, 0.35, -0.4], golgi: [1.25, 0.45, 1.3], mitochondrion: [2.45, 0.15, 0.4], lysosome: [2.2, 0.38, 1.35], vacuole: [0.25, 0.4, 2.1], centrosome: [-0.25, 0.4, 1.35], ribosome: [0.65, 0.06, -1.5] },
  plant: { wall: [3.6, 0.03, -1.2], membrane: [-3.4, 0.05, 0.4], cytoplasm: [-1.3, 0.0, -1.35], nucleus: [-2.7, 0.75, -0.9], nucleolus: [-2.25, 0.45, -0.4], roughER: [-1.3, 0.42, -0.35], smoothER: [-2.5, 0.35, 1.45], vacuole: [0.9, 0.75, 0.05], golgi: [-1.15, 0.42, 1.7], mitochondrion: [1.35, 0.15, 1.85], chloroplast: [0.5, 0.2, -1.85], ribosome: [1.3, 0.06, -1.5] },
};
