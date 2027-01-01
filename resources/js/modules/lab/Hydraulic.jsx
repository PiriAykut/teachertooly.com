/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect } from "react";
import { PiArrowDownBold, PiArrowLineDownBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { LIFT, press, pumped, STROKE } from "./mechanics.logic";
import { amber, blue, Fade, metal, red, useName } from "./mechanicsParts";
import { elapsed, goodClock, oneOf, range, settings, started, stopped, within } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, Spot, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords, start: ["Pompala", "Pump"], once: ["Bir Kez Bas", "Press Once"], lower: ["Yükü İndir", "Lower The Load"],
  load: ["Yük", "Load"], crate: ["Sandık", "Crate"], car: ["Otomobil", "Car"], truck: ["Kamyon", "Lorry"],
  force: ["Küçük Pistona Kuvvet (N)", "Force On The Small Piston (N)"], small: ["Küçük Piston Alanı (cm²)", "Small Piston Area (cm²)"], large: ["Büyük Piston Alanı (cm²)", "Large Piston Area (cm²)"],
  needed: ["Gereken Kuvvet", "Force Needed"], weight: ["Yükün Ağırlığı", "Weight Of The Load"], pressure: ["Sıvıdaki Basınç", "Pressure In The Liquid"], gain: ["Kuvvet Kazancı", "Force Gained"], way: ["Bir Basışta Yol", "Way In One Press"], work: ["Bir Basışta İş", "Work In One Press"],
  sayLift: ["Basınç her yere aynı iletilir; büyük pistonun alanı {n} kat olduğu için kuvvet de {n} kat büyür.", "The pressure is passed on equally; the large piston has {n} times the area, so it gets {n} times the force."], sayWeak: ["Kuvvet yetmiyor: kuvveti artırın, büyük pistonu büyütün ya da küçük pistonu küçültün.", "Not enough force: push harder, enlarge the large piston or shrink the small one."], sayTop: ["Yük tepede. Kuvvetten kazandık, yoldan kaybettik: yapılan iş değişmedi.", "The load is at the top. Force was gained and distance lost: the work is the same."],
  enough: ["Yük Kalkar", "The Load Rises"], weak: ["Yük Kalkmaz", "The Load Stays Down"], scene: ["Hidrolik pres: küçük piston, sıvı ve büyük piston", "Hydraulic press: small piston, liquid and large piston"],
  hint: ["Küçük pistona dokunarak da basabilirsiniz.", "You can also tap the small piston to press it."],
  note: ["İdeal pres: sürtünme, pistonların ağırlığı ve sıvının kendi ağırlığından gelen küçük basınç farkı katılmaz; sıvı sıkışmaz kabul edilir. Küçük piston geri çekilirken bir vana yükün inmesini önler ve depodan yeni sıvı alınır; bu parçalar yalnızca şematik gösterilir. Yükler ve pistonlar aynı ölçekte değildir. Araç liftleri, kepçeler ve fren sistemleri bu ilkeyle (Pascal Prensibi) çalışır.", "An ideal press: friction, the weight of the pistons and the small pressure difference from the liquid’s own weight are left out; the liquid cannot be squeezed. While the small piston goes back a valve keeps the load up and new liquid comes from a store; these are only sketched. Loads and pistons are not to one scale. Car lifts, diggers and brakes work this way (Pascal’s principle)."],
};
const loads = { crate: 100, car: 1200, truck: 6000 };
const fields = settings({ load: oneOf(...Object.keys(loads)), force: range(50, 1500, 50), small: range(10, 50, 5), large: range(100, 1000, 50) });
const pressOf = (s) => press({ ...s, load: loads[s.load] });
const PACE = 0.9; // presses in a second
// Presses so far: a single press ends by itself.
const strokesOf = (s, now) => Math.min(s.once ? 1 : 1e9, elapsed(s.clock, now, PACE));
const stateOf = (s, now) => { const at = pumped(strokesOf(s, now), pressOf(s).rise); return { ...at, lift: Math.min(LIFT, s.lift + at.lift) }; };

