/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./fields.css";
import { useEffect, useMemo, useRef } from "react";
import { PiDropBold } from "react-icons/pi";
import { Canvas, stillness, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { clamp, flag, oneOf, range, settings, within } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, T, useNumber } from "./scienceParts";
import { bentAngle, CELL, dropIn, edgeAt, EDGE_ANGLE, gapsOf, HIGH, makeTank, MIRROR, paintTank, pathLines, setTank, SHALLOW, SPEED, stepTank, WALL, waveLength, WIDE } from "./waves.logic";

const words = {
  ...runWords, topic: ["Deney", "Experiment"], one: ["Tek Kaynak", "One Source"], two: ["Girişim", "Interference"], slit: ["Kırınım", "Diffraction"], double: ["Çift Yarık", "Double Slit"], reflect: ["Yansıma", "Reflection"], refract: ["Kırılma", "Refraction"], drop: ["Damla", "Drops"],
  rate: ["Frekans (Hz)", "Frequency (Hz)"], apart: ["Kaynak Aralığı (cm)", "Distance Apart (cm)"], gap: ["Yarık Genişliği (cm)", "Width Of The Gap (cm)"], angle: ["Geliş Açısı (°)", "Angle Of Incidence (°)"], lines: ["Çizgileri Göster", "Show Lines"], let: ["Damla Bırak", "Let A Drop Fall"],
  frequency: ["Frekans", "Frequency"], long: ["Dalga Boyu (λ)", "Wavelength (λ)"], speed: ["Hız (v = λ · f)", "Speed (v = λ · f)"], shallowLong: ["Sığ Suda λ", "λ In Shallow Water"], shallowSpeed: ["Sığ Suda Hız", "Speed In Shallow Water"], in: ["Geliş Açısı", "Angle Of Incidence"], out: ["Yansıma Açısı", "Angle Of Reflection"], bent: ["Kırılma Açısı", "Angle Of Refraction"], ratio: ["Yarık / λ", "Gap / λ"],
  deep: ["Derin", "Deep"], shallow: ["Sığ", "Shallow"], scene: ["Dalga leğeninin üstten görünüşü", "A ripple tank seen from above"], high: ["Dalga Yüksekliği", "Wave Height"],
  oneText: ["Nokta kaynak çember biçiminde dalgalar yayar. Frekans artınca dalga boyu kısalır, hız değişmez.", "A point source sends out circular waves. A higher frequency makes the waves shorter; their speed stays the same."],
  twoText: ["Tepe tepeyle buluşunca dalga büyür (katar), tepe çukurla buluşunca söner (düğüm).", "Where crest meets crest the wave grows (antinode); where crest meets trough it dies out (node)."],
  slitText: ["Dar aralıktan geçen dalgalar yayılır. Yarık dalga boyuna ne kadar yakınsa kırınım o kadar belirgindir.", "Waves spread out after a narrow gap. The closer the gap is to the wavelength, the more they spread."],
  doubleText: ["İki yarık iki kaynak gibi davranır. Sağ kenardaki eğri, dalgaların nerede büyük nerede küçük olduğunu gösterir.", "The two gaps act as two sources. The curve at the right shows where the waves are high and where they are low."],
  reflectText: ["Engele çarpan dalga, geldiği açıya eşit bir açıyla yansır.", "A wave leaves the barrier at the same angle as it arrived."],
  refractText: ["Dalga sığ suda yavaşlar, dalga boyu kısalır ve doğrultusu değişir; frekans aynı kalır.", "In shallow water the wave slows down, gets shorter and changes direction; its frequency stays the same."],
  dropText: ["Suya dokunun: her damla halka halka yayılır, halkalar birbirinin içinden geçer.", "Tap the water: every drop sends out rings, and rings pass through each other."],
  constructive: ["Katar Çizgisi", "Antinodal Line"], destructive: ["Düğüm Çizgisi", "Nodal Line"], hint: ["Her deneyde suya dokunarak damla bırakabilirsiniz.", "In every experiment you can tap the water to let a drop fall."],
  note: ["Dalgalar yaklaşık 10 kat yavaşlatılmıştır. Derin suda hız 24 cm/s alınmıştır; gerçek su dalgalarında hız dalga boyuna da biraz bağlıdır. Leğenin kenarları dalgaları yansıtmaz, sürtünme yok sayılır. Açık renk tepeyi, koyu renk çukuru gösterir.", "The waves are slowed down about ten times. The speed in deep water is taken as 24 cm/s; that of real water waves also depends a little on their length. The sides of the tank reflect nothing and friction is left out. Light means crest, dark means trough."],
};
const fields = settings({ topic: oneOf("one", "two", "slit", "double", "reflect", "refract", "drop"), rate: range(4, 12), apart: range(4, 16), gap: range(1, 12, 0.5), angle: range(25, 65, 5), lines: flag, running: flag });
const gapOf = (s) => (s.topic === "double" ? { ...s, gap: Math.min(s.gap, s.apart - 2) } : s);
export const def = {
  id: "waves",
  words,
  initial: () => ({ topic: "two", rate: 8, apart: 8, gap: 2, angle: 45, lines: false, running: true, drops: { n: 0, x: 116, y: 52 } }),
  quiet: ["drop", "let"],
  check: (s) => (fields.check(s) && Number.isInteger(s.drops.n) && within(s.drops.n, 0, 1e9) && within(s.drops.x, 0, WIDE) && within(s.drops.y, 0, HIGH) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "start": return s.running ? s : { ...s, running: true };
      case "pause": return s.running ? { ...s, running: false } : s;
      case "let": return { ...s, running: true, drops: { n: (s.drops.n + 1) % 1e6, x: Math.round(20 + Math.random() * (WIDE - 40)), y: Math.round(15 + Math.random() * (HIGH - 30)) } };
      case "drop": return Number.isFinite(value?.x) && Number.isFinite(value?.y) ? { ...s, drops: { n: (s.drops.n + 1) % 1e6, x: Math.round(clamp(value.x, 0, WIDE)), y: Math.round(clamp(value.y, 0, HIGH)) } } : s;
      case "running": return s;
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["topic"]), runButton(w, s.running),
    s.topic === "drop" && { id: "let", type: "button", label: w("let"), icon: PiDropBold },
    ...fields.controls(s, w, [["two", "reflect", "refract"].includes(s.topic) && "lines", s.topic !== "drop" && "rate", (s.topic === "two" || s.topic === "double") && "apart", (s.topic === "slit" || s.topic === "double") && "gap", s.topic === "reflect" && "angle"]),
  ].filter(Boolean),
};

