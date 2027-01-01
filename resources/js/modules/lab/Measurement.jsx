/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowClockwiseBold, PiBroomBold, PiEyeBold, PiEyeSlashBold } from "react-icons/pi";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { cylinders, goodTask, makers, sumOf, weights } from "./measurement.logic";
import { flag, oneOf, settings } from "./science.logic";
import { Facts, Lab, Spot, T, useNumber } from "./scienceParts";

const words = {
  tool: ["Ölçü Aleti", "Instrument"], ruler: ["Cetvel", "Ruler"], scale: ["Eşit Kollu Terazi", "Balance"], cylinder: ["Dereceli Silindir", "Measuring Cylinder"], thermometer: ["Termometre", "Thermometer"],
  again: ["Yeni Ölçüm", "New Measurement"], show: ["Cevabı Göster", "Show Answer"], hide: ["Cevabı Gizle", "Hide Answer"], offset: ["Sıfırdan Başlamasın", "Do Not Start At Zero"], size: ["Silindir Boyu", "Cylinder Size"], unit: ["Birim", "Unit"], cm: ["cm", "cm"], mm: ["mm", "mm"], fahrenheit: ["Fahrenhayt Ölçeği", "Fahrenheit Scale"],
  askRuler: ["Cismin boyu ne kadar?", "How long is the object?"], askScale: ["Teraziyi dengeleyin: cismin kütlesi kaç gram?", "Balance the scales: what is the mass of the object?"], askCylinder: ["Silindirde kaç mL su var?", "How much water is in the cylinder?"], askThermometer: ["Sıcaklık kaç derece?", "What is the temperature?"],
  tipRuler: ["Her küçük çizgi 1 mm’dir. Sıfırdan başlamıyorsa iki ucu okuyup farkını alın.", "Each small line is 1 mm. If the object does not start at zero, read both ends and take the difference."], tipScale: ["Kütlelere dokununca kefeye konur ya da kutuya döner.", "Tap a mass to put it on the pan or back in the box."], tipCylinder: ["Göz hizasından bakıp sıvının çukur yüzeyinin en alt noktasını okuyun. Her küçük çizgi {n} mL.", "At eye level, read the lowest point of the curved surface. Each small line is {n} mL."], tipThermometer: ["Sıvının üst ucunun hizasını okuyun. Her küçük çizgi 1 °C.", "Read the scale at the top of the liquid. Each small line is 1 °C."],
  answer: ["Cevap", "Answer"], difference: ["{b} − {a} = {n}", "{b} − {a} = {n}"], heavier: ["Cisim daha ağır: kütle ekleyin.", "The object is heavier: add masses."], lighter: ["Kütleler daha ağır: birini alın.", "The masses are heavier: take one off."], level: ["Dengede! Kütleleri toplayın.", "Balanced! Add up the masses."], onPan: ["Kefedeki Kütleler", "Masses On The Pan"], empty: ["Kefeyi Boşalt", "Empty The Pan"], put: ["Kütle Koy", "Add A Mass"],
  scene: ["{name} ile ölçme", "Measuring with a {name}"], gram: ["{n} gramlık kütle", "{n} gram mass"], moveIt: ["Cismi cetvel boyunca kaydır", "Slide the object along the ruler"], note: ["Ekrandaki ölçüler gerçek boyutta değildir; ölçekler kendi içinde doğrudur. Gerçek aletlerde okuma payı (yaklaşık yarım bölme) vardır.", "Sizes on the screen are not life-size; each scale is right in itself. Real instruments have a reading uncertainty of about half a division."],
};
const fields = settings({ tool: oneOf("ruler", "scale", "cylinder", "thermometer"), offset: flag, size: oneOf(10, 50, 100, 250), unit: oneOf("cm", "mm"), fahrenheit: flag, shown: flag });
const fresh = (s, kind) => ({ ...s, shown: false, ...makers[kind](s) });
export const def = {
  id: "measurement",
  words,
  initial: () => ({ tool: "ruler", offset: false, size: 100, unit: "cm", fahrenheit: false, shown: false, from: 0, to: 83, thing: "pencil", level: 64, temp: 23, mass: 137, pan: [1] }),
  check: (s) => (fields.check(s) && goodTask(s) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "again": return fresh(s, s.tool);
      case "answer": return { ...s, shown: !s.shown };
      case "tool": { const next = fields.put(s, action, value); return next === s ? s : { ...next, shown: false }; }
      case "offset": { const next = fields.put(s, action, value); return next === s ? s : fresh(next, "ruler"); }
      case "size": { const next = fields.put(s, action, value); return next === s ? s : fresh(next, "cylinder"); }
      case "slide": { const from = Math.min(45, Math.max(0, Math.round(value))); return Number.isFinite(from) && from !== s.from ? { ...s, from, to: from + s.to - s.from } : s; }
      case "put": return Number.isInteger(value) && value >= 0 && value < weights.length ? { ...s, pan: s.pan.includes(value) ? s.pan.filter((n) => n !== value) : [...s.pan, value] } : s;
      // From the phone: "another 50 g".
      case "add": { const n = weights.findIndex((one, at) => one === value && !s.pan.includes(at)); return n < 0 ? s : { ...s, pan: [...s.pan, n] }; }
      case "empty": return s.pan.length ? { ...s, pan: [] } : s;
      case "shown": return s;
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const free = [...new Set(weights.filter((_, n) => !s.pan.includes(n)))];
    return [
      { id: "again", type: "button", label: w("again"), icon: PiArrowClockwiseBold, main: true },
      { id: "answer", type: "button", label: w(s.shown ? "hide" : "show"), icon: s.shown ? PiEyeSlashBold : PiEyeBold },
      ...fields.controls(s, w, ["tool"]),
      ...(s.tool === "ruler" ? fields.controls(s, w, ["offset", "unit"]) : []),
      ...(s.tool === "cylinder" ? fields.controls(s, w, ["size"], { size: (id) => `${id} mL` }) : []),
      ...(s.tool === "thermometer" ? fields.controls(s, w, ["fahrenheit"]) : []),
      ...(s.tool === "scale" ? [free.length > 0 && { id: "add", type: "choice", label: w("put"), value: "", options: free.map((one) => ({ id: one, label: `${one} g` })) }, { id: "empty", type: "button", label: w("empty"), icon: PiBroomBold, disabled: !s.pan.length }] : []),
    ].filter(Boolean);
  },
};

