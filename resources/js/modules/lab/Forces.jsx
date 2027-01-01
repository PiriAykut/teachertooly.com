/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect } from "react";
import { PiArrowCounterClockwiseBold, PiHandPalmBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { slide, surfaces } from "./mechanics.logic";
import { amber, blue, Fade, green, red, useName, violet } from "./mechanicsParts";
import { flag, oneOf, range, settings, within } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords, rewind: ["Başa Al", "Back To Start"], release: ["İtmeyi Bırak", "Stop Pushing"],
  surface: ["Yüzey", "Surface"], none: ["Sürtünmesiz", "Frictionless"], ice: ["Buz", "Ice"], wood: ["Tahta", "Wood"], carpet: ["Halı", "Carpet"], concrete: ["Beton", "Concrete"], rubber: ["Lastik", "Rubber"],
  force: ["İtme Kuvveti (N)", "Push (N)"], mass: ["Kütle (kg)", "Mass (kg)"], angle: ["Eğim Açısı (°)", "Slope (°)"], arrows: ["Kuvvetleri Göster", "Show Forces"], parts: ["Ağırlığın Bileşenleri", "Parts Of The Weight"],
  push: ["İtme", "Push"], friction: ["Sürtünme", "Friction"], weight: ["Ağırlık", "Weight"], normal: ["Yüzeyin Tepkisi", "Normal Force"], net: ["Net Kuvvet", "Net Force"], acceleration: ["İvme", "Acceleration"], speed: ["Hız", "Velocity"], way: ["Yer Değiştirme", "Displacement"], most: ["En Büyük Statik Sürtünme", "Largest Static Friction"],
  rest: ["Kutu Duruyor", "The Box Is At Rest"], restText: ["Kuvvetler dengede: statik sürtünme kaymayı önlüyor.", "The forces balance: static friction keeps it from sliding."], restNone: ["Kutuya yatay bir kuvvet etki etmiyor.", "No force acts along the surface."],
  faster: ["Hızlanıyor", "Speeding Up"], fasterText: ["Net kuvvet hareket yönünde.", "The net force points the way it moves."], slower: ["Yavaşlıyor", "Slowing Down"], slowerText: ["Net kuvvet harekete ters yönde.", "The net force points against the motion."], steady: ["Sabit Hızla Gidiyor", "Steady Velocity"], steadyText: ["Net kuvvet sıfır: hız değişmez.", "No net force: the velocity does not change."],
  limit: ["Kutu çok hızlandı; deney durduruldu. Başa alıp yeniden deneyin.", "The box got very fast, so the experiment stopped. Go back to the start and try again."],
  scene: ["Eğimi değişen yüzeyde itilen kutu", "A box pushed on a surface that can be tilted"], hint: ["Eksi kuvvet kutuyu sola iter. Kaymaya başlatmak, kaymayı sürdürmekten daha zordur.", "A negative force pushes to the left. Starting to slide is harder than keeping sliding."],
  note: ["Ahşap bir kutu için yaklaşık sürtünme katsayıları kullanılır (statik / kinetik): buz 0,10 / 0,05; tahta 0,40 / 0,25; halı 0,55 / 0,40; beton 0,62 / 0,50; lastik 0,90 / 0,70. Kuvvet yüzeye paralel uygulanır, hava direnci ve kutunun devrilmesi katılmaz, g = 9,81 m/s². Okların boyları aynı anda birbirine göre ölçeklidir.", "Approximate friction coefficients for a wooden box (static / kinetic): ice 0.10 / 0.05, wood 0.40 / 0.25, carpet 0.55 / 0.40, concrete 0.62 / 0.50, rubber 0.90 / 0.70. The push is parallel to the surface; air drag and tipping over are left out, g = 9.81 m/s². At any moment the arrows are to scale with each other."],
};
const fields = settings({ surface: oneOf(...Object.keys(surfaces)), force: range(-400, 400, 10), mass: range(5, 60, 5), angle: range(0, 35, 1), arrows: flag, parts: flag });
const FAST = 30; // m/s
const nowOf = (s, now) => slide(s, s.x, s.v, s.since === null ? 0 : Math.max(0, now - s.since) / 1000);

