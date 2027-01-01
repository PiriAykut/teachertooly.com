/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./fields.css";
import { useEffect, useReducer, useRef, useState } from "react";
import { PiArrowsLeftRightBold, PiHandGrabbingBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, Handle, stillness, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { CLIPS, clipsOf, inducedAt, peakOf, pullOf, REACH, swingAt, swingSpeed, turningAt } from "./generator.logic";
import { clamp, elapsed, flag, goodClock, oneOf, paused, range, settings, started, stopped, within } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, T, useNumber } from "./scienceParts";

const words = {
  ...runWords, topic: ["Düzenek", "Set-Up"], electro: ["Elektromıknatıs", "Electromagnet"], moving: ["Hareketli Mıknatıs", "Moving Magnet"], turning: ["Jeneratör", "Generator"],
  amps: ["Akım (A)", "Current (A)"], turns: ["Sarım Sayısı", "Number Of Turns"], core: ["Demir Çekirdek", "Iron Core"], flip: ["Pili Ters Çevir", "Turn The Battery Round"], flipMagnet: ["Mıknatısı Ters Çevir", "Turn The Magnet Round"], field: ["Alan Çizgileri", "Field Lines"],
  coil: ["Bobinin Sarım Sayısı", "Turns Of The Coil"], rate: ["Hız (tur/s)", "Speed (turns/s)"], place: ["Mıknatısın Yeri", "Place Of The Magnet"],
  clips: ["Tutulan Ataş", "Clips Held"], strength: ["Mıknatısın Gücü (Sarım × Akım)", "Strength (Turns × Current)"], poles: ["Üst Kutup", "Top Pole"], now: ["Anlık Gerilim", "Voltage Now"], peak: ["En Büyük Gerilim", "Peak Voltage"], frequency: ["Frekans", "Frequency"], best: ["En Büyük Ölçülen", "Highest Measured"], bulb: ["Lamba", "Lamp"],
  electroText: ["Akım geçen bobin mıknatıs olur. Akım, sarım sayısı ve demir çekirdek onu güçlendirir; akım kesilince ataşlar düşer.", "A coil with a current is a magnet. More current, more turns and an iron core make it stronger; with no current the clips fall."],
  movingText: ["Mıknatıs bobine göre hareket ederken gerilim oluşur; durunca sıfır olur. Hızlı hareket ve çok sarım daha büyük gerilim verir.", "While the magnet moves past the coil there is a voltage; when it stops there is none. Faster movement and more turns give more."],
  turningText: ["Rüzgâr mıknatısı döndürür, bobinlerde yönü sürekli değişen gerilim oluşur: alternatif akım. Hareket enerjisi elektrik enerjisine dönüşür.", "The wind turns the magnet and the coils give a voltage that keeps changing direction: alternating current. Movement becomes electrical energy."],
  scene: ["Pile bağlı bobin, tuttuğu ataşlar", "A coil on a battery and the clips it holds"], sceneMoving: ["Bobin, mıknatıs, ölçü aleti ve lamba", "A coil, a magnet, a meter and a lamp"], sceneTurning: ["Rüzgâr gülünün döndürdüğü mıknatıs, iki bobin ve lamba", "A wind wheel turning a magnet between two coils, and a lamp"],
  drag: ["Mıknatıs: sağa sola sürükleyin", "Magnet: drag it left and right"], graph: ["Gerilim – Zaman", "Voltage – Time"], wind: ["Rüzgâr", "Wind"], dragHint: ["Mıknatısı elinizle de sürükleyebilirsiniz: yavaş ve hızlı deneyin.", "You can also drag the magnet by hand: try slowly and fast."],
  note: ["Ataş sayısı ve gerilimler örnek bir düzenek için yaklaşık hesaplanır. Gerçekte demir doyuma ulaşır, kuvvet sınırsız artmaz. Lambanın parlaklığı görülsün diye abartılmıştır. Ok ve noktalar akımın kabul edilen yönünü gösterir. Benzetimdir: evdeki prizle ya da güçlü mıknatıslarla denemeyin.", "The number of clips and the voltages are estimates for one example set-up. Real iron saturates, so the pull does not grow without end. The lamp is drawn brighter than it would be. Dots show the defined direction of current. This is a simulation: do not try it with a wall socket or strong magnets."],
};
const fields = settings({ topic: oneOf("electro", "moving", "turning"), amps: range(0, 3, 0.5), turns: range(10, 60, 10), core: flag, field: flag, coil: range(100, 600, 100), rate: range(0.5, 2, 0.5), place: range(-REACH, REACH) });
const cyclesOf = (s, now) => elapsed(s.clock, now, s.rate);
const placeOf = (s, now) => (s.clock.since === null ? s.place : Math.round(swingAt(cyclesOf(s, now))));
export const def = {
  id: "generator",
  words,
  initial: () => ({ topic: "electro", amps: 2, turns: 40, core: true, field: true, flipped: false, coil: 300, rate: 1, turned: false, place: -REACH, clock: stopped(0) }),
  check: (s) => (fields.check(s) && typeof s.flipped === "boolean" && typeof s.turned === "boolean" && goodClock(s.clock) && within(s.clock.at, 0, 1e12) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    switch (action) {
      // The swing goes on from where the hand left the magnet.
      case "start": return s.clock.since !== null ? s : { ...s, clock: started(s.topic === "moving" ? stopped(Math.acos(clamp(-s.place / REACH, -1, 1)) / (2 * Math.PI)) : s.clock, now) };
      case "pause": return s.clock.since === null ? s : { ...s, place: placeOf(s, now), clock: paused(s.clock, now, s.rate) };
      case "place": { const place = fields.put(s, action, value); return Number.isFinite(value) && (place !== s || s.clock.since !== null) ? { ...place, clock: stopped(0) } : s; }
      case "rate": { const next = fields.put(s, action, value); return next === s || s.clock.since === null ? next : { ...next, clock: started(paused(s.clock, now, s.rate), now) }; }
      case "topic": { const next = fields.put(s, action, value); return next === s ? s : { ...next, place: -REACH, clock: value === "electro" ? stopped(0) : started(stopped(0), now) }; }
      case "flip": return { ...s, flipped: !s.flipped };
      case "flipMagnet": return { ...s, turned: !s.turned };
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["topic"]),
    ...(s.topic === "electro" ? [{ id: "flip", type: "button", label: w("flip"), icon: PiArrowsLeftRightBold }, ...fields.controls(s, w, ["core", "field", "amps", "turns"])] : [
      runButton(w, s.clock.since !== null),
      ...(s.topic === "moving" ? [{ id: "flipMagnet", type: "button", label: w("flipMagnet"), icon: PiArrowsLeftRightBold }] : []),
      ...fields.controls(s, w, ["rate", "coil"]),
      ...(s.topic === "moving" ? [{ ...fields.controls(s, w, ["place"])[0], value: placeOf(s, serverNow()), step: 5 }] : []),
    ]),
  ],
};

