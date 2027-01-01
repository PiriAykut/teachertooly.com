/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect } from "react";
import { PiArrowLineDownBold, PiHandGrabbingBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { gearSpeeds, hoist, mesh, RISE, tackles } from "./mechanics.logic";
import { amber, blue, Fade, green, metal, red, Screw, useName, violet } from "./mechanicsParts";
import { elapsed, goodClock, oneOf, paused, range, settings, started, stopped, within } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords, mode: ["Düzenek", "Machine"], pulleys: ["Makaralar", "Pulleys"], gears: ["Dişliler", "Gears"], chain: ["Bisiklet Zinciri", "Bicycle Chain"],
  system: ["Makara", "Pulleys"], fixed: ["Sabit Makara", "Fixed Pulley"], movable: ["Hareketli Makara", "Movable Pulley"], pair: ["Sabit + Hareketli", "Fixed + Movable"], tackle: ["Palanga", "Block And Tackle"], load: ["Yük (N)", "Load (N)"], own: ["Makara Ağırlığı (N)", "Pulley Weight (N)"], pull: ["İpi Çek", "Pull The Rope"], let: ["Yükü İndir", "Lower The Load"],
  turnIt: ["Çarkları Döndürme", "Turning The Wheels"],
  force: ["Çekme Kuvveti", "Pulling Force"], pulled: ["Çekilen İp", "Rope Pulled"], rise: ["Yükün Yükselmesi", "Load Lifted"], gain: ["Kuvvet Kazancı", "Force Gained"], work: ["Yapılan İş", "Work Done"], yield: ["Verim", "Efficiency"],
  sayFixed: ["Kuvvetten kazanç yok; yalnızca kuvvetin yönü değişir.", "No force is gained; only its direction changes."], sayRopes: ["Yükü {n} ip taşıyor: kuvvetten kazanılır, ip {n} kat uzun çekilir.", "{n} ropes carry the load: force is gained, but {n} times as much rope is pulled."],
  count: ["Dişli Sayısı", "Number Of Gears"], two: ["2 Dişli", "2 Gears"], three: ["3 Dişli", "3 Gears"], a: ["1. Dişli (Diş)", "Gear 1 (Teeth)"], b: ["2. Dişli (Diş)", "Gear 2 (Teeth)"], c: ["3. Dişli (Diş)", "Gear 3 (Teeth)"], speed: ["1. Dişlinin Hızı (Devir/Dakika)", "Speed Of Gear 1 (Turns/Minute)"],
  gear: ["{n}. Dişli", "Gear {n}"], perMinute: ["{n} devir/dk", "{n} turns/min"], turnGain: ["Döndürme Etkisi Kazancı", "Turning Effect Gained"],
  saySlow: ["Son dişli yavaş ama güçlü döner: hızdan kaybedilir, kuvvetten kazanılır.", "The last gear turns slower but stronger: speed is lost, force is gained."], sayFast: ["Son dişli hızlı ama güçsüz döner: hızdan kazanılır, kuvvetten kaybedilir.", "The last gear turns faster but weaker: speed is gained, force is lost."], saySame: ["Diş sayıları eşit: hız ve kuvvet aynı kalır.", "Equal teeth: speed and force stay the same."], sayWays: ["Birbirine değen dişliler ters yönlere döner.", "Gears that touch turn in opposite ways."], sayChain: ["Zincirle bağlı dişliler aynı yöne döner.", "Gears joined by a chain turn the same way."],
  front: ["Ön Dişli (Diş)", "Front Sprocket (Teeth)"], rear: ["Arka Dişli (Diş)", "Rear Sprocket (Teeth)"], pedal: ["Pedal Hızı (Devir/Dakika)", "Pedalling (Turns/Minute)"], wheel: ["Tekerleğin Dönüşü", "Wheel"], ride: ["Bisikletin Hızı", "Speed Of The Bicycle"], once: ["Bir Pedal Turunda", "In One Pedal Turn"], ratio: ["Dişli Oranı", "Gear Ratio"],
  hill: ["Küçük oran: yokuş çıkmak kolaylaşır, ama yavaş gidilir.", "Low ratio: climbing is easy, but the going is slow."], flat: ["Büyük oran: düz yolda hızlı gidilir, pedal ağırlaşır.", "High ratio: fast on the flat, but the pedals are hard to push."],
  scenePulleys: ["{name} ile kaldırılan yük", "A load lifted with: {name}"], sceneGears: ["Birbirini döndüren dişliler", "Gears turning each other"], sceneChain: ["Pedal, zincir ve arka tekerlek", "Pedals, chain and rear wheel"],
  hintPulleys: ["Yükü taşıyan ipler numaralıdır.", "The ropes that carry the load are numbered."], hintGears: ["Diş sayılarını değiştirip hızları karşılaştırın.", "Change the teeth and compare the speeds."],
  note: ["İplerin ağırlığı ve sürtünme katılmaz; hareketli makaraların ağırlığı eklenebilir, verim bu yüzden %100’ün altına düşer. Her makara düzeneğinde yük 1 m kalkar. Bisiklet tekerleğinin çapı 70 cm alınmıştır. Dişli ve makaraların diş biçimi sadeleştirilmiştir. Büyük düzeneklerde dönen dişlilere elle dokunulmaz.", "The weight of the ropes and friction are left out; the weight of the movable pulleys can be added, which brings the efficiency below 100%. Every pulley system lifts the load by 1 m. The bicycle wheel is taken as 70 cm across. The shape of the teeth is simplified. Never touch real turning gears."],
};
const teeth = range(8, 40);
const fields = settings({ mode: oneOf("pulleys", "gears", "chain"), system: oneOf(...Object.keys(tackles)), load: range(50, 500, 50), own: range(0, 50, 5), count: oneOf("two", "three"), a: teeth, b: teeth, c: teeth, speed: range(2, 40), front: range(28, 52, 2), rear: range(11, 34), pedal: range(20, 100, 5) });
const PULL = 0.5; // m of rope in a second
const pulledAt = (s, now) => Math.min(tackles[s.system].ropes * RISE, elapsed(s.hoist, now, PULL));
// Turns of the first gear or the pedals so far.
const rateOf = (s) => (s.mode === "chain" ? s.pedal : s.speed) / 60;

