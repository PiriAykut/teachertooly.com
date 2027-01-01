/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect } from "react";
import { PiArrowCounterClockwiseBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { bounces, CART, crash } from "./mechanics.logic";
import { amber, blue, Fade, green, red, useName } from "./mechanicsParts";
import { elapsed, flag, goodClock, oneOf, paused, range, settings, started, stopped } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords, rewind: ["Başa Al", "Back To Start"], slow: ["Ağır Çekim", "Slow Motion"],
  kind: ["Çarpışma", "Collision"], elastic: ["Esnek", "Elastic"], partly: ["Yarı Esnek", "Partly Elastic"], stick: ["Yapışan (Esnek Olmayan)", "Sticking (Inelastic)"], example: ["Örnek", "Example"], equal: ["Duran Eşine Çarpma", "Hitting An Equal At Rest"], heavy: ["Ağır Hafife", "Heavy Into Light"], head: ["Kafa Kafaya", "Head-On"],
  m1: ["Mavi Kütle (kg)", "Blue Mass (kg)"], v1: ["Mavi Hız (m/s)", "Blue Velocity (m/s)"], m2: ["Turuncu Kütle (kg)", "Orange Mass (kg)"], v2: ["Turuncu Hız (m/s)", "Orange Velocity (m/s)"],
  before: ["Çarpışmadan Önce", "Before"], after: ["Çarpışmadan Sonra", "After"], guess: ["Sizce ne olacak?", "What do you think will happen?"], momentum: ["Toplam Momentum", "Total Momentum"], energyBefore: ["Kinetik Enerji (Önce)", "Kinetic Energy (Before)"], energyAfter: ["Kinetik Enerji (Sonra)", "Kinetic Energy (After)"], lost: ["Isı, Ses Ve Şekil Değişimi", "Heat, Sound And Bending"],
  sayBefore: ["p = m · v · Oklar arabaların momentumunu gösterir.", "p = m · v · The arrows show the momentum of the carts."], saySame: ["Toplam momentum korundu. Esnek çarpışmada kinetik enerji de korunur.", "Total momentum is conserved. In an elastic collision kinetic energy is conserved too."], sayLost: ["Toplam momentum korundu; kinetik enerjinin bir bölümü ısıya, sese ve şekil değişimine gitti.", "Total momentum is conserved; some kinetic energy went into heat, sound and bending."], never: ["Bu hızlarla arabalar yolun içinde çarpışmaz. Mavinin hızını artırın ya da turuncuyu ona doğru gönderin.", "At these velocities the carts do not meet on the track. Speed up the blue one or send the orange one towards it."],
  scene: ["Ray üzerinde iki araba ve momentum okları", "Two carts on a track with momentum arrows"], hint: ["Eksi hız sola doğrudur.", "A negative velocity points to the left."],
  note: ["Ray sürtünmesizdir ve çarpışma bir anda olur. Yarı esnek çarpışmada arabaların ayrılma hızı, yaklaşma hızının yarısıdır. Esnek çarpışmada tamponlar yaydır; gerçek arabalarda her zaman biraz enerji ısıya gider. Arabaların yüksekliği kütleyle artar.", "The track has no friction and the collision is over in a moment. When partly elastic, the carts part at half the speed they met with. Elastic carts have spring bumpers; real ones always lose a little energy as heat. The carts are drawn taller the heavier they are."],
};
const fields = settings({ kind: oneOf(...Object.keys(bounces)), m1: range(1, 10), v1: range(-5, 5, 0.5), m2: range(1, 10), v2: range(-5, 5, 0.5), slow: flag });
const examples = { equal: { m1: 2, v1: 3, m2: 2, v2: 0 }, heavy: { m1: 8, v1: 2.5, m2: 2, v2: 0 }, head: { m1: 4, v1: 3, m2: 4, v2: -3 } };
const rateOf = (s) => (s.slow ? 0.3 : 1);

