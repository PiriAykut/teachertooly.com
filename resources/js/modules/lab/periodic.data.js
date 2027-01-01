// The 118 elements. Masses: IUPAC abridged standard atomic weights; in brackets (negative here)
// the mass number of the longest-lived isotope known. State at 25 °C and normal pressure.
const rows = `H|Hidrojen|Hydrogen|1.008|1|nonmetal
He|Helyum|Helium|4.0026|18|noble
Li|Lityum|Lithium|6.94|1|alkali
Be|Berilyum|Beryllium|9.0122|2|alkaline
B|Bor|Boron|10.81|13|metalloid
C|Karbon|Carbon|12.011|14|nonmetal
N|Azot|Nitrogen|14.007|15|nonmetal
O|Oksijen|Oxygen|15.999|16|nonmetal
F|Flor|Fluorine|18.998|17|halogen
Ne|Neon|Neon|20.180|18|noble
Na|Sodyum|Sodium|22.990|1|alkali
Mg|Magnezyum|Magnesium|24.305|2|alkaline
Al|Alüminyum|Aluminium|26.982|13|post
Si|Silisyum|Silicon|28.085|14|metalloid
P|Fosfor|Phosphorus|30.974|15|nonmetal
S|Kükürt|Sulfur|32.06|16|nonmetal
Cl|Klor|Chlorine|35.45|17|halogen
Ar|Argon|Argon|39.95|18|noble
K|Potasyum|Potassium|39.098|1|alkali
Ca|Kalsiyum|Calcium|40.078|2|alkaline
Sc|Skandiyum|Scandium|44.956|3|transition
Ti|Titanyum|Titanium|47.867|4|transition
V|Vanadyum|Vanadium|50.942|5|transition
Cr|Krom|Chromium|51.996|6|transition
Mn|Mangan|Manganese|54.938|7|transition
Fe|Demir|Iron|55.845|8|transition
Co|Kobalt|Cobalt|58.933|9|transition
Ni|Nikel|Nickel|58.693|10|transition
Cu|Bakır|Copper|63.546|11|transition
Zn|Çinko|Zinc|65.38|12|transition
Ga|Galyum|Gallium|69.723|13|post
Ge|Germanyum|Germanium|72.630|14|metalloid
As|Arsenik|Arsenic|74.922|15|metalloid
Se|Selenyum|Selenium|78.971|16|nonmetal
Br|Brom|Bromine|79.904|17|halogen
Kr|Kripton|Krypton|83.798|18|noble
Rb|Rubidyum|Rubidium|85.468|1|alkali
Sr|Stronsiyum|Strontium|87.62|2|alkaline
Y|İtriyum|Yttrium|88.906|3|transition
Zr|Zirkonyum|Zirconium|91.224|4|transition
Nb|Niyobyum|Niobium|92.906|5|transition
Mo|Molibden|Molybdenum|95.95|6|transition
Tc|Teknesyum|Technetium|-97|7|transition
Ru|Rutenyum|Ruthenium|101.07|8|transition
Rh|Rodyum|Rhodium|102.91|9|transition
Pd|Paladyum|Palladium|106.42|10|transition
Ag|Gümüş|Silver|107.87|11|transition
Cd|Kadmiyum|Cadmium|112.41|12|transition
In|İndiyum|Indium|114.82|13|post
Sn|Kalay|Tin|118.71|14|post
Sb|Antimon|Antimony|121.76|15|metalloid
Te|Tellür|Tellurium|127.60|16|metalloid
I|İyot|Iodine|126.90|17|halogen
Xe|Ksenon|Xenon|131.29|18|noble
Cs|Sezyum|Caesium|132.91|1|alkali
Ba|Baryum|Barium|137.33|2|alkaline
La|Lantan|Lanthanum|138.91||lanthanide
Ce|Seryum|Cerium|140.12||lanthanide
Pr|Praseodim|Praseodymium|140.91||lanthanide
Nd|Neodim|Neodymium|144.24||lanthanide
Pm|Prometyum|Promethium|-145||lanthanide
Sm|Samaryum|Samarium|150.36||lanthanide
Eu|Evropiyum|Europium|151.96||lanthanide
Gd|Gadolinyum|Gadolinium|157.25||lanthanide
Tb|Terbiyum|Terbium|158.93||lanthanide
Dy|Disprozyum|Dysprosium|162.50||lanthanide
Ho|Holmiyum|Holmium|164.93||lanthanide
Er|Erbiyum|Erbium|167.26||lanthanide
Tm|Tulyum|Thulium|168.93||lanthanide
Yb|İterbiyum|Ytterbium|173.05||lanthanide
Lu|Lutesyum|Lutetium|174.97||lanthanide
Hf|Hafniyum|Hafnium|178.49|4|transition
Ta|Tantal|Tantalum|180.95|5|transition
W|Tungsten|Tungsten|183.84|6|transition
Re|Renyum|Rhenium|186.21|7|transition
Os|Osmiyum|Osmium|190.23|8|transition
Ir|İridyum|Iridium|192.22|9|transition
Pt|Platin|Platinum|195.08|10|transition
Au|Altın|Gold|196.97|11|transition
Hg|Cıva|Mercury|200.59|12|transition
Tl|Talyum|Thallium|204.38|13|post
Pb|Kurşun|Lead|207.2|14|post
Bi|Bizmut|Bismuth|208.98|15|post
Po|Polonyum|Polonium|-209|16|post
At|Astatin|Astatine|-210|17|halogen
Rn|Radon|Radon|-222|18|noble
Fr|Fransiyum|Francium|-223|1|alkali
Ra|Radyum|Radium|-226|2|alkaline
Ac|Aktinyum|Actinium|-227||actinide
Th|Toryum|Thorium|232.04||actinide
Pa|Protaktinyum|Protactinium|231.04||actinide
U|Uranyum|Uranium|238.03||actinide
Np|Neptünyum|Neptunium|-237||actinide
Pu|Plütonyum|Plutonium|-244||actinide
Am|Amerikyum|Americium|-243||actinide
Cm|Küriyum|Curium|-247||actinide
Bk|Berkelyum|Berkelium|-247||actinide
Cf|Kaliforniyum|Californium|-251||actinide
Es|Aynştaynyum|Einsteinium|-252||actinide
Fm|Fermiyum|Fermium|-257||actinide
Md|Mendelevyum|Mendelevium|-258||actinide
No|Nobelyum|Nobelium|-259||actinide
Lr|Lavrensiyum|Lawrencium|-262||actinide
Rf|Rutherfordiyum|Rutherfordium|-267|4|transition
Db|Dubniyum|Dubnium|-268|5|transition
Sg|Seaborgiyum|Seaborgium|-269|6|transition
Bh|Bohriyum|Bohrium|-270|7|transition
Hs|Hassiyum|Hassium|-269|8|transition
Mt|Meitneriyum|Meitnerium|-278|9|unknown
Ds|Darmstadtiyum|Darmstadtium|-281|10|unknown
Rg|Röntgenyum|Roentgenium|-282|11|unknown
Cn|Kopernikyum|Copernicium|-285|12|transition
Nh|Nihonyum|Nihonium|-286|13|unknown
Fl|Flerovyum|Flerovium|-289|14|unknown
Mc|Moskovyum|Moscovium|-290|15|unknown
Lv|Livermoryum|Livermorium|-293|16|unknown
Ts|Tennesin|Tennessine|-294|17|unknown
Og|Oganesson|Oganesson|-294|18|unknown`;