const [NORTH, SOUTH] = ["#dc2626", "#2563eb"];
const Gloss = ({ id, flat = false }) => <linearGradient id={id} x1="0" x2={flat ? 0 : 1} y1="0" y2={flat ? 1 : 0}><stop offset="0" stopColor="#000" stopOpacity=".28" /><stop offset=".3" stopColor="#fff" stopOpacity=".45" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".3" /></linearGradient>;
function Clip({ x, y, turn = 0 }) {
  return <g transform={`translate(${x} ${y}) rotate(${turn})`}><path d="M-5 -12V12a5 5 0 0 0 10 0V-15a7.5 7.5 0 0 0 -15 0" transform="translate(2 1)" fill="none" stroke="#64748b" strokeWidth="2.6" strokeLinecap="round" /></g>;
}
// Clips hang from the pole in short chains; the others lie in the dish.
const hung = Array.from({ length: CLIPS }, (_, n) => { const chain = [2, 1, 3, 0, 4][n % 5]; return [(chain - 2) * 15, 24 + Math.floor(n / 5) * 27, (chain - 2) * -5]; });
const lying = Array.from({ length: CLIPS }, (_, n) => [-110 + ((n * 47) % 220), (n % 3) * 7, 70 + ((n * 37) % 50)]);

function Electro({ tool }) {
  const { state: s, w } = tool;
  const number = useNumber(tool);
  const [X, TOP, LONG] = [380, 62, 148];
  const held = clipsOf(s);
  const rings = s.turns / 5;
  const gap = (LONG - 20) / rings;
  // Front of the windings left to right: seen from above the current goes round anticlockwise, so the top is the north pole.
  const up = !s.flipped;
  const power = Math.min(1, pullOf(s) / CLIPS);
  const on = s.amps > 0;
  const moved = useRef(0);
  const [, draw] = useReducer((n) => n + 1, 0);
  useFrame(on && !stillness(), (seconds) => { moved.current = (moved.current + seconds * (0.25 + s.amps * 0.35)) % 1; draw(); });
  const part = up ? moved.current : 1 - moved.current;
  const loop = (side, wide, tall) => `M${X + side * 12} ${TOP - 4}C${X + side * wide} ${TOP - tall} ${X + side * wide} ${TOP + LONG + tall} ${X + side * 12} ${TOP + LONG + 4}`;
  return (
    <Canvas width={760} height={366} label={w("scene")}>
      <defs><Gloss id="lab-fi-iron" /><Gloss id="lab-fi-cell" flat /><linearGradient id="lab-fi-copper" x1="0" x2="1"><stop offset="0" stopColor="#7c3a12" /><stop offset=".35" stopColor="#f6a667" /><stop offset=".7" stopColor="#c8692e" /><stop offset="1" stopColor="#7c3a12" /></linearGradient></defs>
      <rect width="760" height="366" fill="#f6f9fd" />
      {s.field && on && [[95, 62], [165, 108], [250, 150]].map(([wide, tall], n) => [-1, 1].map((side) => {
        const middle = X + side * (12 * 0.25 + wide * 0.75);
        return <g key={`${n}${side}`} opacity={0.18 + 0.8 * Math.max(0, Math.min(1, (s.core ? 0.35 : 0.12) + power - n * 0.2))}><path d={loop(side, wide, tall)} fill="none" stroke="#0891b2" strokeWidth="2.6" /><path d={up ? `M${middle} ${TOP + LONG / 2 + 9}l-8 -16h16z` : `M${middle} ${TOP + LONG / 2 - 9}l-8 16h16z`} fill="#0891b2" /></g>;
      }))}
      {/* battery and wires */}
      <path d={`M${X - 34} ${TOP + 14}H130V96M130 190V${TOP + LONG - 6}H${X - 34}`} fill="none" stroke="#b45309" strokeWidth="5" strokeLinejoin="round" />
      <g transform={`translate(130 ${TOP + 78}) scale(1 ${s.flipped ? -1 : 1})`} style={{ transition: "transform .4s" }}>
        <rect x="-13" y="-58" width="26" height="12" rx="3" fill="#94a3b8" /><rect x="-32" y="-48" width="64" height="104" rx="10" fill="#1f2937" /><rect x="-32" y="-48" width="64" height="36" rx="10" fill="#f59e0b" /><rect x="-32" y="-48" width="64" height="104" rx="10" fill="url(#lab-fi-iron)" />
        <path d="M-9 -30H9M0 -39V-21M-9 38H9" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
      </g>
      <T x="130" y="252" size="l">{`${number(s.amps)} A`}</T>
      {/* core and coil */}
      {s.core ? <><rect x={X - 24} y={TOP - 18} width="48" height={LONG + 36} rx="6" fill="#9aa6b5" stroke="#475569" strokeWidth="2" /><rect x={X - 24} y={TOP - 18} width="48" height={LONG + 36} rx="6" fill="url(#lab-fi-iron)" /></> : <rect x={X - 24} y={TOP - 6} width="48" height={LONG + 12} rx="6" fill="#fff" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="6 5" />}
      {Array.from({ length: rings }, (_, n) => {
        const y = TOP + 14 + n * gap;
        return <g key={n}><path d={`M${X - 34} ${y}C${X - 30} ${y + 9} ${X + 30} ${y + 9 + gap * 0.4} ${X + 34} ${y + gap * 0.5}`} fill="none" stroke="url(#lab-fi-copper)" strokeWidth={Math.min(9, gap * 0.78)} strokeLinecap="round" />{on && [0, 0.5].map((more) => { const t = (part + more) % 1; return <circle key={more} cx={X - 30 + t * 60} cy={y + 5 + Math.sin(t * Math.PI) * 2.5 + t * gap * 0.4} r="3.4" fill="#fef08a" />; })}</g>;
      })}
      {on && [[TOP - 40, up], [TOP + LONG - 2, !up]].map(([y, north], n) => <g key={n} transform={`translate(${X + 58} ${y + (n ? 18 : 12)})`}><circle r="17" fill={north ? NORTH : SOUTH} /><T y="7" color="#fff" style={{ fontWeight: 800, fontSize: 20 }}>{north ? "N" : "S"}</T></g>)}
      <path d={`M${X - 150} 336H${X + 150}Q${X + 140} 358 ${X + 110} 358H${X - 110}Q${X - 140} 358 ${X - 150} 336Z`} fill="#dbe4ee" stroke="#94a3b8" strokeWidth="2" />
      {lying.map(([x, y, turn], n) => { const on2 = n < held; const [hx, hy, ht] = hung[n]; return <g key={n} style={{ transform: on2 ? `translate(${X + hx}px, ${TOP + LONG + hy + 6}px) rotate(${ht}deg)` : `translate(${X + x}px, ${330 - y}px) rotate(${turn}deg)`, transition: `transform ${on2 ? 0.5 : 0.6}s ${n * 25}ms ${on2 ? "ease-out" : "cubic-bezier(.5,0,.9,.6)"}` }}><Clip x={0} y={0} /></g>; })}
      {/* strength */}
      <g transform="translate(690 44)"><rect x="-15" width="30" height="246" rx="15" fill="#e2e8f0" /><rect x="-15" y={246 - Math.max(0.02, power) * 246} width="30" height={Math.max(0.02, power) * 246} rx="15" fill="rgb(var(--brand-600))" style={{ transition: "all .4s" }} /><T y="278" size="l">{held}</T><T x="62" y="302" anchor="end" size="s" soft>{w("clips")}</T></g>
    </Canvas>
  );
}

