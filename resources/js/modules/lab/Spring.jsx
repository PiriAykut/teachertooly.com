/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useState } from "react";
import { PiArrowClockwiseBold, PiMinusBold, PiPlusBold, PiTrashBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { bentBy, bounce, bounceTime, LIMIT, places, springs, stretchOf } from "./mechanics.logic";
import { amber, blue, Fade, green, metal, placeWords, Plot, red, Two, useName } from "./mechanicsParts";
import { clamp, flag, oneOf, range, settings, within } from "./science.logic";
import { Arrow, Facts, Lab, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...placeWords,
  spring: ["Yay", "Spring"], soft: ["Yumuşak (20 N/m)", "Soft (20 N/m)"], medium: ["Orta (40 N/m)", "Medium (40 N/m)"], hard: ["Sert (80 N/m)", "Stiff (80 N/m)"],
  more: ["100 g Ekle", "Add 100 g"], less: ["100 g Çıkar", "Take Off 100 g"], grams: ["Asılan Kütle (g)", "Hanging Mass (g)"], clear: ["Ölçümleri Sil", "Clear Measurements"], clearAsk: ["Grafikteki bütün ölçümler silinsin mi?", "Clear all measurements from the graph?"], renew: ["Yeni Yay Tak", "Fit A New Spring"], line: ["Doğruyu Çiz", "Draw The Line"],
  force: ["Uygulanan Kuvvet", "Force Applied"], stretch: ["Uzama", "Stretch"], stiff: ["Yay Sabiti", "Spring Constant"], energy: ["Esneklik Potansiyel Enerjisi", "Elastic Energy"], beat: ["Salınım Periyodu", "Period Of Bouncing"], axisX: ["Uzama (cm)", "Stretch (cm)"], axisF: ["Kuvvet (N)", "Force (N)"],
  sayLaw: ["Kuvvet iki katına çıkınca uzama da iki katına çıkar.", "Twice the force gives twice the stretch."], law: ["F = k · x", "F = k · x"], over: ["Esneklik Sınırı Aşıldı!", "Past The Elastic Limit!"], overText: ["Yay kalıcı olarak uzadı; ağırlık çıkarılsa da eski boyuna dönmez.", "The spring is stretched for good; it will not go back to its old length."],
  limit: ["Esneklik sınırı", "Elastic limit"], rest: ["Asılmadan önceki boy", "Length before loading"], hang: ["Asılı ağırlık: aşağı çekip bırakın", "The weight: pull it down and let go"], scene: ["Yaya asılı ağırlıklar ve cetvel", "Weights on a spring beside a ruler"], graph: ["Kuvvet – uzama grafiği", "Graph of force against stretch"],
  hint: ["Ağırlığı aşağı çekip bırakırsanız yay salınır. Her ölçüm grafiğe kendiliğinden eklenir.", "Pull the weight down and let go to make it bounce. Every measurement is added to the graph."],
  note: ["Yayın ve kancanın kütlesi katılmaz. Esneklik sınırı her yay için 35 cm alınmıştır; sınırdan sonra kalıcı uzama basitleştirilmiştir, gerçek yay aşırı yüklenince kopabilir. Salınımın sönmesi temsilîdir. g, seçilen yere göre değişir: aynı kütle Ay’da yayı daha az uzatır.", "The mass of the spring and hook is left out. The elastic limit is taken as 35 cm for every spring; the lasting stretch beyond it is simplified, and a real spring may break. How the bouncing dies away is only indicative. g depends on the place: the same mass stretches the spring less on the Moon."],
};
const fields = settings({ spring: oneOf(...Object.keys(springs)), grams: range(0, 1000, 50), place: oneOf("earth", "moon", "mars"), line: flag });
const MOST = 62; // cm of stretch there is room for
const g = (s) => places[s.place].g;
const restOf = (s) => Math.min(MOST, stretchOf(s.spring, s.grams, g(s)) + s.bent);
const forceOf = (s) => (s.grams / 1000) * g(s);
const nowOf = (s, now) => (s.since === null ? restOf(s) : bounce(s.from, restOf(s), bounceTime(s.spring, s.grams), Math.max(0, now - s.since) / 1000));
const point = (s) => ({ spring: s.spring, force: Number(forceOf(s).toFixed(4)), stretch: Number(restOf(s).toFixed(3)) });
const add = (points, one) => (one.force === 0 || points.some((old) => old.spring === one.spring && Math.abs(old.force - one.force) < 1e-3 && Math.abs(old.stretch - one.stretch) < 0.01) ? points : [...points, one].slice(-60));
// The weight or the spring changed: it bounces from where it was to where it will rest.
function moved(old, next, now) {
  const bent = Math.max(next.bent, bentBy(stretchOf(next.spring, next.grams, g(next))));
  const s = { ...next, bent, from: clamp(nowOf(old, now), 0, MOST), since: now };
  return { ...s, points: add(s.points, point(s)) };
}

export const def = {
  id: "spring",
  words,
  initial: () => {
    const s = { spring: "medium", grams: 400, place: "earth", line: true, bent: 0, from: 24, since: serverNow(), points: [] };
    return { ...s, points: [100, 200, 300, 400].map((grams) => point({ ...s, grams })) };
  },
  check: (s) => (fields.check(s) && within(s.bent, 0, MOST) && within(s.from, 0, MOST) && (s.since === null || within(s.since, 0, 1e15)) && s.points.length <= 60 && s.points.every((one) => Object.hasOwn(springs, one.spring) && within(one.force, 0, 100) && within(one.stretch, 0, MOST)) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    switch (action) {
      case "more": case "less": { const next = fields.put(s, "grams", s.grams + (action === "more" ? 100 : -100)); return next === s ? s : moved(s, next, now); }
      case "clear": return s.points.length ? { ...s, points: [] } : s;
      case "renew": return s.bent ? { ...s, grams: 0, bent: 0, from: clamp(nowOf(s, now), 0, LIMIT), since: now } : s;
      // Pulled by hand to `value` cm, and let go.
      case "let": return Number.isFinite(value) ? { ...s, from: clamp(value, 0, MOST), since: now } : s;
      case "line": return fields.put(s, action, value);
      default: { const next = fields.put(s, action, value); return next === s ? s : moved(s, action === "spring" ? { ...next, bent: 0 } : next, now); }
    }
  },
  controls: (s, w) => [
    { id: "more", type: "button", label: w("more"), icon: PiPlusBold, main: true, disabled: s.grams >= 1000 }, { id: "less", type: "button", label: w("less"), icon: PiMinusBold, disabled: s.grams <= 0 },
    s.bent > 0 && { id: "renew", type: "button", label: w("renew"), icon: PiArrowClockwiseBold },
    ...fields.controls(s, w, ["spring", "grams", "place", "line"]),
    s.points.length > 0 && { id: "clear", type: "button", label: w("clear"), icon: PiTrashBold, confirm: w("clearAsk") },
  ].filter(Boolean),
};

const colors = { soft: green, medium: blue, hard: amber };
const [TOP, CM, CX, FREE] = [30, 3.65, 210, 60]; // FREE: the height of the spring before it is loaded
const turns = 13;
const coil = (x, y, long, half) => `M${x} ${y}V${y + 6}${Array.from({ length: turns * 2 }, (_, n) => `L${x + (n % 2 ? -half : half)} ${(y + 6 + ((n + 0.5) * (long - 12)) / (turns * 2)).toFixed(1)}`).join("")}L${x} ${(y + long - 6).toFixed(1)}V${y + long}`;
export default function Spring() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const id = useName();
  const [held, setHeld] = useState(null);
  const now = serverNow();
  const calm = s.since === null || now - s.since > 9000;
  useRedraw(!calm && held === null);
  const rest = restOf(s);
  const at = clamp(held ?? (calm ? rest : nowOf(s, now)), -4, MOST);
  const force = forceOf(s);
  const k = springs[s.spring];
  const tip = TOP + FREE + at * CM;
  const discs = [...Array.from({ length: Math.floor(s.grams / 100) }, () => 100), ...(s.grams % 100 ? [50] : [])];
  const pull = (kind, point2) => {
    if (kind === "down") { if (!s.grams || Math.abs(point2.x - CX) > 70 || point2.y < tip - 10) return false; }
    if (kind === "up") { if (held !== null) act("let", held); setHeld(null); return undefined; }
    // Not so far that the hand would spoil the spring.
    setHeld(clamp((point2.y - 34 - TOP - FREE) / CM, rest, Math.max(rest, Math.min(rest * 1.7 + 3, LIMIT))));
    return undefined;
  };
  const law = (spring) => [[0, 0], [60, springs[spring] * 0.6]].map(([x, y]) => (y > 10 ? [(10 / springs[spring]) * 100, 10] : [x, y]));
  const measured = [...new Set(s.points.map((one) => one.spring))];
  return (
    <Lab tool={tool} drag={{ y: { id: "grams", span: -1000 } }} more={["place", "line", "clear"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status" data-tone={s.bent ? "bad" : undefined}><b>{w(s.bent ? "over" : "law")}</b><span>{w(s.bent ? "overText" : "sayLaw")}</span></p>
      <Two a={380} b={370}>
        <Canvas className="lab-me-main" width={380} height={380} label={w("scene")} onPoint={tool.watching ? undefined : pull} style={{ background: "linear-gradient(#f0fdfa,#fff)" }}>
          <defs><Fade id={`${id}m`} colors={metal} /><Fade id={`${id}d`} colors={["#fbbf24", "#fef3c7", "#f59e0b", "#b45309"]} /><Fade id={`${id}r`} colors={["#fde68a", "#fcd34d"]} /></defs>
          <rect x="120" y="10" width="180" height="16" rx="5" fill="#475569" /><circle cx={CX} cy={TOP} r="5" fill="#1e293b" />
          <rect x="44" y={TOP + FREE - 14} width="52" height={60 * CM + 28} rx="5" fill={`url(#${id}r)`} stroke="#b45309" strokeWidth="2" />
          {Array.from({ length: 31 }, (_, n) => n * 2).map((cm) => <g key={cm}><line x1={cm % 10 ? 84 : 74} x2="96" y1={TOP + FREE + cm * CM} y2={TOP + FREE + cm * CM} stroke="#78350f" strokeWidth={cm % 10 ? 1.3 : 2.5} />{cm % 10 === 0 && <T x="70" y={TOP + FREE + cm * CM + 5} anchor="end" size="s" color="#78350f">{cm}</T>}</g>)}
          <line x1="96" x2="330" y1={TOP + FREE} y2={TOP + FREE} stroke="#64748b" strokeWidth="1.5" strokeDasharray="6 6" />
          <line x1="96" x2="330" y1={TOP + FREE + LIMIT * CM} y2={TOP + FREE + LIMIT * CM} stroke={red} strokeWidth="1.5" strokeDasharray="3 6" /><T x="374" y={TOP + FREE + LIMIT * CM + 18} anchor="end" size="s" color="#b91c1c" className="lab-sc-wide">{w("limit")}</T>
          <path d={coil(CX, TOP, FREE + at * CM, 21)} fill="none" stroke="#475569" strokeWidth={{ soft: 4, medium: 6, hard: 8 }[s.spring]} strokeLinejoin="round" strokeLinecap="round" /><path d={coil(CX, TOP, FREE + at * CM, 21)} fill="none" stroke={s.bent ? "#fca5a5" : "#cbd5e1"} strokeWidth={{ soft: 1.5, medium: 2.5, hard: 3.5 }[s.spring]} strokeLinejoin="round" strokeLinecap="round" />
          <path d={`M98 ${tip}l16 -7v14zM112 ${tip}H${CX}`} fill={blue} stroke={blue} strokeWidth="2.5" />
          <g transform={`translate(${CX} ${tip})`}>
            <path d={`M0 0V${10 + discs.length * 7}`} stroke="#475569" strokeWidth="4" strokeLinecap="round" />
            {discs.map((disc, n) => <rect key={n} x={disc === 100 ? -42 : -30} y={9 + n * 7.4} width={disc === 100 ? 84 : 60} height="7.4" rx="3" fill={`url(#${id}d)`} stroke="#92400e" strokeWidth="1.2" />)}
            <path d={`M-16 ${12 + discs.length * 7.4}H16`} stroke="#475569" strokeWidth="5" strokeLinecap="round" />
          </g>
          {force > 0 && <Arrow x1={CX + 62} y1={tip + 8} x2={CX + 62} y2={tip + 24 + force * 4.5} color={red} width={6} head={15} />}
          <T x={CX + 76} y={tip + 26} anchor="start" color="#b91c1c" halo>{`${number(force, 2)} N`}</T>
          {!tool.watching && s.grams > 0 && <Handle x={CX} y={tip + 34} label={w("hang")} onKey={(_, dy) => dy > 0 && act("let", Math.min(Math.max(rest, LIMIT), rest * 1.5 + 2))}><rect x="-46" y="-30" width="92" height="90" fill="transparent" /></Handle>}
          <T x="374" y={TOP + FREE - 8} anchor="end" color="#1d4ed8" style={{ fontWeight: 800 }}>{`x = ${number(at)} cm`}</T>
        </Canvas>
        <Canvas className="lab-me-side" width={370} height={380} label={w("graph")}>
          <rect x={44 + (LIMIT / 60) * 304} y="36" width={(25 / 60) * 304} height="292" fill="#fee2e2" opacity=".55" />
          <Plot x={44} y={36} width={304} height={292} maxX={60} maxY={10} stepX={10} stepY={2} labelX={w("axisX")} labelY={w("axisF")} number={number}
            curves={s.line ? measured.map((one) => ({ points: law(one), color: colors[one], thick: 3, pale: true })) : []} dots={s.points.map((one) => ({ x: one.stretch, y: one.force, color: colors[one.spring] }))} now={force > 0 ? { x: rest, y: force } : null} />
          {s.line && measured.map((one) => { const [, [x, y]] = law(one); return <T key={one} x={44 + (Math.min(x, 60) / 60) * 304 - 8} y={328 - (y / 10) * 292 + (one === "soft" ? 62 : 14)} anchor="end" size="s" color={colors[one]}>{`${springs[one]} N/m`}</T>; })}
        </Canvas>
      </Two>
      <Facts items={[{ label: w("force"), value: `${number(force, 2)} N`, color: red }, { label: w("stretch"), value: `${number(rest)} cm`, color: blue }, { label: w("stiff"), value: `${k} N/m` }, { label: w("energy"), value: `${number((k * ((rest - s.bent) / 100) ** 2) / 2, 2)} J` }, s.grams > 0 && { label: w("beat"), value: `${number(bounceTime(s.spring, s.grams), 2)} s` }]} />
    </Lab>
  );
}
