/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect } from "react";
import { PiArrowCounterClockwiseBold, PiArrowLeftBold, PiArrowRightBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import useTool from "../kit/useTool";
import { between, chance, ease, track } from "./biology.logic";
import { Ball, Scene, Word } from "./biologyParts";
import { chromatids, counts, phaseAt, phases, wound } from "./celldivision.logic";
import { clamp, elapsed, goodClock, oneOf, settings, started, stopped } from "./science.logic";
import { Facts, Lab, runButton, runWords, useRedraw } from "./scienceParts";

const words = {
  ...runWords,
  kind: ["Bölünme", "Division"], mitosis: ["Mitoz", "Mitosis"], meiosis: ["Mayoz", "Meiosis"], both: ["Karşılaştır", "Compare"], back: ["Önceki Evre", "Previous Phase"], next: ["Sonraki Evre", "Next Phase"], again: ["Baştan Başla", "Start Over"], phase: ["Evre", "Phase"],
  inter: ["İnterfaz", "Interphase"], pro: ["Profaz", "Prophase"], meta: ["Metafaz", "Metaphase"], ana: ["Anafaz", "Anaphase"], telo: ["Telofaz", "Telophase"], cyto: ["Sitokinez", "Cytokinesis"],
  pro1: ["Profaz I", "Prophase I"], meta1: ["Metafaz I", "Metaphase I"], ana1: ["Anafaz I", "Anaphase I"], telo1: ["Telofaz I", "Telophase I"], pro2: ["Profaz II", "Prophase II"], meta2: ["Metafaz II", "Metaphase II"], ana2: ["Anafaz II", "Anaphase II"], telo2: ["Telofaz II", "Telophase II"],
  interText: ["Hücre büyür, DNA’sını ve sentrozomunu eşler. Kromozomlar ince iplikler hâlindedir.", "The cell grows and copies its DNA and centrosome. The chromosomes are thin threads."],
  proText: ["Kromozomlar kısalıp kalınlaşır, çekirdek zarı kaybolur, iğ iplikleri oluşur.", "The chromosomes get short and thick, the nuclear envelope disappears and spindle fibres form."],
  metaText: ["Kromozomlar hücrenin ortasında tek sıra dizilir.", "The chromosomes line up in single file in the middle of the cell."],
  anaText: ["Kardeş kromatitler ayrılır ve karşı kutuplara çekilir.", "Sister chromatids part and are pulled to opposite poles."],
  teloText: ["Kutuplarda yeni çekirdekler oluşur, kromozomlar yeniden incelir.", "New nuclei form at the poles and the chromosomes become thin again."],
  cytoText: ["Sitoplazma boğumlanarak bölünür: birbirinin aynısı iki hücre oluşur.", "The cytoplasm is pinched in two: two identical cells form."],
  pro1Text: ["Homolog kromozomlar eşlenir ve parça değiştirir (krossing over). Çeşitlilik artar.", "Homologous chromosomes pair up and swap pieces (crossing over). This adds variety."],
  meta1Text: ["Homolog çiftler ortada yan yana dizilir.", "The homologous pairs line up side by side in the middle."],
  ana1Text: ["Homolog kromozomlar ayrılır. Kardeş kromatitler birlikte kalır.", "Homologous chromosomes part. Sister chromatids stay together."],
  telo1Text: ["İki hücre oluşur. Her birinde kromozom sayısı yarıya inmiştir.", "Two cells form. Each has half the number of chromosomes."],
  pro2Text: ["DNA yeniden eşlenmez. Yeni iğ iplikleri oluşur.", "The DNA is not copied again. New spindle fibres form."],
  meta2Text: ["Kromozomlar iki hücrede de ortada tek sıra dizilir.", "In both cells the chromosomes line up in single file."],
  ana2Text: ["Kardeş kromatitler ayrılır ve kutuplara çekilir.", "Sister chromatids part and are pulled to the poles."],
  telo2Text: ["Birbirinden farklı dört hücre oluşur; kromozom sayıları yarıdır.", "Four different cells form, each with half the number of chromosomes."],
  bothText: ["Mitoz bir kez bölünür ve sayıyı korur, mayoz iki kez bölünür ve sayıyı yarıya indirir.", "Mitosis divides once and keeps the number; meiosis divides twice and halves it."],
  cells: ["Hücre Sayısı", "Number Of Cells"], chromosomes: ["Bir Hücredeki Kromozom", "Chromosomes In One Cell"], threads: ["Bir Hücredeki Kromatit", "Chromatids In One Cell"], use: ["Ne İşe Yarar", "What It Is For"],
  mitosisUse: ["Büyüme, Onarım", "Growth, Repair"], meiosisUse: ["Üreme Hücreleri", "Making Sex Cells"], mitosisEnd: ["Sonuç: 2 hücre, 2n = 4, genetik olarak aynı. Büyüme ve onarımda görülür.", "Result: 2 cells, 2n = 4, genetically the same. Used for growth and repair."], meiosisEnd: ["Sonuç: 4 hücre, n = 2, genetik olarak farklı. Üreme hücrelerini oluşturur.", "Result: 4 cells, n = 2, genetically different. It makes the sex cells."],
  mum: ["Anneden", "From The Mother"], dad: ["Babadan", "From The Father"], swap: ["Parça Değişimi", "Crossing Over"], scene: ["{kind}: {phase}", "{kind}: {phase}"],
  note: ["Örnek hücrede 4 kromozom vardır (2n = 4); insanda 46’dır. Evreler gerçekte kesintisiz ilerler, süreleri eşit değildir: interfaz en uzunudur. Hayvan hücresi gösterilir; bitki hücresi boğumlanmaz, ortada ara lamel oluşur. Kromozomlar sentromerlerine göre sayılır. İnterfazda ayrı ayrı görünmezler, renkler yalnızca ayırt etmek içindir. Çekirdekçik ve çoğu organel çizilmemiştir. Dişilerde mayoz sonunda tek bir yumurta gelişir.", "The cell has 4 chromosomes (2n = 4); humans have 46. The phases really run into each other and do not last equally long: interphase is by far the longest. An animal cell is shown; a plant cell is not pinched but builds a cell plate. Chromosomes are counted by their centromeres. In interphase they cannot be told apart, and the colours only serve to tell them apart. The nucleolus and most organelles are left out. In females only one egg develops at the end of meiosis."],
};
const RATE = 0.27; // phases in one second
const fields = settings({ kind: oneOf("mitosis", "meiosis", "both") });
const listOf = (s) => phases[s.kind === "mitosis" ? "mitosis" : "meiosis"];
const atOf = (s, now) => clamp(elapsed(s.clock, now, RATE), 0, listOf(s).length);
// Each phase is best seen a little after its middle.
const VIEW = 0.72;
export const def = {
  id: "celldivision",
  words,
  initial: () => ({ kind: "mitosis", clock: started(stopped(2.5), serverNow()) }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && s.clock.at >= 0 && s.clock.at <= listOf(s).length ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const at = atOf(s, now);
    const last = listOf(s).length;
    const n = Math.min(last - 1, Math.floor(at + 1e-6));
    switch (action) {
      case "start": return s.clock.since === null ? { ...s, clock: started(stopped(at >= last ? 0 : at), now) } : s;
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(at) };
      case "again": return { ...s, clock: started(stopped(0), now) };
      case "next": return n >= last - 1 ? s : { ...s, clock: stopped(n + 1 + VIEW) };
      case "back": return n <= 0 ? s : { ...s, clock: stopped(n - 1 + VIEW) };
      case "scrub": return Number.isFinite(value) ? { ...s, clock: stopped(clamp(value, 0, last)) } : s;
      case "phase": { const to = listOf(s).indexOf(value); return to < 0 ? s : { ...s, clock: stopped(to + (to === last - 1 ? 1 : VIEW)) }; }
      case "kind": { const next = fields.put(s, action, value); return next === s ? s : { ...next, clock: started(stopped(0), now) }; }
      default: return s;
    }
  },
  controls(s, w) {
    const at = atOf(s, serverNow());
    const list = listOf(s);
    const now = phaseAt(s.kind === "mitosis" ? "mitosis" : "meiosis", at);
    return [
      runButton(w, s.clock.since !== null && at < list.length),
      { id: "back", type: "button", label: w("back"), icon: PiArrowLeftBold, disabled: now === list[0] }, { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, disabled: now === list.at(-1) },
      { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold },
      ...fields.controls(s, w, ["kind"]),
      { id: "phase", type: "choice", label: w("phase"), value: now, options: list.map((id) => ({ id, label: w(id) })) },
    ];
  },
};