const thingAt = {
  pencil: (long) => <><path d={`M0 -13H${long - 34}L${long} 0L${long - 34} 13H0Z`} fill="#fbbf24" stroke="#92400e" strokeWidth="2" strokeLinejoin="round" /><path d={`M${long - 34} -13L${long} 0L${long - 34} 13Z`} fill="#fde6c4" stroke="#92400e" strokeWidth="2" strokeLinejoin="round" /><path d={`M${long - 11} -4L${long} 0L${long - 11} 4Z`} fill="#1e293b" /><path d="M0 -13h20v26H0Z" fill="#f472b6" stroke="#92400e" strokeWidth="2" /><path d={`M20 -4H${long - 34}M20 5H${long - 34}`} stroke="#d97706" strokeWidth="1.5" /></>,
  key: (long) => <path d={`M44 -5H${long}V14H${long - 9}V5H${long - 18}V12H${long - 27}V5H44A22 20 0 1 1 44 -5ZM22 -8a8 8 0 1 0 .1 0z`} fill="#eab308" stroke="#854d0e" strokeWidth="2" strokeLinejoin="round" fillRule="evenodd" />,
  leaf: (long) => <><path d={`M0 0H${long * 0.14}C${long * 0.3} -44 ${long * 0.75} -40 ${long} 0C${long * 0.75} 30 ${long * 0.3} 30 ${long * 0.14} 0`} fill="#4ade80" stroke="#166534" strokeWidth="2.5" /><path d={`M0 0H${long - 4}`} stroke="#166534" strokeWidth="2.5" /></>,
  bolt: (long) => <><rect y="-20" width="24" height="40" rx="4" fill="#94a3b8" stroke="#334155" strokeWidth="2" /><rect x="24" y="-11" width={long - 24} height="22" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />{Array.from({ length: Math.floor((long - 50) / 11) }, (_, n) => <line key={n} x1={46 + n * 11} x2={41 + n * 11} y1="-11" y2="11" stroke="#64748b" strokeWidth="2" />)}</>,
};