// A meter with zero in the middle.
function Galvo({ x, y, value, end }) {
  const a = clamp(value / end, -1.05, 1.05) * 52;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-76" y="-58" width="152" height="106" rx="16" fill="#334155" /><rect x="-66" y="-49" width="132" height="76" rx="9" fill="#fffdf5" />
      {[-52, -39, -26, -13, 0, 13, 26, 39, 52].map((one) => <line key={one} y1="-62" y2={one % 26 ? -55 : -50} transform={`translate(0 24) rotate(${one})`} stroke="#475569" strokeWidth="2" />)}
      <T x="-50" y="18" size="s">−</T><T x="50" y="18" size="s">+</T>
      <line y2="-56" transform={`translate(0 24) rotate(${a.toFixed(1)})`} stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" /><circle cy="24" r="6" fill="#334155" /><T y="42" size="s" color="#fff">V</T>
    </g>
  );
}
function Lamp({ x, y, light }) {
  const on = clamp(light, 0, 1);
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={30 + on * 48} fill="#fde047" opacity={on * 0.4} /><circle r={26 + on * 24} fill="#fef08a" opacity={on * 0.7} />
      <path d="M-13 20C-13 10 -25 4 -25 -10a25 25 0 0 1 50 0C25 4 13 10 13 20Z" fill={`rgb(255 ${Math.round(252 - on * 12)} ${Math.round(240 - on * 140)})`} stroke="#64748b" strokeWidth="2.5" />
      <path d="M-7 18V2L-10 -8L-4 -2L0 -9L4 -2L10 -8L7 2V18" fill="none" stroke={on > 0.05 ? "#ea580c" : "#94a3b8"} strokeWidth="2.5" strokeLinejoin="round" /><rect x="-13" y="20" width="26" height="20" rx="4" fill="#94a3b8" stroke="#64748b" strokeWidth="2" /><path d="M-13 27H13M-13 33H13" stroke="#64748b" strokeWidth="2" />
    </g>
  );
}
// The last seconds of the voltage. `log`: [seconds ago, volts].
const SPAN = 5;
function Trace({ x, y, width, height, log, end, title }) {
  const Y = (volts) => y + height / 2 - (clamp(volts / end, -1, 1) * height) / 2;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx="12" fill="#0f2532" />
      {[0.25, 0.5, 0.75].map((part) => <path key={part} d={`M${x} ${y + part * height}h${width}`} stroke="#ffffff" strokeWidth={part === 0.5 ? 2 : 1} opacity={part === 0.5 ? 0.5 : 0.15} />)}
      {[1, 2, 3, 4].map((second) => <path key={second} d={`M${x + (second / SPAN) * width} ${y}v${height}`} stroke="#fff" opacity=".15" />)}
      <polyline points={log.map(([ago, volts]) => `${(x + width - (ago / SPAN) * width).toFixed(1)},${Y(volts).toFixed(1)}`).join(" ")} fill="none" stroke="#5eead4" strokeWidth="3.5" strokeLinejoin="round" />
      <T x={x + 12} y={y + 20} anchor="start" size="s" color="#cbd5e1">{title}</T>
      <T x={x + width - 8} y={y + 20} anchor="end" size="s" color="#94a3b8">{`+${end} V`}</T><T x={x + width - 8} y={y + height - 8} anchor="end" size="s" color="#94a3b8">{`−${end} V`}</T>
    </g>
  );
}

