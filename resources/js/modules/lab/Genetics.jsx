/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowCounterClockwiseBold, PiGridFourBold, PiPlusBold } from "react-icons/pi";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { allLooks, breed, genotypes, looks, shares, square, traits } from "./genetics.logic";
import { Ball, Fade, Scene, Word } from "./biologyParts";
import { within } from "./science.logic";
import { Facts, Lab, Spot, useNumber } from "./scienceParts";

const words = {
  trait: ["Özellik", "Trait"], seedColor: ["Tohum Rengi", "Seed Colour"], seedShape: ["Tohum Şekli", "Seed Shape"], flower: ["Çiçek Rengi", "Flower Colour"], height: ["Bitki Boyu", "Plant Height"], snapdragon: ["Aslanağzı", "Snapdragon"], blood: ["Kan Grubu", "Blood Group"], two: ["İki Özellik", "Two Traits"],
  mother: ["Anne", "Mother"], father: ["Baba", "Father"], next: ["Sonraki Kareyi Doldur", "Fill The Next Box"], fill: ["Hepsini Doldur", "Fill All"], empty: ["Kareyi Boşalt", "Empty The Square"], one: ["1 Yavru", "1 Offspring"], ten: ["10 Yavru", "10 Offspring"], hundred: ["100 Yavru", "100 Offspring"], clear: ["Yavruları Sil", "Clear Offspring"],
  born: ["Yavrular: {n}", "Offspring: {n}"], bornNone: ["Henüz yavru yok. “10 Yavru” düğmesine basın.", "No offspring yet. Press “10 Offspring”."], expected: ["Beklenen", "Expected"], counted: ["Sayılan", "Counted"],
  look: ["Fenotip Oranı", "Phenotype Ratio"], type: ["Genotip Oranı", "Genotype Ratio"], rule: ["Baskınlık", "Dominance"], full: ["Tam Baskınlık", "Complete Dominance"], half: ["Eksik Baskınlık", "Incomplete Dominance"], both: ["Eş Baskınlık (A Ve B)", "Codominance (A And B)"],
  Y: ["Sarı", "Yellow"], y: ["Yeşil", "Green"], R: ["Düzgün", "Round"], r: ["Buruşuk", "Wrinkled"], P: ["Mor", "Purple"], p: ["Beyaz", "White"], T: ["Uzun", "Tall"], t: ["Kısa", "Short"], RR: ["Kırmızı", "Red"], RW: ["Pembe", "Pink"], WW: ["Beyaz", "White"], A: ["A Grubu", "Group A"], B: ["B Grubu", "Group B"], AB: ["AB Grubu", "Group AB"], O: ["0 Grubu", "Group O"],
  say: ["{mother} ile {father} çaprazlaması", "Crossing {mother} with {father}"], sayText: ["Her yavru, anneden bir ve babadan bir gen alır. Büyük harf baskın geni gösterir.", "Every offspring gets one gene from the mother and one from the father. A capital letter is the dominant gene."], sayHalf: ["İki gen birlikte ara bir renk oluşturur: kırmızı ile beyazdan pembe çıkar.", "The two genes together make a colour in between: red and white give pink."], sayBlood: ["A ve B birbirine baskın değildir, ikisi de 0’a baskındır.", "A and B do not hide each other; both are dominant over O."],
  cell: ["Kare {n}", "Box {n}"], scene: ["Çaprazlama karesi: {mother} ile {father}", "Punnett square: {mother} with {father}"],
  hint: ["Bir kareye dokunup açın ya da kapatın. Önce tahmin edin!", "Tap a box to open or close it. Guess first!"],
  note: ["Kare olasılığı gösterir: az sayıda yavruda sonuç beklenenden uzak, çok sayıda yavruda yakın çıkar. İki özellikli çaprazlamada genlerin ayrı kromozomlarda olduğu (bağımsız dağılım) kabul edilir. Bezelye örnekleri Mendel’in deneylerindendir. Kan grubunda Rh gösterilmez. İnsanların çoğu özelliği (boy, ten ve göz rengi gibi) tek bir genle belirlenmez.", "The square shows chances: with few offspring the result may be far from what is expected, with many it comes close. For two traits the genes are taken to be on different chromosomes (independent assortment). The pea examples are from Mendel’s experiments. Rh is not shown for blood groups. Most human traits, such as height, skin and eye colour, are not set by one gene."],
};
const size = (trait) => 4 ** traits[trait].genes.length;
const all = (trait) => Array(size(trait)).fill(true);
const start = (trait) => { const types = genotypes(trait); return { trait, mother: { blood: "AO", two: "YyRr" }[trait] ?? types[1], father: { blood: "BO", two: "YyRr" }[trait] ?? types[1], open: all(trait), born: {}, last: [] }; };
const total = (s) => Object.values(s.born).reduce((sum, n) => sum + n, 0);
const MOST = 20000;
const add = (s, count, random) => {
  if (total(s) + count > MOST) return s;
  const now = breed(s.trait, s.mother, s.father, count, random);
  const born = { ...s.born };
  const fresh = [];
  for (const [key, n] of Object.entries(now)) { born[key] = (born[key] ?? 0) + n; for (let m = 0; m < n; m += 1) fresh.push(key); }
  // In the order of their birth, as far as the picture shows them.
  for (let n = fresh.length - 1; n > 0; n -= 1) { const m = Math.floor((random ?? Math.random)() * (n + 1)); [fresh[n], fresh[m]] = [fresh[m], fresh[n]]; }
  return { ...s, born, last: [...s.last, ...fresh].slice(-24) };
};
export const def = {
  id: "genetics",
  words,
  initial: () => add(start("seedColor"), 40),
  check(s) {
    if (!Object.hasOwn(traits, s.trait)) return null;
    const [types, shown] = [genotypes(s.trait), allLooks(s.trait)];
    return types.includes(s.mother) && types.includes(s.father) && Array.isArray(s.open) && s.open.length === size(s.trait) && s.open.every((one) => typeof one === "boolean")
      && s.born && typeof s.born === "object" && Object.entries(s.born).every(([key, n]) => shown.includes(key) && Number.isInteger(n) && within(n, 1, MOST)) && Array.isArray(s.last) && s.last.length <= 24 && s.last.every((key) => shown.includes(key)) ? s : null;
  },
  reduce(s, action, value) {
    switch (action) {
      case "trait": return Object.hasOwn(traits, value) && value !== s.trait ? start(value) : s;
      case "mother": case "father": return genotypes(s.trait).includes(value) && value !== s[action] ? { ...s, [action]: value, born: {}, last: [] } : s;
      case "cell": return Number.isInteger(value) && value >= 0 && value < s.open.length ? { ...s, open: s.open.map((one, n) => (n === value ? !one : one)) } : s;
      case "next": { const at = s.open.indexOf(false); return at < 0 ? s : { ...s, open: s.open.map((one, n) => one || n === at) }; }
      case "fill": return s.open.every(Boolean) ? s : { ...s, open: all(s.trait) };
      case "empty": return s.open.some(Boolean) ? { ...s, open: s.open.map(() => false) } : s;
      case "one": return add(s, 1);
      case "ten": return add(s, 10);
      case "hundred": return add(s, 100);
      case "clear": return total(s) ? { ...s, born: {}, last: [] } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "ten", type: "button", label: w("ten"), icon: PiPlusBold, main: true, disabled: total(s) + 10 > MOST },
    { id: "one", type: "button", label: w("one"), disabled: total(s) + 1 > MOST },
    { id: "hundred", type: "button", label: w("hundred"), disabled: total(s) + 100 > MOST },
    { id: "clear", type: "button", label: w("clear"), icon: PiArrowCounterClockwiseBold, disabled: !total(s) },
    s.open.every(Boolean) ? { id: "empty", type: "button", label: w("empty"), icon: PiGridFourBold } : { id: "next", type: "button", label: w("next"), icon: PiGridFourBold },
    !s.open.every(Boolean) && { id: "fill", type: "button", label: w("fill") },
    { id: "trait", type: "choice", label: w("trait"), value: s.trait, options: Object.keys(traits).map((id) => ({ id, label: w(id) })) },
    ...["mother", "father"].map((id) => ({ id, type: "choice", label: w(id), value: s[id], options: genotypes(s.trait).map((one) => ({ id: one, label: one.replaceAll("O", s.trait === "blood" ? "0" : "O") })) })),
  ],
};