export const def = {
  id: "pulleys",
  words,
  quiet: ["rest"],
  initial: () => ({ mode: "pulleys", system: "pair", load: 200, own: 0, count: "three", a: 12, b: 24, c: 16, speed: 12, front: 44, rear: 18, pedal: 50, hoist: started(stopped(), serverNow()), spin: started(stopped(), serverNow()) }),
  check: (s) => (fields.check(s) && [s.hoist, s.spin].every((clock) => goodClock(clock) && clock.at >= 0) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const most = tackles[s.system].ropes * RISE;
    switch (action) {
      case "start":
        if (s.mode !== "pulleys") return s.spin.since === null ? { ...s, spin: started(s.spin, now) } : s;
        return s.hoist.since !== null && pulledAt(s, now) < most ? s : { ...s, hoist: started(stopped(pulledAt(s, now) >= most ? 0 : pulledAt(s, now)), now) };
      case "pause": if (s.mode !== "pulleys") return s.spin.since === null ? s : { ...s, spin: paused(s.spin, now, rateOf(s)) };
      // falls through: the rope stays where it is
      case "rest": return s.hoist.since === null ? s : { ...s, hoist: stopped(pulledAt(s, now)) };
      case "let": return { ...s, hoist: stopped() };
      // By hand: metres of rope, turns of the first gear.
      case "rope": return within(value, 0, most) ? { ...s, hoist: stopped(value) } : s;
      case "turns": return within(value, 0, 1e6) ? { ...s, spin: stopped(value) } : s;
      default: {
        const next = fields.put(s, action, value);
        if (next === s) return s;
        if (action === "system") return { ...next, hoist: started(stopped(), now) };
        // So that the gears turn on from where they are.
        if (["speed", "pedal", "mode"].includes(action) && s.spin.since !== null) return { ...next, spin: started(paused(s.spin, now, rateOf(s)), now) };
        return next;
      }
    }
  },
  controls: (s, w) => {
    const mode = fields.controls(s, w, ["mode"]);
    if (s.mode === "pulleys") {
      const at = pulledAt(s, serverNow());
      const running = s.hoist.since !== null && at < tackles[s.system].ropes * RISE;
      return [...mode, running ? runButton(w, true) : { id: "start", type: "button", label: w("pull"), icon: PiHandGrabbingBold, main: true }, { id: "let", type: "button", label: w("let"), icon: PiArrowLineDownBold, disabled: !at }, ...fields.controls(s, w, ["system", "load", "own"])];
    }
    return [...mode, runButton(w, s.spin.since !== null), ...fields.controls(s, w, s.mode === "gears" ? ["count", "a", "b", s.count === "three" && "c", "speed"] : ["front", "rear", "pedal"])];
  },
};