export const def = {
  id: "collision",
  words,
  initial: () => ({ kind: "elastic", m1: 4, v1: 3, m2: 2, v2: -1, slow: false, clock: started(stopped(), serverNow()) }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && s.clock.at >= 0 ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const { time } = crash(s);
    switch (action) {
      case "start": return s.clock.since !== null && elapsed(s.clock, now, rateOf(s)) < time ? s : { ...s, clock: started(stopped(s.clock.since !== null || s.clock.at >= time ? 0 : s.clock.at), now) };
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(Math.min(time, elapsed(s.clock, now, rateOf(s)))) };
      case "rewind": return s.clock.since === null && !s.clock.at ? s : { ...s, clock: stopped() };
      case "example": return Object.hasOwn(examples, value) ? { ...s, ...examples[value], clock: stopped() } : s;
      case "slow": { const next = fields.put(s, action, value); return next === s ? s : { ...next, clock: s.clock.since === null ? s.clock : started(paused(s.clock, now, rateOf(s)), now) }; }
      default: { const next = fields.put(s, action, value); return next === s ? s : { ...next, clock: stopped() }; }
    }
  },
  controls: (s, w) => [
    runButton(w, s.clock.since !== null && elapsed(s.clock, serverNow(), rateOf(s)) < crash(s).time),
    { id: "rewind", type: "button", label: w("rewind"), icon: PiArrowCounterClockwiseBold },
    ...fields.controls(s, w, ["slow", "kind"]),
    { id: "example", type: "choice", label: w("example"), value: Object.keys(examples).find((one) => Object.keys(examples[one]).every((key) => examples[one][key] === s[key])) ?? "", options: Object.keys(examples).map((one) => ({ id: one, label: w(one) })) },
    ...fields.controls(s, w, ["m1", "v1", "m2", "v2"]),
  ],
};

const M = 76; // units for a metre
const X = (metre) => 5 + metre * M;
const RAIL = 132;
function Cart({ x, mass, id, color, side, kind }) {
  const wide = CART * M - 20; // the rest is the bumper
  const high = 26 + mass * 4.4;
  return (
    <g transform={`translate(${X(x) - side * 10} ${RAIL})`}>
      <rect x={-wide / 2} y={-12 - high} width={wide} height={high} rx="8" fill={`url(#${id})`} stroke={color} strokeWidth="3" />
      {[-16, 16].map((dx) => <g key={dx}><circle cx={dx} cy="-9" r="9" fill="#1e293b" /><circle cx={dx} cy="-9" r="4" fill="#cbd5e1" /></g>)}
      {kind === "elastic" ? <path d={`M${side * (wide / 2)} -27l${side * 3} -6l${side * 4} 12l${side * 4} -12l${side * 4} 12l${side * 3} -6`} fill="none" stroke="#64748b" strokeWidth="3" strokeLinejoin="round" /> : <rect x={side > 0 ? wide / 2 : -wide / 2 - 19} y="-37" width="19" height="20" rx={kind === "stick" ? 9 : 4} fill={kind === "stick" ? "#a3e635" : "#94a3b8"} stroke={kind === "stick" ? "#4d7c0f" : "#475569"} strokeWidth="2" />}
      <T y={-12 - high / 2 + 6} size="s" color="#fff" style={{ fontWeight: 800 }}>{`${mass} kg`}</T>
    </g>
  );
}
function Momenta({ x, title, set, scale, number, sum, empty }) {
  const mid = x + 178;
  const rows = set ? [[set.p1, blue], [set.p2, amber], [set.p1 + set.p2, green]] : [];
  return (
    <g>
      <rect x={x} y="156" width="368" height="160" rx="14" fill="#f8fafc" /><T x={x + 184} y="180">{title}</T>
      {empty && <T x={x + 184} y="250" soft>{empty}</T>}
      {set && <line x1={mid} x2={mid} y1="192" y2="306" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />}
      {rows.map(([p, color], n) => { const y = 212 + n * 38; const text = `${number(p)}`; const long = p * scale; return <g key={n}>{n === 2 && <line x1={x + 14} x2={x + 354} y1={y - 19} y2={y - 19} stroke="#cbd5e1" />}{Math.abs(long) < 1 ? <circle cx={mid} cy={y} r="5" fill={color} /> : <Arrow x1={mid} x2={mid + long} y1={y} y2={y} color={color} width={10} head={20} />}<T x={mid + (p < 0 ? 1 : -1) * 14} y={y + 6} anchor={p < 0 ? "start" : "end"} color={color}>{n === 2 ? `${sum} ${text}` : text}</T></g>; })}
    </g>
  );
}

