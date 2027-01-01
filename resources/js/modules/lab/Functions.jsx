/* eslint-disable react-refresh/only-export-components */
import "./math.css";
import { useMemo, useRef } from "react";
import { PiCrosshairBold, PiMagnifyingGlassMinusBold, PiMagnifyingGlassPlusBold, PiPlusBold, PiTrashBold } from "react-icons/pi";
import { useRemoteLook } from "../kit/bus";
import useHands from "../kit/hands";
import MathField from "../kit/MathField";
import { Canvas, Handle, IconButton, lookWords, Stage, useKitWords } from "../kit/ui";
import useTool from "../kit/useTool";
import { crossings, lettersIn, pieces, read, roots, tidy, turns } from "./functionTools";
import { put } from "./mathCore";
import { useBox, useDeck } from "./mathParts";
import { niceStep } from "./statisticsMath";

const words = {
  example: ["Örnek", "Example"], line: ["Doğru", "Line"], parabola: ["Parabol", "Parabola"], vertex: ["Tepe Noktası", "Vertex Form"], cubic: ["Kübik", "Cubic"], exp: ["Üstel", "Exponential"], sine: ["Sinüs", "Sine"], inverse: ["Ters Orantı", "Reciprocal"], abs: ["Mutlak Değer", "Absolute Value"], cross: ["Kesişim", "Crossing"],
  zoomIn: ["Yakınlaştır", "Zoom In"], zoomOut: ["Uzaklaştır", "Zoom Out"], home: ["Ortala", "Centre"], points: ["Önemli Noktalar", "Key Points"], table: ["Değer Tablosu", "Table Of Values"], piAxis: ["Pi Ekseni", "Pi Axis"], own: ["Kendi Fonksiyonum", "My Own"], unprobe: ["İzlemeyi Kapat", "Stop Tracing"],
  f: ["{n}. Fonksiyon", "Function {n}"], add: ["Fonksiyon Ekle", "Add Function"], remove: ["{n}. Fonksiyonu Sil", "Remove Function {n}"], letter: ["{l} Katsayısı", "Coefficient {l}"],
  graph: ["{list} fonksiyonlarının grafiği", "Graph of {list}"], probe: ["x = {x} noktasında izleme", "Tracing at x = {x}"],
  root: ["Kök", "Root"], top: ["Tepe (En Büyük)", "Maximum"], bottom: ["Tepe (En Küçük)", "Minimum"], y0: ["y Eksenini Kestiği Yer", "y-Intercept"], meet: ["Kesişim", "Crossing"],
  none: ["Görünen bölümde önemli nokta yok.", "No key points in view."], undefined: ["tanımsız", "undefined"],
  hint: ["Kaydırmak için sürükleyin, yakınlaştırmak için fare tekerleğini ya da iki parmağınızı kullanın, değer okumak için grafiğe dokunun. Açılar radyandır; log 10 tabanındadır.", "Drag to move, zoom with the mouse wheel or two fingers, tap the graph to read values. Angles are in radians; log has base 10."],
};
const EXAMPLES = {
  line: [["ax + b"], { a: 2, b: 1 }], parabola: [["ax^2 + bx + c"], { a: 1, b: -2, c: -3 }], vertex: [["a(x - b)^2 + c"], { a: 1, b: 2, c: -4 }], cubic: [["ax^3 + bx"], { a: 0.5, b: -3 }], exp: [["a*2^x + b", "a*2^(-x) + b"], { a: 1, b: 0 }],
  sine: [["a*sin(bx) + c"], { a: 2, b: 1, c: 0 }], inverse: [["a/x"], { a: 4 }], abs: [["a*abs(x - b) + c"], { a: 1, b: 2, c: -3 }], cross: [["x^2 - 4", "ax + b"], { a: 1, b: 2 }],
};
const COLORS = ["#2563c9", "#d9480f", "#15803d", "#9333a8"];
const DASH = [undefined, "12 6", "3 7", "14 5 3 5"];
const LETTERS = ["a", "b", "c"];
const HOME = { x: 0, y: 0, span: 10 };
const from = (id) => ({ ...HOME, fs: EXAMPLES[id][0], a: 1, b: 1, c: 0, ...EXAMPLES[id][1], example: id, at: null, points: true, table: false, piAxis: id === "sine" });
const initial = () => from("parabola");
const real = (v, most) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= most;
const short = (v) => Number(v.toPrecision(10));