const gases = ["H", "He", "N", "O", "F", "Ne", "Cl", "Ar", "Kr", "Xe", "Rn"];
const starts = [1, 3, 11, 19, 37, 55, 87]; // the first element of each period
// Subshells in the order they fill, and the atoms that do not keep to it.
const order = ["1s", "2s", "2p", "3s", "3p", "4s", "3d", "4p", "5s", "4d", "5p", "6s", "4f", "5d", "6p", "7s", "5f", "6d", "7p"];
const room = { s: 2, p: 6, d: 10, f: 14 };
const odd = {
  24: { "4s": 1, "3d": 5 }, 29: { "4s": 1, "3d": 10 }, 41: { "5s": 1, "4d": 4 }, 42: { "5s": 1, "4d": 5 }, 44: { "5s": 1, "4d": 7 }, 45: { "5s": 1, "4d": 8 }, 46: { "5s": 0, "4d": 10 }, 47: { "5s": 1, "4d": 10 },
  57: { "4f": 0, "5d": 1 }, 58: { "4f": 1, "5d": 1 }, 64: { "4f": 7, "5d": 1 }, 78: { "6s": 1, "5d": 9 }, 79: { "6s": 1, "5d": 10 },
  89: { "5f": 0, "6d": 1 }, 90: { "5f": 0, "6d": 2 }, 91: { "5f": 2, "6d": 1 }, 92: { "5f": 3, "6d": 1 }, 93: { "5f": 4, "6d": 1 }, 96: { "5f": 7, "6d": 1 }, 103: { "6d": 0, "7p": 1 },
};
export function electronsOf(z) {
  const filled = {};
  let left = z;
  for (const shell of order) {
    if (!left) break;
    filled[shell] = Math.min(left, room[shell[1]]);
    left -= filled[shell];
  }
  Object.assign(filled, odd[z]);
  const shells = [];
  for (const [name, count] of Object.entries(filled)) if (count) shells[Number(name[0]) - 1] = (shells[Number(name[0]) - 1] ?? 0) + count;
  return { filled, shells: shells.map((count) => count ?? 0) };
}

