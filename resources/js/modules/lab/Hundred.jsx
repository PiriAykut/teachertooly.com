/* eslint-disable react-refresh/only-export-components */
import "./math.css";
import { PiBroomBold, PiEyeBold } from "react-icons/pi";
import { Canvas, Choice, Handle, Stage, Step } from "../kit/ui";
import { useState } from "react";
import useTool from "../kit/useTool";
import { among, int, isInt, put } from "./mathCore";
import { useBox, useDeck } from "./mathParts";

const words = {
  rule: ["Boya", "Colour"], none: ["Yok", "None"], multiples: ["Katlar", "Multiples"], even: ["Çift", "Even"], odd: ["Tek", "Odd"], prime: ["Asal", "Prime"], square: ["Kare", "Square"], pattern: ["Örüntü", "Pattern"], sieve: ["Asal Eleği", "Prime Sieve"],
  k: ["Hangi Sayının", "Multiples Of"], k2: ["İkinci Sayı", "Second Number"], by: ["Artış", "Step"], from: ["Başlangıç", "Start At"], round: ["Eleme Adımı", "Sieve Step"],
  first: ["İlk Sayı", "First Number"], last: ["Kaç Sayı", "How Many"], cols: ["Sütun Sayısı", "Columns"],
  hidden: ["Sayıları Gizle", "Hide Numbers"], openAll: ["Hepsini Aç", "Show All"], clear: ["İşaretleri Sil", "Erase Marks"],
  pen: ["Dokununca", "On Tap"], p1: ["Sarı", "Yellow"], p2: ["Yeşil", "Green"], p3: ["Pembe", "Pink"], cover: ["Gizle / Aç", "Hide / Show"],
  board: ["{a} ile {b} arası sayı tablosu", "Number chart from {a} to {b}"], cell: ["{n}", "{n}"], covered: ["Gizli kutu", "Hidden square"],
  sayMultiples: ["{k} sayısının katları: {n} sayı.", "Multiples of {k}: {n} numbers."], sayBoth: ["{k} ile {m} sayılarının ortak katları turuncu köşeli ve mavidir: {list}", "Numbers that are blue with an orange corner are multiples of both {k} and {m}: {list}"],
  sayEven: ["Çift sayılar 2 ile kalansız bölünür: {n} sayı.", "Even numbers divide by 2 with nothing left: {n} numbers."], sayOdd: ["Tek sayılar 2 ile bölününce 1 kalır: {n} sayı.", "Odd numbers leave 1 when divided by 2: {n} numbers."], sayPrime: ["Asal sayıların yalnızca iki böleni vardır: 1 ve kendisi. {n} sayı.", "A prime has exactly two divisors: 1 and itself. {n} numbers."], saySquare: ["Kare sayılar bir sayının kendisiyle çarpımıdır: {n} sayı.", "A square number is a number times itself: {n} numbers."], sayPattern: ["{from} sayısından başlayıp {by}'er artan örüntü: {n} sayı.", "Start at {from} and count on by {by}: {n} numbers."],
  saySieve0: ["0 ve 1 asal değildir. Sonraki adımda 2'nin katları elenir.", "0 and 1 are not prime. The next step crosses out multiples of 2."], saySieve: ["{list} sayılarının kendilerinden büyük katları elendi.", "Multiples of {list} greater than themselves are crossed out."], sieveDone: ["Kalan {n} sayının hepsi asaldır.", "The {n} numbers left are all prime."], left: ["Kalan: {n} sayı.", "Left: {n} numbers."],
  sayNone: ["Kutulara dokunarak işaretleyin.", "Tap the squares to mark them."],
};
const RULES = ["none", "multiples", "even", "odd", "prime", "square", "pattern", "sieve"];
const PENS = ["p1", "p2", "p3", "cover"];
const LASTS = [30, 50, 100, 120];
export const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d += 1) if (n % d === 0) return false; return true; };
// The primes whose multiples have to go before only primes are left up to `last`.
export const sieves = (last) => Array.from({ length: Math.floor(Math.sqrt(Math.max(0, last))) + 1 }, (_, n) => n).filter(isPrime);
const lastOf = (s) => s.first + s.many - 1;