const K = 5; // units of the drawing for a cell
const turn = (degrees) => { const a = (degrees * Math.PI) / 180; return [Math.cos(a), Math.sin(a)]; };
// A way in, the normal and the way out, with their angles.
function Ways({ x, y, normal, out, labels }) {
  const ray = ([dx, dy], far, near = 0) => [x + dx * far, y + dy * far, x + dx * near, y + dy * near];
  const [a, b, c, d] = ray([-1, 0], 190);
  const [e, f, g, h] = ray(turn(out), 190);
  const [p, q] = [turn(normal), turn(normal + 180)];
  const middle = (one, two) => { const m = [one[0] + two[0], one[1] + two[1]]; const l = Math.hypot(...m); return [x + (m[0] / l) * 118, y + (m[1] / l) * 118 + 6]; };
  const near = labels.through ? p : q;
  const [t1, t2] = [middle([-1, 0], q), middle(turn(out), near)];
  return (
    <g>
      <line x1={x + q[0] * 170} y1={y + q[1] * 170} x2={x + p[0] * (labels.through ? 170 : 0)} y2={y + p[1] * (labels.through ? 170 : 0)} stroke="#fff" strokeWidth="3" strokeDasharray="9 8" />
      <Arrow x1={a} y1={b} x2={c} y2={d} color="#fde047" width={6} head={22} /><Arrow x1={g} y1={h} x2={e} y2={f} color="#fb923c" width={6} head={22} />
      <T x={t1[0]} y={t1[1]} size="l" color="#fde047" className="lab-fi-dark">{labels.in}</T><T x={t2[0]} y={t2[1]} size="l" color="#fdba74" className="lab-fi-dark">{labels.out}</T>
    </g>
  );
}

