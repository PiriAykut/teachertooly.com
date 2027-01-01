/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowCounterClockwiseBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import useTool from "../kit/useTool";
import { chem } from "./chem.logic";
import { Beaker, Bench, Bubbles, Pic, Say, useIds } from "./chemParts";
import { cellOf, fullAt, gasOf, metals, TUBE } from "./electrolysis.logic";
import { elapsed, flag, goodClock, oneOf, range, settings, started, stopped, within } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords, restart: ["Baştan", "From The Start"], mode: ["Deney", "Experiment"], water: ["Suyun Elektrolizi", "Electrolysis Of Water"], cell: ["Pil (Galvanik Hücre)", "Cell (Galvanic)"], current: ["Akım (A)", "Current (A)"], left: ["Sol Elektrot", "Left Electrode"], right: ["Sağ Elektrot", "Right Electrode"], bridge: ["Tuz Köprüsü", "Salt Bridge"],
  waterHead: ["Elektrik Suyu Ayrıştırır", "Electricity Splits Water"], waterText: ["Katotta hidrojen, anotta oksijen çıkar; hidrojenin hacmi iki katıdır.", "Hydrogen forms at the cathode and oxygen at the anode; there is twice as much hydrogen."], waterFull: ["Tüp Doldu: 2 Hacim H₂, 1 Hacim O₂", "Tube Full: 2 Volumes H₂, 1 Volume O₂"], waterTest: ["H₂ alevle “pat” diye yanar, O₂ kor hâlindeki çöpü alevlendirir.", "H₂ burns with a pop; O₂ relights a glowing splint."],
  cellHead: ["Pil Çalışıyor", "The Cell Works"], cellText: ["{a} elektron verip çözünür, {c} üzerinde metal birikir; elektronlar telden geçer.", "{a} gives electrons and dissolves, metal builds up on {c}; the electrons go through the wire."], noBridge: ["Devre Açık", "The Circuit Is Open"], noBridgeText: ["Tuz köprüsü yokken iyonlar geçemez, yükler dengelenmez ve akım durur.", "Without the salt bridge ions cannot pass, the charges do not balance and the current stops."], sameMetal: ["Gerilim Yok", "No Voltage"], sameText: ["İki elektrot aynı metalse elektronları iten bir fark yoktur.", "With the same metal on both sides nothing pushes the electrons."],
  cathode: ["Katot (−)", "Cathode (−)"], anode: ["Anot (+)", "Anode (+)"], cathodeCell: ["Katot (+)", "Cathode (+)"], anodeCell: ["Anot (−)", "Anode (−)"], whole: ["Toplam Tepkime", "Overall Reaction"], minutes: ["{n} dk", "{n} min"], giving: ["Yükseltgenme (Anot)", "Oxidation (Anode)"], taking: ["İndirgenme (Katot)", "Reduction (Cathode)"],
  meter: ["Voltmetre", "Voltmeter"], formula: ["E°katot − E°anot", "E°cathode − E°anode"], electrons: ["Elektron Akışı", "Electron Flow"], scene: ["{name} düzeneği", "Apparatus: {name}"], solution: ["{e} tuzu çözeltisi", "{e} salt solution"],
  note: ["Elektrolizde elektrik harcanır, pilde elektrik üretilir; ikisinde de yükseltgenme anotta olur. Saf su elektriği çok az iletir; bu yüzden biraz sülfürik asit katılır, asit harcanmaz. Gaz hacimleri Faraday yasasıyla 25 °C ve 1 atm için hesaplanır; oksijenin suda az miktarda çözünmesi yok sayılır. Süre 30 kat hızlıdır. Pil gerilimi standart koşullar (1 mol/L, 25 °C) içindir: E°pil = E°katot − E°anot. Anodun incelmesi abartılmıştır; gerçekte magnezyum suyla da yavaşça tepkimeye girer. Deneyde yalnızca pil ya da düşük gerilimli güç kaynağı kullanılır, asla priz kullanılmaz.", "Electrolysis uses electricity, a cell makes it; in both, oxidation happens at the anode. Pure water hardly conducts, so a little sulfuric acid is added; it is not used up. Gas volumes follow Faraday's law at 25 °C and 1 atm; the little oxygen that dissolves is ignored. Time runs 30 times as fast. The cell voltage is for standard conditions (1 mol/L, 25 °C): E°cell = E°cathode − E°anode. The thinning of the anode is exaggerated; real magnesium also reacts slowly with water. Use only batteries or a low-voltage supply, never the mains."],
};
const RATE = 30;
const LAST = 60; // seconds a cell is watched
const ids = Object.keys(metals);
const fields = settings({ mode: oneOf("water", "cell"), current: range(0.1, 1, 0.1), left: oneOf(...ids), right: oneOf(...ids), bridge: flag });
const endOf = (s) => (s.mode === "water" ? fullAt(s.current) : LAST);
const timeOf = (s, now) => Math.min(endOf(s), elapsed(s.clock, now, s.mode === "water" ? RATE : 1));
export const def = {
  id: "electrolysis",
  words,
  initial: () => ({ mode: "water", current: 0.5, left: "Zn", right: "Cu", bridge: true, clock: started(stopped(260), serverNow()) }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && within(s.clock.at, 0, 5000) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const t = timeOf(s, now);
    switch (action) {
      case "start": return { ...s, clock: started(stopped(t >= endOf(s) ? 0 : t), now) };
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(t) };
      case "restart": return { ...s, clock: started(stopped(0), now) };
      default: {
        const next = fields.put(s, action, value);
        if (next === s) return s;
        // What has been collected stays when only the current is turned.
        if (action === "current") { const at = (t * s.current) / next.current; return { ...next, clock: s.clock.since === null ? stopped(at) : started(stopped(at), now) }; }
        return action === "bridge" ? { ...next, clock: s.clock.since === null ? stopped(t) : started(stopped(t), now) } : { ...next, clock: started(stopped(0), now) };
      }
    }
  },
  controls: (s, w) => [
    runButton(w, s.clock.since !== null && timeOf(s, serverNow()) < endOf(s)), { id: "restart", type: "button", label: w("restart"), icon: PiArrowCounterClockwiseBold },
    ...fields.controls(s, w, ["mode", ...(s.mode === "water" ? ["current"] : ["bridge", "left", "right"])], { left: (id) => id, right: (id) => id }),
  ],
};
// A wire with electrons running along it.
const Wire = ({ d, t, on, color = "#334155", back = false }) => <><path d={d} fill="none" stroke={color} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />{on && <path d={d} fill="none" stroke="#facc15" strokeWidth="7" strokeLinecap="round" strokeDasharray="0.1 20" strokeDashoffset={(back ? 1 : -1) * ((t * 44) % 20)} />}</>;
const Ion = ({ x, y, text, color }) => <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}><circle r="11.500" fill={color} stroke="#475569" strokeWidth="1" /><T y="4" style={{ fontSize: 10.5, fontWeight: 700 }}>{text}</T></g>;