const ropes = ["#2563eb", "#16a34a", "#c026d3", "#ea580c"];
const Pulley = ({ x, y, r, turn, id }) => <g><circle cx={x} cy={y} r={r} fill={`url(#${id}m)`} stroke="#475569" strokeWidth="3" /><g transform={`rotate(${turn} ${x} ${y})`}>{[0, 60, 120].map((a) => <line key={a} x1={x - (r - 8) * Math.cos((a * Math.PI) / 180)} y1={y - (r - 8) * Math.sin((a * Math.PI) / 180)} x2={x + (r - 8) * Math.cos((a * Math.PI) / 180)} y2={y + (r - 8) * Math.sin((a * Math.PI) / 180)} stroke="#64748b" strokeWidth="4" />)}</g><Screw x={x} y={y} /></g>;

function Pulleys({ s, tool, number, t }) {
  const { w } = tool;
  const id = useName();
  const h = hoist(s.system, s.load, s.own);
  const { movable, ropes: n } = h;
  const up = (t / n) * 1; // m the load has risen
  const [R, P, CEIL] = [28, 62, 78]; // radius, units for a metre of rope, where the fixed pulleys hang
  const fixed = s.system === "fixed" ? 1 : s.system === "movable" ? 0 : movable;
  const left = 250 - (n * R * 2) / 2;
  const low = 236 - up * P; // the middle of the movable pulleys
  const X = (k) => left + k * R * 2; // rope number k
  const down = fixed > 0;
  const hand = down ? 128 + t * P : 168 - t * P;
  const beam = down ? 16 : 7; // long, or ending before the rope that is pulled up
  const turn = (t * P * 180) / (Math.PI * R);
  const alone = s.system === "fixed";
  const hook = alone ? X(0) : left + (2 * movable - 1) * R; // what the load hangs on
  const top = alone ? 214 - up * P : low + R + 20;
  const size = 50 + s.load * 0.05;
  const [hx, force] = [X(n), 26 + h.force * 0.11];
  return (
    <>
      <p className="lab-sc-say" role="status"><b>{w(s.system)}</b><span>{w(alone ? "sayFixed" : "sayRopes", { n })}</span></p>
      <Canvas className="lab-me-main lab-me-wide" width={760} height={368} label={w("scenePulleys", { name: w(s.system) })} style={{ background: "linear-gradient(#f8fafc,#fff)" }}>
        <defs><Fade id={`${id}m`} colors={metal} /><Fade id={`${id}w`} colors={["#fbbf24", "#d97706"]} down /></defs>
        <rect x="90" y="8" width={beam * 20} height="16" rx="4" fill="#475569" />{Array.from({ length: beam }, (_, k) => <line key={k} x1={94 + k * 20} x2={106 + k * 20} y1="8" y2="0" stroke="#94a3b8" strokeWidth="2" />)}
        {alone ? <path d={`M${X(0)} ${top}V${CEIL}`} stroke={ropes[0]} strokeWidth="5" /> : Array.from({ length: n }, (_, k) => <path key={k} d={`M${X(k)} ${low}V${k === 0 ? 24 : !down ? hand : CEIL}`} stroke={ropes[k]} strokeWidth="5" strokeLinecap="round" />)}
        {alone && <path d={`M${X(0)} ${CEIL}a${R} ${R} 0 0 1 ${R * 2} 0V${hand}`} fill="none" stroke="#a16207" strokeWidth="5" />}
        {!alone && Array.from({ length: movable }, (_, k) => <path key={k} d={`M${X(k * 2)} ${low}a${R} ${R} 0 0 0 ${R * 2} 0`} fill="none" stroke="#a16207" strokeWidth="5" />)}
        {!alone && Array.from({ length: fixed }, (_, k) => <path key={k} d={`M${X(k * 2 + 1)} ${CEIL}a${R} ${R} 0 0 1 ${R * 2} 0${k === fixed - 1 ? `V${hand}` : ""}`} fill="none" stroke="#a16207" strokeWidth="5" />)}
        {Array.from({ length: fixed }, (_, k) => { const x = (alone ? X(0) : X(k * 2 + 1)) + R; return <g key={k}><line x1={x} x2={x} y1="24" y2={CEIL} stroke="#334155" strokeWidth="6" /><Pulley x={x} y={CEIL} r={R - 3} turn={turn * (1 - k * 0.5)} id={id} /></g>; })}
        {!alone && <>{Array.from({ length: movable }, (_, k) => <g key={k}><Pulley x={X(k * 2) + R} y={low} r={R - 3} turn={-turn / (k ? 4 : 2)} id={id} /><line x1={X(k * 2) + R} x2={X(k * 2) + R} y1={low} y2={low + R + 12} stroke="#334155" strokeWidth="6" /></g>)}{movable > 1 && <line x1={X(0) + R} x2={X(2) + R} y1={low + R + 12} y2={low + R + 12} stroke="#334155" strokeWidth="7" strokeLinecap="round" />}<line x1={hook} x2={hook} y1={low + R + 10} y2={top} stroke="#334155" strokeWidth="5" /></>}
        {!alone && Array.from({ length: n }, (_, k) => <g key={k}><circle cx={X(k)} cy={(CEIL + low) / 2 + (down ? 0 : 20)} r="12" fill={ropes[k]} stroke="#fff" strokeWidth="2" /><text x={X(k)} y={(CEIL + low) / 2 + 5 + (down ? 0 : 20)} textAnchor="middle" style={{ fill: "#fff", fontSize: 14, fontWeight: 800 }}>{k + 1}</text></g>)}
        <g transform={`translate(${hook} ${top})`}><path d={`M-10 0h20L${size / 2} 12V${size}H${-size / 2}V12Z`} fill={`url(#${id}w)`} stroke="#92400e" strokeWidth="3" strokeLinejoin="round" /><T y={size / 2 + 12} size="s" style={{ fontWeight: 800 }} color="#451a03">{`${s.load} N`}</T></g>
        <path d={`M${alone ? 130 : 110} ${(alone ? 214 : 236 + R + 20) + size}V${top + size}`} stroke={amber} strokeWidth="4" /><T x={alone ? 120 : 100} y={top + size + 4} anchor="end" color="#b45309">{`${number(up, 2)} m`}</T>
        {/* the hand on the rope */}
        <g data-pull="rope" transform={`translate(${hx - (down ? 0 : R * 2)} ${hand})`}><circle r="30" fill="transparent" /><rect x="-12" y="-9" width="24" height="20" rx="9" fill="#f5c9a3" stroke="#b98355" strokeWidth="2" /><path d="M-11 -3H11M-11 3H11" stroke="#b98355" strokeWidth="1.5" /><Arrow x1={0} x2={0} y1={down ? 14 : -12} y2={(down ? 1 : -1) * (14 + force)} color={red} width={8} head={18} /><T x="22" y={down ? 24 : -14} anchor="start" size="l" color="#b91c1c" halo>{`${number(h.force, 1)} N`}</T></g>
        {/* force and way side by side */}
        {[["force", h.force, s.load, red, `${number(h.force, 1)} N`], ["pulled", t, 4, blue, `${number(t, 2)} m`], ["rise", up, 4, amber, `${number(up, 2)} m`]].map(([key, value, of, color, text], k) => <g key={key}><T x="520" y={64 + k * 92} anchor="start" size="s">{w(key)}</T><rect x="520" y={74 + k * 92} width="216" height="18" rx="9" fill="#e2e8f0" /><rect x="520" y={74 + k * 92} width={Math.min(216, (value / of) * 216)} height="18" rx="9" fill={color} /><T x="520" y={117 + k * 92} anchor="start">{text}</T></g>)}
      </Canvas>
      <Facts items={[{ label: w("gain"), value: `× ${number(s.load / h.force, 2)}`, color: red }, { label: w("pulled"), value: `${number(h.pulled)} m`, color: blue }, { label: w("work"), value: `${number(h.force, 1)} × ${n} = ${number(h.done)} J` }, { label: w("yield"), value: new Intl.NumberFormat(tool.locale, { style: "percent", maximumFractionDigits: 0 }).format(h.part) }]} />
    </>
  );
}

