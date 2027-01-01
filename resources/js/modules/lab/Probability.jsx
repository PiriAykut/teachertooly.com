/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./math.css";
import { useEffect, useRef, useState } from "react";
import { PiArrowCounterClockwiseBold, PiPlayBold } from "react-icons/pi";
import { Canvas, Stage, stillness } from "../kit/ui";
import useTool from "../kit/useTool";
import { among, frac, int, isInt, put } from "./mathCore";
import { useBox, useDeck } from "./mathParts";
import { KINDS, outcomes, trial, waysOf } from "./probabilityMath";

const words = {
  kind: ["Deney", "Experiment"], coin: ["Para", "Coins"], dice: ["Zar", "Dice"], spinner: ["Çark", "Spinner"], bag: ["Torba", "Bag"],
  coins: ["Para Sayısı", "Number Of Coins"], dices: ["Zar Sayısı", "Number Of Dice"], run1: ["1 Kez Dene", "Try Once"], run10: ["10 Kez", "10 Times"], run100: ["100 Kez", "100 Times"], run1000: ["1000 Kez", "1000 Times"], clear: ["Denemeleri Sil", "Clear Trials"],
  theory: ["Kuramsalı Göster", "Show Theory"], view: ["Görünüm", "View"], bars: ["Sütunlar", "Bars"], table: ["Tablo", "Table"], line: ["Yaklaşma Grafiği", "Convergence"],
  c0: ["Mavi", "Blue"], c1: ["Kırmızı", "Red"], c2: ["Sarı", "Yellow"], c3: ["Yeşil", "Green"], parts: ["{c} Dilim", "{c} Parts"], balls: ["{c} Top", "{c} Balls"],
  heads: ["Tura", "Heads"], tails: ["Yazı", "Tails"], nHeads: ["{n} Tura", "{n} Heads"], h: ["T", "H"], t: ["Y", "T"],
  trials: ["Deneme", "Trials"], outcome: ["Sonuç", "Outcome"], count: ["Kaç Kez", "Count"], exp: ["Deneysel", "Experimental"], the: ["Kuramsal", "Theoretical"],
  event: ["Olay: {list}", "Event: {list}"], eventLine: ["Kuramsal olasılık {a} = {p}", "Theoretical probability {a} = {p}"], eventExp: ["Deneyde {n} / {m} = {p}", "In the experiment {n} / {m} = {p}"], noExp: ["Henüz deneme yapılmadı.", "No trials yet."],
  chart: ["Sonuçların deneysel ve kuramsal olasılıkları", "Experimental and theoretical probabilities of the outcomes"], chartLine: ["Olayın deneme sayısına göre göreli sıklığı", "Relative frequency of the event against the number of trials"],
  last: ["Son sonuç: {v}", "Last outcome: {v}"], ready: ["Denemeye hazır", "Ready to try"], hint: ["Olaya katmak ya da olaydan çıkarmak için sütuna dokunun. Deneme arttıkça deneysel olasılık kuramsala yaklaşır.", "Tap a bar to add it to the event or take it out. With more trials the experiment comes closer to theory."],
  lineHint: ["Kesikli çizgi kuramsal olasılıktır.", "The dashed line is the theoretical probability."],
};
const COLORS = ["#2563c9", "#dc3b3b", "#eab308", "#1a9155"];
const MOST = 1000000;
const START = { coin: { many: 1, mix: [3, 2, 2, 1] }, dice: { many: 1, mix: [3, 2, 2, 1] }, spinner: { many: 1, mix: [3, 1, 2, 2] }, bag: { many: 1, mix: [5, 3, 2, 0] } };
const empty = { counts: [], total: 0, last: null, past: [], at: 0 };
const start = (kind, more = {}) => {
  const s = { kind, ...START[kind], ...more };
  return { ...s, event: [firstEvent(s)], theory: true, view: "bars", ...empty };
};
const firstEvent = (s) => (s.kind === "dice" ? (s.many === 1 ? 6 : 7 * Math.floor(s.many / 2) + 3.5 * (s.many % 2) - (s.many % 2 ? 0.5 : 0)) : outcomes(s)[0].id);
const initial = () => start("dice", { many: 2 });
const again = (s, more) => { const next = { ...s, ...more, ...empty }; return { ...next, event: [firstEvent(next)] }; };
// counts[n] belongs to the n-th possible outcome.
const favourable = (s, counts) => outcomes(s).reduce((sum, { id }, n) => sum + (s.event.includes(id) ? counts[n] ?? 0 : 0), 0);