export const def = {
  id: "forces",
  words,
  initial: () => ({ surface: "wood", force: 90, mass: 20, angle: 0, arrows: true, parts: false, x: 0, v: 0, since: serverNow() }),
  check: (s) => (fields.check(s) && within(s.x, -1e7, 1e7) && within(s.v, -1e5, 1e5) && (s.since === null || within(s.since, 0, 1e15)) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const settled = (running = s.since !== null) => { const { x, v } = nowOf(s, now); const fast = Math.abs(v) > FAST; return { ...s, x: fast ? Math.max(-1e6, Math.min(1e6, x)) : x, v: fast ? Math.sign(v) * FAST : v, since: running ? now : null }; };
    switch (action) {
      case "start": return s.since !== null ? s : Math.abs(s.v) >= FAST ? { ...s, x: 0, v: 0, since: now } : { ...s, since: now };
      case "pause": return s.since === null ? s : settled(false);
      case "rewind": return { ...s, x: 0, v: 0, since: s.since === null ? null : now };
      case "release": return s.force ? { ...settled(), force: 0 } : s;
      default: {
        const next = fields.put(s, action, value);
        if (next === s || action === "arrows" || action === "parts") return next;
        return { ...settled(), [action]: next[action] };
      }
    }
  },
  controls: (s, w) => [
    runButton(w, s.since !== null),
    { id: "release", type: "button", label: w("release"), icon: PiHandPalmBold, disabled: !s.force },
    { id: "rewind", type: "button", label: w("rewind"), icon: PiArrowCounterClockwiseBold },
    ...fields.controls(s, w, ["surface", "force", "mass", "angle", "arrows", "parts"]),
  ],
};

const looks = { none: ["#e0f2fe", "#bae6fd"], ice: ["#cfefff", "#7cc4e6"], wood: ["#d9a566", "#9a6a33"], carpet: ["#c084a8", "#86476c"], concrete: ["#b6bec9", "#7b8794"], rubber: ["#64748b", "#334155"] };
const M = 46; // units for a metre
// Where something that comes by again and again stands now.
const passing = (n, gap, moved, count) => ((((n * gap - moved) % (gap * count)) + gap * count) % (gap * count)) - gap;

// Someone who pushes the box to the right (mirrored for the left); the legs follow the way walked.
function Pusher({ walked, lean }) {
  const swing = Math.sin(walked * 2.6) * 15;
  const limb = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
  return (
    <g>
      <path d={`M-50 -48L${-52 - swing} -24L${-68 - swing} 0`} {...limb} stroke="#1e3a8a" strokeWidth="11" /><path d={`M-50 -48L${-46 + swing} -24L${-62 + swing} 0`} {...limb} stroke="#1d4ed8" strokeWidth="11" />
      <path d={`M-50 -50L${-34 - lean} -86`} {...limb} stroke="#f59e0b" strokeWidth="18" />
      <path d={`M${-34 - lean} -84L-18 -66L-2 -62`} {...limb} stroke="#d97706" strokeWidth="8" /><circle cx={-27 - lean} cy="-106" r="12" fill="#f5c9a3" stroke="#b98355" strokeWidth="1.5" /><path d={`M${-39 - lean} -108a12 12 0 0 1 22 -6q-8 -2 -12 2q-4 6 -10 4`} fill="#5b3a1e" />
    </g>
  );
}