export default function Collision() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const id = useName();
  const run = crash(s);
  const t = Math.min(run.time, elapsed(s.clock, serverNow(), rateOf(s)));
  const over = t >= run.time;
  useRedraw(s.clock.since !== null && !over);
  const end = over && s.clock.since !== null && !tool.watching;
  useEffect(() => { if (end) act("pause"); }, [end, act]);
  const at = run.at(t);
  const met = at.met && run.meets;
  const { before, after } = run;
  const scale = 140 / Math.max(1, ...[before, after].filter(Boolean).flatMap((one) => [one.p1, one.p2, one.p1 + one.p2]).map(Math.abs));
  const since = t - run.hit;
  const flash = met && since < 0.3;
  const spark = (X(at.x1) + X(at.x2)) / 2;
  const tops = [26 + s.m1 * 4.4, 26 + s.m2 * 4.4];
  return (
    <Lab tool={tool} drag={{ parts: { cart1: { x: { id: "v1", span: 20 }, y: { id: "m1", span: 20 } }, cart2: { x: { id: "v2", span: 20 }, y: { id: "m2", span: 20 } } } }} hint={w("hint")} note={w("note")} more={["slow", "example"]}>
      <p className="lab-sc-say" role="status" data-tone={run.meets ? undefined : "bad"}><span>{w(!run.meets ? "never" : !met ? "sayBefore" : s.kind === "elastic" ? "saySame" : "sayLost")}</span></p>
      <Canvas className="lab-me-main lab-me-wide" width={770} height={326} label={w("scene")}>
        <defs><Fade id={`${id}a`} colors={["#60a5fa", "#1d4ed8"]} down /><Fade id={`${id}b`} colors={["#fbbf24", "#c2620c"]} down /><Fade id={`${id}r`} colors={["#e2e8f0", "#94a3b8"]} down /></defs>
        <rect x="5" y={RAIL} width="760" height="12" rx="4" fill={`url(#${id}r)`} stroke="#64748b" strokeWidth="1.5" />
        {Array.from({ length: 11 }, (_, n) => <line key={n} x1={X(n)} x2={X(n)} y1={RAIL + 2} y2={RAIL + 9} stroke="#475569" strokeWidth="1.5" />)}
        <g data-pull="cart1"><Cart x={at.x1} mass={s.m1} id={`${id}a`} color="#1e3a8a" side={1} kind={s.kind} /></g><g data-pull="cart2"><Cart x={at.x2} mass={s.m2} id={`${id}b`} color="#9a3412" side={-1} kind={s.kind} /></g>
        {[[at.x1, at.v1, tops[0], blue, 1], [at.x2, at.v2, tops[1], "#c2620c", -1]].map(([x, v, high, color, side], n) => { const y = RAIL - high - 24; const cx = X(x) - side * 10; return <g key={n}>{Math.abs(v) > 0.01 && <Arrow x1={cx - Math.sign(v) * 14} x2={cx + Math.sign(v) * 10 + v * 15} y1={y} y2={y} color={color} width={5} head={13} />}<T x={cx - (v < 0 ? -20 : 20)} y={y + 6} anchor={v < 0 ? "start" : "end"} color={color} halo>{`${number(v, 2)}`}</T></g>; })}
        {flash && Array.from({ length: 8 }, (_, n) => { const a = (n * Math.PI) / 4; const r = 12 + since * 90; return <line key={n} x1={spark + Math.cos(a) * r} y1={RAIL - 27 + Math.sin(a) * r} x2={spark + Math.cos(a) * (r + 12)} y2={RAIL - 27 + Math.sin(a) * (r + 12)} stroke="#facc15" strokeWidth="5" strokeLinecap="round" />; })}
        <T x="760" y="26" anchor="end" size="s" soft>m/s</T>
        <Momenta x={10} title={w("before")} set={before} scale={scale} number={number} sum="Σ" /><Momenta x={392} title={w("after")} set={met ? after : null} scale={scale} number={number} sum="Σ" empty={met || !run.meets ? null : w("guess")} />
      </Canvas>
      <Facts items={[{ label: w("momentum"), value: `${number(before.p1 + before.p2)} kg·m/s`, color: green }, { label: w("energyBefore"), value: `${number(before.energy)} J` }, { label: w("energyAfter"), value: met ? `${number(after.energy)} J` : "—" }, { label: w("lost"), value: met ? `${number(before.energy - after.energy)} J` : "—", color: red }]} />
    </Lab>
  );
}