export const def = {
  id: "probability",
  words,
  initial,
  check(s) {
    if (!KINDS.includes(s.kind) || !isInt(s.many, 1, s.kind === "dice" ? 3 : 4) || !Array.isArray(s.mix) || s.mix.length !== 4 || !s.mix.every((n) => isInt(n, 0, 10)) || s.mix.every((n) => !n)) return null;
    const list = outcomes(s);
    const row = (counts) => Array.isArray(counts) && (counts.length === 0 || counts.length === list.length) && counts.every((n) => isInt(n, 0, MOST));
    return row(s.counts) && s.total === s.counts.reduce((a, b) => a + b, 0) && ["bars", "table", "line"].includes(s.view) && typeof s.at === "number" && Array.isArray(s.event) && s.event.every((id) => list.some((o) => o.id === id))
      && Array.isArray(s.past) && s.past.length <= 80 && s.past.every((p) => Array.isArray(p) && p.length === list.length && row(p)) && (s.last === null || (Array.isArray(s.last.faces) && s.last.faces.length <= 4 && s.last.faces.every((n) => isInt(n, 0, 40)) && list.some((o) => o.id === s.last.id)))
      ? { ...s, theory: Boolean(s.theory) } : null;
  },
  reduce(s, action, value) {
    const times = { run1: 1, run10: 10, run100: 100, run1000: 1000 }[action];
    if (times) {
      if (s.total + times > MOST) return s;
      const list = outcomes(s);
      const counts = s.counts.length ? [...s.counts] : list.map(() => 0);
      const past = [...s.past];
      let last = null;
      // For the graph: the counts after 1, 2, 3 … then ever further apart.
      for (let n = 1; n <= times; n += 1) {
        last = trial(s);
        counts[list.findIndex((o) => o.id === last.id)] += 1;
        const total = s.total + n;
        if (total <= 10 || (total <= 100 && total % 5 === 0) || (total <= 1000 && total % 50 === 0) || total % 500 === 0) past.push([...counts]);
      }
      // Too many points: every second one of the older half goes.
      while (past.length > 80) for (let n = past.length - 2; n > 0 && past.length > 60; n -= 2) past.splice(n, 1);
      return { ...s, counts, total: s.total + times, last, past, at: s.at + 1 };
    }
    switch (action) {
      case "kind": return KINDS.includes(value) && value !== s.kind ? { ...start(value), theory: s.theory, view: s.view } : s;
      case "many": { const many = int(value, 1, s.kind === "dice" ? 3 : 4, s.many); return many === s.many ? s : again(s, { many }); }
      case "mix0": case "mix1": case "mix2": case "mix3": {
        const at = Number(action[3]);
        const n = int(value, 0, 10, s.mix[at]);
        const mix = s.mix.map((old, i) => (i === at ? n : old));
        return n === s.mix[at] || mix.every((v) => !v) ? s : again(s, { mix });
      }
      case "clear": return s.total ? { ...s, ...empty } : s;
      case "theory": return put(s, { theory: Boolean(value) });
      case "view": return put(s, { view: among(value, ["bars", "table", "line"], s.view) });
      case "event": return !outcomes(s).some((o) => o.id === value) ? s : { ...s, event: s.event.includes(value) ? s.event.filter((id) => id !== value) : [...s.event, value] };
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "run1", type: "button", label: w("run1"), icon: PiPlayBold, main: true },
    ...["run10", "run100", "run1000"].map((id) => ({ id, type: "button", label: w(id) })),
    { id: "clear", type: "button", label: w("clear"), icon: PiArrowCounterClockwiseBold, disabled: !s.total },
    { id: "theory", type: "toggle", label: w("theory"), value: s.theory },
    { id: "kind", type: "choice", label: w("kind"), value: s.kind, options: KINDS.map((id) => ({ id, label: w(id) })) },
    { id: "view", type: "choice", label: w("view"), value: s.view, options: ["bars", "table", "line"].map((id) => ({ id, label: w(id) })) },
    (s.kind === "coin" || s.kind === "dice") && { id: "many", type: "step", label: w(s.kind === "coin" ? "coins" : "dices"), value: s.many, min: 1, max: s.kind === "dice" ? 3 : 4 },
    ...(s.kind === "spinner" || s.kind === "bag" ? s.mix.map((n, c) => ({ id: `mix${c}`, type: "step", label: w(s.kind === "bag" ? "balls" : "parts", { c: w(`c${c}`) }), value: n, min: 0, max: 10 })) : []),
  ].filter(Boolean),
};