export default function Forces() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const id = useName();
  const at = nowOf(s, serverNow());
  const fast = Math.abs(at.v) >= FAST;
  useRedraw(s.since !== null && !fast && (at.v !== 0 || at.a !== 0));
  useEffect(() => { if (fast && s.since !== null && !tool.watching) act("pause"); }, [fast, s.since, tool.watching, act]);
  const moving = at.v !== 0 || at.a !== 0;
  const say = fast ? null : !moving ? "rest" : Math.abs(at.net) < 1e-6 ? "steady" : at.net * (at.v || at.net) > 0 ? "faster" : "slower";
  const size = 56 + s.mass * 0.75;
  const [cx, ground] = [380, 232];
  const weight = s.mass * 9.81;
  const k = 104 / Math.max(weight, Math.abs(s.force), 60);
  const [pale, deep] = looks[s.surface];
  const moved = at.x * M;
  const a = (s.angle * Math.PI) / 180;
  const foot = [cx, ground];
  const mid = [cx - Math.sin(a) * (size / 2), ground - Math.cos(a) * (size / 2)];
  const side = Math.sign(s.force);
  // Names stay level while the scene is tilted.
  const label = (x, y, text, color, anchor = "middle") => { const [dx, dy] = [x - foot[0], y - foot[1]]; return <T x={foot[0] + dx * Math.cos(a) + dy * Math.sin(a)} y={foot[1] - dx * Math.sin(a) + dy * Math.cos(a)} anchor={anchor} color={color} halo>{text}</T>; };
  return (
    <Lab tool={tool} drag={{ x: { id: "force", span: 800 }, y: { id: "angle", span: 50 } }} more={["arrows", "parts"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status">{say ? <><b>{w(say)}</b><span>{w(say === "rest" && !s.force && !s.angle ? "restNone" : `${say}Text`)}</span></> : <span>{w("limit")}</span>}</p>
      <Canvas className="lab-me-main lab-me-wide" width={760} height={330} label={w("scene")}>
        <defs><Fade id={`${id}s`} colors={["#e0f2fe", "#f8fafc"]} down /><Fade id={`${id}g`} colors={[pale, deep]} down /><Fade id={`${id}b`} colors={["#e8bd84", "#c98f4c"]} down /></defs>
        <rect width="760" height="330" fill={`url(#${id}s)`} />
        {[0, 1, 2, 3].map((n) => <path key={n} d="M0 300q50 -120 130 -60q60 -70 130 0q50 20 60 60z" transform={`translate(${passing(n, 300, moved * 0.12, 4)} -30)`} fill="#cdebd6" />)}
        <g transform={`rotate(${-s.angle} ${foot[0]} ${foot[1]})`}>
          <rect x="-200" y={ground} width="1160" height="460" fill={`url(#${id}g)`} /><line x1="-200" x2="960" y1={ground} y2={ground} stroke={deep} strokeWidth="4" />
          {Array.from({ length: 24 }, (_, n) => { const x = passing(n, M, moved, 24) - 140; return <rect key={n} x={x} y={ground + 12} width={M * 0.45} height="5" rx="2.5" fill="#fff" opacity=".55" />; })}
          {s.surface !== "none" && s.surface !== "ice" && Array.from({ length: 70 }, (_, n) => <circle key={n} cx={passing(n, 15.77, moved, 70) - 140} cy={ground + 3 + (n % 4) * 2} r={1 + surfaces[s.surface][1] * 2.6} fill={deep} />)}
          {Array.from({ length: 5 }, (_, n) => { const metre = Math.round((at.x + (passing(n, 5 * M, moved, 5) - 0) / M) / 5) * 5; const x = cx + (metre - at.x) * M; return Math.abs(x - cx) < 560 && <g key={n}><line x1={x} x2={x} y1={ground} y2={ground - 26} stroke="#64748b" strokeWidth="3" /><rect x={x - 25} y={ground - 48} width="50" height="24" rx="6" fill="#fff" stroke="#64748b" strokeWidth="2" /><T x={x} y={ground - 31} size="s" className="lab-sc-wide">{`${number(metre)} m`}</T></g>; })}
          {side !== 0 && <g transform={`translate(${cx - (side * size) / 2} ${ground}) scale(${side} 1)`}><Pusher walked={at.x * side} lean={Math.min(6, Math.abs(s.force) / 60)} /></g>}
          <rect x={cx - size / 2} y={ground - size} width={size} height={size} rx="6" fill={`url(#${id}b)`} stroke="#8a5f2c" strokeWidth="4" />
          <path d={`M${cx - size / 2 + 8} ${ground - size + 8}L${cx + size / 2 - 8} ${ground - 8}M${cx - size / 2 + 2} ${ground - size + 12}H${cx + size / 2 - 2}M${cx - size / 2 + 2} ${ground - 12}H${cx + size / 2 - 2}`} stroke="#8a5f2c" strokeWidth="3" opacity=".5" />
          {s.arrows && <>
            {side !== 0 && <Arrow x1={cx + (side * size) / 2} x2={cx + (side * size) / 2 + s.force * k} y1={ground - size * 0.6} y2={ground - size * 0.6} color={blue} width={8} head={19} />}
            {Math.abs(at.friction) > 0.01 && <Arrow x1={cx} x2={cx + at.friction * k} y1={ground - 4} y2={ground - 4} color={red} width={8} head={19} />}
            <Arrow x1={cx} x2={cx} y1={ground - size} y2={ground - size - at.normal * k * 0.8} color={violet} width={6} head={16} />
            {Math.abs(at.net) > 0.5 && <><Arrow x1={cx - Math.sign(at.net) * 24} x2={cx + Math.sign(at.net) * (36 + Math.abs(at.net) * k)} y1={ground + 44} y2={ground + 44} color={green} width={11} head={24} /></>}
          </>}
        </g>
        {s.arrows && <>
          <Arrow x1={mid[0]} y1={mid[1]} x2={mid[0]} y2={mid[1] + weight * k * 0.8} color="#334155" width={6} head={16} />
          {s.parts && s.angle > 0 && <><Arrow x1={mid[0]} y1={mid[1]} x2={mid[0] - Math.cos(a) * at.along * k * 0.8} y2={mid[1] + Math.sin(a) * at.along * k * 0.8} color={amber} width={4} dashed /><Arrow x1={mid[0]} y1={mid[1]} x2={mid[0] + Math.sin(a) * at.normal * k * 0.8} y2={mid[1] + Math.cos(a) * at.normal * k * 0.8} color={amber} width={4} dashed /></>}
          <circle cx={mid[0]} cy={mid[1]} r="5" fill="#334155" />
          {side !== 0 && label(cx + side * (size / 2 + 14), ground - size * 0.6 - 16, `${number(Math.abs(s.force))} N`, "#1d4ed8", side > 0 ? "start" : "end")}
          {Math.abs(at.friction) > 0.01 && label(cx + Math.sign(at.friction) * (size / 2 + (Math.sign(at.friction) === -side ? 78 : 14)), ground - 14, `${number(Math.abs(at.friction), 0)} N`, "#b91c1c", at.friction > 0 ? "start" : "end")}
        </>}
        <T x="16" y="34" anchor="start" size="l">{`${number(at.v)} m/s`}</T><T x="16" y="58" anchor="start" size="s" soft>{`a = ${number(at.a, 2)} m/s²`}</T>
      </Canvas>
      <Facts items={[{ label: w("push"), value: `${number(s.force)} N`, color: blue }, { label: w("friction"), value: `${number(at.friction, 1)} N`, color: red }, { label: w("net"), value: `${number(at.net, 1)} N`, color: green }, { label: w("normal"), value: `${number(at.normal, 0)} N`, color: violet }, { label: w("weight"), value: `${number(weight, 0)} N`, color: "#334155" }, { label: w("most"), value: `${number(at.most, 0)} N` }]} />
    </Lab>
  );
}
