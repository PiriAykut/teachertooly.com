/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./fields.css";
import { useRef, useState } from "react";
import { PiBroomBold, PiCheckBold, PiCheckCircleFill, PiTrashBold, PiXBold } from "react-icons/pi";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { examples, feeds, formula, gates, isSource, MOST, NAMES, solved, sound, tableOf, tasks, valueOf } from "./logicgates.logic";
import { clamp } from "./science.logic";
import { Lab, T } from "./scienceParts";

const words = {
  example: ["Hazır Devre", "Ready Circuit"], own: ["Kendi Devrem", "My Own Circuit"], and: ["VE", "AND"], or: ["VEYA", "OR"], not: ["DEĞİL", "NOT"], nand: ["VE DEĞİL", "NAND"], nor: ["VEYA DEĞİL", "NOR"], xor: ["ÖZEL VEYA", "XOR"], adder: ["Yarım Toplayıcı", "Half Adder"], alarm: ["Alarm", "Alarm"], majority: ["Çoğunluk Oyu", "Majority Vote"],
  xorBuilt: ["ÖZEL VEYA (Temel Kapılarla)", "XOR (From Basic Gates)"], nandBuilt: ["VE + DEĞİL", "AND + NOT"],
  task: ["Görev", "Task"], noTask: ["Görev Yok", "No Task"], t_notnand: ["Yalnız VE DEĞİL İle DEĞİL", "NOT From NAND Only"], t_nor: ["VEYA DEĞİL Yap", "Build NOR"], t_xor: ["ÖZEL VEYA Yap", "Build XOR"], t_equal: ["Eşitse Yansın", "Light If Equal"], t_andnand: ["Yalnız VE DEĞİL İle VE", "AND From NAND Only"], t_ornand: ["Yalnız VE DEĞİL İle VEYA", "OR From NAND Only"], t_vote: ["Üç Kişiden İkisi", "Two Out Of Three"],
  input: ["{name} Girişi", "Input {name}"], add: ["Kapı Ekle", "Add A Gate"], count: ["Giriş Sayısı", "Number Of Inputs"], lamps: ["Lamba Sayısı", "Number Of Lamps"], erase: ["Seçili Kapıyı Sil", "Delete The Chosen Gate"], clear: ["Devreyi Boşalt", "Empty The Circuit"], clearAsk: ["Bütün kapılar ve kablolar silinsin mi?", "Delete all gates and wires?"],
  from: ["Kablo: Nereden", "Wire: From"], to: ["Kablo: Nereye", "Wire: To"], gateN: ["{n}. Kapı ({type})", "Gate {n} ({type})"], endN: ["{gate}, {n}. Uç", "{gate}, End {n}"], lampN: ["{n}. Lamba", "Lamp {n}"],
  table: ["Doğruluk Tablosu", "Truth Table"], want: ["Hedef", "Target"], done: ["Görev Tamam!", "Task Done!"], sum: ["Toplam", "Sum"], carry: ["Elde", "Carry"],
  tip: ["Girişlere dokunup 0 ile 1 arasında değiştirin.", "Tap the inputs to switch them between 0 and 1."], wiring: ["Şimdi kablonun gideceği uca dokunun.", "Now tap the end the wire goes to."], taskTip: ["Tablodaki Hedef sütununu veren devreyi kurun.", "Build the circuit that gives the Target column of the table."],
  hint: ["Bir kapının çıkışından başka bir uca sürükleyerek kablo çekin. Kapıları da sürükleyebilirsiniz. Dolu bir uçtan çekince kablo çıkar.", "Drag from the output of a gate to another end to wire them. Gates can be dragged too. Pull at a wired end to unplug it."],
  scene: ["Girişler, mantık kapıları ve lambalar", "Inputs, logic gates and lamps"],
  note: ["1: elektrik var (doğru), 0: yok (yanlış). Bağlanmamış uç 0 sayılır. Formülde · VE, + VEYA, ′ DEĞİL, ⊕ ÖZEL VEYA demektir. Kapılar gecikmesiz kabul edilir; çıkışı kendine dönen devreler kurulmaz. Yarım toplayıcı iki biti toplar: 1. lamba toplam, 2. lamba eldedir.", "1: power (true), 0: none (false). An open end counts as 0. In the formula · is AND, + is OR, ′ is NOT and ⊕ is XOR. Gates are taken to work without delay, and circuits that feed back into themselves are not made. The half adder adds two bits: lamp 1 is the sum, lamp 2 the carry."],
};
const [WIDTH, HEIGHT] = [520, 372];
const open = (id) => ({ ...structuredCloned(examples[id]), on: [true, false, false], example: id, task: "noTask", from: null, pick: null });
const structuredCloned = (value) => JSON.parse(JSON.stringify(value));
const own = (s, more) => ({ ...s, example: "own", ...more });
// Ends a wire can go to: "3.1" the second end of gate 3, "L0" the first lamp.
const endsOf = (s) => [...s.gates.flatMap((gate) => gate.in.map((_, n) => `${gate.id}.${n}`)), ...s.lamps.map((_, n) => `L${n}`)];
function plug(s, end, source) {
  if (!endsOf(s).includes(end) || (source !== null && !isSource(s, source))) return s;
  if (end[0] === "L") return own(s, { from: null, lamps: s.lamps.map((one, n) => (n === Number(end[1]) ? source : one)) });
  const [id, n] = end.split(".").map(Number);
  if (source !== null && feeds(s, id, source)) return s;
  return own(s, { from: null, gates: s.gates.map((gate) => (gate.id === id ? { ...gate, in: gate.in.map((one, m) => (m === n ? source : one)) } : gate)) });
}
// Without what is no longer there.
const trim = (s) => { const keep = (one) => (one !== null && isSource(s, one) ? one : null); return { ...s, from: keep(s.from), gates: s.gates.map((gate) => ({ ...gate, in: gate.in.map(keep) })), lamps: s.lamps.map(keep) }; };
const nameOf = (s, w, source) => (typeof source === "string" ? source : w("gateN", { n: source, type: w(s.gates.find((one) => one.id === source).type) }));
export const def = {
  id: "logicgates",
  words,
  initial: () => open("xor"),
  quiet: ["from", "pick", "input"],
  check: (s) => (sound(s) && (s.example === "own" || Object.hasOwn(examples, s.example)) && (s.task === "noTask" || Object.hasOwn(tasks, s.task)) && (s.from === null || isSource(s, s.from)) && (s.pick === null || s.gates.some((one) => one.id === s.pick)) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "example": return value === "own" && s.example !== "own" ? own(s) : Object.hasOwn(examples, value) ? open(value) : s;
      case "task": {
        if (value === "noTask") return s.task === value ? s : { ...s, task: value };
        return Object.hasOwn(tasks, value) && value !== s.task ? own(s, { task: value, count: tasks[value].count, lamps: [null], gates: [], from: null, pick: null, on: [false, false, false] }) : s;
      }
      case "A": case "B": case "C": { const n = NAMES.indexOf(action); return n < s.count && typeof value === "boolean" && s.on[n] !== value ? { ...s, on: s.on.map((one, m) => (m === n ? value : one)) } : s; }
      case "input": return Array.isArray(value) && value.length === s.count && value.every((one) => typeof one === "boolean") ? { ...s, on: [0, 1, 2].map((n) => value[n] ?? s.on[n]) } : s;
      case "add": {
        if (!Object.hasOwn(gates, value) || s.gates.length >= MOST || (s.task !== "noTask" && !tasks[s.task].use.includes(value))) return s;
        const id = Math.max(0, ...s.gates.map((one) => one.id)) + 1;
        // The first place where none stands yet.
        const places = Array.from({ length: 12 }, (_, n) => [180 + (n % 3) * 92, 62 + Math.floor(n / 3) * 82]);
        const [x, y] = places.find(([a, b]) => !s.gates.some((one) => Math.abs(one.x - a) < 70 && Math.abs(one.y - b) < 50)) ?? [260, 186];
        return own(s, { gates: [...s.gates, { id, type: value, x, y, in: Array(gates[value].ends).fill(null) }], pick: id });
      }
      case "move": return s.gates.some((one) => one.id === value?.id) && Number.isFinite(value.x) && Number.isFinite(value.y) ? { ...s, gates: s.gates.map((one) => (one.id === value.id ? { ...one, x: Math.round(clamp(value.x, 130, WIDTH - 110)), y: Math.round(clamp(value.y, 30, HEIGHT - 30)) } : one)) } : s;
      case "count": return [1, 2, 3].includes(value) && value !== s.count && s.task === "noTask" ? trim(own(s, { count: value })) : s;
      case "lamps": return [1, 2].includes(value) && value !== s.lamps.length && s.task === "noTask" ? own(s, { lamps: value === 2 ? [...s.lamps, null] : s.lamps.slice(0, 1) }) : s;
      case "pick": return value === null || s.gates.some((one) => one.id === value) ? { ...s, pick: value } : s;
      case "erase": return s.pick === null ? s : trim(own(s, { gates: s.gates.filter((one) => one.id !== s.pick), pick: null }));
      case "clear": return own(s, { gates: [], lamps: s.lamps.map(() => null), from: null, pick: null });
      case "from": return value === null || isSource(s, value) ? { ...s, from: value } : s;
      case "to": return s.from === null ? s : plug(s, value, s.from);
      case "plug": return typeof value?.end === "string" ? plug(s, value.end, value.source ?? null) : s;
      default: return s;
    }
  },
  controls(s, w) {
    const usable = s.task === "noTask" ? Object.keys(gates) : tasks[s.task].use;
    const ends = s.from === null ? [] : endsOf(s).filter((end) => end[0] === "L" || !feeds(s, Number(end.split(".")[0]), s.from));
    return [
      ...NAMES.slice(0, s.count).map((name, n) => ({ id: name, type: "toggle", label: w("input", { name }), value: s.on[n] })),
      { id: "example", type: "choice", label: w("example"), value: s.example, options: [...Object.keys(examples), "own"].map((id) => ({ id, label: w({ xor: "xorBuilt", nand: "nandBuilt" }[id] ?? id) })) },
      { id: "task", type: "choice", label: w("task"), value: s.task, options: ["noTask", ...Object.keys(tasks)].map((id) => ({ id, label: w(id === "noTask" ? id : `t_${id}`) })) },
      s.gates.length < MOST && { id: "add", type: "choice", label: w("add"), value: "", options: usable.map((id) => ({ id, label: w(id) })) },
      { id: "from", type: "choice", label: w("from"), value: s.from ?? "", options: [...NAMES.slice(0, s.count), ...s.gates.map((one) => one.id)].map((id) => ({ id, label: nameOf(s, w, id) })) },
      ends.length > 0 && { id: "to", type: "choice", label: w("to"), value: "", options: ends.map((end) => ({ id: end, label: end[0] === "L" ? w("lampN", { n: Number(end[1]) + 1 }) : w("endN", { gate: nameOf(s, w, Number(end.split(".")[0])), n: Number(end.split(".")[1]) + 1 }) })) },
      { id: "erase", type: "button", label: w("erase"), icon: PiTrashBold, disabled: s.pick === null },
      { id: "clear", type: "button", label: w("clear"), icon: PiBroomBold, disabled: !s.gates.length, confirm: w("clearAsk") },
      s.task === "noTask" && { id: "count", type: "step", label: w("count"), value: s.count, min: 1, max: 3, step: 1 },
      s.task === "noTask" && { id: "lamps", type: "step", label: w("lamps"), value: s.lamps.length, min: 1, max: 2, step: 1 },
    ].filter(Boolean);
  },
};