// A gear with its teeth; the middle of the first tooth points to the right.
const gearPath = (count, unit) => {
  const r = (count * unit) / 2;
  const [out, inn] = [r + unit * 0.9, r - unit * 1.1];
  const at = (far, a) => `${(Math.cos(a) * far).toFixed(1)} ${(Math.sin(a) * far).toFixed(1)}`;
  return `M${Array.from({ length: count }, (_, n) => { const a = (n * 2 * Math.PI) / count; const p = Math.PI / count; return [at(inn, a - p * 0.64), at(out, a - p * 0.3), at(out, a + p * 0.3), at(inn, a + p * 0.64)].join("L"); }).join("L")}Z`;
};
const paints = [["#60a5fa", "#1d4ed8"], ["#fbbf24", "#b45309"], ["#4ade80", "#15803d"]];
function Gear({ x, y, count, unit, turn, paint, id, label }) {
  const r = (count * unit) / 2;
  const holes = r > 46;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`rotate(${(turn * 180) / Math.PI})`}>
        <path d={gearPath(count, unit)} fill={`url(#${id})`} stroke={paint[1]} strokeWidth="2" strokeLinejoin="round" />
        {holes && Array.from({ length: 5 }, (_, n) => { const a = (n * 2 * Math.PI) / 5 + 0.6; return <circle key={n} cx={Math.cos(a) * r * 0.62} cy={Math.sin(a) * r * 0.62} r={r * 0.15} fill="#fff" opacity=".85" />; })}
        <circle cx={r - unit * 2.2} cy="0" r={Math.max(4, unit * 0.6)} fill="#dc2626" stroke="#fff" strokeWidth="1.5" />
      </g>
      <circle r={Math.max(15, r * 0.3)} fill="#fff" stroke={paint[1]} strokeWidth="2.5" /><T y="6" style={{ fontWeight: 800 }}>{label}</T>
    </g>
  );
}
// An arrow bent round a middle, showing the way it turns.
function Round({ x, y, r, way, color }) {
  const at = (deg) => [x + r * Math.cos((deg * Math.PI) / 180), y + r * Math.sin((deg * Math.PI) / 180)];
  const [from, to] = way > 0 ? [-125, -62] : [-55, -118];
  const [a, b] = [at(from), at(to)];
  const tip = at(to + way * (1000 / r));
  return <g><path d={`M${a}A${r} ${r} 0 0 ${way > 0 ? 1 : 0} ${b}`} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" /><Arrow x1={b[0]} y1={b[1]} x2={tip[0]} y2={tip[1]} color={color} width={5} head={17} /></g>;
}
function Gears({ s, tool, number, turns }) {
  const { w } = tool;
  const id = useName();
  const counts = s.count === "three" ? [s.a, s.b, s.c] : [s.a, s.b];
  const all = counts.reduce((sum, one) => sum + one, 0);
  const unit = Math.min(9, 690 / (all + 2), 240 / (Math.max(...counts) + 2));
  const angles = mesh(counts, turns * 2 * Math.PI);
  const speeds = gearSpeeds(counts, s.speed);
  const middle = 178;
  let x = 380 - (all * unit) / 2;
  const spots = counts.map((count) => { x += count * unit; return x - (count * unit) / 2; });
  const last = counts.at(-1);
  return (
    <>
      <p className="lab-sc-say" role="status"><b>{w("sayWays")}</b><span>{w(last > s.a ? "saySlow" : last < s.a ? "sayFast" : "saySame")}</span></p>
      <Canvas className="lab-me-main lab-me-wide" width={760} height={334} label={w("sceneGears")} style={{ background: "radial-gradient(#fff,#eef2f7)" }}>
        <defs>{paints.map((paint, n) => <Fade key={n} id={`${id}${n}`} colors={paint} down />)}</defs>
        {counts.map((count, n) => <g key={n}><Gear x={spots[n]} y={middle} count={count} unit={unit} turn={angles[n]} paint={paints[n]} id={`${id}${n}`} label={count} /><Round x={spots[n]} y={middle} r={(count * unit) / 2 + unit + 13} way={n % 2 ? -1 : 1} color={paints[n][1]} /></g>)}
      </Canvas>
      <Facts items={[...counts.map((count, n) => ({ key: String(n), label: w("gear", { n: n + 1 }), value: w("perMinute", { n: number(Math.abs(speeds[n])) }), color: paints[n][1] })), { label: w("turnGain"), value: `× ${number(last / s.a, 2)}`, color: violet }]} />
    </>
  );
}