const MUM = ["#ec4f7b", "#9b1744"];
const DAD = ["#3f83ee", "#1b459a"];
// A cell that is being pinched in two along x: d, how far the halves are from its middle; r,
// their radius; p, how deep the pinch is.
function Membrane({ d, r, p }) {
  const look = { fill: "url(#bi-cyto)", stroke: "#c98b2f", strokeWidth: 4 };
  if (p >= 1) return <><circle cx={-d} r={r} {...look} /><circle cx={d} r={r} {...look} /></>;
  const y = r * (1 - p);
  const half = (side) => `C${side * 0.5 * d} ${side * r} ${side * 0.42 * d} ${side * y} 0 ${side * y}C${-side * 0.42 * d} ${side * y} ${-side * 0.5 * d} ${side * r} ${-side * d} ${side * r}`;
  return <path d={`M${-d} ${-r}${half(-1)}A${r} ${r} 0 0 1 ${d} ${r}${half(1)}A${r} ${r} 0 0 1 ${-d} ${-r}Z`} {...look} />;
}
const threads = Array.from({ length: 8 }, (_, n) => track(Array.from({ length: 7 }, (_, m) => { const a = chance(n * 7 + m) * Math.PI * 2; const r = 40 * Math.sqrt(chance(n * 13 + m + 60)); return [Math.cos(a) * r, Math.sin(a) * r]; }), 8).d);
const Nucleus = ({ x, y, r, seen, loose, colors }) => seen > 0.01 && <g transform={`translate(${x} ${y})`} opacity={seen}><circle r={r} fill="#efe3fb" stroke="#8b5fbf" strokeWidth="3.2" strokeDasharray={`${r * 0.5} 3.5`} />{threads.map((d, n) => <path key={n} d={d} transform={`scale(${r / 50})`} fill="none" stroke={colors[n % colors.length]} strokeWidth="2.6" strokeLinecap="round" opacity={loose * 0.85} />)}</g>;
function Pole({ x, y, opacity = 1 }) {
  return <g transform={`translate(${x} ${y})`} opacity={opacity}>{Array.from({ length: 10 }, (_, n) => <path key={n} d="M0 0L13 0" transform={`rotate(${n * 36})`} stroke="#d29922" strokeWidth="1.4" />)}<rect x="-6" y="-2.5" width="9" height="5" rx="1.5" fill="#f59e0b" stroke="#92400e" /><rect x="0" y="-5" width="5" height="9" rx="1.5" fill="#f59e0b" stroke="#92400e" /></g>;
}
function Chromatid({ id, at, seen, tight, tip }) {
  const [x, y, turn, bend] = at;
  const half = (id[0] === "L" ? 22 : 13) * (1.12 - 0.12 * tight);
  const [[fill, edge], other] = id[1] === "m" ? [MUM, DAD] : [DAD, MUM];
  const d = `M${bend} ${-half}Q0 ${-half * 0.35} 0 0Q0 ${half * 0.35} ${bend} ${half}`;
  const piece = `M${bend * 0.42} ${half * 0.52}Q${bend * 0.66} ${half * 0.74} ${bend} ${half}`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} opacity={seen * tight} strokeLinecap="round" fill="none">
      <path d={d} stroke={edge} strokeWidth="10.5" /><path d={d} stroke={fill} strokeWidth="7" />
      {tip > 0 && <g opacity={tip}><path d={piece} stroke={other[1]} strokeWidth="10.5" /><path d={piece} stroke={other[0]} strokeWidth="7" /></g>}
      <circle r="3" fill="#fff" opacity=".9" />
    </g>
  );
}
function Cell({ kind, t }) {
  const list = chromatids(kind, t);
  const tight = wound(kind, t);
  const mitosis = kind === "mitosis";
  const split = mitosis ? [3.1, 4, 5.55] : [3.1, 3.8, 4.55]; // stretching, pinching, apart
  const d = between(between(0, 34, ease(t, split[0], split[1])), 72, ease(t, split[1], split[2])) + 8 * ease(t, split[2], split[2] + 0.3);
  const r = between(100, 90, ease(t, split[0], split[1])) - 18 * ease(t, split[1], split[2]);
  const p = ease(t, split[1], split[2]) >= 1 ? 1 : ease(t, split[1], split[2]);
  const second = mitosis ? 0 : ease(t, 7.9, 8.6); // the two cells divide the other way
  const stretch = mitosis ? 0 : ease(t, 7.1, 7.9);
  const gone = ease(t, 1.45, 1.9);
  const made = mitosis ? ease(t, 4.45, 5) : 0;
  const poles = ease(t, 1.1, 1.75);
  const spindle = (mitosis ? 1 - ease(t, 4.15, 4.5) : 1 - ease(t, 4, 4.3)) * ease(t, 1.45, 1.9);
  const spindle2 = mitosis ? 0 : ease(t, 5.3, 5.8) * (1 - ease(t, 7.95, 8.3));
  const swapped = mitosis ? 0 : ease(t, 1.55, 1.85);
  const tipOf = ({ id, side }) => (id === "Lm" && side > 0) || (id === "Lp" && side < 0) ? swapped : 0;
  const far = 84 + d * 0.3;
  const apart = ease(t, 4.3, 5.2); // the centrosomes go with their cells
  const mm = [MUM[0], DAD[0]];
  const fibres = (from, to, n) => <path key={n} d={`M${from[0]} ${from[1]}L${to[0]} ${to[1]}`} stroke="#c9a24a" strokeWidth="1.7" />;
  return (
    <g strokeLinejoin="round">
      {!(stretch > 0) ? <Membrane d={d} r={r} p={p} /> : [-1, 1].map((side) => <g key={side} transform={`translate(${side * 80} 0) rotate(90)`}><Membrane d={between(between(0, 20, stretch), 52, second)} r={between(between(72, 66, stretch), 50, second)} p={second} /></g>)}
      {[[-0.5, -0.55], [-0.15, 0.72], [-0.66, 0.35], [0.5, -0.6], [0.2, 0.74], [0.64, 0.38]].map(([x, y], n) => !(stretch > 0) && <g key={n} transform={`translate(${Math.sign(x) * d + x * r} ${y * r}) rotate(${n * 50})`} opacity=".8"><ellipse rx="9" ry="5" fill="#f7a072" stroke="#b45a2b" strokeWidth="1.4" /><path d="M-5 -2l3 4l3 -4l3 4" fill="none" stroke="#b45a2b" strokeWidth="1.1" /></g>)}
      <Nucleus x={0} y={0} r={54} seen={1 - gone} loose={1 - tight} colors={mm} />
      {mitosis ? [-1, 1].map((side) => <Nucleus key={side} x={side * d} y={0} r={34} seen={made} loose={1 - tight} colors={mm} />) : <>
        {[-1, 1].map((side) => <Nucleus key={side} x={side * 80} y={0} r={42} seen={ease(t, 4.45, 4.75) * (1 - ease(t, 5.2, 5.6))} loose={0} colors={mm} />)}
        {[-1, 1].flatMap((side) => [-1, 1].map((up) => <Nucleus key={`${side}${up}`} x={side * 80} y={up * 54} r={27} seen={ease(t, 8.5, 8.95)} loose={1 - tight} colors={[[MUM, DAD, MUM], [DAD, MUM, DAD]][side < 0 ? 0 : 1].slice(0, up > 0 && side < 0 || up < 0 && side > 0 ? 3 : 2).map(([color]) => color)} />))}
      </>}
      {spindle > 0.01 && <g opacity={spindle}>{[-34, 0, 34].map((y) => <path key={y} d={`M${-far} 0Q0 ${y * 2.4} ${far} 0`} fill="none" stroke="#e3cf98" strokeWidth="1.5" />)}{list.map((one, n) => fibres([(mitosis ? one.side : Math.sign(one.at[0]) || 1) * far, 0], one.at, n))}</g>}
      {spindle2 > 0.01 && <g opacity={spindle2}>{list.map((one, n) => fibres([Math.sign(one.at[0]) * 80, one.side * between(60, 88, stretch)], one.at, n))}</g>}
      {mitosis || t < 4.9 ? [-1, 1].map((side) => <Pole key={side} x={side * between(between(7, far, poles), d + 52, apart)} y={between(-66, 0, poles) - (mitosis ? 0 : 0)} />) : [-1, 1].flatMap((side) => [-1, 1].map((up) => <Pole key={`${side}${up}`} x={side * (80 + 52 * (1 - ease(t, 4.9, 5.7)))} y={up * ease(t, 4.9, 5.7) * between(60, 88, stretch)} opacity={1} />))}
      {list.map((one, n) => <Chromatid key={n} {...one} tight={tight} tip={tipOf(one)} />)}
    </g>
  );
}

