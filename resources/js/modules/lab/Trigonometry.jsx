/* eslint-disable react-refresh/only-export-components */
import "./studioarts.css";
import { useMemo } from "react";
import { serverNow } from "../../pair";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { elapsed, flag, goodClock, oneOf, settings, started, stopped } from "./science.logic";
import { Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";
import { quadrant, radians, settle, SPECIAL, trig } from "./trigonometry.logic";

const words = {
  ...runWords, angle: ["Açı (°)", "Angle (°)"], special: ["Özel Açı", "Special Angle"], unit: ["Açı Birimi", "Unit Of Angle"], deg: ["Derece", "Degrees"], rad: ["Radyan", "Radians"], sin: ["Sinüs", "Sine"], cos: ["Kosinüs", "Cosine"], tan: ["Tanjant", "Tangent"], none: ["Tanımsız", "Undefined"],
  q0: ["Eksen Üzerinde", "On An Axis"], q1: ["I. Bölge", "Quadrant I"], q2: ["II. Bölge", "Quadrant II"], q3: ["III. Bölge", "Quadrant III"], q4: ["IV. Bölge", "Quadrant IV"],
  say: ["Çemberdeki noktanın koordinatları (cos α, sin α) olur.", "The point on the circle has the coordinates (cos α, sin α)."], sayTan: ["90° ve 270°'de kosinüs 0'dır; 0'a bölünemediği için tanjant tanımsızdır.", "At 90° and 270° the cosine is 0; nothing can be divided by 0, so the tangent is undefined."],
  signs: ["İşaretler", "Signs"], scene: ["Birim çember ve grafikler, açı {n} derece", "Unit circle and graphs at {n} degrees"], grip: ["Çemberdeki nokta, {n} derece", "Point on the circle, {n} degrees"], identity: ["sin²α + cos²α", "sin²α + cos²α"],
  hint: ["Çemberdeki noktayı sürükleyin; özel açılarda kendiliğinden durur.", "Drag the point on the circle; it settles on the special angles."],
  note: ["Birim çemberin yarıçapı 1 birimdir. Açı, x ekseninin pozitif yönünden saat yönünün tersine ölçülür. Tanjant, çembere (1, 0) noktasında teğet olan doğru üzerinde okunur; grafiği sayfaya sığmayan yerlerde kesilmiştir.", "The unit circle has a radius of 1. The angle is measured anticlockwise from the positive x axis. The tangent is read on the line touching the circle at (1, 0); its graph is cut where it leaves the picture."],
};
const RATE = 36; // degrees a second
const fields = settings({ unit: oneOf("deg", "rad"), sin: flag, cos: flag, tan: flag });
const angleOf = (s, now) => { const at = elapsed(s.clock, now, RATE); return at > 360 || (at === 360 && s.clock.since !== null) ? at % 360 : at; };
export const def = {
  id: "trigonometry",
  words,
  initial: () => ({ clock: stopped(60), unit: "deg", sin: true, cos: true, tan: false }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && s.clock.at >= 0 && s.clock.at <= 360 ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    switch (action) {
      case "start": return s.clock.since === null ? { ...s, clock: started(stopped(s.clock.at % 360), now) } : s;
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(Math.round(angleOf(s, now))) };
      case "angle": case "special": return Number.isFinite(value) ? { ...s, clock: stopped(Math.min(360, Math.max(0, Math.round(value)))) } : s;
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const at = Math.round(angleOf(s, serverNow()));
    return [
      runButton(w, s.clock.since !== null),
      ...fields.controls(s, w, ["sin", "cos", "tan"]),
      { id: "special", type: "choice", label: w("special"), value: SPECIAL.includes(at) ? at : "", options: [...(SPECIAL.includes(at) ? [] : [{ id: "", label: "—" }]), ...SPECIAL.map((id) => ({ id, label: s.unit === "rad" ? radians(id) : `${id}°` }))] },
      ...fields.controls(s, w, ["unit"]),
      { id: "angle", type: "step", label: w("angle"), value: at, min: 0, max: 360, step: 1 },
    ];
  },
};
const paints = { sin: "#dc2626", cos: "#2563eb", tan: "#15803d" };
const [OX, OY, R, GX, GW, W] = [172, 182, 118, 372, 396, 792];
const X = (deg) => GX + (deg / 360) * GW;

export default function Trigonometry() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const running = s.clock.since !== null;
  useRedraw(running);
  const at = angleOf(s, serverNow());
  const shown = running ? at : Math.round(at);
  const now = trig(shown);
  const [px, py] = [OX + now.cos * R, OY - now.sin * R];
  const q = quadrant(Math.round(at));
  const curves = useMemo(() => {
    const line = (name) => Array.from({ length: 181 }, (_, n) => [n * 2, trig(n * 2)[name]]);
    const d = (points) => points.map(([deg, v], n) => `${n ? "L" : "M"}${X(deg).toFixed(1)} ${(OY - v * R).toFixed(1)}`).join("");
    const tan = [[0, 89], [91, 269], [271, 360]].map(([from, to]) => d(Array.from({ length: to - from + 1 }, (_, n) => [from + n, Math.max(-20, Math.min(20, trig(from + n).tan))]))).join("");
    return { sin: d(line("sin")), cos: d(line("cos")), tan };
  }, []);
  const drag = (kind, p) => {
    if (kind === "down" && Math.hypot(p.x - OX, p.y - OY) > R + 46) return false;
    if (kind !== "up") { const deg = (Math.atan2(OY - p.y, p.x - OX) * 180) / Math.PI; act("angle", settle(deg < -0.5 ? deg + 360 : Math.max(0, deg))); }
    return undefined;
  };
  const value = (name) => (now[name] === null ? w("none") : `${!running && now.exact[name]?.match(/[√/]/) ? `${now.exact[name]} ≈ ` : ""}${number(now[name], 3)}`);
  const label = s.unit === "rad" ? `${radians(Math.round(at))} rad` : `${Math.round(at)}°`;
  const arc = (shown / 180) * Math.PI;
  const sign = (v) => (v === null || Math.abs(v) < 1e-9 ? "0" : v > 0 ? "+" : "−");
  const tanY = now.tan === null ? null : OY - now.tan * R;
  return (
    <Lab tool={tool} drag={{ x: { id: "angle", span: 360, wrap: true } }} more={["unit"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{`α = ${label} · ${w(`q${q}`)}`}</b><span>{w(now.tan === null && s.tan ? "sayTan" : "say")}</span></p>
      <Canvas width={W} height={364} label={w("scene", { n: Math.round(at) })} onPoint={tool.watching ? undefined : drag}>
        <defs><clipPath id="lab-ar-trig"><rect width={W} height="364" /></clipPath></defs>
        <path d={`M${OX} ${OY}H${OX + R}A${R} ${R} 0 0 0 ${OX} ${OY - R}Z`} fill={q === 1 ? "#eff6ff" : "#fff"} /><path d={`M${OX} ${OY}V${OY - R}A${R} ${R} 0 0 0 ${OX - R} ${OY}Z`} fill={q === 2 ? "#eff6ff" : "#fff"} />
        <path d={`M${OX} ${OY}H${OX - R}A${R} ${R} 0 0 0 ${OX} ${OY + R}Z`} fill={q === 3 ? "#eff6ff" : "#fff"} /><path d={`M${OX} ${OY}V${OY + R}A${R} ${R} 0 0 0 ${OX + R} ${OY}Z`} fill={q === 4 ? "#eff6ff" : "#fff"} />
        <path d={`M14 ${OY}H334M${OX} 18V346`} stroke="#94a3b8" strokeWidth="2" />
        <circle cx={OX} cy={OY} r={R} fill="none" stroke="#475569" strokeWidth="3.5" />
        {SPECIAL.slice(1).map((deg) => { const t = trig(deg); return <line key={deg} x1={OX + t.cos * (R - 6)} y1={OY - t.sin * (R - 6)} x2={OX + t.cos * (R + 6)} y2={OY - t.sin * (R + 6)} stroke="#475569" strokeWidth="2" />; })}
        {[["1", OX + R + 9, OY + 22, "start"], ["−1", OX - R - 9, OY + 22, "end"], ["1", OX - 10, OY - R - 10, "end"], ["−1", OX - 10, OY + R + 24, "end"]].map(([text, x, y, anchor], n) => <T key={n} x={x} y={y} anchor={anchor} size="s" soft>{text}</T>)}
        {/* The graphs */}
        <path d={`M${GX} ${OY - R}H${GX + GW}M${GX} ${OY + R}H${GX + GW}${[90, 180, 270, 360].map((deg) => `M${X(deg)} ${OY - R}V${OY + R}`).join("")}`} stroke="#e2e8f0" strokeWidth="1.5" strokeDasharray="5 5" />
        <path d={`M${GX} 18V346M${GX} ${OY}H${W - 8}`} stroke="#94a3b8" strokeWidth="2" />
        {[90, 180, 270, 360].map((deg) => <T key={deg} x={X(deg) - (deg === 360 ? 6 : 0)} y={OY + 22} size="s" soft halo>{s.unit === "rad" ? radians(deg) : `${deg}°`}</T>)}
        <g clipPath="url(#lab-ar-trig)" fill="none">
          {["tan", "cos", "sin"].filter((name) => s[name]).map((name) => <g key={name}><path d={curves[name]} stroke={paints[name]} strokeWidth="4" strokeLinejoin="round" opacity=".28" /><path d={curves[name]} stroke={paints[name]} strokeWidth="5" strokeLinejoin="round" clipPath="url(#lab-ar-past)" /></g>)}
          {s.tan && <><line x1={OX + R} x2={OX + R} y1="0" y2="364" stroke="#86efac" strokeWidth="2" />{tanY !== null && <><line x1={now.cos < 0 ? px : OX} y1={now.cos < 0 ? py : OY} x2={OX + R} y2={tanY} stroke="#86efac" strokeWidth="2.5" strokeDasharray="7 5" /><line x1={OX + R} x2={OX + R} y1={OY} y2={tanY} stroke={paints.tan} strokeWidth="7" strokeLinecap="round" /></>}</>}
        </g>
        <defs><clipPath id="lab-ar-past"><rect x="0" y="0" width={X(shown)} height="364" /></clipPath></defs>
        <path d={`M${OX + 30} ${OY}A30 30 0 ${shown > 180 ? 1 : 0} 0 ${OX + 30 * Math.cos(arc - 0.0001)} ${OY - 30 * Math.sin(arc - 0.0001)}`} fill="none" stroke="#f59e0b" strokeWidth="5" />
        <line x1={OX} y1={OY} x2={px} y2={py} stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
        {s.cos && <line x1={OX} x2={px} y1={OY} y2={OY} stroke={paints.cos} strokeWidth="7" strokeLinecap="round" />}
        {s.sin && <><line x1={px} x2={px} y1={OY} y2={py} stroke={paints.sin} strokeWidth="7" strokeLinecap="round" /><line x1={px} x2={X(shown)} y1={py} y2={py} stroke={paints.sin} strokeWidth="2" strokeDasharray="6 6" opacity=".7" /></>}
        <line x1={X(shown)} x2={X(shown)} y1="18" y2="346" stroke="#f59e0b" strokeWidth="2.5" />
        {["tan", "cos", "sin"].filter((name) => s[name] && now[name] !== null && Math.abs(now[name]) < 1.4).map((name) => <circle key={name} cx={X(shown)} cy={OY - now[name] * R} r="8" fill={paints[name]} stroke="#fff" strokeWidth="2.5" />)}
        {tool.watching ? <circle cx={px} cy={py} r="11" fill="#f59e0b" stroke="#fff" strokeWidth="3" /> : <Handle x={px} y={py} r={14} fill="#f59e0b" label={w("grip", { n: Math.round(at) })} onKey={(dx, dy) => act("angle", Math.round(at) + dx - dy)} />}
      </Canvas>
      <Facts items={[...["sin", "cos", "tan"].map((name) => ({ key: name, label: `${w(name)} (${name} α)`, value: value(name), color: paints[name] })), { label: w("signs"), value: `sin ${sign(now.sin)}  cos ${sign(now.cos)}  tan ${sign(now.tan)}`.replace(/tan 0$/, now.tan === null ? "tan ∅" : "tan 0") }]} />
    </Lab>
  );
}
