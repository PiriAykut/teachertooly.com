/* eslint-disable react-refresh/only-export-components */
import "./math.css";
import { useRef, useState } from "react";
import { PiArrowsClockwiseBold, PiPlusBold } from "react-icons/pi";
import { Canvas, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { among, int, put, roll } from "./mathCore";
import { useBox, useDeck } from "./mathParts";
import { bins, describe, niceStep, readNumbers } from "./statisticsMath";

const words = {
  view: ["Grafik", "Chart"], dot: ["Nokta", "Dot Plot"], hist: ["Histogram", "Histogram"], box: ["Kutu", "Box Plot"],
  two: ["İki Veri Karşılaştır", "Compare Two Sets"], hidden: ["Değerleri Gizle", "Hide Values"], more: ["Yayılım Ölçüleri", "Measures Of Spread"],
  new: ["Başka Veri", "Another Example"], addValue: ["Veri Ekle", "Add A Value"], clear: ["Verileri Sil", "Clear Data"], snap: ["Sürükleme Adımı", "Drag Step"], bins: ["En Çok Sütun", "Bars At Most"],
  ta: ["1. Veri", "1st Data Set"], tb: ["2. Veri", "2nd Data Set"],
  n: ["Veri Sayısı", "Count"], mean: ["Ortalama", "Mean"], median: ["Ortanca (Medyan)", "Median"], modes: ["Tepe Değer (Mod)", "Mode"], range: ["Açıklık", "Range"], min: ["En Küçük", "Smallest"], max: ["En Büyük", "Largest"], q1: ["Alt Çeyrek (Q1)", "Lower Quartile (Q1)"], q3: ["Üst Çeyrek (Q3)", "Upper Quartile (Q3)"], iqr: ["Çeyrekler Açıklığı", "Interquartile Range"], deviation: ["Standart Sapma", "Standard Deviation"],
  noMode: ["Yok", "None"], empty: ["Veri yok. Sayı yazın ya da grafiğe dokunun.", "No data. Type numbers or tap the chart."],
  chart: ["{n} verinin dağılımı", "Distribution of {n} values"], dotName: ["Veri: {v}", "Value: {v}"],
  hint: ["Noktayı sürükleyerek değiştirin, boş yere dokunarak veri ekleyin, aşağı sürükleyip bırakarak silin.", "Drag a dot to change it, tap an empty place to add a value, drag one down and let go to remove it."],
  hintHist: ["Sütun sınırındaki bir değer, o sınırdan başlayan sütunda sayılır.", "A value on a border is counted in the bar that begins there."], hintBox: ["Kutu çeyrekler arasını, içindeki çizgi ortancayı, uçlar en küçük ve en büyük değeri gösterir. Çeyrekler, ortanca katılmadan alt ve üst yarının ortancasıdır.", "The box spans the quartiles, the line inside is the median and the ends are the smallest and largest values. Quartiles are the medians of the two halves, leaving the median out."],
  typeHint: ["Sayıları boşluk ya da noktalı virgülle ayırın.", "Separate the numbers with spaces or semicolons."], sample: ["Standart sapma n − 1 ile hesaplanır.", "The standard deviation is computed with n − 1."],
  order: ["Sıralı veri", "Data in order"],
};
const COLORS = ["#2563c9", "#d9480f"];
const MARK = { mean: "#15803d", median: "#7c3aed", modes: "#b45309" };
const VIEWS = ["dot", "hist", "box"];
const EXAMPLES = [
  ["55 60 65 65 70 70 70 75 75 80 85 90 95", "40 50 55 60 70 70 75 80 85 90 95 100 100"], ["1 0 2 1 3 2 1 1 4 2 0 1 2", "2 1 1 0 3 2 2 5 1 1 2 3 1"],
  ["138 142 145 145 147 148 150 150 151 153 156 160", "140 141 144 146 149 151 152 152 155 158 159 163"], ["12 14 15 15 16 18 19 21 22 22 22 25", "5 9 12 14 17 18 20 22 25 27 30 33"],
];
const MOST = 60;
// "12; 15,5": as it can be typed in any language.
const spell = (list) => list.join(" ");
const load = (n) => { const [ta, tb] = EXAMPLES[n]; return { ta, tb, a: readNumbers(ta), b: readNumbers(tb) }; };
const initial = () => ({ ...load(0), two: false, view: "dot", hidden: false, more: false, on: ["mean", "median"], snap: 1, bins: 8 });
const list = (v) => Array.isArray(v) && v.length <= MOST && v.every((n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 1e6);

export const def = {
  id: "statistics",
  words,
  initial,
  check: (s) => (list(s.a) && list(s.b) && typeof s.ta === "string" && typeof s.tb === "string" && s.ta.length <= 600 && s.tb.length <= 600 && VIEWS.includes(s.view) && Array.isArray(s.on) && s.on.every((id) => Object.hasOwn(MARK, id)) && [0.1, 0.5, 1, 5, 10].includes(s.snap) && Number.isInteger(s.bins) && s.bins >= 3 && s.bins <= 20
    ? { ...s, two: Boolean(s.two), hidden: Boolean(s.hidden), more: Boolean(s.more) } : null),
  reduce(s, action, value) {
    const into = (key, next) => ({ ...s, [key]: next, [`t${key}`]: spell(next) });
    const round = (v) => Number((Math.round(Math.min(1e6, Math.max(-1e6, v)) / s.snap) * s.snap).toFixed(2)) || 0;
    switch (action) {
      case "view": return put(s, { view: among(value, VIEWS, s.view) });
      case "two": case "hidden": case "more": return put(s, { [action]: Boolean(value) });
      case "mark": return !Object.hasOwn(MARK, String(value)) ? s : { ...s, on: s.on.includes(value) ? s.on.filter((id) => id !== value) : [...s.on, value] };
      case "snap": return put(s, { snap: among(value, [0.1, 0.5, 1, 5, 10], s.snap) });
      case "bins": return put(s, { bins: int(value, 3, 20, s.bins) });
      case "ta": case "tb": return typeof value !== "string" || value === s[action] ? s : { ...s, [action]: value.slice(0, 600), [action[1]]: readNumbers(value.slice(0, 600), MOST) };
      case "new": { let n = roll(0, EXAMPLES.length - 1); while (EXAMPLES[n][0] === s.ta) n = roll(0, EXAMPLES.length - 1); return { ...s, ...load(n), snap: 1 }; }
      case "clear": return s.a.length || s.b.length || s.ta || s.tb ? { ...s, a: [], b: [], ta: "", tb: "" } : s;
      case "addValue": {
        if (s.a.length >= MOST) return s;
        const d = describe(s.a);
        return into("a", [...s.a, d ? round(d.min + Math.random() * d.range) : roll(1, 10)]);
      }
      case "put": return value && ["a", "b"].includes(value.key) && Number.isFinite(value.v) && s[value.key].length < MOST ? into(value.key, [...s[value.key], round(value.v)]) : s;
      case "move": {
        if (!value || !["a", "b"].includes(value.key) || s[value.key][value.n] === undefined || !Number.isFinite(value.v) || round(value.v) === s[value.key][value.n]) return s;
        return into(value.key, s[value.key].map((v, n) => (n === value.n ? round(value.v) : v)));
      }
      case "drop": return value && ["a", "b"].includes(value.key) && s[value.key][value.n] !== undefined ? into(value.key, s[value.key].filter((_, n) => n !== value.n)) : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "new", type: "button", label: w("new"), icon: PiArrowsClockwiseBold, main: true },
    { id: "view", type: "choice", label: w("view"), value: s.view, options: VIEWS.map((id) => ({ id, label: w(id) })) },
    { id: "two", type: "toggle", label: w("two"), value: s.two },
    { id: "more", type: "toggle", label: w("more"), value: s.more },
    { id: "hidden", type: "toggle", label: w("hidden"), value: s.hidden },
    { id: "addValue", type: "button", label: w("addValue"), icon: PiPlusBold, disabled: s.a.length >= MOST },
    { id: "clear", type: "button", label: w("clear"), disabled: !s.a.length && !s.b.length },
    { id: "snap", type: "choice", label: w("snap"), value: s.snap, options: [0.1, 0.5, 1, 5, 10].map((id) => ({ id, label: String(id) })) },
    s.view === "hist" && { id: "bins", type: "step", label: w("bins"), value: s.bins, min: 3, max: 20 },
    { id: "ta", type: "text", label: w("ta"), value: s.ta, max: 600 },
    s.two && { id: "tb", type: "text", label: w("tb"), value: s.tb, max: 600 },
  ].filter(Boolean),
};

export default function Statistics() {
  const tool = useTool(def);
  const { state: s, act, w, locale, watching } = tool;
  const [box, width] = useBox(728);
  const deck = useDeck(tool, ["new", "view", "two", "more", "hidden"], ["ta", "tb"]);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const show = (v) => number.format(v).replace("-", "−");
  const keys = s.two ? ["a", "b"] : ["a"];
  const all = keys.flatMap((key) => s[key]);
  const held = useRef(null);
  const [frozen, setFrozen] = useState(null);
  const facts = Object.fromEntries(keys.map((key) => [key, describe(s[key])]));

  // The axis: round ends around all values. While a dot is dragged it stays as it was.
  const [least, most] = all.length ? [Math.min(...all), Math.max(...all)] : [0, 10];
  const spread = most - least || Math.max(2, Math.abs(most) * 0.2);
  const tickNow = niceStep(spread, width < 500 ? 5 : 10);
  const low = Math.floor(least / tickNow - 0.3) * tickNow;
  const fresh = { tick: tickNow, low: least >= 0 && low < 0 ? 0 : low, high: Math.ceil(most / tickNow + 0.3) * tickNow };
  const { tick, low: lo, high: hi } = frozen ?? fresh;
  const pad = 30;
  const x = (v) => pad + ((v - lo) / (hi - lo)) * (width - 2 * pad);
  const valueAt = (at) => lo + ((at - pad) / (width - 2 * pad)) * (hi - lo);
  const ticks = Array.from({ length: Math.round((hi - lo) / tick) + 1 }, (_, n) => Number((lo + n * tick).toFixed(8)));
  const lane = s.two ? 128 : 190;
  const height = lane * keys.length + 34;
  const base = (row) => lane * (row + 1) - 4;

  // Equal values stand on each other.
  const tallest = Math.max(1, ...keys.map((key) => facts[key]?.most ?? 1));
  const r = Math.max(3.5, Math.min(11, (lane - 46) / tallest / 2.1, ((width - 2 * pad) / ((hi - lo) / Math.max(s.snap, 0.5))) * 0.9 + 4));
  const dots = keys.flatMap((key, row) => {
    const piles = new Map();
    return s[key].map((v, n) => { const k = piles.get(v) ?? 0; piles.set(v, k + 1); return { key, row, n, v, x: x(v), y: base(row) - r - 2 - k * r * 2.1 }; });
  });
  const onPoint = (kind, point) => {
    if (s.view !== "dot") return false;
    if (kind === "down") {
      const near = dots.map((d) => ({ ...d, far: Math.hypot(d.x - point.x, d.y - point.y) })).sort((p, q) => p.far - q.far)[0];
      const row = Math.min(keys.length - 1, Math.max(0, Math.floor(point.y / lane)));
      if (near && near.far < Math.max(16, r + 5)) { held.current = { key: near.key, n: near.n, row: near.row, off: near.x - point.x }; setFrozen(fresh); return true; }
      if (point.x > pad - 8 && point.x < width - pad + 8 && point.y < lane * keys.length) act("put", { key: keys[row], v: valueAt(point.x) });
      return false;
    }
    const h = held.current;
    if (!h) return undefined;
    act("move", { key: h.key, n: h.n, v: Math.min(hi, Math.max(lo, valueAt(point.x + h.off))) });
    if (kind === "up") {
      held.current = null;
      setFrozen(null);
      if (point.y > height - 16) act("drop", { key: h.key, n: h.n });
    }
    return undefined;
  };

  const barWidth = niceStep(hi - lo, s.bins);
  const from = Math.floor(least / barWidth) * barWidth;
  const bars = s.view === "hist" && all.length ? keys.map((key) => (s[key].length ? bins(s[key], barWidth, from) : [])) : [];
  const highest = Math.max(1, ...bars.flat().map((b) => b.count));
  const names = s.more ? ["n", "mean", "median", "modes", "min", "max", "range", "q1", "q3", "iqr", "deviation"] : ["n", "mean", "median", "modes", "range"];
  const fact = (key, id) => { const d = facts[key]; if (!d) return "—"; if (s.hidden && id !== "n") return "?"; if (id === "modes") return d.modes.length ? d.modes.slice(0, 4).map(show).join("; ") + (d.modes.length > 4 ? "…" : "") : w("noMode"); return show(d[id]); };
  const markers = (key, row) => {
    const d = facts[key];
    if (!d || s.hidden) return null;
    return (
      <g>
        {s.on.includes("median") && <g><line x1={x(d.median)} x2={x(d.median)} y1={base(row) - lane + 28} y2={base(row)} stroke={MARK.median} strokeWidth="3" strokeDasharray="7 4" /><text x={x(d.median)} y={base(row) - lane + 22} fontSize="13" textAnchor={d.mean >= d.median ? "end" : "start"} dx={d.mean >= d.median ? 4 : -4} style={{ fill: MARK.median }}>{width > 420 ? w("median").split(" (")[0] : "Q2"}</text></g>}
        {s.on.includes("mean") && <g><line x1={x(d.mean)} x2={x(d.mean)} y1={base(row) - lane + 28} y2={base(row)} stroke={MARK.mean} strokeWidth="2.5" /><path d={`M${x(d.mean)},${base(row)}l-8,13h16z`} fill={MARK.mean} /><text x={x(d.mean)} y={base(row) - lane + 22} fontSize="13" textAnchor={d.mean >= d.median ? "start" : "end"} dx={d.mean >= d.median ? 7 : -7} style={{ fill: MARK.mean }}>{width > 420 ? w("mean") : "x̄"}</text></g>}
      </g>
    );
  };
  return (
    <Stage tool={tool} {...deck}>
      <div ref={box}>
        <Canvas width={width} height={height} label={w("chart", { n: all.length })} onPoint={watching || s.view !== "dot" ? undefined : onPoint}>
          {ticks.map((v) => <g key={v}><line x1={x(v)} x2={x(v)} y1="6" y2={height - 30} stroke="#eef2f7" strokeWidth="1.5" /><text x={x(v)} y={height - 9} fontSize="14" textAnchor="middle" data-soft="">{show(v)}</text></g>)}
          {keys.map((key, row) => {
            const d = facts[key];
            return (
              <g key={key}>
                <line x1={pad - 12} x2={width - pad + 12} y1={base(row)} y2={base(row)} stroke="#64748b" strokeWidth="2" />
                {s.two && <text x="10" y={base(row) - lane + 22} fontSize="13" style={{ fill: COLORS[row] }}>{row + 1}</text>}
                {s.view === "hist" && bars[row]?.map((b) => {
                  const tall = (b.count / highest) * (lane - 48);
                  const wide = x(b.to) - x(b.from);
                  return <g key={b.from}><rect x={x(b.from)} y={base(row) - tall} width={wide} height={tall} fill={COLORS[row]} opacity="0.85" stroke="#fff" strokeWidth="1.5" />{b.count > 0 && wide > 14 && <text x={x(b.from) + wide / 2} y={base(row) - tall + (tall > 22 ? 17 : -5)} fontSize="14" textAnchor="middle" style={tall > 22 ? { fill: "#fff" } : undefined}>{b.count}</text>}</g>;
                })}
                {s.view === "box" && d && (() => {
                  const mid = base(row) - lane * 0.38;
                  const h = lane * 0.19;
                  const five = [["min", d.min], ["q1", d.q1], ["median", d.median], ["q3", d.q3], ["max", d.max]];
                  // The median and the ends are named first, the quartiles where there is room.
                  const named = [five[2], five[0], five[4], five[1], five[3]].reduce((done, one) => (done.some(([, v]) => Math.abs(x(v) - x(one[1])) < 30) ? done : [...done, one]), []);
                  return (
                    <g>
                      <path d={`M${x(d.min)},${mid}H${x(d.q1)}M${x(d.q3)},${mid}H${x(d.max)}M${x(d.min)},${mid - h * 0.6}v${h * 1.2}M${x(d.max)},${mid - h * 0.6}v${h * 1.2}`} stroke={COLORS[row]} strokeWidth="3" fill="none" />
                      <rect x={x(d.q1)} y={mid - h} width={Math.max(1, x(d.q3) - x(d.q1))} height={h * 2} rx="4" fill={COLORS[row]} fillOpacity="0.2" stroke={COLORS[row]} strokeWidth="3" />
                      <line x1={x(d.median)} x2={x(d.median)} y1={mid - h} y2={mid + h} stroke={MARK.median} strokeWidth="5" />
                      {s.on.includes("mean") && !s.hidden && <path d={`M${x(d.mean)},${mid - 7}l7,7l-7,7l-7,-7z`} fill={MARK.mean} />}
                      {!s.hidden && named.map(([id, v]) => (<text key={id} x={x(v)} y={mid - h - 8} fontSize="14" textAnchor="middle">{show(v)}</text>))}
                      {s[key].map((v, n) => <circle key={n} cx={x(v)} cy={base(row) - 8} r="3.5" fill={COLORS[row]} opacity="0.45" />)}
                    </g>
                  );
                })()}
                {s.view !== "box" && markers(key, row)}
              </g>
            );
          })}
          {s.view === "dot" && dots.map((d) => {
            const mode = s.on.includes("modes") && !s.hidden && facts[d.key].modes.includes(d.v);
            return (
              <g key={`${d.key}${d.n}`} className="kit-handle" {...(watching ? {} : {
                tabIndex: 0, role: "button", "aria-label": w("dotName", { v: show(d.v) }),
                onKeyDown: (event) => {
                  const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
                  if (way) act("move", { key: d.key, n: d.n, v: d.v + way * s.snap });
                  else if (event.key === "Delete" || event.key === "Backspace") act("drop", { key: d.key, n: d.n });
                  else return;
                  event.preventDefault();
                },
              })}>
                {d.row ? <rect x={d.x - r * 0.88} y={d.y - r * 0.88} width={r * 1.76} height={r * 1.76} rx="2.5" fill={COLORS[1]} stroke={mode ? MARK.modes : "#fff"} strokeWidth={mode ? 3.5 : 1.5} /> : <circle cx={d.x} cy={d.y} r={r} fill={COLORS[0]} stroke={mode ? MARK.modes : "#fff"} strokeWidth={mode ? 3.5 : 1.5} />}
              </g>
            );
          })}
          {!all.length && <text x={width / 2} y={lane / 2} fontSize={width < 500 ? 13 : 17} textAnchor="middle" data-soft="">{w("empty")}</text>}
        </Canvas>
      </div>
      <div className="lab-stats">
        {names.map((id) => {
          const values = <><span>{w(id)}</span>{keys.map((key) => <b key={key} {...(s.two ? { [`data-${key}`]: "" } : {})}>{fact(key, id)}</b>)}</>;
          return MARK[id] && !watching ? <button key={id} type="button" aria-pressed={s.on.includes(id)} style={{ "--mark": MARK[id] }} onClick={() => act("mark", id)}>{values}</button> : <div key={id}>{values}</div>;
        })}
      </div>
      {s.more && !s.two && facts.a && !s.hidden && <p className="kit-note" dir="ltr"><small>{w("order")}: {facts.a.list.map(show).join("  ")}</small></p>}
      {!watching && (
        <div className="lab-data" dir="ltr">
          {keys.map((key) => <label key={key}>{w(`t${key}`)}<input className="tool-input" value={s[`t${key}`]} maxLength={600} inputMode="text" onChange={(event) => act(`t${key}`, event.target.value)} /></label>)}
        </div>
      )}
      <p className="tool-hint">{w("typeHint")} {w({ dot: "hint", hist: "hintHist", box: "hintBox" }[s.view])} {s.more && w("sample")}</p>
    </Stage>
  );
}
