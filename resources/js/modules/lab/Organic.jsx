/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newscience.css";
import { useMemo } from "react";
import { PiCheckCircleFill, PiEraserBold, PiTargetBold, PiXBold } from "react-icons/pi";
import Scene from "../kit/Scene";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { lowered } from "./chem.logic";
import { around, classOf, commonOf, examples, formula, good, groups, LONGEST, mass, named, nextBond, plain, resized, roomAt, shape, START, tasks, turnable, withBond, withGroup } from "./organic.logic";
import { flag, oneOf, settings } from "./science.logic";
import { Facts, Lab, Spot, T, useNumber } from "./scienceParts";
import { pick } from "../../words";

const words = {
  length: ["Zincirdeki Karbon Sayısı", "Carbons In The Chain"], group: ["Seçili Karbona Ekle", "Add To The Chosen Carbon"], none: ["Yer Yok", "No Room"], choose: ["Seçin…", "Choose…"], pick: ["Seçili Karbon", "Chosen Carbon"], bond: ["Bağ (C{a}–C{b})", "Bond (C{a}–C{b})"], b1: ["Tekli", "Single"], b2: ["İkili", "Double"], b3: ["Üçlü", "Triple"],
  strip: ["Karbonun Gruplarını Sil", "Remove Its Groups"], clear: ["Düz Zincir", "Plain Chain"], view: ["Model", "Model"], balls: ["Top Çubuk", "Ball And Stick"], full: ["Dolu (Uzay)", "Space-Filling"], numbers: ["Numaraları Göster", "Show Numbers"], cis: ["Cis Biçimi", "Cis Form"], example: ["Hazır Molekül", "Ready Molecule"], task: ["Görev Ver", "Give A Task"], endTask: ["Görevi Bitir", "End The Task"],
  Me: ["CH₃ (Metil)", "CH₃ (Methyl)"], Et: ["C₂H₅ (Etil)", "C₂H₅ (Ethyl)"], OH: ["OH (Alkol)", "OH (Alcohol)"], COOH: ["COOH (Asit)", "COOH (Acid)"], CHO: ["CHO (Aldehit)", "CHO (Aldehyde)"], CO: ["CO (Keton)", "CO (Ketone)"], NH2: ["NH₂ (Amin)", "NH₂ (Amine)"],
  methane: ["Metan", "Methane"], ethene: ["Etilen", "Ethylene"], ethyne: ["Asetilen", "Acetylene"], isooctane: ["İzooktan", "Isooctane"], ethanol: ["Etil Alkol", "Ethyl Alcohol"], glycerol: ["Gliserin", "Glycerine"], acetone: ["Aseton", "Acetone"], formaldehyde: ["Formaldehit", "Formaldehyde"], acetic: ["Asetik Asit", "Acetic Acid"], lactic: ["Laktik Asit", "Lactic Acid"], glycine: ["Glisin", "Glycine"], chloroform: ["Kloroform", "Chloroform"],
  build: ["Şunu yapın:", "Build this:"], done: ["Oldu! Molekül doğru.", "Done! That is the molecule."],
  kind: ["Bileşik Sınıfı", "Class Of Compound"], formula: ["Molekül Formülü", "Molecular Formula"], mass: ["Mol Kütlesi", "Molar Mass"], angle: ["C{n}: Melezleşme, Açı", "C{n}: Hybrid, Angle"],
  alkane: ["Alkan", "Alkane"], alkene: ["Alken", "Alkene"], alkyne: ["Alkin", "Alkyne"], enyne: ["Alken Ve Alkin", "Alkene And Alkyne"], halo: ["Alkil Halojenür", "Haloalkane"], alco: ["Alkol", "Alcohol"], amin: ["Amin", "Amine"], keto: ["Keton", "Ketone"], alde: ["Aldehit", "Aldehyde"], acid: ["Karboksilik Asit", "Carboxylic Acid"],
  alkaneText: ["Yalnız tekli bağ: doymuş hidrokarbon", "Only single bonds: a saturated hydrocarbon"], alkeneText: ["İkili bağ: doymamış hidrokarbon", "A double bond: an unsaturated hydrocarbon"], alkyneText: ["Üçlü bağ: doymamış hidrokarbon", "A triple bond: an unsaturated hydrocarbon"], enyneText: ["İkili ve üçlü bağ birlikte", "Double and triple bonds together"], haloText: ["Hidrojen yerine halojen bağlı", "A halogen in place of hydrogen"], alcoText: ["Hidroksil grubu (–OH) taşır", "Carries a hydroxyl group (–OH)"], aminText: ["Amino grubu (–NH₂) taşır", "Carries an amino group (–NH₂)"], ketoText: ["Karbonil grubu (C=O) zincirin içinde", "A carbonyl group (C=O) inside the chain"], aldeText: ["Karbonil grubu (–CHO) zincirin ucunda", "A carbonyl group (–CHO) at the end of the chain"], acidText: ["Karboksil grubu (–COOH) zincirin ucunda", "A carboxyl group (–COOH) at the end of the chain"],
  scene: ["{name} molekülünün üç boyutlu modeli", "Three-dimensional model of {name}"], drawn: ["Yarı açık formül", "Condensed structural formula"], carbon: ["{n}. karbon", "Carbon {n}"], bondName: ["C{a}–C{b} bağı: değiştir", "Bond C{a}–C{b}: change"],
  hint: ["Bir karbona dokunup grup ekleyin; iki karbon arasındaki bağa dokununca tekli, ikili, üçlü olur. Yalnızca yeri olan gruplar görünür.", "Tap a carbon and add a group; tap the bond between two carbons for single, double, triple. Only groups that fit are shown."],
  note: ["Bağ uzunlukları ve açılar ortalama gerçek değerlerdir (C–C 154 pm, C=C 134 pm, C≡C 120 pm). COOH ve CHO uçtaki karbonu kullanır: o karbon zincirde sayılır. Aynı karbonda iki OH ya da ikili bağlı karbonda OH kararsız olduğu için eklenemez. Ayna görüntüsü izomerleri (R/S) ve E/Z adları verilmez; cis ve trans yalnızca iki ucunda birer hidrojen olan tek bir ikili bağ için yazılır. Türkçe adlar ders kitaplarındaki biçimdedir (2-bütanol); IUPAC sırası bütan-2-ol biçimindedir. Bir molekülün çizilebilmesi kolay elde edilebildiği anlamına gelmez. Model öğretim içindir, maddeleri denemeyin.", "Bond lengths and angles are real averages (C–C 154 pm, C=C 134 pm, C≡C 120 pm). COOH and CHO use the end carbon, which counts in the chain. Two OH on one carbon, or OH on a double-bonded carbon, are unstable and not offered. Mirror-image isomers (R/S) and E/Z names are not given; cis and trans are written only for a single double bond with one hydrogen at each end. That a molecule can be drawn does not mean it is easy to make. This is a model; do not try out the substances."],
};
const fields = settings({ view: oneOf("balls", "full"), numbers: flag });
const index = (value, length) => Number.isInteger(value) && value >= 0 && value < length;
// 2-bütanol → 2-Bütanol, as a title is written.
const titled = (name, lang) => name.replace(/^((?:cis|trans)-)?([\d,-]*)(\p{L})/u, (_, form = "", no, first) => form + no + first.toLocaleUpperCase(lang)).replace(/ \p{L}/gu, (two) => two.toLocaleUpperCase(lang));
const same = (a, b) => named(a).name === named(b).name;
export const def = {
  id: "organic",
  words,
  quiet: ["pick"],
  initial: () => ({ ...START, pick: 2, view: "balls", numbers: true, task: null }),
  check: (s) => (fields.check(s) && good(s) && index(s.pick, s.subs.length) && (s.task === null || index(s.task, tasks.length)) ? s : null),
  reduce(s, action, value) {
    const put = (m, pick = s.pick) => (m ? { ...s, bonds: m.bonds, subs: m.subs, cis: m.cis, pick: Math.min(pick, m.subs.length - 1) } : s);
    switch (action) {
      case "length": return Number.isInteger(value) && value >= 1 && value <= LONGEST && value !== s.subs.length ? put(resized(s, value)) : s;
      case "pick": return index(value, s.subs.length) && value !== s.pick ? { ...s, pick: value } : s;
      case "group": return put(withGroup(s, s.pick, value));
      case "bond": { const at = Math.min(s.pick, s.bonds.length - 1); return at >= 0 ? put(withBond(s, at, value)) : s; }
      case "nextBond": { const m = index(value, s.bonds.length) ? nextBond(s, value) : s; return m === s ? s : put(m); }
      case "strip": return s.subs[s.pick].length ? put({ ...s, subs: s.subs.map((list, k) => (k === s.pick ? [] : list)) }) : s;
      case "clear": return put(plain(s.subs.length));
      case "cis": return typeof value === "boolean" && value !== s.cis ? { ...s, cis: value } : s;
      case "example": return Object.hasOwn(examples, value) ? put(examples[value], 0) : s;
      case "task": { const rest = tasks.map((_, n) => n).filter((n) => n !== s.task); return { ...put(plain(3), 0), task: rest[Math.floor(Math.random() * rest.length)] }; }
      case "endTask": return s.task === null ? s : { ...s, task: null };
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const { numbers } = named(s, w.lang);
    const fits = groups.filter((id) => withGroup(s, s.pick, id));
    const at = Math.min(s.pick, s.bonds.length - 1);
    const orders = at < 0 ? [] : [1, 2, 3].filter((order) => order === s.bonds[at] || withBond(s, at, order));
    const ready = Object.keys(examples).find((id) => same(examples[id], s));
    return [
      { id: "length", type: "step", label: w("length"), value: s.subs.length, min: 1, max: LONGEST, step: 1 },
      { id: "pick", type: "choice", label: w("pick"), value: s.pick, options: s.subs.map((_, id) => ({ id, label: `C${numbers[id]}` })) },
      { id: "group", type: "choice", label: w("group"), value: fits.length ? "" : null, options: fits.length ? fits.map((id) => ({ id, label: words[id] ? w(id) : id })) : [{ id: "", label: w("none") }] },
      orders.length > 1 && { id: "bond", type: "choice", label: w("bond", { a: Math.min(numbers[at], numbers[at + 1]), b: Math.max(numbers[at], numbers[at + 1]) }), value: s.bonds[at], options: orders.map((id) => ({ id, label: w(`b${id}`) })) },
      { id: "strip", type: "button", label: w("strip"), icon: PiEraserBold, disabled: !s.subs[s.pick].length },
      { id: "clear", type: "button", label: w("clear") },
      { id: "task", type: "button", label: w("task"), icon: PiTargetBold },
      s.task !== null && { id: "endTask", type: "button", label: w("endTask"), icon: PiXBold },
      turnable(s) >= 0 && { id: "cis", type: "toggle", label: w("cis"), value: s.cis },
      ...fields.controls(s, w, ["view", "numbers"]),
      s.task === null && { id: "example", type: "choice", label: w("example"), value: ready ?? "", options: [...(ready ? [] : [{ id: "", label: w("choose") }]), ...Object.keys(examples).map((id) => ({ id, label: w(id) }))] },
    ].filter(Boolean);
  },
};

const make = async (stage, THREE) => (await import("./organic3d")).default(stage, THREE);
make.warm = () => import("./organic3d");
const colours = { O: "#c81e1e", OH: "#c81e1e", NH2: "#1d4ed8", F: "#3f8f1e", Cl: "#15803d", Br: "#9c3b1d", I: "#7c2fb0", Me: "#334155", Et: "#334155" };
const texts = { O: "O", OH: "OH", NH2: "NH₂", Me: "CH₃", Et: "C₂H₅" };

// The chain in a row with its groups above and below; everything in it can be pressed.
function Chain({ s, numbers, w, act, watching }) {
  const n = s.subs.length;
  const width = Math.max(430, n * 74 + 70);
  const X = (k) => width / 2 + (k - (n - 1) / 2) * 74;
  const Y = 74;
  const shifts = { 1: [0], 2: [-3.5, 3.5], 3: [-6, 0, 6] };
  return (
    <Canvas width={width} height={148} label={w("drawn")} className="lab-ns-chain">
      {s.bonds.map((order, k) => (
        <Spot key={k} label={w("bondName", { a: numbers[k], b: numbers[k + 1] })} onPress={watching ? null : () => act("nextBond", k)}>
          <rect x={X(k) + 20} y={Y - 22} width="34" height="44" fill="transparent" />
          {shifts[order].map((y) => <path key={y} d={`M${X(k) + 25} ${Y + y}h24`} stroke={order > 1 ? "#d98a14" : "#475569"} strokeWidth="3" strokeLinecap="round" />)}
        </Spot>
      ))}
      {s.subs.map((list, k) => {
        const H = roomAt(s, k);
        // Above, below, and at the ends also to the side.
        const places = [[0, -46, 0, -13], [0, 48, 0, 13], ...(k === 0 ? [[-60, 0, -24, 0]] : []), ...(k === n - 1 ? [[60, 0, 24, 0]] : [])];
        return (
          <g key={k} transform={`translate(${X(k)} ${Y})`}>
            {list.map((g, at) => {
              const [x, y, fx, fy] = places[at];
              const end = [x * 0.62, y * 0.66];
              return <g key={at}>{(g === "O" ? [-3, 3] : [0]).map((d) => <path key={d} d={`M${fx + (y ? d : 0)} ${fy + (y ? 0 : d)}L${end[0] + (y ? d : 0)} ${end[1] + (y ? 0 : d)}`} stroke={g === "O" ? "#c81e1e" : "#475569"} strokeWidth="2.6" strokeLinecap="round" />)}<T x={x} y={y + 7} color={colours[g]}>{texts[g] ?? g}</T></g>;
            })}
            <Spot label={w("carbon", { n: numbers[k] })} pressed={k === s.pick} onPress={watching ? null : () => act("pick", k)}>
              <rect x="-24" y="-16" width="48" height="32" rx="10" fill={k === s.pick ? "rgb(var(--brand-100))" : "#f8fafc"} stroke={k === s.pick ? "rgb(var(--brand-500))" : "transparent"} strokeWidth="2" />
              <T y="7" color="#0f172a">{lowered(`C${H ? "H" : ""}${H > 1 ? H : ""}`)}</T>
            </Spot>
            {s.numbers && <T x={list.length ? 17 : 0} y={-21} size="s" color="rgb(var(--brand-700))">{numbers[k]}</T>}
          </g>
        );
      })}
    </Canvas>
  );
}

export default function Organic() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const { bonds, subs, cis } = s;
  const { name, numbers } = named(s, w.lang);
  const numberKey = numbers.join();
  const body = useMemo(() => shape({ bonds, subs, cis }), [bonds, subs, cis]);
  const data = useMemo(() => ({ shape: body, view: s.view, pick: s.pick, numbers: s.numbers && s.view !== "full" ? numberKey.split(",") : null }), [body, s.view, s.pick, s.numbers, numberKey]);
  const room = s.view === "full" ? 3.4 : 1.6;
  const home = { at: [0, -0.35, 0], far: Math.max(9, (body.wide + room) * 0.98, (body.high + room) * 2.25), turn: 0.35, tilt: 0.22, wide: 1.9 };
  const kind = classOf(s);
  const known = pick(commonOf(s), tool.lang);
  const task = s.task === null ? null : tasks[s.task];
  const won = task && same(task, s);
  const most = Math.max(...around(s, s.pick), s.subs[s.pick].includes("O") ? 2 : 1);
  const press = (id) => { const n = Number(id.slice(1)); act(id[0] === "b" ? "nextBond" : "pick", n); };
  return (
    <Lab tool={tool} without={["pick"]} more={["example", "view", "numbers", "clear"]} hint={w("hint")} note={w("note")}>
      {task && <p className="lab-ns-task" role="status" data-good={won || undefined}>{won ? <><PiCheckCircleFill aria-hidden="true" /><b>{w("done")}</b></> : <><span>{w("build")}</span><b>{titled(named(task, w.lang).name, w.lang)}</b></>}</p>}
      <p className="lab-ns-name" role="status"><b>{titled(name, w.lang)}</b><span>{known ?? w(`${kind}Text`)}</span></p>
      <div className="lab-ns-3d"><Scene make={make} data={data} home={home} onPick={tool.watching ? undefined : press} tall={0.44} label={w("scene", { name })} /></div>
      <Chain s={s} numbers={numbers} w={w} act={act} watching={tool.watching} />
      <Facts items={[{ label: w("kind"), value: w(kind) }, { label: w("formula"), value: lowered(formula(s)) }, { label: w("mass"), value: `${number(mass(s), 2)} g/mol` }, { label: w("angle", { n: numbers[s.pick] }), value: { 1: `sp³ · ${number(109.5)}°`, 2: "sp² · 120°", 3: "sp · 180°" }[most] }]} />
    </Lab>
  );
}