function Ruler({ s, act, tool, number, w }) {
  const [left, mm] = [32, 4.35];
  const x = (value) => left + value * mm;
  const drag = (kind, p) => { if (kind === "down") return p.y < 150 && p.x > x(s.from) - 20 && p.x < x(s.to) + 20; if (kind === "move") act("slide", (p.x - left) / mm - (s.to - s.from) / 2); return undefined; };
  return (
    <Canvas width={720} height={290} label={w("scene", { name: w("ruler") })} onPoint={tool.watching ? undefined : drag} style={{ background: "#f8fafc" }}>
      <Handle x={x(s.from)} y={96} label={w("moveIt")} onKey={tool.watching ? undefined : (dx) => dx && act("slide", s.from + dx)}><g>{thingAt[s.thing]((s.to - s.from) * mm)}</g></Handle>
      {[s.from, s.to].map((value) => <line key={value} x1={x(value)} x2={x(value)} y1="60" y2="156" stroke="#dc2626" strokeWidth="2" strokeDasharray="6 5" />)}
      <rect x="10" y="156" width="700" height="96" rx="8" fill="#fef3c7" stroke="#d97706" strokeWidth="2.5" />
      {Array.from({ length: 151 }, (_, n) => <line key={n} x1={x(n)} x2={x(n)} y1="157" y2={n % 10 ? (n % 5 ? 172 : 182) : 194} stroke="#451a03" strokeWidth={n % 10 ? 1.3 : 2.4} />)}
      {Array.from({ length: 16 }, (_, n) => <text key={n} x={x(n * 10)} y="218" fontSize="20" textAnchor="middle">{s.unit === "cm" ? n : n * 10}</text>)}
      <T x="698" y="243" anchor="end" size="s" color="#92400e">{s.unit}</T>
      {s.shown && <><path d={`M${x(s.from)} 44H${x(s.to)}M${x(s.from)} 36v16M${x(s.to)} 36v16`} stroke="#15803d" strokeWidth="3" fill="none" /><T x={(x(s.from) + x(s.to)) / 2} y="32" size="l" color="#15803d">{s.unit === "cm" ? `${number((s.to - s.from) / 10)} cm` : `${s.to - s.from} mm`}</T></>}
    </Canvas>
  );
}

function Cylinder({ s, number, w }) {
  const step = cylinders[s.size];
  const lines = Math.round(s.size / step);
  const [bottom, top] = [338, 46];
  const y = (value) => bottom - (value / s.size) * (bottom - top);
  const level = y(s.level);
  const big = s.size === 10 ? 5 : 10;
  return (
    <Canvas width={720} height={372} label={w("scene", { name: w("cylinder") })} style={{ background: "#f8fafc" }}>
      <rect x="200" y="346" width="200" height="14" rx="6" fill="#94a3b8" />
      <path d={`M232 ${level - 7}Q300 ${level + 7} 368 ${level - 7}V${bottom + 6}H232Z`} fill="#60a5fa" opacity=".75" /><path d={`M232 ${level - 7}Q300 ${level + 7} 368 ${level - 7}`} fill="none" stroke="#1d4ed8" strokeWidth="3" />
      <path d={`M226 20L232 30V${bottom + 8}H368V30L378 20`} fill="none" stroke="#64748b" strokeWidth="5" strokeLinejoin="round" />
      {Array.from({ length: lines }, (_, n) => n + 1).map((n) => <line key={n} x1="232" x2={n % big ? (n % 5 ? 250 : 260) : 274} y1={y(n * step)} y2={y(n * step)} stroke="#1e293b" strokeWidth={n % big ? 1.3 : 2.4} />)}
      {Array.from({ length: lines / big }, (_, n) => (n + 1) * big * step).map((value) => <text key={value} x="222" y={y(value) + 7} fontSize="20" textAnchor="end">{number(value)}</text>)}
      <text x="340" y="40" fontSize="18" textAnchor="middle">mL</text>
      {/* The surface, three times as large. */}
      <clipPath id="sc-lens"><circle cx="560" cy="190" r="104" /></clipPath>
      <circle cx="300" cy={level} r="34" fill="none" stroke="#0f766e" strokeWidth="2.5" /><path d={`M333 ${level - 8}L462 150M333 ${level + 8}L462 230`} stroke="#0f766e" strokeWidth="1.5" strokeDasharray="5 5" />
      <circle cx="560" cy="190" r="104" fill="#fff" />
      <g clipPath="url(#sc-lens)">
        <g transform={`translate(560 190) scale(3) translate(-258 ${-level})`}>
          <path d={`M190 ${level - 3}Q258 ${level + 3} 326 ${level - 3}V400H190Z`} fill="#60a5fa" opacity=".75" /><path d={`M190 ${level - 3}Q258 ${level + 3} 326 ${level - 3}`} fill="none" stroke="#1d4ed8" strokeWidth="1.2" />
          {Array.from({ length: lines }, (_, n) => n + 1).filter((n) => Math.abs(y(n * step) - level) < 40).map((n) => <g key={n}><line x1="232" x2={n % big ? (n % 5 ? 250 : 260) : 274} y1={y(n * step)} y2={y(n * step)} stroke="#1e293b" strokeWidth={n % big ? 0.6 : 1} />{n % big === 0 && <text x="280" y={y(n * step) + 2.6} fontSize="7.5">{number(n * step)}</text>}</g>)}
        </g>
      </g>
      <circle cx="560" cy="190" r="104" fill="none" stroke="#0f766e" strokeWidth="6" />
      {s.shown && <><line x1="160" x2="470" y1={level} y2={level} stroke="#15803d" strokeWidth="2.5" strokeDasharray="8 5" /><T x="150" y={level + 8} anchor="end" size="l" color="#15803d">{`${number(s.level)} mL`}</T></>}
    </Canvas>
  );
}