function Water({ s, t, now, going, number, w }) {
  const gases = [[196, "H₂", gasOf(s.current, t, 2), "cathode", "#2563eb"], [364, "O₂", gasOf(s.current, t, 4), "anode", "#dc2626"]];
  const [TOP, LOW] = [66, 262];
  const scale = 150 / TUBE;
  return (
    <>
      <Wire d={`M236 34H84V300H196V274`} t={now} on={going} /><Wire d="M364 274V300H476V34H324" t={now} on={going} />
      <rect x="226" y="12" width="108" height="44" rx="10" fill="#334155" /><circle cx="246" cy="34" r="9" fill="#2563eb" /><path d="M241 34h10" stroke="#fff" strokeWidth="3" /><circle cx="314" cy="34" r="9" fill="#dc2626" /><path d="M309 34h10M314 29v10" stroke="#fff" strokeWidth="3" /><T x="280" y="40" size="s" color="#fff">{`${number(s.current)} A`}</T><T x="280" y="82" size="s" halo>{w("minutes", { n: number(t / 60) })}</T>
      <Beaker x={280} y={322} w={300} h={118} level={88} fill="#cfe8f8" marks={false}>
        {Array.from({ length: 4 }, (_, n) => { const way = ((going ? now * 0.13 : 0) + n / 4) % 1; return <g key={n} opacity={Math.min(1, Math.sin(way * Math.PI) * 1.8)}><Ion x={338 - way * 116} y={276} text="H⁺" color="#fecaca" />{n < 3 && <Ion x={222 + ((way + n / 12) % 1) * 116} y={304} text="SO₄²⁻" color="#fef08a" />}</g>; })}
      </Beaker>
      {gases.map(([x, name, ml, side, color]) => {
        const line = TOP + 6 + ml * scale;
        return (
          <g key={name}>
            <path d={`M${x - 26} ${LOW}V${TOP + 18}a26 18 0 0 1 52 0V${LOW}Z`} fill="#fff" fillOpacity=".55" />{line < LOW && <rect x={x - 25} y={Math.max(TOP + 10, line)} width="50" height={LOW - Math.max(TOP + 10, line)} fill="#bfe0f5" />}
            <rect x={x - 5} y="206" width="10" height="70" rx="2" fill="#64748b" stroke="#334155" /><path d={`M${x - 2} 210v60`} stroke="#cbd5e1" strokeWidth="2" />
            {going && <Bubbles x={x} half={15} low={258} high={Math.min(250, line + 2)} count={(name === "H₂" ? 26 : 13) * (0.35 + s.current * 0.75)} t={now} r={4.5} speed={0.8} color="#5d9cc8" />}
            <path d={`M${x - 26} ${LOW}V${TOP + 18}a26 18 0 0 1 52 0V${LOW}`} fill="none" stroke="#7b93ad" strokeWidth="3.500" strokeLinecap="round" /><path d={`M${x - 18} ${TOP + 24}V${LOW - 12}`} stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".6" />
            {[10, 20, 30, 40, 50].map((v) => <g key={v}><path d={`M${x + 26} ${TOP + 6 + v * scale}h-10`} stroke="#475569" strokeWidth="1.8" /><T x={x + 32} y={TOP + 10 + v * scale} anchor="start" size="s" soft className="lab-sc-wide">{v}</T></g>)}
            <T x={x - 36} y={TOP + 44} anchor="end" size="l" color={color} halo>{name}</T><T x={x - 36} y={TOP + 66} anchor="end" halo>{`${number(ml)} mL`}</T><T x={x - 36} y={TOP + 136} anchor="end" size="s" halo>{w(side)}</T>
          </g>
        );
      })}
    </>
  );
}
function Cell({ s, t, now, going, fixed, cell, w, id }) {
  const works = cell.volts > 0 && s.bridge;
  const flows = works && going;
  const wear = works ? t / LAST : 0;
  const [X1, X2] = [150, 410];
  const sides = [[X1, s.left], [X2, s.right]];
  const toRight = cell.anode === s.left;
  return (
    <>
      <defs><radialGradient id={id("g")}><stop offset="0" stopColor="#fde047" stopOpacity=".95" /><stop offset="1" stopColor="#fde047" stopOpacity="0" /></radialGradient></defs>
      <Wire d={`M${X1} 140V52H236`} t={now} on={flows} back={!toRight} /><Wire d={`M324 52H${X2}V140`} t={now} on={flows} back={!toRight} />
      {works && <circle cx="280" cy="52" r={54 + cell.volts * 8} fill={`url(#${id("g")})`} opacity={Math.min(1, 0.25 + cell.volts * 0.35)} />}
      <rect x="226" y="18" width="108" height="68" rx="14" fill="#334155" /><rect x="235" y="27" width="90" height="38" rx="7" fill="#d9f2dc" /><T x="280" y="54" size="l" color="#14532d">{`${fixed(works ? cell.volts : 0)} V`}</T><T x="280" y="81" size="s" color="#e2e8f0">{w("meter")}</T>
      {flows && <Arrow x1={toRight ? 176 : 222} y1={34} x2={toRight ? 222 : 176} y2={34} color="#ca8a04" width={4} />}{works && <T x="218" y="20" anchor="end" size="s" halo className="lab-sc-wide">{w("electrons")}</T>}{cell.volts > 0 && <g className="lab-sc-wide"><T x="548" y="30" anchor="end" size="s" soft>{w("formula")}</T><T x="548" y="52" anchor="end" size="s">{`${fixed(metals[cell.cathode].e0)} − (${fixed(metals[cell.anode].e0)})`}</T></g>}
      {sides.map(([x, e]) => {
        const metal = metals[e];
        const isAnode = works && e === cell.anode;
        const wide = 38 * (isAnode ? 1 - wear * 0.45 : 1);
        const coat = works && e === cell.cathode ? wear * 7 : 0;
        return (
          <g key={x}>
            <Beaker x={x} y={322} w={156} h={134} level={92} fill={metal.water} marks={false}>
              {coat > 0.3 && <rect x={x - 19 - coat} y="226" width={38 + coat * 2} height="76" rx="5" fill={metal.face} stroke={metal.edge} strokeDasharray="5 2" />}
              {flows && [0, 1, 2].map((n) => { const way = (now * 0.2 + n * 0.37) % 1; const out = isAnode ? way : 1 - way; const side = x < 280 ? -1 : 1; return <g key={n} opacity={Math.sin(way * Math.PI)}><Ion x={x + side * (26 + out * 36)} y={244 + n * 26} text={chem(`${e}^${metal.n > 1 ? metal.n : ""}+`)} color={metal.face} /></g>; })}
            </Beaker>
            <path d={`M${x - 19} 128H${x + 19}V232H${x + wide / 2}V300H${x - wide / 2}V232H${x - 19}Z`} fill={metal.face} stroke={metal.edge} strokeWidth="2.500" strokeLinejoin="round" /><path d={`M${x - 11} 136V224`} stroke="#fff" strokeWidth="4" opacity=".55" strokeLinecap="round" />
            <circle cx={x} cy="136" r="5" fill="#334155" /><T x={x} y="186" size="l">{e}</T>
            {works && <T x={x + (x < 280 ? -30 : 30)} y="176" anchor={x < 280 ? "end" : "start"} halo>{w(isAnode ? "anodeCell" : "cathodeCell")}</T>}
          </g>
        );
      })}
      {s.bridge && <><path d="M204 268V196Q204 166 234 166H326Q356 166 356 196V268" fill="none" stroke="#7b93ad" strokeWidth="25" strokeLinejoin="round" /><path d="M204 267V196Q204 166 234 166H326Q356 166 356 196V267" fill="none" stroke="#f6efdc" strokeWidth="19" />{[0, 1, 2].map((n) => { const way = ((flows ? now * 0.14 : 0) + n / 3) % 1; const a = 222 + way * 116; return <g key={n}><Ion x={toRight ? a : 560 - a} y={166} text="K⁺" color="#ddd6fe" /></g>; })}<T x="280" y="144" size="s" halo>{w("bridge")}</T></>}
    </>
  );
}