export default function Waves() {
  const tool = useTool(def);
  const { state, act, w } = tool;
  const s = gapOf(state);
  const number = useNumber(tool);
  const canvas = useRef(null);
  const curve = useRef(null);
  const tank = useRef(null);
  tank.current ??= makeTank();
  const image = useRef(null);
  const still = stillness();
  const curved = ["two", "slit", "double"].includes(s.topic);
  const paint = () => {
    const context = canvas.current.getContext("2d");
    image.current ??= context.createImageData(WIDE, HIGH);
    paintTank(tank.current, image.current.data);
    context.putImageData(image.current, 0, 0);
    if (curve.current) {
      const { seen } = tank.current;
      const top = Math.max(0.02, ...seen);
      const line = [...seen].map((one, y) => `${(WIDE * K - 6 - Math.sqrt(one / top) * 120).toFixed(1)},${y * K + 2}`).join(" ");
      curve.current.setAttribute("points", line);
      curve.current.previousSibling.setAttribute("points", `${WIDE * K},0 ${line} ${WIDE * K},${HIGH * K}`);
    }
  };
  const begin = useRef(null);
  // A new lay-out opens with its waves already on their way.
  begin.current = () => { setTank(tank.current, s); if (tank.current.n === 0) { if (s.topic === "drop") { dropIn(tank.current, 80, 40); stepTank(tank.current, s.rate, 90); dropIn(tank.current, 150, 68); } stepTank(tank.current, s.rate, s.topic === "drop" ? 80 : still ? 900 : 430); } paint(); };
  useEffect(() => { begin.current(); }, [s.topic, s.apart, s.gap, s.angle]);
  useEffect(() => { if (still) { stepTank(tank.current, state.rate, 900); begin.current(); } }, [still, state.rate]);
  const dropped = useRef(state.drops.n);
  const fall = useRef(null);
  fall.current = () => { dropIn(tank.current, state.drops.x, state.drops.y); if (still) stepTank(tank.current, s.rate, 60); paint(); };
  useEffect(() => { if (dropped.current !== state.drops.n) { dropped.current = state.drops.n; fall.current(); } }, [state.drops.n]);
  const owed = useRef(0);
  useFrame(s.running && !still, (seconds) => {
    owed.current = Math.min(8, owed.current + seconds * 150);
    const steps = Math.floor(owed.current);
    owed.current -= steps;
    if (steps) { stepTank(tank.current, s.rate, steps); paint(); }
  });
  const together = useMemo(() => (s.topic === "two" ? [pathLines(s.apart, s.rate, false), pathLines(s.apart, s.rate, true)] : null), [s.topic, s.apart, s.rate]);
  const long = waveLength(s.rate);
  const middle = (HIGH / 2) * K;
  const edgeWay = (EDGE_ANGLE * 180) / Math.PI;
  const bent = bentAngle();
  const wallPart = (from, to) => <rect key={from} x={WALL * K} y={from * K} width={4 * K} height={Math.max(0, (to - from) * K)} fill="#f8fafc" stroke="#334155" strokeWidth="2" />;
  const facts = [{ label: w("frequency"), value: `${s.rate} Hz` }, { label: w("long"), value: `${number(long, 1)} cm` }, { label: w("speed"), value: `${SPEED} cm/s` }];
  if (s.topic === "slit") facts.push({ label: w("ratio"), value: number(s.gap / long, 2) });
  if (s.topic === "reflect") facts.push({ label: w("in"), value: `${s.angle}°`, color: "#eab308" }, { label: w("out"), value: `${s.angle}°`, color: "#f97316" });
  if (s.topic === "refract") facts.push({ label: w("shallowLong"), value: `${number(long * SHALLOW, 1)} cm` }, { label: w("shallowSpeed"), value: `${number(SPEED * SHALLOW, 1)} cm/s` }, { label: w("in"), value: `${number(edgeWay, 0)}°`, color: "#eab308" }, { label: w("bent"), value: `${number(bent, 0)}°`, color: "#f97316" });
  const [mx, my] = turn(s.angle + 90);
  return (
    <Lab tool={tool} note={`${w("hint")} ${w("note")}`}>
      <p className="lab-sc-say" role="status"><span><b>{w(s.topic)}</b>{` ${w(`${s.topic}Text`)}`}</span></p>
      <div className="lab-fi-tank">
        <canvas ref={canvas} width={WIDE} height={HIGH} aria-hidden="true" />
        <Canvas width={WIDE * K} height={HIGH * K} label={w("scene")} className="lab-fi-big" onPoint={tool.watching ? undefined : (kind, at) => { if (kind === "down") act("drop", { x: at.x / K, y: at.y / K }); }}>
          {s.topic === "one" && <circle cx={Math.round(WIDE * 0.36) * K} cy={middle} r="15" fill="#f97316" stroke="#fff" strokeWidth="5" />}
          {s.topic === "two" && [-1, 1].map((side) => <circle key={side} cx={30 * K} cy={middle + ((side * s.apart) / 2 / CELL) * K} r="15" fill="#f97316" stroke="#fff" strokeWidth="5" />)}
          {(s.topic === "slit" || s.topic === "double") && [[0], ...gapsOf(s).map(([a, b]) => [Math.ceil(HIGH / 2 + a), Math.ceil(HIGH / 2 + b)]), [HIGH]].flat().reduce((out, one, n, all) => (n % 2 ? [...out, wallPart(all[n - 1], one)] : out), [])}
          {!["one", "two", "drop"].includes(s.topic) && <rect x={7 * K} y="0" width={2.4 * K} height={HIGH * K} fill="#f97316" stroke="#fff" strokeWidth="3" />}
          {s.topic === "reflect" && <path d={`M${MIRROR.x * K - mx * 900} ${MIRROR.y * K - my * 900}L${MIRROR.x * K + mx * 900} ${MIRROR.y * K + my * 900}L${MIRROR.x * K + mx * 900 + 900} ${MIRROR.y * K + my * 900}L${MIRROR.x * K - mx * 900 + 900} ${MIRROR.y * K - my * 900}Z`} fill="#cbd5e1" stroke="#f8fafc" strokeWidth="8" />}
          {s.topic === "reflect" && s.lines && <Ways x={MIRROR.x * K} y={MIRROR.y * K} normal={s.angle} out={180 + 2 * s.angle} labels={{ in: `${s.angle}°`, out: `${s.angle}°` }} />}
          {s.topic === "refract" && <><path d={`M${edgeAt(0) * K} 0L${edgeAt(HIGH) * K} ${HIGH * K}`} stroke="#fff" strokeWidth="5" strokeDasharray="16 10" /><T x={60} y={HIGH * K - 24} anchor="start" size="l" color="#fff">{w("deep")}</T><T x={WIDE * K - 24} y={HIGH * K - 24} anchor="end" size="l" color="#fff">{w("shallow")}</T></>}
          {s.topic === "refract" && s.lines && <Ways x={edgeAt(HIGH / 2) * K} y={middle} normal={-edgeWay} out={-edgeWay + bent} labels={{ in: `${number(edgeWay, 0)}°`, out: `${number(bent, 0)}°`, through: true }} />}
          {together && s.lines && together.map((list, half) => list.map((points, n) => <polyline key={`${half}${n}`} points={points.map(([x, y]) => `${x * K},${y * K}`).join(" ")} fill="none" stroke={half ? "#fca5a5" : "#fde047"} strokeWidth="5" strokeDasharray={half ? "4 12" : undefined} strokeLinecap="round" />))}
          {curved && <g><polygon fill="#fff" opacity=".32" /><polyline ref={curve} fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" /></g>}
          {s.topic === "one" && <g transform={`translate(${Math.round(WIDE * 0.36) * K + 200} 66)`}><path d={`M0 -16V16M${(long / CELL) * K} -16V16M0 0H${(long / CELL) * K}`} stroke="#fff" strokeWidth="6" strokeLinecap="round" /><T x={(long / CELL) * K + 20} y="12" anchor="start" size="l" color="#fff">{`λ = ${number(long, 1)} cm`}</T></g>}
        </Canvas>
      </div>
      {s.lines && together && <p className="lab-sc-say"><span style={{ borderBottom: "4px solid #eab308" }}>{w("constructive")}</span><span style={{ borderBottom: "4px dotted #ef4444" }}>{w("destructive")}</span></p>}
      {s.topic !== "drop" && <Facts items={facts} />}
    </Lab>
  );
}