function Thermometer({ s, number, w }) {
  const x = (temp) => 92 + (temp + 20) * 8.4;
  return (
    <Canvas width={720} height={270} label={w("scene", { name: w("thermometer") })} style={{ background: "#f8fafc" }}>
      <rect x="22" y="40" width="682" height={s.fahrenheit ? 206 : 176} rx="26" fill="#fff" stroke="#94a3b8" strokeWidth="3" />
      <rect x="60" y="96" width="636" height="24" rx="12" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="2" />
      <circle cx="58" cy="108" r="25" fill="#ef4444" stroke="#b91c1c" strokeWidth="2" /><path d={`M58 101H${x(s.temp) - 2}a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2H58Z`} fill="#ef4444" />
      {Array.from({ length: 71 }, (_, n) => n - 20).map((temp) => <line key={temp} x1={x(temp)} x2={x(temp)} y1="124" y2={temp % 10 ? (temp % 5 ? 136 : 144) : 154} stroke="#1e293b" strokeWidth={temp % 10 ? 1.4 : 2.6} />)}
      {[-20, -10, 0, 10, 20, 30, 40, 50].map((temp) => <text key={temp} x={x(temp)} y="178" fontSize="20" textAnchor="middle" style={temp < 0 ? { fill: "#1d4ed8" } : undefined}>{number(temp)}</text>)}
      <text x="40" y="170" fontSize="18">°C</text>
      {s.fahrenheit && <>{Array.from({ length: 13 }, (_, n) => n * 10).map((f) => { const c = ((f - 32) * 5) / 9; return <g key={f}><line x1={x(c)} x2={x(c)} y1="196" y2="208" stroke="#7c2d12" strokeWidth="2" /><text x={x(c)} y="228" fontSize="16" textAnchor="middle" style={{ fill: "#7c2d12" }}>{f}</text></g>; })}<text x="40" y="228" fontSize="16" style={{ fill: "#7c2d12" }}>°F</text></>}
      {s.shown && <><line x1={x(s.temp)} x2={x(s.temp)} y1="36" y2="156" stroke="#15803d" strokeWidth="2.5" strokeDasharray="8 5" /><T x={Math.min(610, Math.max(110, x(s.temp)))} y="28" size="l" color="#15803d">{`${number(s.temp)} °C = ${number((s.temp * 9) / 5 + 32)} °F`}</T></>}
    </Canvas>
  );
}

