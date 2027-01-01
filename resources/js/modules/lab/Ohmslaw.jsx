/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./fields.css";
import { useRef } from "react";
import { PiCameraBold, PiTrashBold } from "react-icons/pi";
import { Canvas, stillness, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { measure, ringsOf, scaleFor } from "./ohmslaw.logic";
import { flag, oneOf, range, settings, within } from "./science.logic";
import { Facts, Lab, Spot, T, useNumber } from "./scienceParts";

const words = {
  way: ["Devre", "Circuit"], one: ["Tek Direnç", "One Resistor"], series: ["Seri", "Series"], parallel: ["Paralel", "Parallel"],
  volts: ["Gerilim (V)", "Voltage (V)"], r1: ["R₁ Direnci (Ω)", "Resistance R₁ (Ω)"], r2: ["R₂ Direnci (Ω)", "Resistance R₂ (Ω)"], closed: ["Anahtar Kapalı", "Switch Closed"], record: ["Ölçümü Kaydet", "Record The Reading"], clear: ["Ölçümleri Sil", "Clear The Readings"], clearAsk: ["Kaydedilen ölçümler silinsin mi?", "Clear the recorded readings?"],
  voltage: ["Gerilim", "Voltage"], current: ["Akım", "Current"], total: ["Eşdeğer Direnç", "Total Resistance"], resistance: ["Direnç", "Resistance"], ratio: ["V ÷ I", "V ÷ I"], power: ["Güç", "Power"], on1: ["R₁ Üzerinde", "Across R₁"], on2: ["R₂ Üzerinde", "Across R₂"], ammeter: ["Ampermetre", "Ammeter"], voltmeter: ["Voltmetre", "Voltmeter"],
  law: ["V = I · R", "V = I · R"], oneText: ["Gerilimi değiştirip ölçümleri kaydedin: noktalar bir doğru üzerindedir, doğrunun eğimi dirençtir.", "Change the voltage and record the readings: the points lie on a straight line, and its slope is the resistance."],
  seriesText: ["Seri bağlamada akım her yerde aynıdır, gerilim paylaşılır: R = R₁ + R₂.", "In series the current is the same everywhere and the voltage is shared: R = R₁ + R₂."], parallelText: ["Paralel bağlamada gerilim aynıdır, akım kollara ayrılır: 1/R = 1/R₁ + 1/R₂.", "In parallel the voltage is the same and the current splits: 1/R = 1/R₁ + 1/R₂."], openText: ["Anahtar açık: devre tamamlanmadığı için akım geçmez.", "The switch is open: no current flows because the circuit is not complete."],
  scene: ["Güç kaynağı, direnç, ampermetre ve voltmetreden oluşan devre; yanında gerilim akım grafiği", "A circuit of supply, resistor, ammeter and voltmeter with its voltage-current graph"], supply: ["Güç Kaynağı", "Supply"], switch: ["Anahtar", "Switch"],
  note: ["Ölçü aletleri ideal kabul edilir: ampermetrenin direnci sıfır, voltmetreninki sonsuzdur. Dirençlerin ısınıp değer değiştirmediği varsayılır. Noktalar, artı kutuptan eksi kutba doğru kabul edilen akım yönünde ilerler; elektronlar tersine hareket eder. Benzetimdir: prizle deney yapılmaz.", "The meters are ideal: no resistance in the ammeter, endless resistance in the voltmeter. The resistors are taken not to warm up and change. The dots move the way current is defined, from plus to minus; electrons move the other way. This is a simulation: never experiment with a wall socket."],
};
const fields = settings({ way: oneOf("one", "series", "parallel"), volts: range(0, 12, 0.5), r1: range(10, 100, 10), r2: range(10, 100, 10), closed: flag });
const MOST = 24;
export const def = {
  id: "ohmslaw",
  words,
  initial: () => ({ way: "one", volts: 6, r1: 20, r2: 40, closed: true, points: [{ v: 2, r: 20 }, { v: 4, r: 20 }, { v: 3, r: 50 }, { v: 6, r: 50 }, { v: 9, r: 50 }] }),
  check: (s) => (fields.check(s) && s.points.length <= MOST && s.points.every(({ v, r }) => within(v, 0, 12) && within(r, 5, 200)) ? s : null),
  reduce(s, action, value) {
    if (action === "record") {
      const point = { v: s.volts, r: measure(s).total };
      const known = s.points.some((one) => one.v === point.v && Math.abs(one.r - point.r) < 1e-6);
      return !s.closed || known ? s : { ...s, points: [...s.points, point].slice(-MOST) };
    }
    if (action === "clear") return s.points.length ? { ...s, points: [] } : s;
    return fields.put(s, action, value);
  },
  controls: (s, w) => [
    { id: "record", type: "button", label: w("record"), icon: PiCameraBold, main: true, disabled: !s.closed },
    ...fields.controls(s, w, ["way", "closed"]),
    { id: "clear", type: "button", label: w("clear"), icon: PiTrashBold, disabled: !s.points.length },
    ...fields.controls(s, w, ["volts", "r1", s.way !== "one" && "r2"]),
  ],
};

const inks = ["#2563eb", "#dc2626", "#15803d", "#9333ea", "#c2410c", "#0e7490", "#be185d", "#4d7c0f"];
function Meter({ x, y, value, end, unit, name, digits, number, color }) {
  const at = (part) => { const a = Math.PI * (1 - Math.min(1, Math.max(0, part))) * 0.78 + Math.PI * 0.11; return [Math.cos(a), -Math.sin(a)]; };
  const [nx, ny] = at(value / end);
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-57" y="-46" width="114" height="92" rx="14" fill={color} /><rect x="-57" y="-46" width="114" height="92" rx="14" fill="url(#lab-fi-gloss)" />
      <rect x="-49" y="-38" width="98" height="50" rx="8" fill="#fffdf5" />
      {Array.from({ length: 11 }, (_, n) => { const [a, b] = at(n / 10); return <line key={n} x1={a * 42} y1={6 + b * 42} x2={a * (n % 5 ? 37 : 33)} y2={6 + b * (n % 5 ? 37 : 33)} stroke="#475569" strokeWidth={n % 5 ? 1.2 : 2.2} />; })}
      <line y1="6" x2={nx * 38} y2={6 + ny * 38} stroke="#dc2626" strokeWidth="2.6" strokeLinecap="round" /><circle cy="6" r="4" fill="#334155" />
      <T y="35" color="#fff" style={{ fontWeight: 800 }}>{`${number(value, digits)} ${unit}`}</T>
      <title>{name}</title>
    </g>
  );
}
function Resistor({ x, y, ohm, long = 96 }) {
  const rings = ringsOf(ohm);
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-long / 2 + 10} -17h14q7 0 10 4h${long - 68}q3 -4 10 -4h14q10 0 10 10v14q0 10 -10 10h-14q-7 0 -10 -4h${-(long - 68)}q-3 4 -10 4h-14q-10 0 -10 -10v-14q0 -10 10 -10z`} fill="#e7c894" stroke="#8a6a35" strokeWidth="2" />
      {rings.map((ink, n) => <rect key={n} x={[-long / 2 + 12, -16, 2, long / 2 - 21][n]} y={n % 3 ? -12 : -16} width="8" height={n % 3 ? 24 : 32} fill={ink} />)}
      <path d={`M${-long / 2 + 8} -12h${long - 16}`} stroke="#fff" strokeWidth="5" opacity=".35" strokeLinecap="round" />
    </g>
  );
}

// The wires as loops of points; charges run along them.
const TOP = 62;
const LOW = 302;
const loops = {
  one: [[[62, 182], [62, TOP], [400, TOP], [400, LOW], [62, LOW], [62, 182]]],
  series: [[[62, 182], [62, TOP], [400, TOP], [400, LOW], [62, LOW], [62, 182]]],
  parallel: [[[62, 182], [62, TOP], [400, TOP], [400, 132], [330, 132], [330, 248], [400, 248], [400, LOW], [62, LOW], [62, 182]], [[62, 182], [62, TOP], [400, TOP], [400, 132], [430, 132], [430, 248], [400, 248], [400, LOW], [62, LOW], [62, 182]]],
};
const lengths = (points) => points.slice(1).map(([x, y], n) => Math.hypot(x - points[n][0], y - points[n][1]));
function along(points, far) {
  const all = lengths(points);
  const sum = all.reduce((a, b) => a + b, 0);
  let left = ((far % sum) + sum) % sum;
  for (let n = 0; n < all.length; n += 1) {
    if (left <= all[n]) { const part = all[n] ? left / all[n] : 0; return [points[n][0] + (points[n + 1][0] - points[n][0]) * part, points[n][1] + (points[n + 1][1] - points[n][1]) * part]; }
    left -= all[n];
  }
  return points[0];
}

export default function Ohmslaw() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const m = measure(s);
  const dots = useRef(null);
  const moved = useRef([0, 0]);
  const wires = loops[s.way];
  const speeds = s.way === "parallel" ? [m.i1, m.i2] : [m.current];
  const place = () => {
    for (const dot of dots.current?.children ?? []) {
      const [loop, n] = dot.dataset.at.split(" ").map(Number);
      if (!wires[loop]) continue;
      const [x, y] = along(wires[loop], moved.current[loop] + n * 31.5);
      dot.setAttribute("cx", x.toFixed(1));
      dot.setAttribute("cy", y.toFixed(1));
    }
  };
  useFrame(m.current > 0 && !stillness(), (seconds) => { moved.current = moved.current.map((old, n) => (old + seconds * 30 * ((speeds[n] ?? 0) > 0 ? 0.35 + (speeds[n] ?? 0) * 6 : 0)) % 1e5); place(); });
  const path = (points) => `M${points.map((one) => one.join(" ")).join("L")}`;
  const kinds = [...new Set(s.points.map((one) => Number(one.r.toFixed(3))))];
  if (!kinds.includes(Number(m.total.toFixed(3)))) kinds.push(Number(m.total.toFixed(3)));
  const ink = (r) => inks[kinds.indexOf(Number(r.toFixed(3))) % inks.length];
  const end = scaleFor(Math.max(m.current, ...s.points.map((one) => one.v / one.r)));
  const [gx, gy] = [(amps) => 512 + (amps / end) * 226, (volts) => 302 - (volts / 12) * 236];
  const line = (r) => { const amps = Math.min(end, 12 / r); return [gx(amps), gy(amps * r)]; };
  const swap = tool.watching ? null : () => act("closed", !s.closed);
  const text = !s.closed ? "openText" : `${s.way}Text`;
  return (
    <Lab tool={tool} drag={{ x: "volts", y: { id: "volts", span: 17 }, parts: { r1: { y: { id: "r1", span: 180 }, x: { id: "r1", span: 300 } }, r2: { y: { id: "r2", span: 180 }, x: { id: "r2", span: 300 } } } }} note={w("note")}>
      <p className="lab-sc-say" role="status"><span><b>{w("law")}</b>{`   ${w(text)}`}</span></p>
      <Canvas width={760} height={364} label={w("scene")}>
        <defs>
          <linearGradient id="lab-fi-gloss" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".2" /></linearGradient>
          <linearGradient id="lab-fi-board" x1="0" x2="1" y2="1"><stop offset="0" stopColor="#f0fdfa" /><stop offset="1" stopColor="#e0edf7" /></linearGradient>
        </defs>
        <rect width="462" height="364" fill="url(#lab-fi-board)" />
        {wires.map((points, n) => <path key={n} d={path(points)} fill="none" stroke="#334155" strokeWidth="7" strokeLinejoin="round" />)}
        {wires.map((points, n) => <path key={n} d={path(points)} fill="none" stroke="#64748b" strokeWidth="3" strokeLinejoin="round" />)}
        {!s.closed && <rect x="206" y={LOW - 8} width="64" height="16" fill="#e9f3f6" />}
        {s.way === "one" && <path d="M400 128H300M400 246H300M300 128V246" fill="none" stroke="#0f766e" strokeWidth="4" strokeLinejoin="round" />}
        {s.way !== "one" && <path d={`M178 ${TOP}V${LOW}`} stroke="#0f766e" strokeWidth="4" />}
        {m.current > 0 && <g ref={dots}>{wires.flatMap((points, loop) => Array.from({ length: Math.floor(lengths(points).reduce((a, b) => a + b, 0) / 31.5) }, (_, n) => { const [x, y] = along(points, moved.current[loop] + n * 31.5); return <circle key={`${loop}-${n}`} data-at={`${loop} ${n}`} cx={x.toFixed(1)} cy={y.toFixed(1)} r="5.5" fill="#facc15" stroke="#a16207" strokeWidth="1.3" />; }))}</g>}
        <g transform="translate(62 182)">
          <rect x="-46" y="-52" width="92" height="104" rx="14" fill="#1e293b" /><rect x="-46" y="-52" width="92" height="104" rx="14" fill="url(#lab-fi-gloss)" />
          <rect x="-37" y="-24" width="74" height="42" rx="7" fill="#052e2b" /><T y="5" color="#5eead4" style={{ fontWeight: 800 }}>{`${number(s.volts)} V`}</T>
          <T y="-32" color="#fca5a5" style={{ fontWeight: 800, fontSize: 22 }}>+</T><T y="44" color="#93c5fd" style={{ fontWeight: 800, fontSize: 24 }}>−</T>
        </g>
        {/* the switch */}
        <Spot label={w("switch")} pressed={s.closed} onPress={swap}>
          <rect x="190" y={LOW - 40} width="96" height="68" fill="transparent" />
          <circle cx="206" cy={LOW} r="8" fill="#b45309" /><circle cx="270" cy={LOW} r="8" fill="#b45309" />
          <line x1="206" y1={LOW} x2={s.closed ? 270 : 258} y2={s.closed ? LOW : LOW - 36} stroke="#b45309" strokeWidth="8" strokeLinecap="round" />
          <T x="238" y={LOW + 32} size="s" soft className="lab-sc-wide">{w("switch")}</T>
        </Spot>
        <Meter x={s.way === "one" ? 232 : 292} y={TOP} value={m.current} end={end} unit="A" name={w("ammeter")} digits={3} number={number} color="#b45309" />
        <Meter x={s.way === "one" ? 300 : 178} y={187} value={m.v} end={12} unit="V" name={w("voltmeter")} digits={1} number={number} color="#0f766e" />
        {s.way === "one" && <g data-pull="r1" transform="rotate(90 400 187)"><Resistor x={400} y={187} ohm={s.r1} /></g>}
        {s.way === "series" && <><g data-pull="r1"><Upright x={400} y={124} ohm={s.r1} /></g><g data-pull="r2"><Upright x={400} y={240} ohm={s.r2} /></g><T x="378" y="130" anchor="end">{`R₁ = ${s.r1} Ω`}</T><T x="378" y="246" anchor="end">{`R₂ = ${s.r2} Ω`}</T></>}
        {s.way === "parallel" && <><g data-pull="r1"><Upright x={330} y={190} ohm={s.r1} /></g><g data-pull="r2"><Upright x={430} y={190} ohm={s.r2} /></g><T x="304" y="180" anchor="end">R₁</T><T x="304" y="204" anchor="end">{`${s.r1} Ω`}</T><T x="404" y="180" anchor="end">R₂</T><T x="406" y="204" anchor="end">{`${s.r2} Ω`}</T></>}
        {s.way === "one" && <T x="384" y="108" anchor="end">{`R = ${s.r1} Ω`}</T>}
        {/* the graph */}
        {[0, 0.25, 0.5, 0.75, 1].map((part) => <g key={part}><line x1={gx(part * end)} x2={gx(part * end)} y1="66" y2="302" stroke="#e2e8f0" /><line x1="512" x2="738" y1={gy(part * 12)} y2={gy(part * 12)} stroke="#e2e8f0" /><T x="504" y={gy(part * 12) + 5} anchor="end" size="s" soft>{number(part * 12)}</T>{part > 0 && <T x={gx(part * end)} y="321" size="s" soft className={part % 0.5 ? "lab-sc-wide" : ""}>{number(part * end, 3)}</T>}</g>)}
        <path d="M512 56V302H746" fill="none" stroke="#475569" strokeWidth="2.5" />
        {kinds.map((r) => { const [x, y] = line(r); return <line key={r} x1="512" y1="302" x2={x} y2={y} stroke={ink(r)} strokeWidth={Math.abs(r - m.total) < 0.001 ? 4 : 2.5} strokeDasharray={Math.abs(r - m.total) < 0.001 ? undefined : "7 6"} opacity={Math.abs(r - m.total) < 0.001 ? 1 : 0.6} />; })}
        {s.points.map(({ v, r }, n) => <circle key={n} cx={gx(v / r)} cy={gy(v)} r="6" fill={ink(r)} stroke="#fff" strokeWidth="2" />)}
        {kinds.slice(-4).map((r) => { const [x, y] = line(r); const inside = y < 74; return <T key={r} x={inside ? Math.min(x, 712) : 742} y={inside ? y - 8 : y - 12} anchor={inside ? "middle" : "end"} size="s" color={ink(r)} halo style={{ fontWeight: 700 }}>{`${number(r)} Ω`}</T>; })}
        {s.closed && <circle cx={gx(m.current)} cy={gy(s.volts)} r="10" fill="#fff" stroke={ink(m.total)} strokeWidth="4.5" />}
        <T x="500" y="38" anchor="start">V (volt)</T><T x="746" y="350" anchor="end">I (amper)</T>
      </Canvas>
      <Facts items={[{ label: w("current"), value: `${number(m.current, 3)} A`, color: "#b45309" }, { label: w(s.way === "one" ? "resistance" : "total"), value: `${number(m.total)} Ω` }, { label: w("power"), value: `${number(m.power, 2)} W` }, ...(s.way === "one" ? [{ label: w("ratio"), value: m.current ? `${number(m.v)} ÷ ${number(m.current, 3)} = ${number(m.v / m.current)} Ω` : "—" }] : [{ label: w("on1"), value: `${number(m.v1, 2)} V · ${number(m.i1, 3)} A` }, { label: w("on2"), value: `${number(m.v2, 2)} V · ${number(m.i2, 3)} A` }])]} />
    </Lab>
  );
}
const Upright = ({ x, y, ohm }) => <g transform={`rotate(90 ${x} ${y})`}><Resistor x={x} y={y} ohm={ohm} long={88} /></g>;