const MID = 256; // the coil's middle
function Winding({ x, y, width, height, count, front = true }) {
  const step = width / count;
  return Array.from({ length: count }, (_, n) => { const at = x + step * (n + 0.5); return <path key={n} d={front ? `M${at} ${y}C${at + 15} ${y + height * 0.2} ${at + 15} ${y + height * 0.8} ${at} ${y + height}` : `M${at} ${y}C${at - 15} ${y + height * 0.2} ${at - 15} ${y + height * 0.8} ${at} ${y + height}`} fill="none" stroke={front ? "url(#lab-fi-wire)" : "#8a4a1c"} strokeWidth={Math.min(8, step * 0.66)} />; });
}
const WireInk = () => <linearGradient id="lab-fi-wire" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#8a3f14" /><stop offset=".3" stopColor="#f6b07a" /><stop offset=".7" stopColor="#c8692e" /><stop offset="1" stopColor="#7c3a12" /></linearGradient>;

function Moving({ tool, place, volts, log, end, onGrab }) {
  const { state: s, act, w } = tool;
  const grab = useRef(0);
  const point = (kind, at) => {
    if (kind === "down") { if (Math.abs(at.x - MID - place) > 84 || Math.abs(at.y - 120) > 50) return false; grab.current = at.x - MID - place; onGrab(true); act("place", place); return true; }
    if (kind === "move") act("place", at.x - MID - grab.current);
    else onGrab(false);
    return true;
  };
  return (
    <Canvas width={760} height={370} label={w("sceneMoving")} onPoint={tool.watching ? undefined : point}>
      <defs><WireInk /><Gloss id="lab-fi-bar" flat /></defs>
      <rect width="760" height="370" fill="#f6f9fd" /><path d="M20 176H500" stroke="#d6dfe9" strokeWidth="6" strokeLinecap="round" />
      <path d={`M${MID - 62} 190V222H698V120M${MID + 62} 190V206H682V120M560 160V206M620 160V222`} fill="none" stroke="#b45309" strokeWidth="5" strokeLinejoin="round" />
      <g><Winding x={MID - 66} y={52} width={132} height={140} count={4 + s.coil / 50} front={false} /></g>
      <Handle x={MID + place} y={120} label={w("drag")} onKey={(dx) => act("place", clamp(place + dx * 15, -REACH, REACH))}>
        <g transform={s.turned ? "scale(-1 1)" : undefined}><rect x="-80" y="-25" width="80" height="50" rx="7" fill={SOUTH} /><rect width="80" y="-25" height="50" rx="7" fill={NORTH} /><rect x="-10" y="-25" width="20" height="50" fill={SOUTH} /><rect width="12" y="-25" height="50" fill={NORTH} /><rect x="-80" y="-25" width="160" height="50" rx="7" fill="url(#lab-fi-bar)" /></g>
        <T x={-56} y="9" color="#fff" style={{ fontWeight: 800, fontSize: 26 }}>{s.turned ? "N" : "S"}</T><T x={56} y="9" color="#fff" style={{ fontWeight: 800, fontSize: 26 }}>{s.turned ? "S" : "N"}</T>
      </Handle>
      <g pointerEvents="none"><Winding x={MID - 66} y={52} width={132} height={140} count={4 + s.coil / 50} /></g>
      <Arrow x1={MID + place - 34} y1={36} x2={MID + place + 34} y2={36} color="#64748b" width={4} head={13} /><Arrow x1={MID + place + 34} y1={36} x2={MID + place - 34} y2={36} color="#64748b" width={4} head={13} />
      <Lamp x={690} y={86} light={Math.abs(volts) / end} />
      <Galvo x={590} y={122} value={volts} end={end} />
      <Trace x={20} y={240} width={720} height={118} log={log} end={end} title={w("graph")} />
    </Canvas>
  );
}