const pieceSize = (gram) => 15 + Math.cbrt(gram) * 3.1;
const Piece = ({ gram }) => { const r = pieceSize(gram); return <><path d={`M${-r * 0.3} ${-r * 1.9}h${r * 0.6}l${r * 0.1} ${r * 0.5}H${r * 0.85}V0H${-r * 0.85}V${-r * 1.4}H${-r * 0.4}Z`} fill="#eab308" stroke="#854d0e" strokeWidth="2" strokeLinejoin="round" /><text y={-r * 0.4} fontSize={gram > 99 ? 15 : 14} textAnchor="middle" style={{ fontWeight: 800 }}>{gram}</text></>; };
function Scale({ s, act, tool, number, w }) {
  const have = sumOf(s.pan);
  const tilt = Math.max(-11, Math.min(11, ((have - s.mass) / 12) + Math.sign(have - s.mass) * 2));
  const a = (tilt * Math.PI) / 180;
  const arm = 205;
  const ends = [[360 - arm * Math.cos(a), 74 - arm * Math.sin(a)], [360 + arm * Math.cos(a), 74 + arm * Math.sin(a)]];
  const slow = { transition: "transform .6s cubic-bezier(.3,.7,.3,1)" };
  let run = -((s.pan.reduce((sum, n) => sum + pieceSize(weights[n]) * 1.7 + 2, 0)) / 2);
  const box = weights.map((_, n) => n).filter((n) => !s.pan.includes(n));
  const press = (n) => (tool.watching ? null : () => act("put", n));
  const wide = -run * 2;
  const shrink = Math.min(1, 176 / Math.max(1, wide));
  return (
    <Canvas width={720} height={372} label={w("scene", { name: w("scale") })} style={{ background: "#f8fafc" }}>
      <path d="M360 62V262M290 270H430" stroke="#64748b" strokeWidth="12" strokeLinecap="round" />
      <g style={{ ...slow, transform: `rotate(${tilt}deg)`, transformOrigin: "360px 74px" }}><path d={`M${360 - arm} 74H${360 + arm}`} stroke="#334155" strokeWidth="10" strokeLinecap="round" /><path d="M360 74V150" stroke="#dc2626" strokeWidth="4" /></g>
      <path d="M330 156h60M360 150v14" stroke="#94a3b8" strokeWidth="3" /><circle cx="360" cy="74" r="10" fill="#f8fafc" stroke="#334155" strokeWidth="5" />
      {ends.map(([x, y], n) => (
        <g key={n} style={{ ...slow, transform: `translate(${x}px, ${y}px)` }}>
          <path d="M0 0L-92 128M0 0L92 128" stroke="#94a3b8" strokeWidth="2.5" /><path d="M-102 128H102Q86 150 0 150T-102 128Z" fill="#cbd5e1" stroke="#475569" strokeWidth="3" />
          {n === 0 ? <g transform="translate(0 127)"><path d="M-34 0C-52 -34 -30 -62 0 -54C32 -62 52 -32 34 0Z" fill="#ef4444" stroke="#991b1b" strokeWidth="3" /><path d="M0 -52q2 -14 12 -18" stroke="#78350f" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M6 -62q16 -12 26 0q-14 8 -26 0z" fill="#22c55e" /></g>
            : <g transform={`translate(0 127) scale(${shrink})`}>{s.pan.map((piece) => { const half = pieceSize(weights[piece]) * 0.85 + 1; run += half * 2; return <g key={piece} transform={`translate(${run - half} 0)`}><Spot label={w("gram", { n: weights[piece] })} onPress={press(piece)}><rect x={-half} y="-62" width={half * 2} height="62" fill="transparent" /><Piece gram={weights[piece]} /></Spot></g>; })}</g>}
        </g>
      ))}
      <rect x="16" y="290" width="688" height="74" rx="14" fill="#92683a" opacity=".16" />
      {box.map((n) => <g key={n} transform={`translate(${56 + n * 67} 354)`}><Spot label={w("gram", { n: weights[n] })} onPress={press(n)}><rect x="-32" y="-62" width="64" height="70" fill="transparent" /><Piece gram={weights[n]} /></Spot></g>)}
      {s.shown && <T x="360" y="34" size="l" color="#15803d">{`${number(s.mass)} g`}</T>}
    </Canvas>
  );
}

const shows = { ruler: Ruler, scale: Scale, cylinder: Cylinder, thermometer: Thermometer };
export default function Measurement() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const Show = shows[s.tool];
  const name = s.tool[0].toUpperCase() + s.tool.slice(1);
  const have = sumOf(s.pan);
  return (
    <Lab tool={tool} without={["add"]} hint={w(`tip${name}`, { n: number(cylinders[s.size]) })} note={w("note")}>
      <p className="lab-sc-say"><b>{w(`ask${name}`)}</b>{s.tool === "scale" && <span role="status">{w(have < s.mass ? "heavier" : have > s.mass ? "lighter" : "level")}</span>}</p>
      <Show s={s} act={act} tool={tool} number={number} w={w} />
      {s.tool === "scale" && <Facts items={[{ label: w("onPan"), value: s.pan.length ? `${s.pan.map((n) => weights[n]).sort((a, b) => b - a).join(" + ")} g` : "—" }]} />}
      {s.tool === "ruler" && s.shown && s.from > 0 && <p className="lab-sc-say"><b>{w("difference", s.unit === "cm" ? { a: number(s.from / 10), b: number(s.to / 10), n: `${number((s.to - s.from) / 10)} cm` } : { a: s.from, b: s.to, n: `${s.to - s.from} mm` })}</b></p>}
    </Lab>
  );
}