export const def = {
  id: "functions",
  words,
  initial,
  quiet: ["at", "look"],
  check: (s) => (Array.isArray(s.fs) && s.fs.length >= 1 && s.fs.length <= 4 && s.fs.every((f) => typeof f === "string" && f.length <= 80) && LETTERS.every((l) => real(s[l], 10)) && real(s.x, 1e5) && real(s.y, 1e5) && real(s.span, 2000) && s.span >= 0.05 && (s.at === null || real(s.at, 2e5))
    && (s.example === "" || Object.hasOwn(EXAMPLES, s.example)) ? { ...s, points: Boolean(s.points), table: Boolean(s.table), piAxis: Boolean(s.piAxis) } : null),
  reduce(s, action, value) {
    switch (action) {
      case "example": return Object.hasOwn(EXAMPLES, value) ? { ...from(value), points: s.points, table: s.table } : s;
      case "a": case "b": case "c": return real(value, 1e9) ? put(s, { [action]: Math.min(10, Math.max(-10, Math.round(value * 10) / 10)) || 0 }) : s;
      case "f1": case "f2": case "f3": case "f4": {
        const n = Number(action[1]) - 1;
        return typeof value !== "string" || s.fs[n] === undefined || s.fs[n] === value ? s : { ...s, fs: s.fs.map((f, i) => (i === n ? value.slice(0, 80) : f)), example: "" };
      }
      case "add": return s.fs.length >= 4 ? s : { ...s, fs: [...s.fs, ["x", "x^2", "-x + 2", "2"].find((f) => !s.fs.includes(f)) ?? "x"], example: "" };
      case "remove": return s.fs.length > 1 && Number.isInteger(value) && s.fs[value] !== undefined ? { ...s, fs: s.fs.filter((_, n) => n !== value), example: "" } : s;
      case "zoomIn": return s.span <= 0.1 ? s : { ...s, span: short(s.span / 1.5) };
      case "zoomOut": return s.span >= 1000 ? s : { ...s, span: short(s.span * 1.5) };
      case "zoom": {
        // About a place: what is there stays there.
        if (!value || ![value.x, value.y, value.by].every((v) => real(v, 1e6)) || value.by <= 0) return s;
        const span = Math.min(1000, Math.max(0.1, s.span * value.by));
        const by = span / s.span;
        return by === 1 ? s : { ...s, span: short(span), x: short(Math.min(1e5, Math.max(-1e5, value.x + (s.x - value.x) * by))), y: short(Math.min(1e5, Math.max(-1e5, value.y + (s.y - value.y) * by))) };
      }
      case "pan": return value && real(value.x, 1e5) && real(value.y, 1e5) ? put(s, { x: short(value.x), y: short(value.y) }) : s;
      case "look": return value && real(value.x, 1e5) && real(value.y, 1e5) && real(value.span, 1000) && value.span >= 0.1 ? put(s, { x: short(value.x), y: short(value.y), span: short(value.span) }) : s;
      case "home": return put(s, HOME);
      case "at": return value === null || real(value, 2e5) ? put(s, { at: value }) : s;
      case "unprobe": return put(s, { at: null });
      case "points": case "table": case "piAxis": return put(s, { [action]: Boolean(value) });
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "zoomIn", type: "button", label: w("zoomIn"), icon: PiMagnifyingGlassPlusBold, disabled: s.span <= 0.1 },
    { id: "zoomOut", type: "button", label: w("zoomOut"), icon: PiMagnifyingGlassMinusBold, disabled: s.span >= 1000 },
    { id: "home", type: "button", label: w("home"), icon: PiCrosshairBold, disabled: s.x === 0 && s.y === 0 && s.span === 10 },
    { id: "points", type: "toggle", label: w("points"), value: s.points },
    { id: "table", type: "toggle", label: w("table"), value: s.table },
    { id: "piAxis", type: "toggle", label: w("piAxis"), value: s.piAxis },
    s.at !== null && { id: "unprobe", type: "button", label: w("unprobe") },
    { id: "example", type: "choice", label: w("example"), value: s.example || "own", options: [...(s.example ? [] : ["own"]), ...Object.keys(EXAMPLES)].map((id) => ({ id, label: w(id) })) },
    ...LETTERS.filter((l) => s.fs.some((f) => lettersIn(f).includes(l))).map((l) => ({ id: l, type: "step", label: w("letter", { l }), value: s[l], min: -10, max: 10, step: 0.1 })),
    ...s.fs.map((f, n) => ({ id: `f${n + 1}`, type: "text", label: w("f", { n: n + 1 }), value: f, max: 80, math: true })),
    { id: "add", type: "button", label: w("add"), icon: PiPlusBold, disabled: s.fs.length >= 4 },
  ].filter(Boolean),
};