export const def = {
  id: "hydraulic",
  words,
  quiet: ["rest"],
  initial: () => ({ load: "car", force: 650, small: 20, large: 400, lift: 0, once: false, clock: started(stopped(), serverNow()) }),
  check: (s) => (fields.check(s) && within(s.lift, 0, LIFT) && typeof s.once === "boolean" && goodClock(s.clock) && s.clock.at >= 0 ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const rest = () => ({ ...s, lift: stateOf(s, now).lift, once: false, clock: stopped() });
    const go = (once) => (pressOf(s).lifts && stateOf(s, now).lift < LIFT ? { ...rest(), once, clock: started(stopped(), now) } : s);
    switch (action) {
      case "start": return go(false);
      case "once": return go(true);
      case "pause": case "rest": return s.clock.since === null ? s : rest();
      case "lower": return { ...s, lift: 0, once: false, clock: stopped() };
      default: {
        const next = fields.put(s, action, value);
        if (next === s) return s;
        const running = s.clock.since !== null && !s.once && pressOf(next).lifts;
        return { ...next, lift: stateOf(s, now).lift, once: false, clock: running ? started(stopped(), now) : stopped() };
      }
    }
  },
  controls: (s, w) => {
    const { lifts } = pressOf(s);
    const at = stateOf(s, serverNow());
    const running = s.clock.since !== null && at.lift < LIFT && !s.once;
    const stuck = !lifts || at.lift >= LIFT;
    return [
      { ...runButton(w, running), disabled: !running && stuck },
      { id: "once", type: "button", label: w("once"), icon: PiArrowDownBold, disabled: running || stuck },
      { id: "lower", type: "button", label: w("lower"), icon: PiArrowLineDownBold, disabled: at.lift === 0 },
      ...fields.controls(s, w, ["load", "force", "small", "large"]),
    ];
  },
};

function Load({ kind, label }) {
  const wheel = (x, r) => <g key={x}><circle cx={x} cy={-r} r={r} fill="#1e293b" /><circle cx={x} cy={-r} r={r * 0.45} fill="#cbd5e1" /></g>;
  if (kind === "crate") return <g><rect x="-38" y="-64" width="76" height="64" rx="5" fill="#d9a566" stroke="#92683a" strokeWidth="4" /><path d="M-38 -44H38M-38 -20H38M-14 -64V0M14 -64V0" stroke="#92683a" strokeWidth="2.5" opacity=".6" /><T y="-26" halo>{label}</T></g>;
  if (kind === "car") return <g><path d="M-86 -16V-34Q-84 -44 -62 -46L-40 -70Q-34 -76 -24 -76H18Q28 -76 36 -68L56 -46Q84 -42 86 -32V-16Z" fill="#ef4444" stroke="#991b1b" strokeWidth="3" strokeLinejoin="round" /><path d="M-48 -47L-32 -65Q-29 -68 -24 -68H-8V-47ZM0 -68H16Q23 -68 28 -63L42 -47H0Z" fill="#dbeafe" />{wheel(-50, 15)}{wheel(50, 15)}<T y="-25" color="#fff" size="s" style={{ fontWeight: 700 }}>{label}</T></g>;
  return <g><rect x="-100" y="-92" width="132" height="74" rx="5" fill="#f8fafc" stroke="#475569" strokeWidth="3" /><path d="M36 -18V-72H64Q72 -72 78 -62L98 -40V-18Z" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="3" strokeLinejoin="round" /><path d="M50 -62H64L82 -40H50Z" fill="#dbeafe" /><rect x="-100" y="-20" width="198" height="8" fill="#475569" />{wheel(-70, 15)}{wheel(-34, 15)}{wheel(70, 15)}<T x="-34" y="-48">{label}</T></g>;
}

