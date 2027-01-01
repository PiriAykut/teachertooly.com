/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./math.css";
import { useRef } from "react";
import { PiArrowsClockwiseBold, PiCheckBold, PiPlusBold, PiTrashBold } from "react-icons/pi";
import { Canvas, Handle, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { frac, int, isInt, put, roll } from "./mathCore";
import { useBox, useDeck } from "./mathParts";

const words = {
  mode: ["Çalışma", "Activity"], place: ["Sayı Yerleştir", "Place Numbers"], jump: ["Sıçrama", "Jumps"], range: ["Aralık", "Interval"], find: ["Sayıyı Bul", "Find The Number"],
  unit: ["Adım", "Step"], min: ["Başlangıç", "From"], max: ["Bitiş", "To"],
  numbers: ["Sayıları Göster", "Show Numbers"], hide: ["Sonucu Gizle", "Hide Result"], hideNames: ["Değerleri Gizle", "Hide Values"],
  start: ["İlk Sayı", "Start At"], size: ["Son Sıçrama", "Last Jump"], addJump: ["Sıçrama Ekle", "Add Jump"], dropJump: ["Sıçramayı Sil", "Remove Jump"],
  addPoint: ["Sayı Ekle", "Add Number"], clear: ["Temizle", "Clear"], new: ["Yeni Soru", "New Question"], check: ["Kontrol Et", "Check"],
  kind: ["Tür", "Kind"], between: ["Arasında", "Between"], less: ["Küçük", "Less"], greater: ["Büyük", "Greater"], outside: ["Dışında", "Outside"],
  openA: ["Sol Uç Açık", "Left End Open"], openB: ["Sağ Uç Açık", "Right End Open"], a: ["Sol Uç", "Left End"], b: ["Sağ Uç", "Right End"],
  point: ["Sayı {v}", "Number {v}"], hidden: ["Gizli sayı", "Hidden number"], startAt: ["İlk sayı {v}", "Start at {v}"], jumpTo: ["{n}. sıçramanın sonu", "End of jump {n}"], marker: ["İşaretçi", "Marker"], end: ["Aralığın ucu {v}", "End of the interval {v}"],
  line: ["{a} ile {b} arasında sayı doğrusu", "Number line from {a} to {b}"],
  hintPlace: ["Sayı koymak için doğruya dokunun, yerini değiştirmek için sürükleyin. Kaldırmak için aşağı çekip bırakın.", "Tap the line to place a number and drag to move it. Pull one down to take it away."],
  hintJump: ["Noktaları sürükleyerek sayıyı ve sıçramaları değiştirin. Sağa sıçramak toplama, sola sıçramak çıkarmadır.", "Drag the dots to change the number and the jumps. A jump to the right adds, one to the left subtracts."],
  hintRange: ["Uçları sürükleyin; ucun aralığa girip girmediğini uca dokunarak değiştirin.", "Drag the ends; tap one to change whether it belongs to the interval."],
  hintFind: ["İşaretçiyi sayının yerine sürükleyin.", "Drag the marker to where the number belongs."],
  ask: ["{v} nerede?", "Where is {v}?"], good: ["Doğru! İşaretçi {v} üzerinde.", "Right! The marker is at {v}."], low: ["Henüz değil: sayı daha sağda.", "Not yet: the number is further right."], high: ["Henüz değil: sayı daha solda.", "Not yet: the number is further left."],
  or: ["ya da", "or"],
};
// Steps as [top, bottom]; `as`: how the numbers are written.
const UNITS = {
  1: [1, 1], 2: [2, 1], 5: [5, 1], 10: [10, 1], 100: [100, 1], 0.5: [1, 2, "decimal"], 0.25: [1, 4, "decimal"], 0.1: [1, 10, "decimal"],
  "1/2": [1, 2], "1/3": [1, 3], "1/4": [1, 4], "1/5": [1, 5], "1/6": [1, 6], "1/8": [1, 8], "1/10": [1, 10],
};
const unitIds = ["1", "2", "5", "10", "100", "0.5", "0.25", "0.1", "1/2", "1/3", "1/4", "1/5", "1/6", "1/8", "1/10"];
const MODES = ["place", "jump", "range", "find"];
const KINDS = ["between", "less", "greater", "outside"];
const LONGEST = 48;
const FAR = 4800;
// Places on the line are counted in steps from zero: `from` and `from + count` are its ends.
const whole = (s) => UNITS[s.unit][1];
const clampIn = (s, k) => Math.min(s.from + s.count, Math.max(s.from, k));

function fitted(s) {
  const points = [...new Set(s.points.map((k) => clampIn(s, k)))];
  const start = clampIn(s, s.start);
  const jumps = [];
  let at = start;
  for (const size of s.jumps) { const to = clampIn(s, at + size); if (to !== at) jumps.push(to - at); at = to; }
  let [a, b] = [clampIn(s, s.a), clampIn(s, s.b)];
  if (a >= b) { a = s.from + Math.floor(s.count / 4); b = s.from + Math.ceil((s.count * 3) / 4); }
  return { ...s, points, start, jumps, a, b, target: clampIn(s, s.target), marker: clampIn(s, s.marker), checked: false };
}
const initial = () => ({ mode: "jump", unit: "1", from: -5, count: 20, points: [-2, 4, 9], start: 3, jumps: [6, -4], a: -2, b: 7, kind: "between", openA: true, openB: false, target: 7, marker: 0, numbers: true, hide: false, checked: false });

function fresh(s) {
  const some = () => s.from + roll(0, s.count);
  if (s.mode === "find") {
    let target = some();
    // On a line of one step there is no other place to ask for.
    while (target === s.from || (target === s.target && s.count > 1)) target = some();
    return { ...s, target, marker: s.from, checked: false };
  }
  if (s.mode === "jump") {
    const jumps = [];
    const start = some();
    let at = start;
    for (let n = 0, many = roll(1, 2); n < many; n += 1) {
      let to = some();
      while (to === at || Math.abs(to - at) > Math.max(3, s.count * 0.6)) to = some();
      jumps.push(to - at);
      at = to;
    }
    return { ...s, start, jumps, hide: true };
  }
  return s;
}

export const def = {
  id: "numberline",
  words,
  initial,
  check(s) {
    const d = UNITS[s.unit]?.[1];
    const inside = (k) => isInt(k, s.from, s.from + s.count);
    if (!d || !MODES.includes(s.mode) || !KINDS.includes(s.kind) || !isInt(s.from, -FAR, FAR) || s.from % d || !isInt(s.count, d, LONGEST) || s.count % d) return null;
    let at = s.start;
    if (!inside(at) || !Array.isArray(s.jumps) || s.jumps.length > 6) return null;
    for (const size of s.jumps) { at += size; if (!size || !inside(at)) return null; }
    return Array.isArray(s.points) && s.points.length <= 12 && s.points.every(inside) && [s.a, s.b, s.target, s.marker].every(inside) && s.a < s.b
      ? { ...s, ...Object.fromEntries(["openA", "openB", "numbers", "hide", "checked"].map((key) => [key, Boolean(s[key])])) } : null;
  },
  reduce(s, action, value) {
    const d = whole(s);
    const inside = (k) => isInt(k, s.from, s.from + s.count);
    switch (action) {
      case "mode": return MODES.includes(value) ? put(s, { mode: value, hide: false, checked: false }) : s;
      case "unit": {
        if (!UNITS[value] || value === s.unit) return s;
        const [n, den] = UNITS[value];
        if (den === 1) return fitted({ ...s, unit: value, from: n === 1 ? -5 : 0, count: 20 });
        const wholes = Math.max(1, Math.min(3, Math.floor(20 / den)));
        return fitted({ ...s, unit: value, from: 0, count: wholes * den, points: [1, den], start: 1, jumps: [Math.min(2, den - 1)], a: 1, b: wholes * den - 1 });
      }
      case "min": {
        const from = Math.round(int(value * d, -FAR, FAR, s.from) / UNITS[s.unit][0] / d) * d;
        const end = s.from + s.count;
        return from === s.from || !Number.isFinite(from) ? s : fitted({ ...s, from, count: Math.min(LONGEST - (LONGEST % d), Math.max(d, end - from)) });
      }
      case "max": {
        const end = Math.round(int(value * d, -FAR * 2, FAR * 2, s.from + s.count) / UNITS[s.unit][0] / d) * d;
        const count = Math.min(LONGEST - (LONGEST % d), Math.max(d, end - s.from));
        return !Number.isFinite(count) || count === s.count ? s : fitted({ ...s, count });
      }
      case "numbers": case "hide": case "openA": case "openB": return put(s, { [action]: Boolean(value) });
      case "kind": return KINDS.includes(value) ? put(s, { kind: value }) : s;
      case "addPoint": {
        const free = Array.from({ length: s.count + 1 }, (_, n) => s.from + n).filter((k) => !s.points.includes(k));
        const k = value === undefined ? free[roll(0, free.length - 1)] : value;
        return !inside(k) || s.points.includes(k) || s.points.length >= 12 ? s : { ...s, points: [...s.points, k] };
      }
      case "movePoint": return !value || !isInt(value.n, 0, s.points.length - 1) || !inside(value.to) || s.points.includes(value.to) ? s : { ...s, points: s.points.map((k, n) => (n === value.n ? value.to : k)) };
      case "dropPoint": return isInt(value, 0, s.points.length - 1) ? { ...s, points: s.points.filter((_, n) => n !== value) } : s;
      case "clear": return s.mode === "jump" ? put(s, { jumps: s.jumps.length ? [] : s.jumps }) : s.points.length ? { ...s, points: [] } : s;
      case "start": {
        const k = Math.round(typeof value === "number" ? value : NaN);
        // All jumps move along, as far as there is room.
        const all = s.jumps.reduce((list, size) => [...list, list[list.length - 1] + size], [0]);
        const to = Math.min(s.from + s.count - Math.max(...all), Math.max(s.from - Math.min(...all), k));
        return Number.isFinite(to) && to !== s.start ? { ...s, start: to } : s;
      }
      // The end of jump n is put somewhere; the jumps after it keep their length while they fit.
      case "jumpTo": {
        if (!value || !isInt(value.n, 0, s.jumps.length - 1) || !inside(value.to)) return s;
        const begin = s.start + s.jumps.slice(0, value.n).reduce((x, y) => x + y, 0);
        if (value.to === begin || value.to - begin === s.jumps[value.n]) return s;
        const jumps = s.jumps.map((size, n) => (n === value.n ? value.to - begin : size));
        return fitted({ ...s, jumps });
      }
      case "size": {
        const n = s.jumps.length - 1;
        const begin = s.start + s.jumps.slice(0, -1).reduce((x, y) => x + y, 0);
        const size = Math.round(typeof value === "number" ? value : NaN);
        return n < 0 || !size || !inside(begin + size) || size === s.jumps[n] ? s : { ...s, jumps: [...s.jumps.slice(0, -1), size] };
      }
      case "addJump": {
        if (s.jumps.length >= 6) return s;
        const at = s.start + s.jumps.reduce((x, y) => x + y, 0);
        const size = Math.max(1, Math.round(s.count / 7));
        const to = at + size <= s.from + s.count ? size : -size;
        return inside(at + to) ? { ...s, jumps: [...s.jumps, to] } : s;
      }
      case "dropJump": return s.jumps.length ? { ...s, jumps: s.jumps.slice(0, -1) } : s;
      case "end": {
        if (!value || !inside(value.to)) return s;
        if (value.which === "a") return value.to < s.b ? put(s, { a: value.to }) : s;
        return value.which === "b" && value.to > s.a ? put(s, { b: value.to }) : s;
      }
      case "marker": return inside(value) ? put(s, { marker: value, checked: false }) : s;
      case "check": return put(s, { checked: true });
      case "new": return fresh(s);
      default: return s;
    }
  },
  controls(s, w) {
    const [n, d, as] = UNITS[s.unit];
    const comma = (id) => (w.lang === "tr" ? id.replace(".", ",") : id);
    const value = (k) => (k * n) / d;
    const at = s.start + s.jumps.slice(0, -1).reduce((x, y) => x + y, 0);
    const size = s.jumps[s.jumps.length - 1];
    const text = (k) => (as || d === 1 ? comma(String(Number(value(k).toFixed(2)))) : k % d ? frac(k, d).join("/") : String(k / d));
    const edge = d === 1 ? n : 1;
    const jump = s.mode === "jump";
    const minus = (v) => String(v).replace("-", "−");
    return [
      s.mode === "find" && { id: "check", type: "button", label: w("check"), icon: PiCheckBold, main: true },
      (s.mode === "find" || jump) && { id: "new", type: "button", label: w("new"), icon: PiArrowsClockwiseBold, main: jump },
      s.mode === "place" && { id: "addPoint", type: "button", label: w("addPoint"), icon: PiPlusBold, main: true, disabled: s.points.length >= Math.min(12, s.count + 1) },
      jump && { id: "addJump", type: "button", label: w("addJump"), icon: PiPlusBold, disabled: s.jumps.length >= 6 },
      jump && { id: "dropJump", type: "button", label: w("dropJump"), icon: PiTrashBold, disabled: !s.jumps.length },
      s.mode === "place" && { id: "clear", type: "button", label: w("clear"), icon: PiTrashBold, disabled: !s.points.length },
      (jump || s.mode === "place") && { id: "hide", type: "toggle", label: w(jump ? "hide" : "hideNames"), value: s.hide },
      s.mode === "range" && { id: "kind", type: "choice", label: w("kind"), value: s.kind, options: KINDS.map((id) => ({ id, label: w(id) })) },
      s.mode === "range" && s.kind !== "less" && { id: "openA", type: "toggle", label: w("openA"), value: s.openA },
      s.mode === "range" && s.kind !== "greater" && { id: "openB", type: "toggle", label: w("openB"), value: s.openB },
      { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: MODES.map((id) => ({ id, label: w(id) })) },
      jump && { id: "start", type: "step", label: w("start"), value: s.start, min: s.from, max: s.from + s.count, show: text },
      jump && size !== undefined && { id: "size", type: "step", label: w("size"), value: size, min: s.from - at, max: s.from + s.count - at, show: (k) => `${k > 0 ? "+" : "−"}${text(Math.abs(k))}` },
      { id: "unit", type: "choice", label: w("unit"), value: s.unit, options: unitIds.map((id) => ({ id, label: comma(id) })) },
      { id: "min", type: "step", label: w("min"), value: value(s.from), min: Math.min(value(s.from), -50 * edge), max: Math.max(value(s.from), 50 * edge), step: edge, show: minus },
      { id: "max", type: "step", label: w("max"), value: value(s.from + s.count), min: value(s.from) + edge, max: value(s.from) + edge * Math.floor(LONGEST / d), step: edge, show: minus },
      { id: "numbers", type: "toggle", label: w("numbers"), value: s.numbers },
    ].filter(Boolean);
  },
};

const BRAND = "rgb(var(--brand-600))";
const ROSE = "#d9480f";

// A number in a drawing: whole, decimal, or a fraction standing up.
function Mark({ x, y, k, unit, format, size = 17, color = "rgb(51 65 85)" }) {
  const [n, d, as] = UNITS[unit];
  const style = { fill: color };
  if (as || d === 1) return <text x={x} y={y + size * 0.75} fontSize={size} textAnchor="middle" style={style}>{format((k * n) / d)}</text>;
  if (k % d === 0) return <text x={x} y={y + size * 0.75} fontSize={size + 2} textAnchor="middle" style={style}>{format(k / d)}</text>;
  const sign = k < 0 ? "−" : "";
  const half = size * (d > 9 ? 0.62 : 0.4);
  return (
    <g>
      {sign && <text x={x - half - 5} y={y + size * 1.15} fontSize={size - 1} textAnchor="middle" style={style}>{sign}</text>}
      <text x={x} y={y + size * 0.7} fontSize={size - 2} textAnchor="middle" style={style}>{Math.abs(k)}</text>
      <line x1={x - half} x2={x + half} y1={y + size * 0.88} y2={y + size * 0.88} stroke={color} strokeWidth="1.5" />
      <text x={x} y={y + size * 1.75} fontSize={size - 2} textAnchor="middle" style={style}>{d}</text>
    </g>
  );
}

export default function Numberline() {
  const tool = useTool(def);
  const { state: s, act, w, locale, watching } = tool;
  const [box, width] = useBox(788);
  const deck = useDeck(tool, { place: ["addPoint", "clear", "hide", "mode"], jump: ["new", "addJump", "dropJump", "hide", "mode"], range: ["kind", "openA", "openB", "mode"], find: ["check", "new", "mode"] }[s.mode]);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const format = (v) => number.format(v).replace("-", "−");
  const [un, ud, as] = UNITS[s.unit];
  const upright = ud > 1 && !as;
  const text = (k) => (upright ? (k % ud ? frac(k, ud).join("/").replace("-", "−") : format(k / ud)) : format((k * un) / ud));

  const height = 270;
  const lineY = 190;
  const pad = 34;
  const gap = (width - 2 * pad) / s.count;
  const x = (k) => pad + (k - s.from) * gap;
  const near = (px) => clampIn(s, s.from + Math.round((px - pad) / gap));
  // Numbers are written at every step there is room for; whole ones always come first.
  const need = upright ? 26 : Math.max(...[s.from, s.from + s.count].map((k) => text(k).length)) * 9.5 + (as ? 16 : 10);
  const every = [1, 2, 4, 5, 10, 20].filter((m) => ud === 1 || ud % m === 0 || m % ud === 0).find((m) => m * gap >= need) ?? 20;

  const ends = s.jumps.reduce((list, size) => [...list, list[list.length - 1] + size], [s.start]);
  const rangeEnds = [s.kind !== "less" && { which: "a", k: s.a, open: s.openA }, s.kind !== "greater" && { which: "b", k: s.b, open: s.openB }].filter(Boolean);
  const spots = { place: s.points.map((k, n) => ({ n, k })), jump: ends.map((k, n) => ({ n, k })), range: rangeEnds, find: [{ k: s.marker }] }[s.mode];
  const go = (spot, to) => {
    if (s.mode === "place") act("movePoint", { n: spot.n, to });
    else if (s.mode === "jump") act(spot.n ? "jumpTo" : "start", spot.n ? { n: spot.n - 1, to } : to);
    else if (s.mode === "range") act("end", { which: spot.which, to });
    else act("marker", to);
  };
  const turn = (spot) => s.mode === "range" && act(spot.which === "a" ? "openA" : "openB", !spot.open);
  const held = useRef(null);
  const onPoint = (kind, point) => {
    if (kind === "down") {
      const index = spots.map((spot, n) => ({ n, far: Math.hypot(x(spot.k) - point.x, (lineY - point.y) * 0.6) })).filter(({ far }) => far < 30).sort((p, q) => p.far - q.far || q.n - p.n)[0]?.n;
      held.current = index === undefined ? null : { index, from: point, moved: false };
      if (index !== undefined) return true;
      if (Math.abs(point.y - lineY) > 50) return false;
      if (s.mode === "place") act("addPoint", near(point.x));
      if (s.mode === "find") { act("marker", near(point.x)); held.current = { index: 0, from: point, moved: true }; return true; }
      return false;
    }
    const now = held.current;
    if (!now) return undefined;
    if (Math.hypot(point.x - now.from.x, point.y - now.from.y) > 6) now.moved = true;
    const spot = spots[now.index];
    if (!spot) return undefined;
    if (now.moved) go(spot, near(point.x));
    if (kind === "up") {
      held.current = null;
      if (!now.moved) turn(spot);
      else if (s.mode === "place" && point.y > lineY + 62) act("dropPoint", spot.n);
    }
    return undefined;
  };

  const symbol = { a: s.openA ? "<" : "≤", b: s.openB ? "<" : "≤" };
  const wide = (k) => <b>{text(k)}</b>;
  return (
    <Stage tool={tool} drag={{ x: { id: "start", span: -20 } }} {...deck}>
      <p className="lab-line-say" dir="ltr">
        {s.mode === "jump" && <>{wide(s.start)}{s.jumps.map((size, n) => <span key={n} style={{ color: size > 0 ? BRAND : ROSE }}>{size > 0 ? "+" : "−"} {text(Math.abs(size))}</span>)}<i>=</i><b data-answer>{s.hide ? "?" : text(ends[ends.length - 1])}</b></>}
        {s.mode === "place" && (s.points.length ? [...s.points].sort((p, q) => p - q).map((k, n) => <span key={k}>{n > 0 && <i>{"<"} </i>}{s.hide ? "?" : text(k)}</span>) : "—")}
        {s.mode === "range" && s.kind === "between" && <>{wide(s.a)} <i>{symbol.a}</i> x <i>{symbol.b}</i> {wide(s.b)}</>}
        {s.mode === "range" && s.kind === "greater" && <>x <i>{s.openA ? ">" : "≥"}</i> {wide(s.a)}</>}
        {s.mode === "range" && s.kind === "less" && <>x <i>{symbol.b}</i> {wide(s.b)}</>}
        {s.mode === "range" && s.kind === "outside" && <>x <i>{symbol.a}</i> {wide(s.a)} <small>{w("or")}</small> x <i>{s.openB ? ">" : "≥"}</i> {wide(s.b)}</>}
        {s.mode === "find" && w("ask", { v: text(s.target) })}
      </p>
      <div ref={box}>
        <Canvas width={width} height={height} label={w("line", { a: text(s.from), b: text(s.from + s.count) })} onPoint={watching ? undefined : onPoint}>
          <line x1="8" x2={width - 8} y1={lineY} y2={lineY} stroke="#64748b" strokeWidth="3" />
          <path d={`M${width - 16},${lineY - 7}l10,7l-10,7M16,${lineY - 7}l-10,7l10,7`} fill="none" stroke="#64748b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {s.mode === "range" && [s.kind === "between" ? [x(s.a), x(s.b)] : null, ["less", "outside"].includes(s.kind) ? [8, x(s.kind === "less" ? s.b : s.a)] : null, ["greater", "outside"].includes(s.kind) ? [x(s.kind === "greater" ? s.a : s.b), width - 8] : null].filter(Boolean).map(([from, to]) => <line key={from} x1={from} x2={to} y1={lineY} y2={lineY} stroke={BRAND} strokeWidth="10" opacity="0.85" />)}
          {Array.from({ length: s.count + 1 }, (_, n) => s.from + n).map((k) => {
            const big = ud > 1 ? k % ud === 0 : k % 5 === 0;
            const seen = s.numbers ? k % every === 0 : k === 0 || k === s.from || k === s.from + s.count;
            return (
              <g key={k}>
                <line x1={x(k)} x2={x(k)} y1={lineY - (big ? 13 : 8)} y2={lineY + (big ? 13 : 8)} stroke={k === 0 ? "#0f172a" : "#64748b"} strokeWidth={k === 0 ? 4 : big ? 3 : 2} />
                {seen && <Mark x={x(k)} y={lineY + 20} k={k} unit={s.unit} format={format} color={k === 0 ? "#0f172a" : undefined} />}
              </g>
            );
          })}
          {s.mode === "jump" && s.jumps.map((size, n) => {
            const [from, to] = [x(ends[n]), x(ends[n + 1])];
            const way = Math.sign(size);
            // Every jump has its own height, so that no label hides another.
            const tall = (48 + (s.jumps.length - 1 - n) * Math.min(34, 110 / s.jumps.length)) / 0.75;
            const color = size > 0 ? BRAND : ROSE;
            const top = lineY - 13 - tall * 0.75;
            return (
              <g key={`${n}:${size}:${s.start}`}>
                <path className="lab-hop" pathLength="1" d={`M${from},${lineY - 12}C${from + (to - from) * 0.1},${lineY - 12 - tall} ${to - (to - from) * 0.1},${lineY - 12 - tall} ${to},${lineY - 16}`} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />
                <path d={`M${to - 8 - way * 3},${lineY - 27}l${8 + way * 3},13l${8 - way * 3},-13`} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                <rect x={(from + to) / 2 - 27} y={top - 14} width="54" height="28" rx="14" fill={color} />
                <text x={(from + to) / 2} y={top + 6} fontSize="17" textAnchor="middle" style={{ fill: "#fff", fontWeight: 700 }}>{size > 0 ? "+" : "−"}{text(Math.abs(size))}</text>
              </g>
            );
          })}
          {spots.map((spot, n) => {
            const last = s.mode === "jump" && n === spots.length - 1 && n > 0;
            const color = s.mode === "jump" ? (n === 0 ? "#0f172a" : last ? "#15803d" : "#64748b") : s.mode === "find" && s.checked ? (s.marker === s.target ? "#15803d" : "#b91c1c") : BRAND;
            const name = s.mode === "range" ? w("end", { v: text(spot.k) }) : s.mode === "find" ? w("marker") : s.mode === "jump" ? (n ? w("jumpTo", { n }) : w("startAt", { v: text(spot.k) })) : s.hide ? w("hidden") : w("point", { v: text(spot.k) });
            const shape = <circle r="12" fill={spot.open ? "#fff" : color} stroke={spot.open ? color : "#fff"} strokeWidth={spot.open ? 5 : 3} />;
            return (
              <g key={n}>
                {s.mode === "place" && (
                  <g>
                    <line x1={x(spot.k)} x2={x(spot.k)} y1={lineY - 14} y2={lineY - 44 - (n % 3) * 32} stroke={color} strokeWidth="2" />
                    <g transform={`translate(${x(spot.k)} ${lineY - 62 - (n % 3) * 32})`}>
                      <rect x="-25" y={upright && spot.k % ud && !s.hide ? -22 : -15} width="50" height={upright && spot.k % ud && !s.hide ? 42 : 30} rx="10" fill="#fff" stroke={color} strokeWidth="2" />
                      {s.hide ? <text y="6" fontSize="18" textAnchor="middle">?</text> : <Mark x={0} y={upright && spot.k % ud ? -18 : -8} k={spot.k} unit={s.unit} format={format} color={color} />}
                    </g>
                  </g>
                )}
                {s.mode === "find" && <path d={`M${x(spot.k)},${lineY - 15}l-14,-26a17,17 0 1 1 28,0z`} fill={color} />}
                {watching ? <g transform={`translate(${x(spot.k)} ${lineY})`}>{shape}</g> : (
                  <Handle x={x(spot.k)} y={lineY} label={name} onPress={() => turn(spot)} onKey={(dx) => dx && go(spot, spot.k + dx)}>{shape}</Handle>
                )}
              </g>
            );
          })}
        </Canvas>
      </div>
      {s.mode === "find" && s.checked && <p className={`kit-note ${s.marker === s.target ? "kit-good" : "kit-bad"}`} role="status">{w(s.marker === s.target ? "good" : s.marker < s.target ? "low" : "high", { v: text(s.target) })}</p>}
      <p className="tool-hint">{w({ place: "hintPlace", jump: "hintJump", range: "hintRange", find: "hintFind" }[s.mode])}</p>
    </Stage>
  );
}