const GREEK = (n, d) => (n === 0 ? "0" : `${n < 0 ? "−" : ""}${Math.abs(n) === 1 ? "" : Math.abs(n)}π${d > 1 ? `/${d}` : ""}`);

export default function Functions() {
  const tool = useTool(def);
  const { state: s, act, w, locale, watching } = tool;
  const deck = useDeck(tool, ["zoomIn", "zoomOut", "home", "points", "table", "piAxis", "unprobe", "example"], ["a", "b", "c", "f1", "f2", "f3", "f4", "add"]);
  const [box, width] = useBox(748);
  const height = width < 500 ? 300 : 350;
  const unit = width / (2 * s.span);
  const high = height / unit;
  const [x0, x1, y0, y1] = [s.x - s.span, s.x + s.span, s.y - high / 2, s.y + high / 2];
  const k = useKitWords();
  const look = watching ? null : {
    level: 10 / s.span, turns: false, words: lookWords(k), from: () => ({ x: s.x, y: s.y, span: s.span }), limit: (start, by) => start.span / Math.min(1000, Math.max(0.1, start.span / by)), home: () => act("home"),
    move: (start, { dx, dy, by }) => { const span = Math.min(1000, Math.max(0.1, start.span / by)), tall = 2 * span * height / width; act("look", { x: start.x - dx * tall, y: start.y + dy * tall, span }); },
  };
  useRemoteLook(tool.id, look);
  const hands = useHands(look);
  const px = (x) => (x - x0) * unit;
  const py = (y) => (y1 - y) * unit;
  const comma = new Intl.NumberFormat(locale).formatToParts(1.5).find((p) => p.type === "decimal").value;
  const digits = Math.max(0, Math.min(6, 2 - Math.floor(Math.log10(s.span / 10))));
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: digits, useGrouping: false });
  const show = (v) => (Object.is(Number(v.toFixed(digits)), -0) || Number(v.toFixed(digits)) === 0 ? number.format(0) : number.format(v).replace("-", "−"));

  const used = LETTERS.filter((l) => s.fs.some((f) => lettersIn(f).includes(l)));
  const fs = useMemo(() => s.fs.map((text) => read(text, { a: s.a, b: s.b, c: s.c })), [s.fs, s.a, s.b, s.c]);
  const curves = useMemo(() => fs.map((f) => (f ? pieces(f, x0, x1, y1 - y0) : [])), [fs, x0, x1, y0, y1]);
  const marks = useMemo(() => {
    if (!s.points) return [];
    const out = [];
    const put = (n, kind, x, y) => { if (x >= x0 && x <= x1 && y >= y0 && y <= y1 && out.length < 60) out.push({ n, kind, x, y }); };
    fs.forEach((f, n) => {
      if (!f) return;
      roots(f, x0, x1).forEach((x) => put(n, "root", x, 0));
      turns(f, x0, x1).forEach((t) => put(n, t.top ? "top" : "bottom", t.x, t.y));
      if (Number.isFinite(f(0))) put(n, "y0", 0, tidy(f(0)));
      fs.slice(n + 1).forEach((g) => g && crossings(f, g, x0, x1).forEach(({ x, y }) => put(n, "meet", x, y)));
    });
    return out;
  }, [fs, x0, x1, y0, y1, s.points]);

  const piAxis = s.piAxis && s.span >= 1 && s.span <= 60;
  const stepY = niceStep(2 * s.span, width < 500 ? 8 : 14);
  const over = piAxis ? [2, 1, 0.5, 0.25].find((d) => Math.PI / d / (2 * s.span) >= 1 / (width < 500 ? 7 : 13)) ?? 0.25 : 1;
  const stepX = piAxis ? Math.PI / over : stepY;
  const every = (a, b, step) => { const out = []; for (let n = Math.ceil(a / step); n * step <= b && out.length < 80; n += 1) out.push(n); return out; };
  const label = (n) => { if (!piAxis) return show(n * stepX); return over >= 1 ? (n % over === 0 ? GREEK(n / over, 1) : GREEK(n, over)) : GREEK(n / over, 1); };
  const axisY = Math.min(height - 20, Math.max(2, py(0)));
  const axisX = Math.min(width - 6, Math.max(34, px(0)));

  const held = useRef(null);
  const onPoint = (kind, point, event) => {
    if (kind === "down") { held.current = { ...point, x0: s.x, y0: s.y, moved: false }; return true; }
    const h = held.current;
    if (!h) return undefined;
    if (Math.hypot(point.x - h.x, point.y - h.y) > 5) h.moved = true;
    if (h.moved && kind === "move") act("pan", { x: h.x0 - (point.x - h.x) / unit, y: h.y0 + (point.y - h.y) / unit });
    if (kind === "up") { held.current = null; if (!h.moved && event.type !== "pointercancel") act("at", tidyTo(x0 + point.x / unit, 1 / unit)); }
    return undefined;
  };
  const tableStep = piAxis ? stepX : stepY;
  const middle = Math.round(s.x / tableStep);
  const xs = Array.from({ length: width < 500 ? 7 : 11 }, (_, n, half = width < 500 ? 3 : 5) => middle - half + n);
  const valueOf = (f, x) => { const y = f?.(x); return Number.isFinite(y) ? show(tidy(y)) : "—"; };
  const grouped = ["root", "top", "bottom", "y0", "meet"].flatMap((kind) => s.fs.map((_, n) => ({ kind, n, list: marks.filter((m) => m.kind === kind && m.n === n) }))).filter((g) => g.list.length);
  const pair = ({ x, y }) => `(${show(x)}${comma === "," ? "; " : ", "}${show(y)})`;
  return (
    <Stage tool={tool} look={false} {...deck}>
      <div className="lab-fields" dir="ltr">
        {s.fs.map((text, n) => (
          <MathField key={n} value={text} readOnly={watching} letters={LETTERS} mark={COLORS[n]} lead={`${["f", "g", "h", "k"][n]}(x) =`} label={w("f", { n: n + 1 })} onChange={(next) => act(`f${n + 1}`, next)}>
            {!watching && s.fs.length > 1 && <IconButton Icon={PiTrashBold} label={w("remove", { n: n + 1 })} onClick={() => act("remove", n)} />}
            {!watching && n === s.fs.length - 1 && n < 3 && <IconButton Icon={PiPlusBold} label={w("add")} onClick={() => act("add")} />}
          </MathField>
        ))}
      </div>
      {used.length > 0 && (
        <div className="lab-sliders" dir="ltr">
          {used.map((l) => <label key={l}><b>{l} = {number.format(s[l]).replace("-", "−")}</b><input type="range" min="-10" max="10" step="0.1" value={s[l]} disabled={watching} aria-label={w("letter", { l })} onChange={(event) => act(l, Number(event.target.value))} /></label>)}
        </div>
      )}
      <div ref={box}><div ref={hands}>
        <Canvas width={width} height={height} label={w("graph", { list: s.fs.join(", ") })} onPoint={watching ? undefined : onPoint} style={{ cursor: "grab" }}>
          {every(x0, x1, stepX).map((n) => <line key={`x${n}`} x1={px(n * stepX)} x2={px(n * stepX)} y1="0" y2={height} stroke="#e2e8f0" strokeWidth="1.2" />)}
          {every(y0, y1, stepY).map((n) => <line key={`y${n}`} y1={py(n * stepY)} y2={py(n * stepY)} x1="0" x2={width} stroke="#e2e8f0" strokeWidth="1.2" />)}
          <line x1="0" x2={width} y1={py(0)} y2={py(0)} stroke="#475569" strokeWidth="2" /><line y1="0" y2={height} x1={px(0)} x2={px(0)} stroke="#475569" strokeWidth="2" />
          {py(0) > 0 && py(0) < height && <><path d={`M${width - 9},${py(0) - 5}l8,5l-8,5`} fill="none" stroke="#475569" strokeWidth="2" /><text x={width - 10} y={py(0) - 10} fontSize="15" textAnchor="middle">x</text></>}
          {px(0) > 0 && px(0) < width && <><path d={`M${px(0) - 5},9l5,-8l5,8`} fill="none" stroke="#475569" strokeWidth="2" /><text x={px(0) + 14} y="14" fontSize="15" textAnchor="middle">y</text></>}
          <g className="lab-numeral">
            {every(x0, x1, stepX).filter((n) => n && px(n * stepX) < width - 22 && px(n * stepX) > 12).map((n) => <text key={n} x={px(n * stepX)} y={axisY + 16} fontSize="12.5" textAnchor="middle" data-soft="">{label(n)}</text>)}
            {every(y0, y1, stepY).filter((n) => n && py(n * stepY) > 20 && py(n * stepY) < height - 6).map((n) => <text key={n} x={axisX - 6} y={py(n * stepY) + 4} fontSize="12.5" textAnchor="end" data-soft="">{show(n * stepY)}</text>)}
          </g>
          {curves.map((list, n) => list.map((piece, k) => <polyline key={`${n}:${k}`} points={piece.map(([x, y]) => `${px(x).toFixed(1)},${Math.min(height * 3, Math.max(-height * 2, py(y))).toFixed(1)}`).join(" ")} fill="none" stroke={COLORS[n]} strokeWidth="3.2" strokeDasharray={DASH[n]} strokeLinejoin="round" />))}
          {marks.map((m, k) => <g key={k}><circle cx={px(m.x)} cy={py(m.y)} r="5.5" fill={m.kind === "meet" ? "#0f172a" : "#fff"} stroke={m.kind === "meet" ? "#fff" : COLORS[m.n]} strokeWidth="3" /><title>{`${w(m.kind)} ${pair(m)}`}</title></g>)}
          {marks.length <= 8 && <g className="lab-numeral">{marks.filter((m, k) => !marks.slice(0, k).some((o) => Math.hypot(px(o.x) - px(m.x), py(o.y) - py(m.y)) < 26)).map((m, k) => { const right = px(m.x) > width - 90; return <text key={k} x={px(m.x) + (right ? -11 : 11)} y={Math.max(16, py(m.y) + (m.kind === "bottom" ? 20 : -10))} fontSize="13.5" textAnchor={right ? "end" : "start"}>{pair(m)}</text>; })}</g>}
          {s.at !== null && s.at >= x0 && s.at <= x1 && (
            <g>
              <line x1={px(s.at)} x2={px(s.at)} y1="0" y2={height} stroke="#0f172a" strokeWidth="1.5" strokeDasharray="5 5" />
              {fs.map((f, n) => { const y = f?.(s.at); return Number.isFinite(y) && y > y0 && y < y1 && <circle key={n} cx={px(s.at)} cy={py(y)} r="7" fill={COLORS[n]} stroke="#fff" strokeWidth="2.5" />; })}
              {watching ? null : <Handle x={px(s.at)} y={height - 12} r={9} label={w("probe", { x: show(s.at) })} onKey={(dx) => act("at", tidyTo(s.at + dx * stepY / 10, stepY / 100))} fill="#0f172a" />}
            </g>
          )}
        </Canvas>
      </div></div>
      {s.at !== null && <p className="lab-reads" dir="ltr"><b>x = {show(s.at)}</b>{fs.map((f, n) => f && <span key={n} style={{ color: COLORS[n] }}>{["f", "g", "h", "k"][n]}({show(s.at)}) = {Number.isFinite(f(s.at)) ? show(f(s.at)) : w("undefined")}</span>)}</p>}
      {s.points && (grouped.length ? <ul className="lab-found">{grouped.map((g) => <li key={`${g.kind}${g.n}`}><i style={{ background: g.kind === "meet" ? "#0f172a" : COLORS[g.n] }} aria-hidden="true" /><span>{w(g.kind)}</span> <b dir="ltr">{g.list.slice(0, 6).map((m) => (g.kind === "root" ? `x = ${show(m.x)}` : pair(m))).join(" · ")}{g.list.length > 6 && " …"}</b></li>)}</ul> : <p className="tool-hint">{w("none")}</p>)}
      {s.table && (
        <div className="lab-table" dir="ltr"><table><tbody>
          <tr><th>x</th>{xs.map((n) => <th key={n}>{label(n)}</th>)}</tr>
          {fs.map((f, n) => <tr key={n}><th style={{ color: COLORS[n] }}>{["f", "g", "h", "k"][n]}(x)</th>{xs.map((m) => <td key={m}>{valueOf(f, m * tableStep)}</td>)}</tr>)}
        </tbody></table></div>
      )}
      <p className="tool-hint">{w("hint")}</p>
    </Stage>
  );
}
// A tapped x, as round as the picture can show.
function tidyTo(x, size) {
  const step = 10 ** Math.ceil(Math.log10(size));
  return Number((Math.round(x / step) * step).toFixed(6)) || 0;
}