function Turning({ tool, cycles, volts, log, end }) {
  const { state: s, w } = tool;
  const angle = (cycles % 1) * 360;
  const X = 330;
  const Y = 116;
  return (
    <Canvas width={760} height={370} label={w("sceneTurning")}>
      <defs><WireInk /><Gloss id="lab-fi-bar2" flat /></defs>
      <rect width="760" height="370" fill="#f6f9fd" />
      {/* the wheel and the belt to the magnet */}
      <path d={`M92 ${Y - 13}H${X}M92 ${Y + 13}H${X}`} stroke="#94a3b8" strokeWidth="3.5" strokeDasharray="10 6" strokeDashoffset={-(cycles % 1) * 80} opacity=".8" />
      <path d={`M86 ${Y}L78 226H106L98 ${Y}Z`} fill="#cbd5e1" stroke="#94a3b8" strokeWidth="2" />
      <g transform={`translate(92 ${Y}) rotate(${angle.toFixed(1)})`}>{[0, 120, 240].map((one) => <path key={one} transform={`rotate(${one})`} d="M-5 0C-15 -26 -12 -66 1 -94C10 -66 9 -24 5 0Z" fill="#fff" stroke="#64748b" strokeWidth="2.5" />)}<circle r="11" fill="#475569" /></g>
      {[34, 62, 160, 196].map((y, n) => <path key={y} d={`M${6 + n * 3} ${y}q9 -8 18 0t18 0`} fill="none" stroke="#7dd3fc" strokeWidth="4" strokeLinecap="round" />)}
      {/* two coils on an iron yoke and the magnet between them */}
      <path d={`M${X - 132} ${Y - 20}V12H${X + 132}V${Y - 20}`} fill="none" stroke="#a3afbd" strokeWidth="22" strokeLinejoin="round" />
      {[-1, 1].map((side) => <g key={side}><rect x={side < 0 ? X - 143 : X + 72} y={Y - 24} width="71" height="48" fill="#a3afbd" /><Winding x={side < 0 ? X - 138 : X + 82} y={Y - 36} width={56} height={72} count={3 + s.coil / 100} /></g>)}
      <g transform={`translate(${X} ${Y}) rotate(${angle.toFixed(1)})`}><rect x="-62" y="-22" width="62" height="44" rx="8" fill={SOUTH} /><rect width="62" y="-22" height="44" rx="8" fill={NORTH} /><rect x="-12" y="-22" width="13" height="44" fill={SOUTH} /><rect width="12" y="-22" height="44" fill={NORTH} /><rect x="-62" y="-22" width="124" height="44" rx="8" fill="url(#lab-fi-bar2)" /><T x="-40" y="9" color="#fff" style={{ fontWeight: 800, fontSize: 24 }}>S</T><T x="40" y="9" color="#fff" style={{ fontWeight: 800, fontSize: 24 }}>N</T><circle r="9" fill="#1e293b" stroke="#fff" strokeWidth="2.5" /></g>
      <path d={`M${X - 134} ${Y + 34}V224H706V120M${X - 86} ${Y + 34}V192H${X + 86}V${Y + 34}M${X + 134} ${Y + 34}V208H690V120M560 ${Y + 40}V208M610 ${Y + 40}V224`} fill="none" stroke="#b45309" strokeWidth="5" strokeLinejoin="round" />
      <Lamp x={698} y={86} light={Math.abs(volts) / end} />
      <Galvo x={582} y={Y} value={volts} end={end} />
      <Trace x={20} y={240} width={720} height={118} log={log} end={end} title={w("graph")} />
    </Canvas>
  );
}