const inks = { and: ["#dbeafe", "#1d4ed8"], or: ["#ede9fe", "#6d28d9"], not: ["#ffedd5", "#c2410c"], nand: ["#cffafe", "#0e7490"], nor: ["#fce7f3", "#be185d"], xor: ["#dcfce7", "#15803d"] };
const shapes = { and: "M-30 -24H2A24 24 0 0 1 2 24H-30Z", or: "M-32 -24H-8Q20 -22 30 0Q20 22 -8 24H-32Q-20 0 -32 -24Z", not: "M-26 -22L20 0L-26 22Z" };
export function GateShape({ type, label, pick }) {
  const [fill, line] = inks[type];
  const base = { nand: "and", nor: "or", xor: "or" }[type] ?? type;
  const round = ["not", "nand", "nor"].includes(type);
  const end = { and: 26, or: 30, not: 20 }[base];
  return (
    <g>
      <path d={shapes[base]} fill={fill} stroke={pick ? "#0f172a" : line} strokeWidth={pick ? 4 : 2.8} strokeLinejoin="round" />
      {type === "xor" && <path d="M-39 -24Q-27 0 -39 24" fill="none" stroke={line} strokeWidth="2.8" />}
      {round && <circle cx={end + 5} r="5" fill="#fff" stroke={line} strokeWidth="2.6" />}
      {label && <text x={base === "not" ? -12 : -5} y="4.5" textAnchor="middle" style={{ fontSize: label.length > 5 ? 8.5 : base === "not" ? 9.5 : 13, fontWeight: 800, fill: line }}>{label}</text>}
    </g>
  );
}
const rowY = (count, n) => ({ 1: [186], 2: [110, 262], 3: [72, 186, 300] })[count][n];
const outOf = (s, source) => { if (typeof source === "string") return [84, rowY(s.count, NAMES.indexOf(source))]; const gate = s.gates.find((one) => one.id === source); return [gate.x + 44, gate.y]; };
const inOf = (s, end) => { if (end[0] === "L") return [WIDTH - 70, rowY(s.lamps.length, Number(end[1]))]; const [id, n] = end.split(".").map(Number); const gate = s.gates.find((one) => one.id === id); return [gate.x - 44, gate.y + (gate.in.length === 1 ? 0 : n ? 13 : -13)]; };
const sourceOf = (s, end) => (end[0] === "L" ? s.lamps[Number(end[1])] : s.gates.find((one) => one.id === Number(end.split(".")[0])).in[Number(end.split(".")[1])]);
const wire = ([x1, y1], [x2, y2]) => { const bend = Math.max(22, Math.abs(x2 - x1) * 0.45); return `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`; };

