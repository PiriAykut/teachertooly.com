/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newscience.css";
import { lazy, useEffect, useMemo, useReducer } from "react";
import { PiArrowCounterClockwiseBold, PiLightbulbBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import Scene from "../kit/Scene";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { chem } from "./chem.logic";
import { Say } from "./chemParts";
import { amounts, cellOf, CURRENT, grams, halves, ionOf, LAST, RATE } from "./galvanic.logic";
import { elapsed, flag, goodClock, oneOf, settings, started, stopped, within } from "./science.logic";
import { Facts, Lab, T, useNarrow, useNumber } from "./scienceParts";

const Flat = lazy(() => import("./galvanicFlat"));
const words = {
  left: ["Sol Elektrot", "Left Electrode"], right: ["Sağ Elektrot", "Right Electrode"], leftMol: ["Sol Derişim (mol/L)", "Left Concentration (mol/L)"], rightMol: ["Sağ Derişim (mol/L)", "Right Concentration (mol/L)"], lamp: ["Lambayı Bağla", "Join The Lamp"], bridge: ["Tuz Köprüsü", "Salt Bridge"], renew: ["Elektrotları Yenile", "New Electrodes"],
  anode: ["Anot (−): {e}", "Anode (−): {e}"], cathode: ["Katot (+): {e}", "Cathode (+): {e}"], bridgeName: ["Tuz Köprüsü (KNO₃)", "Salt Bridge (KNO₃)"], meter: ["Voltmetre", "Voltmeter"], electrons: ["Elektronlar: Anottan Katoda", "Electrons: Anode To Cathode"], off: ["Anahtar Açık", "Switch Open"],
  works: ["Pil Çalışıyor", "The Cell Works"], worksText: ["{a} elektron vererek çözünür (yükseltgenir), {c} iyonları elektron alır (indirgenir).", "{a} gives electrons and dissolves (oxidation); {c} ions take electrons (reduction)."],
  ready: ["Pil Hazır", "The Cell Is Ready"], readyText: ["Voltmetre gerilimi ölçer. Lambayı bağlayınca elektronlar akar.", "The voltmeter shows the voltage. Join the lamp and electrons flow."],
  noBridge: ["Devre Tamamlanmadı", "The Circuit Is Broken"], noBridgeText: ["Tuz köprüsü olmadan çözeltilerde yük birikir; iyonlar geçemez, akım olmaz.", "Without the salt bridge charge builds up in the solutions; ions cannot cross and no current flows."],
  equal: ["Gerilim Yok", "No Voltage"], equalText: ["İki yarı hücre aynı: elektronları iten bir fark yok.", "Both half-cells are the same: nothing pushes the electrons."], thin: ["Derişim Pili", "Concentration Cell"], thinText: ["Aynı metal, farklı derişim: seyreltik taraf anottur, derişimler eşitlenene kadar çalışır.", "The same metal at two concentrations: the dilute side is the anode, until both are equal."],
  giving: ["Anot: Yükseltgenme", "Anode: Oxidation"], taking: ["Katot: İndirgenme", "Cathode: Reduction"], whole: ["Pil Tepkimesi", "Cell Reaction"], volts: ["Pil Gerilimi", "Cell Voltage"], standard: ["Standart Gerilim E°", "Standard Voltage E°"], lost: ["Anot Kütlesi", "Mass Of The Anode"], gained: ["Katot Kütlesi", "Mass Of The Cathode"], minutes: ["{n} dakika", "{n} minutes"], time: ["Geçen Süre", "Time"],
  ladder: ["Standart indirgenme gerilimleri (V)", "Standard reduction potentials (V)"], ladderHint: ["Yukarıdaki elektron verir (anot), aşağıdaki alır (katot).", "The upper one gives electrons (anode), the lower one takes them (cathode)."],
  scene: ["Tuz köprüsüyle bağlı iki yarı hücre, lamba ve voltmetre", "Two half-cells joined by a salt bridge, a lamp and a voltmeter"],
  hint: ["İki metali değiştirin; derişimler ayarların içindedir. Merdivende birbirinden uzak iki metal daha büyük gerilim verir.", "Change the two metals; the concentrations are in the settings. Metals far apart on the ladder give a larger voltage."],
  note: ["E°pil = E°katot − E°anot (25 °C, 1 mol/L). Başka derişimlerde Nernst: E = E° − (0,0592 / n)·log Q; burada her yarı hücre için ayrı hesaplanır. Kütleler Faraday yasasıyla, lambadan 0,5 A geçtiği kabul edilerek bulunur; süre 60 kat hızlıdır. Elektrotların incelip kalınlaşması abartılmıştır; derişimin bu sırada değişmesi ve iç direnç yok sayılır. H: standart hidrojen elektrot (platin üzerinde 1 atm H₂). Gerçek Mg ve Al elektrotlar su ve oksit tabakası yüzünden daha düşük gerilim verir. Gümüş ve kurşun tuzları zararlıdır; bu bir benzetimdir.", "E°cell = E°cathode − E°anode (25 °C, 1 mol/L). At other concentrations Nernst: E = E° − (0.0592 / n)·log Q, worked out for each half-cell. Masses follow Faraday's law with 0.5 A through the lamp; time runs 60 times as fast. The wearing and growing of the electrodes is exaggerated; changes of concentration meanwhile and the internal resistance are ignored. H: standard hydrogen electrode (1 atm of H₂ on platinum). Real Mg and Al electrodes give less because of water and their oxide layer. Silver and lead salts are harmful; this is a simulation."],
};
const ids = Object.keys(halves);
const fields = settings({ left: oneOf(...ids), right: oneOf(...ids), leftMol: oneOf(...amounts), rightMol: oneOf(...amounts), lamp: flag, bridge: flag });
const flowing = (s) => s.lamp && s.bridge && cellOf(s).volts > 0;
const timeOf = (s, now) => Math.min(LAST, elapsed(s.clock, now, RATE));
export const def = {
  id: "galvanic",
  words,
  initial: () => ({ left: "Zn", right: "Cu", leftMol: 1, rightMol: 1, lamp: true, bridge: true, clock: started(stopped(600), serverNow()) }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && within(s.clock.at, 0, LAST) && (s.clock.since === null || flowing(s)) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    // The clock runs while a current does.
    const run = (next, t) => ({ ...next, clock: flowing(next) ? started(stopped(t), now) : stopped(t) });
    if (action === "renew") return run(s, 0);
    const next = fields.put(s, action, value);
    return next === s ? s : run(next, ["left", "right"].includes(action) ? 0 : timeOf(s, now));
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["left", "right"], { left: (id) => id, right: (id) => id }),
    { ...fields.controls(s, w, ["lamp"])[0], icon: PiLightbulbBold }, ...fields.controls(s, w, ["bridge"]),
    { id: "renew", type: "button", label: w("renew"), icon: PiArrowCounterClockwiseBold },
    ...fields.controls(s, w, ["leftMol", "rightMol"], Object.fromEntries(["leftMol", "rightMol"].map((id) => [id, (v) => (w.lang === "tr" ? String(v).replace(".", ",") : String(v))]))),
  ],
};