function Chain({ s, tool, number, turns }) {
  const { w } = tool;
  const id = useName();
  const unit = 3.3;
  const [f, r] = [(s.front * unit) / 2, (s.rear * unit) / 2];
  const [bx, by, fx, fy] = [190, 172, 520, 196];
  const ratio = s.front / s.rear;
  const a = turns * 2 * Math.PI;
  const long = Math.hypot(fx - bx, fy - by);
  const tilt = Math.atan2(fy - by, fx - bx);
  // The chain touches both where the straight parts leave them.
  const off = Math.acos((r - f) / long);
  const touch = (x, y, radius, sign) => [x + radius * Math.cos(tilt + sign * off), y + radius * Math.sin(tilt + sign * off)];
  const [t1, t2, t3, t4] = [touch(bx, by, r, -1), touch(fx, fy, f, -1), touch(fx, fy, f, 1), touch(bx, by, r, 1)];
  const path = `M${t1}L${t2}A${f} ${f} 0 ${f > r ? 1 : 0} 1 ${t3}L${t4}A${r} ${r} 0 ${f > r ? 0 : 1} 1 ${t1}Z`;
  const shift = (a * f) % 12;
  const wheel = 134;
  const crank = (sign) => [fx + Math.cos(a) * 104 * sign, fy + Math.sin(a) * 104 * sign];
  const way = ratio * Math.PI * 0.7;
  return (
    <>
      <p className="lab-sc-say" role="status"><b>{w("sayChain")}</b><span>{w(ratio < 1.8 ? "hill" : "flat")}</span></p>
      <Canvas className="lab-me-main lab-me-wide" width={760} height={334} label={w("sceneChain")} style={{ background: "linear-gradient(#e0f2fe,#fff)" }}>
        <defs><Fade id={`${id}f`} colors={paints[0]} down /><Fade id={`${id}r`} colors={paints[1]} down /></defs>
        <rect y={by + wheel + 7} width="760" height="30" fill="#94a3b8" />{Array.from({ length: 10 }, (_, n) => <rect key={n} x={(((n * 90 - a * ratio * wheel) % 900) + 900) % 900 - 90} y={by + wheel + 15} width="44" height="5" rx="2.5" fill="#fff" />)}
        <circle cx={bx} cy={by} r={wheel} fill="none" stroke="#1e293b" strokeWidth="13" /><circle cx={bx} cy={by} r={wheel - 10} fill="none" stroke="#cbd5e1" strokeWidth="5" />
        <g transform={`rotate(${(a * ratio * 180) / Math.PI} ${bx} ${by})`}>{Array.from({ length: 14 }, (_, n) => { const at = (n * 2 * Math.PI) / 14; return <line key={n} x1={bx} y1={by} x2={bx + Math.cos(at) * (wheel - 12)} y2={by + Math.sin(at) * (wheel - 12)} stroke={n ? "#94a3b8" : red} strokeWidth={n ? 1.6 : 4} />; })}</g>
        <path d={`M${bx} ${by}L${fx - 60} 20M${bx} ${by}L${fx} ${fy}L${fx - 60} 20M${fx} ${fy}L740 40`} fill="none" stroke="#7c3aed" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" opacity=".28" />
        {[-1].map((sign) => <g key={sign}><line x1={fx} y1={fy} x2={crank(sign)[0]} y2={crank(sign)[1]} stroke="#94a3b8" strokeWidth="11" strokeLinecap="round" /><rect x={crank(sign)[0] - 24} y={crank(sign)[1] - 7} width="48" height="14" rx="5" fill="#64748b" /></g>)}
        <Gear x={bx} y={by} count={s.rear} unit={unit} turn={a * ratio} paint={paints[1]} id={`${id}r`} label="" /><Gear x={fx} y={fy} count={s.front} unit={unit} turn={a} paint={paints[0]} id={`${id}f`} label="" />
        <path d={path} fill="none" stroke="#334155" strokeWidth="7" strokeLinejoin="round" /><path d={path} fill="none" stroke="#e2e8f0" strokeWidth="3" strokeDasharray="6 6" strokeDashoffset={-shift} />
        <line x1={fx} y1={fy} x2={crank(1)[0]} y2={crank(1)[1]} stroke="#475569" strokeWidth="12" strokeLinecap="round" /><rect x={crank(1)[0] - 24} y={crank(1)[1] - 7} width="48" height="14" rx="5" fill="#1e293b" /><Screw x={fx} y={fy} r={9} /><Screw x={bx} y={by} r={7} />
        <T x={bx} y={by + r + 26} color="#b45309" halo>{s.rear}</T><T x={fx} y={fy + f + 26} color="#1d4ed8" halo>{s.front}</T>
        <T x="744" y={by + wheel - 12} anchor="end" size="l" color="#15803d" halo>{`${number((way * s.pedal * 60) / 1000)} km/sa`.replace("km/sa", tool.locale.startsWith("tr") ? "km/sa" : "km/h")}</T>
      </Canvas>
      <Facts items={[{ label: w("ratio"), value: `${s.front} ÷ ${s.rear} = ${number(ratio, 2)}` }, { label: w("wheel"), value: w("perMinute", { n: number(ratio * s.pedal, 0) }), color: amber }, { label: w("once"), value: `${number(way)} m`, color: blue }, { label: w("ride"), value: `${number((way * s.pedal) / 60)} m/s`, color: green }]} />
    </>
  );
}