const wide = (area) => 2 * Math.sqrt(area / Math.PI) * 5.6;
export default function Hydraulic() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const id = useName();
  const p = pressOf(s);
  const now = serverNow();
  const at = stateOf(s, now);
  const top = at.lift >= LIFT - 1e-9;
  const done = s.clock.since !== null && (top || (s.once && strokesOf(s, now) >= 1));
  useRedraw(s.clock.since !== null && !done);
  useEffect(() => { if (done && !tool.watching) act("rest"); }, [done, tool.watching, act]);
  const [x1, x2] = [150, 500];
  const [a, b] = [wide(s.small), wide(s.large)];
  const [floor, pipe] = [330, 286];
  const y1 = 150 + at.down * 2;
  const y2 = 236 - at.lift * 2;
  const liquid = `M${x1 - a / 2} ${y1}V${floor}H${x2 + b / 2}V${y2}H${x2 - b / 2}V${pipe}H${x1 + a / 2}V${y1}Z`;
  const count = Math.max(1, Math.round(s.large / 50));
  const long = 14 + Math.min(20, p.pressure / 30);
  return (
    <Lab tool={tool} drag={{ x: "large", y: { id: "force", span: -1450 } }} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status" data-tone={p.lifts ? "good" : "bad"}><b>{w(p.lifts ? "enough" : "weak")}</b><span>{w(top ? "sayTop" : p.lifts ? "sayLift" : "sayWeak", { n: number(p.gain) })}</span></p>
      <Canvas className="lab-me-main lab-me-wide" width={760} height={350} label={w("scene")}>
        <defs><Fade id={`${id}o`} colors={["#fde68a", "#f59e0b"]} down /><Fade id={`${id}m`} colors={metal} /></defs>
        <path d={liquid} fill={`url(#${id}o)`} opacity=".9" />
        {/* the store the small piston draws new liquid from */}
        <rect x="26" y="238" width="62" height="70" rx="6" fill="#f8fafc" stroke="#94a3b8" strokeWidth="3" /><rect x="29" y={256 + at.lift * 0.9} width="56" height={49 - at.lift * 0.9} fill={`url(#${id}o)`} /><path d={`M88 298H${x1 - a / 2}`} stroke="#94a3b8" strokeWidth="6" />
        <path d={`M${x1 - a / 2} 142V${floor}H${x2 + b / 2}V170M${x1 + a / 2} 142V${pipe}H${x2 - b / 2}V170`} fill="none" stroke="#475569" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
        {/* the same pressure everywhere: the same arrows, more of them under the larger piston */}
        {Array.from({ length: count }, (_, n) => x2 - b / 2 + ((n + 0.5) * b) / count).map((x) => <Arrow key={x} x1={x} x2={x} y1={y2 + 16 + long} y2={y2 + 15} color={red} width={3} head={9} />)}
        <Arrow x1={x1} x2={x1} y1={Math.min(y1 + 18 + long, floor - 4)} y2={y1 + 16} color={red} width={3} head={9} />
        {at.pressing && [0, 1, 2].map((n) => <Arrow key={n} x1={230 + n * 52} x2={262 + n * 52} y1="309" y2="309" color="#92400e" width={4} head={12} />)}
        <Spot label={w("once")} onPress={tool.watching ? null : () => act("once")}>
          <rect x={x1 - 50} y={y1 - 96} width="100" height="120" fill="transparent" />
          <rect x={x1 - 5} y={y1 - 62} width="10" height="64" fill={`url(#${id}m)`} stroke="#64748b" /><rect x={x1 - 36} y={y1 - 70} width="72" height="12" rx="6" fill={`url(#${id}m)`} stroke="#64748b" strokeWidth="1.5" /><rect x={x1 - a / 2 + 3} y={y1} width={a - 6} height="13" rx="2" fill={`url(#${id}m)`} stroke="#475569" strokeWidth="1.5" />
        </Spot>
        <Arrow x1={x1} x2={x1} y1={y1 - 76 - 22 - s.force / 40} y2={y1 - 74} color={p.lifts ? "#15803d" : red} width={9} head={20} />
        <T x={x1 + 50} y={Math.max(28, y1 - 84)} anchor="start" size="l" color={p.lifts ? "#15803d" : red}>{`${number(s.force)} N`}</T>
        <rect x={x2 - b / 2 + 3} y={y2} width={b - 6} height="13" rx="2" fill={`url(#${id}m)`} stroke="#475569" strokeWidth="1.5" /><rect x={x2 - 11} y={y2 - 66} width="22" height="67" fill={`url(#${id}m)`} stroke="#64748b" /><rect x={x2 - 112} y={y2 - 74} width="224" height="10" rx="4" fill={`url(#${id}m)`} stroke="#475569" strokeWidth="1.5" />
        <g transform={`translate(${x2} ${y2 - 74})`}><Load kind={s.load} label={`${number(loads[s.load])} kg`} /></g>
        <Arrow x1={x2 + 148} x2={x2 + 148} y1={y2 - 62} y2={y2 + 12} color={blue} width={8} head={18} /><T x={x2 + 162} y={y2 - 24} anchor="start" color="#1d4ed8" className="lab-sc-wide">{`${number(p.weight, 0)} N`}</T>
        <path d={`M${x2 + b / 2 + 16} 236V${y2}M${x2 + b / 2 + 9} 236h14M${x2 + b / 2 + 9} ${y2}h14`} stroke={amber} strokeWidth="2.5" /><T x={x2 + b / 2 + 28} y="258" anchor="start" color="#b45309">{`${number(at.lift)} cm`}</T>
        <T x={x1 - a / 2 - 12} y="170" anchor="end" size="s" soft>{`${s.small} cm²`}</T><T x={x2} y={floor - 9} size="s" halo>{`${s.large} cm²`}</T>
      </Canvas>
      <Facts items={[{ label: w("needed"), value: `${number(p.needed, 0)} N`, color: p.lifts ? "#15803d" : red }, { label: w("pressure"), value: `${number(p.pressure, 0)} kPa`, color: red }, { label: w("gain"), value: `× ${number(p.gain)}` }, { label: w("way"), value: `${STROKE} → ${number(p.rise, 2)} cm`, color: amber }, { label: w("work"), value: `${number((p.needed * STROKE) / 100, 0)} J = ${number((p.weight * p.rise) / 100, 0)} J` }]} />
    </Lab>
  );
}