export const elements = rows.split("\n").map((row, n) => {
  const [symbol, tr, en, mass, group, kind] = row.split("|");
  const z = n + 1;
  const period = starts.findLastIndex((first) => z >= first) + 1;
  const inner = kind === "lanthanide" || kind === "actinide";
  const column = inner ? z - (kind === "lanthanide" ? 57 : 89) + 3 : Number(group);
  return {
    z, symbol, tr, en, mass: Math.abs(Number(mass)), stable: Number(mass) > 0, massText: mass.replace("-", ""), group: group ? Number(group) : null, period, kind,
    state: z >= 100 ? "unknownState" : gases.includes(symbol) ? "gas" : symbol === "Br" || symbol === "Hg" ? "liquid" : "solid",
    block: inner ? "f" : Number(group) <= 2 || symbol === "He" ? "s" : Number(group) >= 13 ? "p" : "d",
    row: inner ? period + 3 : period, column,
  };
});
export const kinds = ["alkali", "alkaline", "transition", "post", "metalloid", "nonmetal", "halogen", "noble", "lanthanide", "actinide", "unknown"];

const raised = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export function configuration(z) {
  const { filled } = electronsOf(z);
  const core = [...elements].reverse().find((one) => one.kind === "noble" && one.z < z);
  const inner = core ? electronsOf(core.z).filled : {};
  const level = (name) => Number(name[0]) * 10 + "spdf".indexOf(name[1]);
  const outer = Object.entries(filled).filter(([name, count]) => count && inner[name] !== count).sort((a, b) => level(a[0]) - level(b[0]));
  return `${core ? `[${core.symbol}] ` : ""}${outer.map(([name, count]) => name + String(count).replace(/\d/g, (d) => raised[d])).join(" ")}`;
}

const fold = (text) => text.toLocaleLowerCase("tr").replaceAll("ı", "i").normalize("NFD").replace(/\p{M}/gu, "");
// The elements a search finds, the best first.
export function findElements(query) {
  const q = fold(query.trim());
  if (!q) return [];
  const rank = (one) => {
    if (String(one.z) === q || fold(one.symbol) === q) return 0;
    const names = [fold(one.tr), fold(one.en)];
    if (names.some((name) => name.startsWith(q))) return 1;
    return q.length > 2 && names.some((name) => name.includes(q)) ? 2 : 9;
  };
  return elements.map((one) => [rank(one), one]).filter(([n]) => n < 9).sort((a, b) => a[0] - b[0] || a[1].z - b[1].z).map(([, one]) => one);
}

