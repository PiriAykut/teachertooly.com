/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect } from "react";
import { PiArrowDownBold, PiArrowLineUpBold, PiWindBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { fall, fallers, places } from "./mechanics.logic";
import { amber, Ball, blue, Fade, placeWords, Plot, Two, useName } from "./mechanicsParts";
import { niceStep } from "./motion.logic";
import { elapsed, flag, goodClock, oneOf, paused, range, settings, started, stopped } from "./science.logic";
import { Facts, Lab, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...placeWords, drop: ["Bırak", "Drop"], lift: ["Yukarı Al", "Lift Up"], vacuum: ["Havayı Boşalt", "Pump The Air Out"], fill: ["Hava Ver", "Let Air In"],
  left: ["Sol Cisim", "Left Object"], right: ["Sağ Cisim", "Right Object"], feather: ["Tüy", "Feather"], sheet: ["Düz Kâğıt", "Flat Paper"], crumpled: ["Buruşuk Kâğıt", "Crumpled Paper"], iron: ["Demir Bilye", "Iron Ball"], height: ["Yükseklik (m)", "Height (m)"], slow: ["Ağır Çekim", "Slow Motion"],
  fell: ["{name}: Düşme Süresi", "{name}: Time To Fall"], end: ["{name}: Yere Çarpma Hızı", "{name}: Speed At The Ground"], axisT: ["Zaman (s)", "Time (s)"], axisV: ["Hız (m/s)", "Speed (m/s)"], air: ["Havalı", "With Air"], none: ["Havasız", "No Air"],
  sayAir: ["Hava direnci hafif ve geniş cisimleri çok yavaşlatır.", "Air drag slows light, wide objects a great deal."], sayNone: ["Hava yokken bütün cisimler aynı ivmeyle düşer; kütle fark etmez.", "Without air everything falls with the same acceleration; mass makes no difference."], sayTogether: ["Aynı Anda Düştüler!", "They Landed Together!"], sayFirst: ["Önce Düşen: {name}", "First To Land: {name}"], ask: ["Hangisi Önce Düşer?", "Which One Lands First?"],
  scene: ["{a} ve {b} düşüyor", "{a} and {b} falling"], graph: ["Hız – zaman grafiği", "Graph of speed against time"], hint: ["Her cismin soluk görüntüleri eşit zaman aralıklarıyla çekilmiştir: aralık açılıyorsa cisim hızlanıyordur.", "The faint images of each object are taken at equal times: where they spread out, the object is speeding up."],
  note: ["Hava direnci, hızın karesiyle artan basit bir modelle hesaplanır; tüyün Dünya havasındaki sınır hızı yaklaşık 1,1 m/s, düz kâğıdın 1,8 m/s alınır. Gerçekte tüy ve kâğıt savrularak düşer. Ay’da hava yoktur; Mars’ınki çok seyrektir. Jüpiter’in katı yüzeyi yoktur; değerleri, basıncın Dünya’dakine yakın olduğu düzey içindir. Cisimler ölçekli çizilmemiştir.", "Air drag follows a simple model that grows with the square of the speed; in our air the feather settles at about 1.1 m/s and the flat paper at 1.8 m/s. Real feathers and sheets flutter. The Moon has no air and that of Mars is very thin. Jupiter has no solid surface; its values are for the level where the pressure is near ours. The objects are not drawn to scale."],
};
const things = oneOf(...Object.keys(fallers));
const fields = settings({ left: things, right: things, place: oneOf(...Object.keys(places)), air: flag, height: range(2, 20), slow: flag });
const rateOf = (s) => (s.slow ? 0.25 : 1);
const both = (s) => [fall(s.left, s), fall(s.right, s)];
const lasts = (s) => Math.max(...both(s).map((one) => one.time));
const airless = (s) => !s.air || places[s.place].air === 0;

export const def = {
  id: "freefall",
  words,
  quiet: ["rest"],
  initial: () => ({ left: "feather", right: "iron", place: "earth", air: true, height: 4, slow: false, clock: started(stopped(), serverNow()) }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && s.clock.at >= 0 ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    switch (action) {
      case "drop": return { ...s, clock: started(stopped(), now) };
      case "lift": return s.clock.since === null && !s.clock.at ? s : { ...s, clock: stopped() };
      case "rest": return s.clock.since === null ? s : { ...s, clock: stopped(lasts(s)) };
      case "vacuum": return places[s.place].air ? { ...s, air: !s.air, clock: stopped() } : s;
      case "slow": { const next = fields.put(s, action, value); return next === s ? s : { ...next, clock: s.clock.since === null ? s.clock : started(paused(s.clock, now, rateOf(s)), now) }; }
      default: { const next = fields.put(s, action, value); return next === s ? s : { ...next, clock: stopped() }; }
    }
  },
  controls: (s, w) => [
    { id: "drop", type: "button", label: w("drop"), icon: PiArrowDownBold, main: true }, { id: "lift", type: "button", label: w("lift"), icon: PiArrowLineUpBold, disabled: s.clock.since === null && !s.clock.at },
    { id: "vacuum", type: "button", label: w(s.air ? "vacuum" : "fill"), icon: PiWindBold, disabled: !places[s.place].air },
    ...fields.controls(s, w, ["slow", "left", "right", "place", "height"]),
  ],
};

function Thing({ kind, id }) {
  if (kind === "iron") return <circle r="17" fill={`url(#${id}i)`} stroke="#1e293b" strokeWidth="1.5" />;
  if (kind === "crumpled") return <g><path d="M-15 -6L-8 -15L4 -16L14 -10L17 2L11 13L-2 16L-13 10Z" fill="#f8fafc" stroke="#64748b" strokeWidth="2" strokeLinejoin="round" /><path d="M-15 -6L-3 -3L4 -16M-3 -3L2 7L17 2M2 7L-2 16M-13 10L2 7" fill="none" stroke="#94a3b8" strokeWidth="1.5" /></g>;
  if (kind === "sheet") return <g><path d="M-32 -2L-14 -11L32 -3L14 7Z" fill="#fff" stroke="#64748b" strokeWidth="2" strokeLinejoin="round" /><path d="M-16 -4L14 1M-8 -7L22 -2" stroke="#bfdbfe" strokeWidth="2" /></g>;
  return <g><path d="M-30 9Q-14 -15 14 -13Q28 -12 33 -17Q32 -3 18 5Q-2 14 -22 9Z" fill={`url(#${id}f)`} stroke="#0f766e" strokeWidth="1.5" strokeLinejoin="round" /><path d="M-38 14Q-8 3 30 -15M-10 5l-2 -11M2 0l-1 -11M14 -6l1 -6M-4 3l6 7M8 -2l8 6" fill="none" stroke="#0f766e" strokeWidth="1.5" strokeLinecap="round" /></g>;
}

const [TOP, WAY] = [54, 238]; // where they hang, and how far down the ground is
const lanes = [134, 262];
export default function Freefall() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const id = useName();
  const runs = both(s);
  const last = lasts(s);
  const t = Math.min(last, elapsed(s.clock, serverNow(), rateOf(s)));
  const over = t >= last;
  useRedraw(s.clock.since !== null && !over);
  const end = over && s.clock.since !== null && !tool.watching;
  useEffect(() => { if (end) act("rest"); }, [end, act]);
  const names = [w(s.left), w(s.right)];
  const no = airless(s);
  const beat = niceStep(Math.min(...runs.map((one) => one.time)), 6);
  // A slow one has fewer images, so that they do not cover each other.
  const beats = runs.map((one) => beat * Math.ceil(one.time / beat / 7));
  const colors = [blue, amber];
  const place = (run, time, lane, kind) => { const now = Math.min(time, run.time); const light = !no && (kind === "feather" || kind === "sheet") && now < run.time; const swing = light ? Math.sin(now * 3.4) : 0; return `translate(${lanes[lane] + swing * 15} ${TOP + (run.at(now).y / s.height) * WAY}) rotate(${swing * 16})`; };
  const maxV = Math.max(...runs.map((one) => one.at(one.time).v));
  const stepV = niceStep(maxV * 1.05, 5);
  const stepT = niceStep(last * 1.02, 4);
  const maxT = Math.ceil((last * 1.02) / stepT) * stepT;
  const curve = (run, until) => Array.from({ length: 41 }, (_, n) => { const at = (Math.min(until, run.time) * n) / 40; return [at, run.at(at).v]; });
  const together = Math.abs(runs[0].time - runs[1].time) < 0.02;
  const say = t === 0 ? w("ask") : over ? (together ? w("sayTogether") : w("sayFirst", { name: names[runs[0].time < runs[1].time ? 0 : 1] })) : `${number(t, 2)} s`;
  const skies = { earth: ["#bfe3fb", "#eff8ff"], moon: ["#1e293b", "#475569"], mars: ["#f6c9a0", "#fdebd8"], jupiter: ["#e9c9a3", "#fbeedd"] };
  const sky = no && s.place !== "moon" ? ["#e2e8f0", "#f8fafc"] : skies[s.place];
  const scaleColor = s.place === "moon" ? "#e2e8f0" : "#334155";
  return (
    <Lab tool={tool} drag={{ y: "height" }} more={["slow", "height"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status" data-tone={over && together ? "good" : undefined}><b>{say}</b><span>{w(no ? "sayNone" : "sayAir")}</span></p>
      <Two a={350} b={360}>
        <Canvas className="lab-me-main" width={350} height={338} label={w("scene", { a: names[0], b: names[1] })}>
          <defs><Fade id={`${id}s`} colors={sky} down /><Ball id={`${id}i`} colors={["#e2e8f0", "#64748b", "#1e293b"]} /><Fade id={`${id}f`} colors={["#ccfbf1", "#5eead4"]} /></defs>
          <rect width="350" height="338" fill={`url(#${id}s)`} /><rect y="312" width="350" height="26" fill={{ earth: "#65a46d", moon: "#94a3b8", mars: "#b45309", jupiter: "#b98b5a" }[s.place]} />
          {!no && [0, 1, 2].map((n) => <path key={n} d={`M${84 + n * 92} ${100 + n * 56}q12 -9 24 0t24 0`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />)}
          {lanes.map((x) => <rect key={x} x={x - 58} y="12" width="116" height="300" rx="20" fill="#fff" fillOpacity={no ? 0.08 : 0.16} stroke={no ? "#94a3b8" : "#fff"} strokeWidth="3" />)}
          {[0, 0.25, 0.5, 0.75, 1].map((part) => <g key={part}><line x1="54" x2="66" y1={TOP + 18 + part * WAY} y2={TOP + 18 + part * WAY} stroke={scaleColor} strokeWidth="2.5" /><T x="48" y={TOP + 23 + part * WAY - (part === 1 ? 8 : 0)} anchor="end" size="s" color={scaleColor} className={part % 0.5 ? "lab-sc-wide" : ""}>{`${number(s.height * part)} m`}</T></g>)}
          {runs.map((run, lane) => Array.from({ length: Math.floor(Math.min(t, run.time) / beats[lane] + 1e-6) + 1 }, (_, n) => <g key={`${lane} ${n}`} transform={place(run, n * beats[lane], lane, [s.left, s.right][lane])} opacity=".25"><Thing kind={[s.left, s.right][lane]} id={id} /></g>))}
          {runs.map((run, lane) => <g key={lane} transform={place(run, t, lane, [s.left, s.right][lane])}><Thing kind={[s.left, s.right][lane]} id={id} /></g>)}
          <T x="342" y="330" anchor="end" size="s" color="#fff">{`${w(no ? "none" : "air")} · g = ${number(places[s.place].g, 2)}`}</T>
        </Canvas>
        <Canvas className="lab-me-side" width={360} height={338} label={w("graph")}>
          <Plot x={46} y={60} width={296} height={224} maxX={maxT} maxY={Math.ceil((maxV * 1.02) / stepV) * stepV} stepX={stepT} stepY={stepV} labelX={w("axisT")} labelY={w("axisV")} number={number}
            curves={runs.flatMap((run, n) => [{ points: curve(run, run.time), color: colors[n], thick: n ? 9 : 4, pale: true }, { points: curve(run, t), color: colors[n], thick: n ? 9 : 4 }]).sort((a, b) => b.thick - a.thick)} />
          {names.map((name, n) => <g key={n}><rect x="190" y={10 + n * 20} width="18" height="7" rx="3.5" fill={colors[n]} /><T x="214" y={18 + n * 20} anchor="start" size="s">{name}</T></g>)}
        </Canvas>
      </Two>
      <Facts items={runs.flatMap((run, n) => { const there = t >= run.time - 1e-9; return [{ key: `t${n}`, label: w("fell", { name: names[n] }), value: there ? `${number(run.time, 2)} s` : "—", color: colors[n] }, { key: `v${n}`, label: w("end", { name: names[n] }), value: there ? `${number(run.at(run.time).v)} m/s` : "—", color: colors[n] }]; })} />
    </Lab>
  );
}