const PIPS = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
function Die({ value, x, y, size = 62 }) {
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2})`}>
      <rect width={size} height={size} rx={size * 0.2} fill="#fff" stroke="#334155" strokeWidth="2.5" />
      {(PIPS[value] ?? []).map((n) => <circle key={n} cx={size * (0.25 + ((n - 1) % 3) * 0.25)} cy={size * (0.25 + Math.floor((n - 1) / 3) * 0.25)} r={size * 0.085} fill="#1e293b" />)}
    </g>
  );
}

// What is thrown, drawn or spun. While `busy` the faces tumble; the outcome is known already.
function Scene({ s, w, busy, tick, label }) {
  const H = 150;
  const faces = s.last?.faces;
  if (s.kind === "coin" || s.kind === "dice") {
    const W = Math.max(150, s.many * 80 + 20);
    return (
      <Canvas width={W} height={H} label={label} className="lab-scene">
        {Array.from({ length: s.many }, (_, n) => {
          const x = W / 2 + (n - (s.many - 1) / 2) * 80;
          if (s.kind === "dice") return <Die key={n} x={x} y={H / 2} value={busy ? 1 + ((tick * 5 + n * 2) % 6) : faces?.[n] ?? [3, 4, 5][n]} />;
          const heads = busy ? (tick + n) % 2 : faces?.[n] ?? 1;
          return <g key={n} transform={`translate(${x} ${H / 2})`}><ellipse rx={busy && tick % 2 ? 14 : 34} ry="34" fill={heads ? "#f0c04a" : "#dbe1e8"} stroke={heads ? "#a87813" : "#7b8794"} strokeWidth="3" /><text y="10" fontSize="28" textAnchor="middle" style={{ fontWeight: 800 }}>{busy && tick % 2 ? "" : w(heads ? "h" : "t")}</text></g>;
        })}
      </Canvas>
    );
  }
  const list = s.mix.flatMap((n, c) => Array.from({ length: n }, () => c));
  if (s.kind === "spinner") {
    const at = (part, r) => `${r * Math.sin(part * 2 * Math.PI)},${-r * Math.cos(part * 2 * Math.PI)}`;
    // The part that came out stands under the pointer.
    const turn = (s.last ? -((s.last.faces[0] + 0.5) / list.length) * 360 : 0) + (busy ? tick * 47 : 0);
    return (
      <Canvas width={170} height={H} label={label} className="lab-scene">
        <g transform={`translate(85 82) rotate(${turn})`}>
          {list.length === 1 ? <circle r="62" fill={COLORS[list[0]]} /> : list.map((c, n) => <path key={n} d={`M0,0L${at(n / list.length, 62)}A62,62 0 ${list.length < 2 ? 1 : 0} 1 ${at((n + 1) / list.length, 62)}Z`} fill={COLORS[c]} stroke="#fff" strokeWidth="2" />)}
          <circle r="9" fill="#1e293b" />
        </g>
        <path d="M85,30l-10,-22h20z" fill="#1e293b" />
      </Canvas>
    );
  }
  const across = 8;
  return (
    <Canvas width={200} height={H} label={label} className="lab-scene">
      <path d="M62,34q38,-14 76,0q46,44 36,96q-2,14 -18,14h-112q-16,0 -18,-14q-10,-52 36,-96z" fill="#f5ead9" stroke="#8b5e3c" strokeWidth="3" />
      <path d="M60,34q40,14 80,0" fill="none" stroke="#8b5e3c" strokeWidth="5" strokeLinecap="round" />
      {list.map((c, n) => { const r = list.length > 24 ? 6.5 : 8; return <circle key={n} cx={100 + ((n % across) - (Math.min(across, list.length) - 1) / 2) * (r * 2 + 1)} cy={134 - Math.floor(n / across) * (r * 2 + 1)} r={r} fill={COLORS[c]} stroke="#00000040" />; })}
      {(s.last || busy) && <circle cx="100" cy="18" r="14" fill={busy ? COLORS[list[(tick * 3) % list.length]] : COLORS[s.last.id]} stroke="#1e293b" strokeWidth="2.5" />}
    </Canvas>
  );
}

export default function Probability() {
  const tool = useTool(def);
  const { state: s, act, w, locale, watching } = tool;
  const deck = useDeck(tool, ["run1", "run10", "run100", "run1000", "clear", "theory", "kind", "view"]);
  const [box, width] = useBox(688);
  const list = outcomes(s);
  const all = waysOf(list);
  const count = (n) => s.counts[n] ?? 0;
  const color = (id) => (s.kind === "spinner" || s.kind === "bag" ? COLORS[id] : "rgb(var(--brand-600))");
  const name = (id) => (s.kind === "dice" ? String(id) : s.kind === "coin" ? (s.many === 1 ? w(id ? "heads" : "tails") : w("nHeads", { n: id })) : w(`c${id}`));
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });

  // A short tumble after a new throw; what came out is shown when it ends.
  const [tick, setTick] = useState(0);
  const seen = useRef(s.at);
  useEffect(() => {
    if (seen.current === s.at) return undefined;
    const fresh = s.at > seen.current;
    seen.current = s.at;
    if (!fresh || stillness()) return undefined;
    let n = 8;
    setTick(n);
    const timer = setInterval(() => { n -= 1; setTick(n); if (!n) clearInterval(timer); }, 60);
    return () => { clearInterval(timer); setTick(0); };
  }, [s.at]);

  const good = list.filter((o) => s.event.includes(o.id));
  const ways = waysOf(good);
  const hits = favourable(s, s.counts);
  const fine = frac(ways, all);
  const fraction = fine[1] === all ? `${ways}/${all}` : `${ways}/${all} = ${fine.join("/")}`;
  const top = Math.max(...list.map((o) => o.ways / all), ...(s.total ? list.map((_, n) => count(n) / s.total) : [0]));
  const limit = Math.min(1, Math.ceil(top * 1.12 * 10) / 10);
  const height = 210;
  const [x0, floor, roof] = [44, height - 30, 14];
  const y = (p) => floor - (p / limit) * (floor - roof);
  const cw = (width - x0 - 10) / list.length;
  const lines = [0, 0.25, 0.5, 0.75, 1].map((p) => p * limit);
  const plain = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const axis = lines.map((p) => <g key={p}><line x1={x0} x2={width - 8} y1={y(p)} y2={y(p)} stroke="#e2e8f0" strokeWidth="1.5" /><text x={x0 - 6} y={y(p) + 4} fontSize="12" textAnchor="end" data-soft="">{plain.format(p)}</text></g>);
  const points = s.past.map((counts) => { const total = counts.reduce((a, b) => a + b, 0); return [total, favourable(s, counts) / total]; });
  const far = Math.max(10, s.total);
  const px = (n) => x0 + (Math.log10(n) / Math.log10(far)) * (width - x0 - 16);
  const py = (p) => floor - p * (floor - roof);
  return (
    <Stage tool={tool} {...deck}>
      <div className="lab-chance">
        <Scene s={s} w={w} busy={tick > 0} tick={tick} label={s.last ? w("last", { v: name(s.last.id) }) : w("ready")} />
        <div>
          <p><span>{w("trials")}</span> <b className="lab-trials">{number.format(s.total)}</b></p>
          <p>{w("event", { list: good.map((o) => name(o.id)).join(", ") || "—" })}</p>
          {s.theory && <p className="lab-mark-the" dir="auto">{w("eventLine", { a: fraction, p: percent.format(ways / all) })}</p>}
          <p className="lab-mark-exp">{s.total ? w("eventExp", { n: number.format(hits), m: number.format(s.total), p: percent.format(hits / s.total) }) : w("noExp")}</p>
        </div>
      </div>
      <div ref={box}>
        {s.view === "table" ? (
          <div className="lab-table"><table>
            <thead><tr><th>{w("outcome")}</th><th>{w("count")}</th><th>{w("exp")}</th>{s.theory && <th>{w("the")}</th>}</tr></thead>
            <tbody>{list.map((o, n) => <tr key={o.id} data-on={s.event.includes(o.id) || undefined}><th>{name(o.id)}</th><td>{number.format(count(n))}</td><td>{s.total ? percent.format(count(n) / s.total) : "—"}</td>{s.theory && <td>{o.ways}/{all} · {percent.format(o.ways / all)}</td>}</tr>)}</tbody>
          </table></div>
        ) : s.view === "line" ? (
          <Canvas width={width} height={height} label={w("chartLine")}>
            {[0, 0.25, 0.5, 0.75, 1].map((p) => <g key={p}><line x1={x0} x2={width - 8} y1={py(p)} y2={py(p)} stroke="#e2e8f0" strokeWidth="1.5" /><text x={x0 - 6} y={py(p) + 4} fontSize="12" textAnchor="end" data-soft="">{plain.format(p)}</text></g>)}
            {[1, 10, 100, 1000, 10000, 100000, 1000000].filter((n) => n <= far).map((n) => <text key={n} x={px(n)} y={height - 10} fontSize="12" textAnchor="middle" data-soft="">{number.format(n)}</text>)}
            {s.theory && <line x1={x0} x2={width - 8} y1={py(ways / all)} y2={py(ways / all)} stroke="#c2410c" strokeWidth="2.5" strokeDasharray="8 6" />}
            {points.length > 1 && <polyline points={points.map(([n, p]) => `${px(n)},${py(p)}`).join(" ")} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="2.5" strokeLinejoin="round" />}
            {points.length > 0 && <circle cx={px(points[points.length - 1][0])} cy={py(points[points.length - 1][1])} r="5" fill="rgb(var(--brand-600))" />}
          </Canvas>
        ) : (
          <Canvas width={width} height={height} label={w("chart")} onPoint={watching ? undefined : (kind, point) => { const n = Math.floor((point.x - x0) / cw); if (kind === "down" && list[n] && point.x > x0) act("event", list[n].id); return false; }}>
            {axis}
            {list.map((o, n) => {
              const p = s.total ? count(n) / s.total : 0;
              const bw = Math.min(64, cw * 0.66);
              const x = x0 + (n + 0.5) * cw;
              const on = s.event.includes(o.id);
              const text = name(o.id);
              return (
                <g key={o.id} style={watching ? undefined : { cursor: "pointer" }} role="button" tabIndex={watching ? undefined : 0} aria-pressed={on} aria-label={`${text}: ${number.format(count(n))}`} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); act("event", o.id); } }}>
                  <rect x={x - cw / 2 + 1} y={roof - 8} width={cw - 2} height={height - roof + 6} rx="6" fill={on ? "rgb(var(--brand-50))" : "transparent"} />
                  <rect x={x - bw / 2} y={y(p)} width={bw} height={Math.max(0, floor - y(p))} rx="3" fill={color(o.id)} opacity={on ? 1 : 0.5} />
                  {s.theory && <line x1={x - bw / 2 - 4} x2={x + bw / 2 + 4} y1={y(o.ways / all)} y2={y(o.ways / all)} stroke="#c2410c" strokeWidth="3.5" strokeDasharray="7 4" />}
                  {s.total > 0 && cw > 34 && (floor - y(p) >= 22
                    ? <text x={x} y={floor - 7} fontSize="13" textAnchor="middle" style={{ fill: on && o.id !== 2 ? "#fff" : "#0f172a" }}>{number.format(count(n))}</text>
                    : <text x={x} y={Math.min(y(p), s.theory ? y(o.ways / all) : floor) - 7} fontSize="13" textAnchor="middle">{number.format(count(n))}</text>)}
                  <text x={x} y={height - 9} fontSize={Math.min(16, (cw * 1.5) / text.length)} textAnchor="middle" style={{ fontWeight: on ? 800 : 500 }}>{text}</text>
                </g>
              );
            })}
            <line x1={x0} x2={width - 8} y1={floor} y2={floor} stroke="#64748b" strokeWidth="2" />
          </Canvas>
        )}
      </div>
      <p className="lab-legend"><span><i style={{ background: "rgb(var(--brand-600))" }} />{w("exp")}</span>{s.theory && <span><i data-dash />{w("the")}</span>}</p>
      <p className="tool-hint">{w(s.view === "line" ? "lineHint" : "hint")}</p>
    </Stage>
  );
}