const make = async (stage, THREE) => (await import("./galvanic3d")).default(stage, THREE);
make.warm = () => import("./galvanic3d");
const home = { at: [0, 2.08, 0], far: 12, turn: 0.2, tilt: 0.17, wide: 1.3 };

// The metals one under the other by their potential; the two chosen ones with what is between them.
function Ladder({ s, cell, w, fixed }) {
  const Y = (n) => 20 + n * 25.5;
  const [a, b] = [ids.indexOf(s.left), ids.indexOf(s.right)];
  return (
    <Canvas width={250} height={246} label={w("ladder")} className="lab-ns-own">
      {ids.map((id, n) => {
        const role = cell.volts ? (id === cell.anode ? "anode" : id === cell.cathode ? "cathode" : null) : n === a ? "anode" : null;
        return (
          <g key={id}>
            <rect x="8" y={Y(n) - 11} width="196" height="22" rx="7" fill={role === "anode" ? "#dbeafe" : role === "cathode" ? "#fee2e2" : "#f1f5f9"} />
            <circle cx="23" cy={Y(n)} r="7" fill={halves[id].face} stroke="#64748b" strokeWidth="1.2" />
            <T x="40" y={Y(n) + 5} anchor="start">{chem(`${ionOf(id)}/${halves[id].gas ? "H2" : id}`)}</T>
            <T x="194" y={Y(n) + 5} anchor="end" color={role ? "#0f172a" : "#64748b"}>{fixed(halves[id].e0)}</T>
          </g>
        );
      })}
      {a !== b && <><path d={`M210 ${Y(Math.min(a, b))}h10V${Y(Math.max(a, b))}h-10`} fill="none" stroke="#b45309" strokeWidth="3" strokeLinejoin="round" /><T x="226" y={(Y(a) + Y(b)) / 2} color="#b45309" transform={`rotate(90 226 ${(Y(a) + Y(b)) / 2})`} dy="-3">{`${fixed(Math.abs(halves[s.left].e0 - halves[s.right].e0))} V`}</T></>}
    </Canvas>
  );
}