const show = (trait, type) => (trait === "blood" ? type.replaceAll("O", "0") : type);
const nameOf = (w, trait, look) => (trait === "two" ? [...look].map((one) => w(one)).join(", ") : w(look));
const Petal = ({ turn, fill, edge, k = 1 }) => <path d="M0 0C-16 -8 -18 -30 0 -36C18 -30 16 -8 0 0Z" transform={`rotate(${turn}) scale(${k})`} fill={fill} stroke={edge} strokeWidth="2" />;
// How a living thing looks; drawn about 80 × 80 around 0, 0.
function Look({ trait, look, k = 1 }) {
  const pea = (yellow, round) => {
    const [fill, edge] = yellow ? ["url(#bi-pea-y)", "#a87408"] : ["url(#bi-pea-g)", "#34701f"];
    return round ? <><circle r="29" fill={fill} stroke={edge} strokeWidth="2.5" /><path d="M-17 -10q4 -10 13 -12" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".75" /></>
      : <><path d="M-4 -29C6 -33 12 -24 20 -23C31 -19 25 -8 29 1C32 12 22 14 19 22C12 32 4 25 -5 29C-16 31 -18 21 -25 15C-33 6 -25 -1 -27 -10C-27 -21 -15 -19 -4 -29Z" fill={fill} stroke={edge} strokeWidth="2.5" /><path d="M-17 -12Q-6 -14 -2 -24M-22 4Q-4 2 4 -10T20 -10M-12 20Q-6 8 8 8T25 4M2 24Q6 16 16 16" fill="none" stroke={edge} strokeWidth="2.4" strokeLinecap="round" opacity=".75" /></>;
  };
  const draw = () => {
    if (trait === "seedColor") return pea(look === "Y", true);
    if (trait === "seedShape") return pea(true, look === "R");
    if (trait === "two") return pea(look[0] === "Y", look[1] === "R");
    if (trait === "flower") { const [a, b, c] = look === "P" ? ["#a855f7", "#6b21a8", "#d8b4fe"] : ["#fff", "#94a3b8", "#f1f5f9"]; return <><path d="M0 8Q4 26 -4 38" fill="none" stroke="#4d8b3a" strokeWidth="5" strokeLinecap="round" /><path d="M0 2C-34 6 -40 -24 -20 -32C-10 -37 -3 -32 0 -26C3 -32 10 -37 20 -32C40 -24 34 6 0 2Z" fill={a} stroke={b} strokeWidth="2.4" /><path d="M0 12C-20 12 -20 -10 0 -14C20 -10 20 12 0 12Z" fill={c} stroke={b} strokeWidth="2.2" /><path d="M0 -12V10" stroke={b} strokeWidth="1.8" /><path d="M-9 12Q0 20 9 12" fill="#6fae52" stroke="#3c6e2b" strokeWidth="2" /></>; }
    if (trait === "height") { const tall = look === "T"; const top = tall ? -36 : 6; const leaves = tall ? [22, 8, -6, -20] : [24, 15]; return <><path d={`M0 36V${top}`} stroke="#4d8b3a" strokeWidth="4.5" strokeLinecap="round" />{leaves.map((y, n) => <g key={y}><path d={`M0 ${y}q14 -14 26 -4q-10 12 -26 4z`} fill={n % 2 ? "#77b85a" : "#5fa244"} stroke="#3c6e2b" strokeWidth="1.8" /><path d={`M0 ${y - 4}q-14 -14 -26 -4q10 12 26 4z`} fill={n % 2 ? "#5fa244" : "#77b85a"} stroke="#3c6e2b" strokeWidth="1.8" /></g>)}<circle cy={top} r="5" fill="#a7d68f" stroke="#3c6e2b" strokeWidth="2" /><path d="M-24 37H24" stroke="#8a5a34" strokeWidth="5" strokeLinecap="round" /></>; }
    if (trait === "snapdragon") { const [a, b] = { RR: ["#dc2640", "#8a1023"], RW: ["#f9a8c4", "#be4a78"], WW: ["#fff", "#94a3b8"] }[look]; return <><path d="M0 4Q3 24 -2 38" fill="none" stroke="#4d8b3a" strokeWidth="5" strokeLinecap="round" />{[-62, 62, -28, 28].map((turn) => <Petal key={turn} turn={turn} fill={a} edge={b} />)}<path d="M-22 2C-22 -8 22 -8 22 2C24 18 8 22 0 16C-8 22 -24 18 -22 2Z" fill={a} stroke={b} strokeWidth="2.2" /><ellipse cy="1" rx="9" ry="6" fill="#fcd34d" stroke="#b7791f" strokeWidth="1.6" /></>; }
    return <><path d="M0 -36C16 -12 27 0 27 13A27 24 0 0 1 -27 13C-27 0 -16 -12 0 -36Z" fill="url(#bi-drop)" stroke="#7f1d1d" strokeWidth="2.5" /><text y="20" textAnchor="middle" style={{ fontSize: look === "AB" ? 24 : 29, fontWeight: 800, fill: "#fff" }}>{look.replace("O", "0")}</text></>;
  };
  return <g transform={`scale(${k})`}>{draw()}</g>;
}
const ratio = (counts) => { const list = counts.filter(Boolean); const gcd = (a, b) => (b ? gcd(b, a % b) : a); const by = list.reduce(gcd, 0) || 1; return list.map((n) => n / by).join(" : "); };
const Gamete = ({ x, y, text, color }) => <g transform={`translate(${x} ${y})`}><circle r="18" fill="#fff" stroke={color} strokeWidth="3" /><text y="6" textAnchor="middle" style={{ fontSize: text.length > 1 ? 16 : 19, fontWeight: 800, fill: color }}>{text}</text></g>;
const SIDE = 270;
const [LEFT, TOP] = [134, 96];