export default function PulleysAndGears() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const now = serverNow();
  const t = pulledAt(s, now);
  const top = t >= tackles[s.system].ropes * RISE;
  const pulleys = s.mode === "pulleys";
  useRedraw(pulleys ? s.hoist.since !== null && !top : s.spin.since !== null);
  const end = top && s.hoist.since !== null && !tool.watching;
  useEffect(() => { if (end) act("rest"); }, [end, act]);
  const turns = elapsed(s.spin, now, rateOf(s));
  return (
    <Lab tool={tool} drag={pulleys ? { y: "load", parts: { rope: { y: { label: w("pulled"), value: t, set: (m) => act("rope", m), min: 0, max: tackles[s.system].ropes * RISE, span: (s.system === "movable" ? 368 : -368) / 62 } } } } : { x: { label: w("turnIt"), value: turns, set: (n) => act("turns", n), min: 0, max: 1e6, span: 1 }, y: s.mode === "gears" ? "speed" : "pedal" }} more={["own"]} hint={w(pulleys ? "hintPulleys" : "hintGears")} note={w("note")}>
      {pulleys ? <Pulleys s={s} tool={tool} number={number} t={t} /> : s.mode === "gears" ? <Gears s={s} tool={tool} number={number} turns={turns} /> : <Chain s={s} tool={tool} number={number} turns={turns} />}
    </Lab>
  );
}