// Both generators: what is measured now and was in the last seconds.
function Making({ tool }) {
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const [, draw] = useReducer((n) => n + 1, 0);
  const [held, setHeld] = useState(false);
  const log = useRef([]);
  const last = useRef(null);
  const calm = useRef(0);
  const now = serverNow();
  const running = s.clock.since !== null;
  const cycles = cyclesOf(s, now);
  const turning = s.topic === "turning";
  const place = running ? swingAt(cycles) : s.place;
  const side = s.turned ? -1 : 1;
  const exact = (c) => (turning ? turningAt(c, s.coil, s.rate) : inducedAt(swingAt(c), swingSpeed(c, s.rate), s.coil, side));
  // By hand: how fast it was moved since the last picture.
  const hand = useRef(0);
  const volts = running ? exact(cycles) : hand.current;
  const end = turning ? (peakOf(s.coil, s.rate) > 0.8 ? 1.6 : 0.8) : 0.8;
  const busy = running || held || calm.current < SPAN;
  useFrame(!stillness(), (seconds) => {
    if (!running && !turning) {
      const v = last.current === null ? 0 : clamp((s.place - last.current) / Math.max(0.008, seconds), -4000, 4000);
      hand.current += (inducedAt(s.place, v, s.coil, side) - hand.current) * 0.35;
      if (Math.abs(hand.current) < 0.0005) hand.current = 0;
    } else hand.current = 0;
    last.current = running ? null : s.place;
    calm.current = running || hand.current ? 0 : calm.current + seconds;
    if (!busy && calm.current > SPAN) return;
    log.current = [[0, volts], ...log.current.map(([ago, one]) => [ago + seconds, one])].filter(([ago]) => ago <= SPAN);
    draw();
  });
  useEffect(() => { calm.current = 0; }, [s.place, s.topic]);
  // The first picture already has a curve: what it would have been.
  const filled = useRef("");
  const key = `${s.topic}${running}`;
  if (filled.current !== key) {
    filled.current = key;
    if (running) log.current = Array.from({ length: 200 }, (_, n) => { const ago = (n / 199) * SPAN; return [ago, exact(cycles - ago * s.rate)]; });
  }
  const parts = { tool, log: log.current, end, volts };
  const best = Math.max(0, ...log.current.map(([, one]) => Math.abs(one)));
  return (
    <>
      {turning ? <Turning {...parts} cycles={cycles} /> : <Moving {...parts} place={place} onGrab={setHeld} act={act} />}
      <Facts items={[{ label: w("now"), value: `${number(volts, 2)} V`, color: "#dc2626" }, turning ? { label: w("peak"), value: `${number(peakOf(s.coil, s.rate), 2)} V` } : { label: w("best"), value: `${number(best, 2)} V` }, turning && { label: w("frequency"), value: `${number(s.rate)} Hz` }, { label: w("coil"), value: s.coil }]} />
    </>
  );
}

export default function Generator() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const number = useNumber(tool);
  return (
    <Lab tool={tool} drag={s.topic === "electro" ? { x: "amps", y: "turns" } : { y: "rate" }} without={["place"]} hint={s.topic === "moving" ? <><PiHandGrabbingBold aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px" }} />{` ${w("dragHint")}`}</> : null} note={w("note")}>
      <p className="lab-sc-say" role="status"><span>{w(`${s.topic}Text`)}</span></p>
      {s.topic === "electro" ? <><Electro tool={tool} /><Facts items={[{ label: w("strength"), value: `${s.turns} × ${number(s.amps)} = ${number(s.turns * s.amps)}` }, { label: w("clips"), value: clipsOf(s) }, { label: w("poles"), value: s.amps ? (s.flipped ? "S" : "N") : "—", color: s.amps ? (s.flipped ? SOUTH : NORTH) : undefined }]} /></> : <Making tool={tool} />}
    </Lab>
  );
}