// Where one meets them.
export const uses = {
  H: ["Suyun yapısında, yıldızların yakıtında", "In water; the fuel of the stars"], He: ["Uçan balonlarda, çok düşük sıcaklıklarda soğutmada", "Balloons and very cold cooling"], Li: ["Telefon ve araba pillerinde", "Phone and car batteries"], Be: ["Uzay teleskobu aynalarında", "Mirrors of space telescopes"], B: ["Isıya dayanıklı camda; en büyük rezerv Türkiye’de", "Heat-resistant glass"], C: ["Canlıların yapısında, elmas ve grafitte", "All living things, diamond and graphite"], N: ["Havanın yaklaşık %78’i, gübre", "About 78% of air; fertiliser"], O: ["Havanın yaklaşık %21’i, solunum", "About 21% of air; breathing"], F: ["Diş macununda (florür)", "Toothpaste (as fluoride)"], Ne: ["Işıklı tabelalarda", "Glowing signs"],
  Na: ["Sofra tuzunda", "Table salt"], Mg: ["Klorofilde, hafif alaşımlarda", "Chlorophyll and light alloys"], Al: ["Folyo, içecek kutusu, uçak gövdesi", "Foil, cans and aircraft"], Si: ["Bilgisayar çiplerinde, kumda ve camda", "Computer chips, sand and glass"], P: ["Kemiklerde, gübrede, DNA’da", "Bones, fertiliser and DNA"], S: ["Lastik üretiminde, soğan kokusunda", "Making rubber; the smell of onions"], Cl: ["Havuz suyunda, sofra tuzunda", "Swimming pools and table salt"], Ar: ["Ampullerde, kaynak işlerinde koruyucu gaz", "Light bulbs and welding"], K: ["Muzda, gübrede; sinirlerin çalışmasında", "Bananas, fertiliser and our nerves"], Ca: ["Kemik, diş, süt ve tebeşirde", "Bones, teeth, milk and chalk"],
  Ti: ["Uçaklarda, protezlerde, beyaz boyada", "Aircraft, implants and white paint"], Cr: ["Paslanmaz çelikte, parlak kaplamada", "Stainless steel and shiny plating"], Fe: ["Çelikte ve kanımızdaki hemoglobinde", "Steel, and haemoglobin in blood"], Co: ["Mavi cam ve pillerde, B12 vitamininde", "Blue glass, batteries and vitamin B12"], Ni: ["Madenî paralarda, paslanmaz çelikte", "Coins and stainless steel"], Cu: ["Elektrik kablolarında, bronz ve pirinçte", "Electric wires, bronze and brass"], Zn: ["Demiri pastan koruyan kaplamada (galvaniz)", "Coating that keeps iron from rusting"], Ga: ["LED lambalarda; elde erir (30 °C)", "LEDs; melts in the hand (30 °C)"], As: ["Bazı yarı iletkenlerde; bileşikleri zehirlidir", "Some semiconductors; its compounds are toxic"], Se: ["Güneş pillerinde, az miktarda besinlerde", "Solar cells; traces in food"],
  Ag: ["Takı ve aynalarda; en iyi elektrik iletkeni", "Jewellery and mirrors; the best conductor"], Sn: ["Lehimde, konserve kutusu kaplamasında", "Solder and food cans"], I: ["Tentürdiyotta, iyotlu tuzda", "Antiseptic and iodised salt"], Xe: ["Güçlü lambalarda, uzay araçlarının motorlarında", "Bright lamps and spacecraft engines"], Nd: ["Çok güçlü mıknatıslarda", "Very strong magnets"], W: ["Ampul tellerinde; erime noktası en yüksek metal", "Bulb filaments; the metal that melts last"], Pt: ["Araba egzozundaki katalizörde, takıda", "Catalytic converters and jewellery"], Au: ["Takıda, elektronik bağlantılarda", "Jewellery and electronic contacts"], Hg: ["Eski termometrelerde; oda sıcaklığında sıvı, zehirli metal", "Old thermometers; a liquid, toxic metal"], Pb: ["Araba akülerinde, ışın kalkanında; zehirlidir", "Car batteries and radiation shields; toxic"],
  Rn: ["Topraktan çıkan radyoaktif gaz", "A radioactive gas from the ground"], Ra: ["Marie ve Pierre Curie’nin bulduğu radyoaktif element", "Radioactive, found by Marie and Pierre Curie"], U: ["Nükleer santrallerin yakıtında", "Fuel of nuclear power stations"], Pu: ["Uzak uzay araçlarının güç kaynağında", "Power source of distant spacecraft"], Am: ["Bazı duman dedektörlerinde", "Some smoke detectors"],
};