export default function Galvanic() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const number = useNumber(tool);
  const [box, narrow] = useNarrow();
  const fixed = (value) => value.toFixed(2).replace("-", "−").replace(".", w.lang === "tr" ? "," : ".");
  const cell = cellOf(s);
  const now = serverNow();
  const t = timeOf(s, now);
  const flows = flowing(s);
  // The masses are written once in a while, the picture moves by itself.
  const [, draw] = useReducer((n) => n + 1, 0);
  const running = flows && t < LAST;
  useEffect(() => { if (!running) return undefined; const timer = setInterval(draw, 250); return () => clearInterval(timer); }, [running]);
  const shown = s.bridge ? cell.volts : 0;
  const voltText = `${fixed(shown)} V`, voltName = w("meter");
  const data = useMemo(() => {
    const at = cellOf(s);
    return {
      flows, lamp: s.lamp, bridge: s.bridge, toRight: at.from !== "right", lit: flows ? Math.min(1, 0.15 + at.volts / 2.4) : 0, voltText, voltName, worn: () => timeOf(s, serverNow()) / LAST,
      sides: [[s.left, s.leftMol, "left"], [s.right, s.rightMol, "right"]].map(([e, mol, side]) => ({ name: e, face: halves[e].face, water: halves[e].water, gas: Boolean(halves[e].gas), thin: -Math.log10(mol) * 0.27, ion: e === "Cu" ? "#1d6fd1" : e === "Ni" ? "#2f9e4f" : e === "Fe" ? "#6fa877" : e === "H" ? "#ef6a6a" : halves[e].face, role: !at.volts ? null : at.from === side ? "anode" : "cathode" })),
    };
  }, [s, flows, voltText, voltName]);
  const roleOf = (side) => w(!cell.volts ? "anode" : cell.from === side ? "anode" : "cathode", { e: s[side] === "H" ? "Pt | H₂" : s[side] });
  const names = [
    { id: "left", text: cell.volts ? roleOf("left") : s.left, at: [-1.9, 1.75, 0.28] }, { id: "right", text: cell.volts ? roleOf("right") : s.right, at: [1.9, 1.75, 0.28] },
    { id: "leftIon", text: `${chem(ionOf(s.left))} ${number(s.leftMol, 3)} M`, at: [-2.3, 0.45, 0.6] }, { id: "rightIon", text: `${chem(ionOf(s.right))} ${number(s.rightMol, 3)} M`, at: [2.3, 0.45, 0.6] },
    s.bridge && { id: "bridge", text: w("bridgeName"), at: [0.55, 2.2, 0.35] }, { id: "way", text: w(flows ? "electrons" : s.lamp ? "lamp" : "off"), at: [-0.75, 3.02, 0] },
  ].filter((one) => one && !(one.id === "way" && s.lamp && !flows) && !(narrow && ["way", "bridge"].includes(one.id)));
  const head = !cell.volts ? "equal" : !s.bridge ? "noBridge" : cell.same ? "thin" : flows ? "works" : "ready";
  const weigh = (e, sign) => (halves[e].gas ? "—" : `${sign} ${number(grams(e, t), 2)} g`);
  return (
    <Lab tool={tool} more={["leftMol", "rightMol"]} hint={w("hint")} note={w("note")}>
      <Say head={w(head)} tone={head === "works" || head === "thin" ? "good" : head === "noBridge" ? "bad" : undefined}>{w(`${head}Text`, { a: cell.anode === "H" ? "H₂" : cell.anode, c: cell.volts ? chem(ionOf(cell.cathode)) : "" })}</Say>
      <div className="lab-ns-two" style={{ "--side": "15.5rem" }}>
        <div ref={box} className="lab-ns-3d"><Scene make={make} data={data} home={home} names={names} tall={0.86} label={w("scene")} flat={<Flat data={data} label={w("scene")} />} /></div>
        <div className="lab-ns-side">
          <Ladder s={s} cell={cell} w={w} fixed={fixed} />
          <p className="lab-sc-note">{w("ladderHint")}</p>
          <Facts items={[{ label: w("volts"), value: voltText }, cell.volts > 0 && { label: w("standard"), value: `${fixed(cell.standard)} V` }]} />
        </div>
      </div>
      {cell.volts > 0 && <Facts items={[{ label: w("giving"), value: chem(cell.giving), color: "#2563eb" }, { label: w("taking"), value: chem(cell.taking), color: "#dc2626" }, { label: w("whole"), value: chem(cell.same && w.lang === "tr" ? cell.whole.replaceAll(".", ",") : cell.whole), key: "whole" }]} />}
      {cell.volts > 0 && s.bridge && <Facts items={[{ label: `${w("lost")} (${cell.anode})`, value: weigh(cell.anode, "−") }, { label: `${w("gained")} (${cell.cathode})`, value: weigh(cell.cathode, "+") }, { label: `${w("time")} (${number(CURRENT)} A)`, value: w("minutes", { n: number(t / 60, 0) }) }]} />}
    </Lab>
  );
}