export default function Genetics() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const { top, side, cells } = square(s.trait, s.mother, s.father);
  const long = top.length;
  const box = SIDE / long;
  const shown = allLooks(s.trait);
  const expected = shares(s.trait, s.mother, s.father);
  const types = {};
  cells.flat().forEach((one) => { types[one] = (types[one] ?? 0) + 1; });
  const count = total(s);
  const percent = new Intl.NumberFormat(tool.locale, { style: "percent", maximumFractionDigits: 0 });
  const names = { mother: show(s.trait, s.mother), father: show(s.trait, s.father) };
  const gap = Math.min(56, 206 / shown.length);
  const full = s.open.every(Boolean);
  return (
    <Lab tool={tool} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{w("say", names)}</b><span>{w(s.trait === "blood" ? "sayBlood" : s.trait === "snapdragon" ? "sayHalf" : "sayText")}</span></p>
      <div className="lab-sc-split" style={{ "--side": "19rem" }}>
        <Scene width={430} height={374} label={w("scene", names)} style={{ background: "linear-gradient(#fbfdf7, #fff)" }}>
          <defs><Ball id="bi-pea-y" light="#fff3b0" color="#f5c93a" dark="#cf9312" /><Ball id="bi-pea-g" light="#c9f0ae" color="#74b64e" dark="#3f8029" /><Ball id="bi-drop" light="#f87171" color="#dc2626" dark="#991b1b" /><Fade id="bi-cell" from="#ffffff" to="#f1f7ea" /></defs>
          <g transform="translate(160 36)"><Look trait={s.trait} look={looks(s.trait, s.mother)} k={0.72} /></g><Word x="196" y="32" anchor="start" size={15} color="#be185d">{w("mother")}</Word><Word x="196" y="52" anchor="start" size={19} style={{ fontWeight: 800 }}>{names.mother}</Word>
          <g transform="translate(46 180)"><Look trait={s.trait} look={looks(s.trait, s.father)} k={0.72} /></g><Word x="46" y="232" size={15} color="#1d4ed8">{w("father")}</Word><Word x="46" y="253" size={19} style={{ fontWeight: 800 }}>{names.father}</Word>
          {top.map((one, n) => <Gamete key={n} x={LEFT + (n + 0.5) * box} y={TOP - 21} text={show(s.trait, one)} color="#be185d" />)}
          {side.map((one, n) => <Gamete key={n} x={LEFT - 22} y={TOP + (n + 0.5) * box} text={show(s.trait, one)} color="#1d4ed8" />)}
          {cells.map((line, y) => line.map((type, x) => {
            const n = y * long + x;
            return (
              <Spot key={n} label={s.open[n] ? show(s.trait, type) : w("cell", { n: n + 1 })} onPress={tool.watching ? null : () => act("cell", n)}>
                <rect x={LEFT + x * box} y={TOP + y * box} width={box} height={box} fill={s.open[n] ? "url(#bi-cell)" : "#e8eef8"} stroke="#7c8ca3" strokeWidth="2" />
                <g transform={`translate(${LEFT + (x + 0.5) * box} ${TOP + (y + 0.5) * box})`}>
                  {s.open[n] ? <g className="lab-bi-pop"><g transform={`translate(0 ${long > 2 ? -9 : -14})`}><Look trait={s.trait} look={looks(s.trait, type)} k={long > 2 ? 0.58 : 1.1} /></g><Word y={long > 2 ? 29 : 56} size={long > 2 ? 15 : 22} style={{ fontWeight: 800 }}>{show(s.trait, type)}</Word></g> : <Word y="11" size={long > 2 ? 26 : 34} color="#94a3b8" style={{ fontWeight: 800 }}>?</Word>}
                </g>
              </Spot>
            );
          }))}
        </Scene>
        <Canvas width={304} height={374} label={w("born", { n: count })}>
          <Word x="14" y="26" anchor="start" size={17} style={{ fontWeight: 800 }}>{w("born", { n: number(count, 0) })}</Word>
          {!count && w("bornNone").match(/.{1,38}(\s|$)/g).map((line, n) => <Word key={n} x="14" y={60 + n * 20} anchor="start" soft size={14}>{line}</Word>)}
          {s.last.map((look, n) => <g key={`${count}-${n}`} transform={`translate(${30 + (n % 8) * 35} ${56 + Math.floor(n / 8) * 37})`}><g className="lab-bi-pop" style={{ animationDelay: `${n * 18}ms` }}><Look trait={s.trait} look={look} k={0.46} /></g></g>)}
          {shown.map((look, n) => {
            const y = 176 + n * gap;
            const want = (expected[look] ?? 0) / cells.flat().length;
            const got = count ? (s.born[look] ?? 0) / count : 0;
            const color = { Y: "#eab308", y: "#65a30d", R: "#eab308", r: "#a16207", P: "#9333ea", p: "#94a3b8", T: "#4d8b3a", t: "#a3c585", RR: "#dc2640", RW: "#f472a8", WW: "#94a3b8", YR: "#eab308", Yr: "#b45309", yR: "#65a30d", yr: "#3f6212" }[look] ?? ["#ef4444", "#b91c1c", "#7f1d1d", "#f87171"][n];
            return (
              <g key={look}>
                <Word x="14" y={y} anchor="start" size={14.5}>{nameOf(w, s.trait, look)}</Word><Word x="290" y={y} anchor="end" size={14.5} style={{ fontWeight: 800 }}>{count ? `${number(s.born[look] ?? 0, 0)} · ${percent.format(got)}` : "—"}</Word>
                <rect x="14" y={y + 8} width="276" height="14" rx="7" fill="#eef2f7" /><rect x="14" y={y + 8} width={276 * got} height="14" rx="7" fill={color} style={{ transition: "width .5s" }} />
                {full && <path d={`M${14 + 276 * want} ${y + 4}v22`} stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />}
              </g>
            );
          })}
          {full && <><path d="M18 355v13" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" /><Word x="28" y="366" anchor="start" size={13} soft>{`${w("expected")}: ${shown.map((look) => percent.format((expected[look] ?? 0) / cells.flat().length)).join(" · ")}`}</Word></>}
        </Canvas>
      </div>
      <Facts items={[{ label: w("look"), value: full ? ratio(shown.map((look) => expected[look] ?? 0)) : "?" }, { label: w("type"), value: full ? (Object.keys(types).length > 4 ? ratio(Object.values(types)) : `${ratio(Object.values(types))} (${Object.keys(types).map((one) => show(s.trait, one)).join(", ")})`) : "?" }, { label: w("rule"), value: w(s.trait === "blood" ? "both" : s.trait === "snapdragon" ? "half" : "full") }]} />
    </Lab>
  );
}