export default function Electrolysis() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const number = useNumber(tool);
  const id = useIds();
  const clock = serverNow();
  const t = timeOf(s, clock);
  const going = s.clock.since !== null && t < endOf(s);
  useRedraw(going);
  const now = (clock / 1000) % 10000;
  const cell = cellOf(s.left, s.right);
  const water = s.mode === "water";
  const full = water && t >= endOf(s);
  const head = water ? (full ? "waterFull" : "waterHead") : !cell.volts ? "sameMetal" : s.bridge ? "cellHead" : "noBridge";
  const text = water ? (full ? "waterTest" : "waterText") : !cell.volts ? "sameText" : s.bridge ? "cellText" : "noBridgeText";
  return (
    <Lab tool={tool} drag={{ x: "current" }} note={w("note")}>
      <Say head={w(head)} tone={full || head === "cellHead" ? "good" : head === "noBridge" ? "bad" : undefined}>{w(text, { a: cell.anode, c: cell.cathode })}</Say>
      <Pic width={560} height={344} className="lab-ch-one" label={w("scene", { name: w(s.mode) })}>
        <Bench width={560} height={344} top={304} />
        {water ? <Water s={s} t={t} now={now} going={going} number={number} w={w} /> : <Cell s={s} t={t} now={now} going={going} fixed={(value) => value.toFixed(2).replace("-", "−").replace(".", tool.lang === "tr" ? "," : ".")} cell={cell} w={w} id={id} />}
      </Pic>
      <Facts items={water ? [{ label: w("cathode"), value: chem("4H^+ + 4e^- → 2H2"), color: "#2563eb" }, { label: w("anode"), value: chem("2H2O → O2 + 4H^+ + 4e^-"), color: "#dc2626" }, { label: w("whole"), value: chem("2H2O → 2H2 + O2") }]
        : cell.volts > 0 ? [{ label: w("giving"), value: chem(cell.giving), color: "#2563eb" }, { label: w("taking"), value: chem(cell.taking), color: "#dc2626" }, { label: w("whole"), value: chem(cell.whole) }] : []} />
    </Lab>
  );
}