export default function Celldivision() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const list = listOf(s);
  const at = atOf(s, serverNow());
  const running = s.clock.since !== null && at < list.length;
  useRedraw(running);
  const over = s.clock.since !== null && at >= list.length && !tool.watching;
  useEffect(() => { if (over) act("pause"); }, [over, act]);
  const both = s.kind === "both";
  const shown = both ? [["mitosis", (at * 6) / 9, 190, 1.12], ["meiosis", at, 578, 1.12]] : [[s.kind, at, 384, 1.34]];
  const now = phaseAt(both ? "meiosis" : s.kind, at);
  const [cells, chromosomes, pieces] = counts[now];
  const name = (kind, t) => w(phaseAt(kind, t));
  return (
    <Lab tool={tool} drag={{ x: { label: w("phase"), value: at, set: (to) => act("scrub", to), min: 0, max: list.length } }} without={["phase"]} note={w("note")}>
      <p className="lab-sc-say" role="status" style={{ minHeight: both ? undefined : "1.7rem" }}>{both ? <span>{w("bothText")}</span> : <><b>{w(now)}</b><span>{w(`${now}Text`)}</span></>}</p>
      <Scene width={768} height={both ? 300 : 322} crop={both ? null : [164, 0, 440, 322]} label={w("scene", { kind: w(s.kind), phase: w(now) })} style={{ background: "radial-gradient(#fff, #f3f7fd)" }}>
        {(narrow) => (
          <g>
            <defs><Ball id="bi-cyto" light="#fffdf3" color="#fff1cc" dark="#f6d795" cx="40%" cy="30%" /></defs>
            {shown.map(([kind, t, x, k]) => <g key={kind}><g transform={`translate(${x} ${both ? 158 : 163}) scale(${k})`}><Cell kind={kind} t={Math.min(t, phases[kind].length - 0.02)} /></g>{both && <Word x={x} y="22" size={17} style={{ fontWeight: 800 }} halo>{`${w(kind)}: ${name(kind, t)}`}</Word>}</g>)}
            {both && <path d="M384 20V284" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="6 6" />}
            {!both && !narrow && <g transform="translate(20 26)">{[[MUM, "mum"], [DAD, "dad"]].map(([[fill, edge], id], n) => <g key={id} transform={`translate(0 ${n * 26})`}><rect y="-9" width="26" height="12" rx="6" fill={fill} stroke={edge} strokeWidth="2" /><Word x="36" y="2" anchor="start">{w(id)}</Word></g>)}{now === "pro1" && at > 1.5 && <Word x="0" y="58" anchor="start" size={15} color="#7c2d92" style={{ fontWeight: 800 }}>{w("swap")}</Word>}</g>}
          </g>
        )}
      </Scene>
      <div className="lab-bi-steps" role="group" aria-label={w("phase")}>
        {list.map((id, n) => <button key={id} type="button" disabled={tool.watching} aria-pressed={id === now} onClick={() => act("phase", id)}><i style={{ width: `${clamp(at - n, 0, 1) * 100}%` }} /><span>{both ? n + 1 : w(id)}</span></button>)}
      </div>
      {both ? <div className="lab-bi-pair">{["mitosis", "meiosis"].map((id) => <p key={id} className="lab-bi-route"><b>{w(id)}</b>{w(`${id}End`)}</p>)}</div>
        : <Facts items={[{ label: w("cells"), value: cells }, { label: w("chromosomes"), value: chromosomes }, { label: w("threads"), value: now === "inter" && at < 0.5 ? 4 : pieces }, { label: w("use"), value: w(`${s.kind}Use`) }]} />}
    </Lab>
  );
}