export default function Logicgates() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const hold = useRef(null);
  const [loose, setLoose] = useState(null); // a wire being pulled: { source, x, y }
  const values = new Map();
  const live = (source) => valueOf(s, source, s.on, values);
  const near = (list, place, at, reach) => list.map((one) => [one, Math.hypot(place(one)[0] - at.x, place(one)[1] - at.y)]).filter(([, far]) => far < reach).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null;
  const sources = [...NAMES.slice(0, s.count), ...s.gates.map((one) => one.id)];
  const ends = endsOf(s);
  const point = (kind, at) => {
    if (kind === "down") {
      const end = near(ends, (one) => inOf(s, one), at, 17);
      if (end !== null) {
        if (s.from !== null) { act("to", end); return false; }
        const source = sourceOf(s, end);
        if (source === null) return false;
        hold.current = { source, end, x: at.x, y: at.y };
        return true;
      }
      const source = near(sources, (one) => outOf(s, one), at, 19);
      if (source !== null) { hold.current = { source, x: at.x, y: at.y }; return true; }
      const input = NAMES.slice(0, s.count).findIndex((_, n) => Math.abs(at.y - rowY(s.count, n)) < 30 && at.x < 74);
      if (input >= 0) { act(NAMES[input], !s.on[input]); return false; }
      const gate = near(s.gates.map((one) => one.id), (one) => { const g = s.gates.find((two) => two.id === one); return [g.x, g.y]; }, at, 36);
      if (gate !== null) { const g = s.gates.find((one) => one.id === gate); act("pick", gate); hold.current = { gate, dx: at.x - g.x, dy: at.y - g.y }; return true; }
      if (s.from !== null) act("from", null);
      if (s.pick !== null) act("pick", null);
      return false;
    }
    const h = hold.current;
    if (!h) return true;
    if (h.gate) { if (kind === "move") act("move", { id: h.gate, x: at.x - h.dx, y: at.y - h.dy }); return true; }
    if (kind === "move") {
      if (!h.moved && Math.hypot(at.x - h.x, at.y - h.y) < 9) return true;
      if (!h.moved && h.end) act("plug", { end: h.end, source: null });
      h.moved = true;
      setLoose({ source: h.source, x: at.x, y: at.y });
      return true;
    }
    setLoose(null);
    if (h.moved) { const end = near(ends, (one) => inOf(s, one), at, 30); if (end !== null) act("plug", { end, source: h.source }); } else if (!h.end) act("from", s.from === h.source ? null : h.source);
    hold.current = null;
    return true;
  };
  const table = tableOf(s);
  const task = s.task === "noTask" ? null : tasks[s.task];
  const done = task && solved(s);
  const names = s.lamps.length === 1 ? ["Y"] : ["Y₁", "Y₂"];
  const usable = task ? task.use : Object.keys(gates);
  const row = s.on.slice(0, s.count).reduce((sum, one) => sum * 2 + (one ? 1 : 0), 0);
  const paint = (on) => (on ? "#f59e0b" : "#94a3b8");
  const shift = { transition: "all .2s" };
  return (
    <Lab tool={tool} without={["A", "B", "C", "add"]} more={["from", "to", "count", "lamps"]} note={`${w("hint")} ${w("note")}`}
      top={<div className="lab-sc-palette" role="group" aria-label={w("add")}>{usable.map((id) => <button key={id} type="button" disabled={s.gates.length >= MOST} onClick={() => act("add", id)}><svg viewBox="-46 -30 92 60" aria-hidden="true"><GateShape type={id} /></svg>{w(id)}</button>)}</div>}>
      <p className="lab-sc-say" role="status" data-tone={done ? "good" : undefined}>{done ? <b><PiCheckCircleFill aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px" }} />{` ${w("done")}`}</b> : <span>{s.from !== null ? <b>{w("wiring")}</b> : w(task ? "taskTip" : "tip")}</span>}</p>
      <div className="lab-sc-split" style={{ "--side": "13.5rem" }}>
        <Canvas width={WIDTH} height={HEIGHT} label={w("scene")} onPoint={tool.watching ? undefined : point} style={{ cursor: "pointer" }}>
          <defs><pattern id="lab-fi-dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="1.2" fill="#cbd5e1" /></pattern></defs>
          <rect width={WIDTH} height={HEIGHT} fill="#f8fafc" /><rect width={WIDTH} height={HEIGHT} fill="url(#lab-fi-dots)" />
          {ends.map((end) => { const source = sourceOf(s, end); if (source === null) return null; const on = live(source); const d = wire(outOf(s, source), inOf(s, end)); return <g key={end}><path d={d} fill="none" stroke={on ? "#fde68a" : "#e2e8f0"} strokeWidth="9" /><path d={d} fill="none" stroke={paint(on)} strokeWidth="4.5" style={shift} />{on && <path className="lab-fi-flow" d={d} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="3 22" strokeLinecap="round" />}</g>; })}
          {loose && <path d={wire(outOf(s, loose.source), [loose.x, loose.y])} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="5" strokeDasharray="9 7" />}
          {NAMES.slice(0, s.count).map((name, n) => { const y = rowY(s.count, n); const on = s.on[n]; return (
            <g key={name} transform={`translate(0 ${y})`}>
              <path d="M66 0H84" stroke={paint(on)} strokeWidth="5" /><rect x="12" y="-27" width="54" height="54" rx="14" fill={on ? "#f59e0b" : "#e2e8f0"} stroke={on ? "#b45309" : "#94a3b8"} strokeWidth="2.5" style={shift} />
              <T x="39" y="9" size="l" color={on ? "#fff" : "#475569"} style={{ fontWeight: 800, fontSize: 26 }}>{on ? 1 : 0}</T><T x="39" y="-35" style={{ fontWeight: 700 }}>{name}</T>
            </g>); })}
          {s.gates.map((gate) => <g key={gate.id} transform={`translate(${gate.x} ${gate.y})`}>{gate.in.map((_, n) => <path key={n} d={`M-44 ${gate.in.length === 1 ? 0 : n ? 13 : -13}H-26`} stroke="#64748b" strokeWidth="3" />)}<path d="M26 0H44" stroke="#64748b" strokeWidth="3" /><GateShape type={gate.type} label={w(gate.type)} pick={s.pick === gate.id} /></g>)}
          {s.lamps.map((source, n) => { const y = rowY(s.lamps.length, n); const on = live(source); return (
            <g key={n} transform={`translate(${WIDTH - 36} ${y})`}>
              <path d="M-34 0H-20" stroke={paint(on)} strokeWidth="5" />{on && <><circle r="33" fill="#fde047" opacity=".35" /><circle r="27" fill="#fde047" opacity=".5" /></>}
              <circle r="21" fill={on ? "#fde047" : "#e2e8f0"} stroke={on ? "#b45309" : "#94a3b8"} strokeWidth="3" style={shift} /><T y="8" style={{ fontWeight: 800, fontSize: 22 }} color={on ? "#713f12" : "#475569"}>{on ? 1 : 0}</T><T y="-38" style={{ fontWeight: 700 }}>{names[n]}</T>
            </g>); })}
          {sources.map((source) => { const [x, y] = outOf(s, source); const chosen = s.from === source; return <circle key={source} cx={x} cy={y} r={chosen ? 10 : 7} fill={chosen ? "rgb(var(--brand-600))" : paint(live(source))} stroke="#fff" strokeWidth="2.5" />; })}
          {ends.map((end) => { const [x, y] = inOf(s, end); const source = sourceOf(s, end); return <circle key={end} cx={x} cy={y} r={s.from !== null || loose ? 9 : 6.5} fill={source === null ? "#fff" : paint(live(source))} stroke={s.from !== null || loose ? "rgb(var(--brand-600))" : "#64748b"} strokeWidth="2.8" />; })}
        </Canvas>
        <div className="lab-fi-truth" dir="ltr">
          <table aria-label={w("table")}>
            <thead><tr>{NAMES.slice(0, s.count).map((name) => <th key={name}>{name}</th>)}{names.map((name) => <th key={name} data-out>{name}</th>)}{task && <th>{w("want")}</th>}</tr></thead>
            <tbody>{table.map(({ on, out }, n) => <tr key={n} data-now={n === row || undefined} onClick={tool.watching ? undefined : () => act("input", on)}>{on.map((one, m) => <td key={m}>{one ? 1 : 0}</td>)}{out.map((one, m) => <td key={m} data-out={one ? "1" : "0"}>{one ? 1 : 0}</td>)}{task && <td data-good={out[0] === (task.want[n] === "1") ? "1" : "0"}>{task.want[n]}{out[0] === (task.want[n] === "1") ? <PiCheckBold aria-hidden="true" /> : <PiXBold aria-hidden="true" />}</td>}</tr>)}</tbody>
          </table>
          {s.lamps.map((source, n) => <p key={n}>{`${names[n]} = ${formula(s, source)}`}</p>)}
        </div>
      </div>
    </Lab>
  );
}