const initial = () => ({ first: 1, many: 100, cols: 10, rule: "multiples", k: 3, k2: 0, from: 1, by: 5, round: 1, pen: "p1", marks: {}, hidden: false, flipped: [] });
// 1: coloured · 2: also by the second number · "x": crossed out
export function colourOf(s, n) {
  switch (s.rule) {
    case "multiples": return { on: n % s.k === 0, two: s.k2 > 0 && n % s.k2 === 0 };
    case "even": return { on: n % 2 === 0 };
    case "odd": return { on: n % 2 === 1 };
    case "prime": return { on: isPrime(n) };
    case "square": return { on: Number.isInteger(Math.sqrt(n)) };
    case "pattern": return { on: n >= s.from && (n - s.from) % s.by === 0 };
    case "sieve": return { out: n < 2 || sieves(lastOf(s)).slice(0, s.round).some((p) => n > p && n % p === 0) };
    default: return {};
  }
}

export const def = {
  id: "hundred",
  words,
  initial,
  check: (s) => (isInt(s.first, 0, 900) && LASTS.includes(s.many) && isInt(s.cols, 5, 12) && RULES.includes(s.rule) && isInt(s.k, 2, 25) && isInt(s.k2, 0, 25) && isInt(s.from, 0, 1100) && isInt(s.by, 1, 50) && isInt(s.round, 0, 12) && PENS.includes(s.pen)
    && s.marks && typeof s.marks === "object" && !Array.isArray(s.marks) && Object.entries(s.marks).every(([n, v]) => /^\d{1,4}$/.test(n) && ["p1", "p2", "p3"].includes(v)) && Array.isArray(s.flipped) && s.flipped.length <= 120 && s.flipped.every((n) => isInt(n, 0, 1100)) ? { ...s, hidden: Boolean(s.hidden) } : null),
  reduce(s, action, value) {
    switch (action) {
      case "rule": return put(s, { rule: among(value, RULES, s.rule), ...(value === "sieve" && s.rule !== "sieve" ? { round: 0 } : {}) });
      case "k": return put(s, { k: int(value, 2, 25, s.k) });
      case "k2": {
        const to = int(value, 0, 25, s.k2);
        // 1 would colour everything: from none the next one is 2.
        return put(s, { k2: to === 1 ? (s.k2 > 1 ? 0 : 2) : to });
      }
      case "from": return put(s, { from: int(value, s.first, lastOf(s), s.from) });
      case "by": return put(s, { by: int(value, 1, 50, s.by) });
      case "round": return put(s, { round: int(value, 0, sieves(lastOf(s)).length, s.round) });
      case "first": {
        const first = int(value, 0, 900, s.first);
        return first === s.first ? s : { ...s, first, marks: {}, flipped: [], from: Math.min(first + s.many - 1, Math.max(first, s.from)), round: Math.min(s.round, sieves(first + s.many - 1).length) };
      }
      case "many": return LASTS.includes(value) && value !== s.many ? { ...s, many: value, marks: {}, flipped: [], from: Math.min(s.from, s.first + value - 1), round: Math.min(s.round, sieves(s.first + value - 1).length) } : s;
      case "cols": return put(s, { cols: int(value, 5, 12, s.cols) });
      case "pen": return put(s, { pen: among(value, PENS, s.pen) });
      case "hidden": return Boolean(value) === s.hidden ? s : { ...s, hidden: Boolean(value), flipped: [] };
      case "openAll": return s.hidden || s.flipped.length ? { ...s, hidden: false, flipped: [] } : s;
      case "clear": return Object.keys(s.marks).length ? { ...s, marks: {} } : s;
      case "tap": {
        if (!isInt(value, s.first, lastOf(s))) return s;
        if (s.hidden || s.pen === "cover") return { ...s, flipped: s.flipped.includes(value) ? s.flipped.filter((n) => n !== value) : [...s.flipped, value] };
        const marks = { ...s.marks };
        if (marks[value] === s.pen) delete marks[value];
        else marks[value] = s.pen;
        return { ...s, marks };
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "rule", type: "choice", label: w("rule"), value: s.rule, options: RULES.map((id) => ({ id, label: w(id) })) },
    s.rule === "multiples" && { id: "k", type: "step", label: w("k"), value: s.k, min: 2, max: 25 },
    s.rule === "multiples" && { id: "k2", type: "step", label: w("k2"), value: s.k2, min: 0, max: 25, show: (n) => n || "—" },
    s.rule === "pattern" && { id: "from", type: "step", label: w("from"), value: s.from, min: Math.min(s.from, s.first), max: lastOf(s) },
    s.rule === "pattern" && { id: "by", type: "step", label: w("by"), value: s.by, min: 1, max: 50 },
    s.rule === "sieve" && { id: "round", type: "step", label: w("round"), value: s.round, min: 0, max: sieves(lastOf(s)).length },
    { id: "pen", type: "choice", label: w("pen"), value: s.pen, options: PENS.map((id) => ({ id, label: w(id) })) },
    { id: "hidden", type: "toggle", label: w("hidden"), value: s.hidden },
    { id: "openAll", type: "button", label: w("openAll"), icon: PiEyeBold, disabled: !s.hidden && !s.flipped.length },
    { id: "clear", type: "button", label: w("clear"), icon: PiBroomBold, disabled: !Object.keys(s.marks).length },
    { id: "first", type: "step", label: w("first"), value: s.first, min: 0, max: 900 },
    { id: "many", type: "choice", label: w("last"), value: s.many, options: LASTS.map((n) => ({ id: n, label: String(n) })) },
    { id: "cols", type: "step", label: w("cols"), value: s.cols, min: 5, max: 12 },
  ].filter(Boolean),
};
const MARKS = { p1: ["#fde047", "#a16207"], p2: ["#86efac", "#15803d"], p3: ["#f9a8d4", "#be185d"] };

export default function Hundred() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const [box, width] = useBox(588);
  const deck = useDeck(tool, ["pen", "hidden", "openAll", "clear"], ["rule", "k", "k2", "from", "by", "round"]);
  const [focus, setFocus] = useState(s.first);
  const numbers = Array.from({ length: s.many }, (_, n) => s.first + n);
  const cw = width / s.cols;
  const rows = Math.ceil(s.many / s.cols);
  const ch = Math.max(26, Math.min(36, cw, 372 / rows));
  const size = Math.min(18, ch * 0.52, cw * 0.4);
  const at = (n) => [((n - s.first) % s.cols) * cw, Math.floor((n - s.first) / s.cols) * ch];
  const on = Math.min(lastOf(s), Math.max(s.first, focus));
  const hit = numbers.filter((n) => colourOf(s, n).on);
  const left = numbers.filter((n) => !colourOf(s, n).out);
  const primes = sieves(lastOf(s));
  const both = s.k2 ? numbers.filter((n) => n % s.k === 0 && n % s.k2 === 0) : [];
  const say = {
    none: () => w("sayNone"), multiples: () => (s.k2 ? w("sayBoth", { k: s.k, m: s.k2, list: both.length ? both.slice(0, 12).join(", ") + (both.length > 12 ? "…" : "") : "—" }) : w("sayMultiples", { k: s.k, n: hit.length })),
    even: () => w("sayEven", { n: hit.length }), odd: () => w("sayOdd", { n: hit.length }), prime: () => w("sayPrime", { n: hit.length }), square: () => w("saySquare", { n: hit.length }), pattern: () => w("sayPattern", { from: s.from, by: s.by, n: hit.length }),
    sieve: () => `${s.round ? w("saySieve", { list: primes.slice(0, s.round).join(", ") }) : w("saySieve0")} ${s.round && s.round === primes.length ? w("sieveDone", { n: left.length }) : w("left", { n: left.length })}`,
  }[s.rule]();
  const onPoint = (kind, point) => {
    if (kind !== "down") return undefined;
    const n = s.first + Math.floor(point.y / ch) * s.cols + Math.floor(point.x / cw);
    if (n <= lastOf(s)) { act("tap", n); setFocus(n); }
    return false;
  };
  const control = (id) => tool.controls.find((item) => item.id === id);
  const steps = ["k", "k2", "from", "by", "round"].map(control).filter(Boolean);
  return (
    <Stage tool={tool} {...deck}>
      {!watching && (
        <div className="kit-controls">
          <Choice hideLabel label={w("rule")} value={s.rule} options={control("rule").options.slice(0, 4)} onChange={(id) => act("rule", id)} />
          <Choice hideLabel label={w("rule")} value={s.rule} options={control("rule").options.slice(4)} onChange={(id) => act("rule", id)} />
          {steps.map((item) => <Step key={item.id} label={item.label} value={item.value} min={item.min} max={item.max} show={item.show} onChange={(n) => act(item.id, n)} />)}
        </div>
      )}
      <div ref={box}>
        <Canvas width={width} height={rows * ch} label={w("board", { a: s.first, b: lastOf(s) })} onPoint={watching ? undefined : onPoint}>
          {numbers.map((n) => {
            const [x, y] = at(n);
            const { on: lit, two, out } = colourOf(s, n);
            const mark = MARKS[s.marks[n]];
            const covered = s.hidden !== s.flipped.includes(n);
            return (
              <g key={n} style={watching ? undefined : { cursor: "pointer" }}>
                <rect x={x + 1.2} y={y + 1.2} width={cw - 2.4} height={ch - 2.4} rx="6" fill={covered ? "#475569" : lit ? "rgb(var(--brand-600))" : out ? "#e2e8f0" : s.rule === "sieve" && s.round === primes.length ? "#bbf7d0" : "#f8fafc"} />
                {two && !covered && <path d={`M${x + cw - 1.2 - ch * 0.5},${y + 1.2}h${ch * 0.5 - 6}q6,0 6,6v${ch * 0.5 - 6}z`} fill="#f59e0b" />}
                {mark && !covered && <ellipse cx={x + cw / 2} cy={y + ch / 2} rx={Math.min(cw / 2 - 4, ch * 0.62)} ry={ch / 2 - 4} fill={mark[0]} stroke={mark[1]} strokeWidth="1.8" />}
                <text x={x + cw / 2} y={y + ch / 2 + size * 0.36} fontSize={size} textAnchor="middle" style={covered ? { fill: "#cbd5e1" } : lit && !mark ? { fill: "#fff", fontWeight: 700 } : out && !mark ? { fill: "#94a3b8" } : undefined}>{covered ? "?" : n}</text>
                {out && !covered && <line x1={x + cw / 2 - size * 0.9} x2={x + cw / 2 + size * 0.9} y1={y + ch / 2 + size * 0.5} y2={y + ch / 2 - size * 0.5} stroke="#dc2626" strokeWidth="2" />}
              </g>
            );
          })}
          {!watching && <Handle x={at(on)[0] + cw / 2} y={at(on)[1] + ch / 2} label={s.hidden !== s.flipped.includes(on) ? w("covered") : w("cell", { n: on })} onKey={(dx, dy) => { const to = on + dx + dy * s.cols; if (to >= s.first && to <= lastOf(s)) setFocus(to); }} onPress={() => act("tap", on)}><rect x={-cw / 2 + 1.5} y={-ch / 2 + 1.5} width={cw - 3} height={ch - 3} rx="6" fill="transparent" /></Handle>}
        </Canvas>
      </div>
      <p className="kit-note" role="status">{say}</p>
    </Stage>
  );
}
