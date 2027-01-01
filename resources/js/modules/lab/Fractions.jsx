/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./math.css";
import { gcd, result, SIGNS, simple, stepsOf } from "./fractionMath";
import { Canvas, Stage, Step } from "../kit/ui";
import useTool from "../kit/useTool";

const words = {
  view: ["Görünüm", "View"], circle: ["Daire", "Circle"], bar: ["Çubuk", "Bar"], line: ["Sayı Doğrusu", "Number Line"],
  mode: ["Çalışma", "Activity"], show: ["Göster", "Show"], compare: ["Karşılaştır", "Compare"], add: ["Topla", "Add"], subtract: ["Çıkar", "Subtract"], multiply: ["Çarp", "Multiply"], divide: ["Böl", "Divide"],
  first: ["1. Kesir", "1st Fraction"], second: ["2. Kesir", "2nd Fraction"], top: ["Pay", "Numerator"], bottom: ["Payda", "Denominator"],
  top2: ["2. Pay", "2nd Numerator"], bottom2: ["2. Payda", "2nd Denominator"], simplify: ["Sadeleştir", "Simplify"], expand: ["Genişlet", "Expand"],
  common: ["Paydaları Eşitle", "Common Denominator"], drawing: ["{n}/{d} kesrinin çizimi", "Drawing of {n}/{d}"],
  hint: ["Parçalara dokunarak boyayın.", "Tap the parts to colour them."], equal: ["{a} ile {b} eşit büyüklüktedir.", "{a} and {b} are the same size."],
  steps: ["Adımları Göster", "Show Steps"], answer: ["Sonucu Göster", "Show The Result"], byZero: ["Sıfıra bölünemez.", "You cannot divide by zero."],
  sameBottom: ["Paydaları eşitle", "Make the denominators equal"], tops: ["Payları hesapla", "Work out the numerators"], across: ["Payı payla, paydayı paydayla çarp", "Multiply the numerators and the denominators"],
  flip: ["İkinci kesri ters çevir ve çarp", "Turn the second fraction over and multiply"], simpler: ["Sadeleştir", "Simplify"],
};

const WIDEST = 12;
const MODES = ["show", "compare", "add", "subtract", "multiply", "divide"];
const initial = () => ({ view: "circle", mode: "show", a: [3, 4], b: [1, 2], steps: false, answer: true });
const sound = (f) => Array.isArray(f) && Number.isInteger(f[0]) && Number.isInteger(f[1]) && f[1] >= 1 && f[1] <= 60 && f[0] >= 0 && f[0] <= f[1] * 3;

export const def = {
  id: "fractions",
  words,
  initial,
  check: (s) => (["circle", "bar", "line"].includes(s.view) && MODES.includes(s.mode) && sound(s.a) && sound(s.b) ? { ...s, steps: s.steps === true, answer: s.answer !== false } : null),
  reduce(s, action, value) {
    const put = (key, [n, d]) => (sound([n, d]) ? { ...s, [key]: [n, d] } : s);
    // A smaller whole cannot keep more parts than three wholes.
    const fit = (n, d) => [Math.min(n, d * 3), d];
    switch (action) {
      case "view": return { ...s, view: value };
      case "mode": return { ...s, mode: value };
      case "steps": return { ...s, steps: value };
      case "answer": return { ...s, answer: value };
      case "top": return put("a", [value, s.a[1]]);
      case "bottom": return put("a", fit(s.a[0], value));
      case "top2": return put("b", [value, s.b[1]]);
      case "bottom2": return put("b", fit(s.b[0], value));
      case "simplify": return { ...s, a: simple(s.a), b: simple(s.b) };
      case "expand": return s.a[1] * 2 > 24 ? s : put("a", [s.a[0] * 2, s.a[1] * 2]);
      case "common": {
        const bottom = (s.a[1] * s.b[1]) / gcd(s.a[1], s.b[1]);
        return bottom > 60 ? s : { ...s, a: [(s.a[0] * bottom) / s.a[1], bottom], b: [(s.b[0] * bottom) / s.b[1], bottom] };
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "view", type: "choice", label: w("view"), value: s.view, options: ["circle", "bar", "line"].map((id) => ({ id, label: w(id) })) },
    { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: MODES.map((id) => ({ id, label: w(id) })) },
    { id: "top", type: "step", label: w("top"), value: s.a[0], min: 0, max: s.a[1] * 3 },
    { id: "bottom", type: "step", label: w("bottom"), value: s.a[1], min: 1, max: Math.max(WIDEST, s.a[1]) },
    ...(s.mode === "show" ? [] : [
      { id: "top2", type: "step", label: w("top2"), value: s.b[0], min: 0, max: s.b[1] * 3 },
      { id: "bottom2", type: "step", label: w("bottom2"), value: s.b[1], min: 1, max: Math.max(WIDEST, s.b[1]) },
      { id: "common", type: "button", label: w("common"), disabled: s.a[1] === s.b[1] },
    ]),
    { id: "simplify", type: "button", label: w("simplify"), disabled: gcd(...s.a) === 1 && (s.mode === "show" || gcd(...s.b) === 1) },
    { id: "expand", type: "button", label: w("expand"), disabled: s.a[1] * 2 > 24 },
    ...(SIGNS[s.mode] ? [
      { id: "answer", type: "toggle", label: w("answer"), value: s.answer },
      { id: "steps", type: "toggle", label: w("steps"), value: s.steps, disabled: !s.answer },
    ] : []),
  ],
};

const slice = (cx, cy, r, from, to) => {
  const at = (part) => `${cx + r * Math.sin(part * 2 * Math.PI)},${cy - r * Math.cos(part * 2 * Math.PI)}`;
  return to - from >= 1 ? `M${cx},${cy - r}a${r},${r} 0 1 1 -0.01,0Z` : `M${cx},${cy}L${at(from)}A${r},${r} 0 ${to - from > 0.5 ? 1 : 0} 1 ${at(to)}Z`;
};

function Drawing({ fraction: [n, d], view, color, label, onPick, pull }) {
  const wholes = Math.max(1, Math.ceil(n / d));
  const pick = (part) => onPick && (() => onPick(part < n ? part : part + 1));
  if (view === "line") {
    const x = (value) => 30 + (value / wholes) * 540;
    return (
      <Canvas width={600} height={90} label={label} data-pull={pull}>
        <line x1="30" x2="570" y1="50" y2="50" stroke="#94a3b8" strokeWidth="3" />
        <line x1="30" x2={x(n / d)} y1="50" y2="50" stroke={color} strokeWidth="9" strokeLinecap="round" />
        {Array.from({ length: wholes * d + 1 }, (_, part) => (
          <g key={part} onClick={onPick && (() => onPick(part))} style={onPick && { cursor: "pointer" }}>
            <rect x={x(part / d) - 10} y="25" width="20" height="50" fill="transparent" />
            <line x1={x(part / d)} x2={x(part / d)} y1={part % d ? 42 : 34} y2={part % d ? 58 : 66} stroke="#475569" strokeWidth={part % d ? 2 : 4} />
            {part % d === 0 && <text x={x(part / d)} y="86" fontSize="18" textAnchor="middle">{part / d}</text>}
          </g>
        ))}
        <circle cx={x(n / d)} cy="50" r="10" fill={color} stroke="#fff" strokeWidth="3" />
      </Canvas>
    );
  }
  const size = view === "circle" ? 200 : 180;
  const box = view === "circle" ? { width: wholes * size, height: size } : { width: 600, height: wholes * 64 + 8 };
  return (
    <Canvas {...box} label={label} data-pull={pull} style={view === "circle" ? { maxWidth: wholes * 260, marginInline: "auto" } : undefined}>
      {Array.from({ length: wholes * d }, (_, part) => {
        const whole = Math.floor(part / d);
        const fill = part < n ? color : "#f1f5f9";
        const shared = { fill, stroke: "#fff", strokeWidth: 3, onClick: pick(part), style: onPick && { cursor: "pointer" } };
        if (view === "circle") return <path key={part} {...shared} d={slice(size / 2 + whole * size, size / 2, size / 2 - 8, (part % d) / d, ((part % d) + 1) / d)} />;
        return <rect key={part} {...shared} x={8 + ((part % d) * 584) / d} y={8 + whole * 64} width={584 / d} height="52" rx="6" />;
      })}
    </Canvas>
  );
}

const colors = ["rgb(var(--brand-500))", "#f59e0b", "#8b5cf6"];

function Written({ fraction: [n, d], color }) {
  return <span className="lab-fraction" style={{ color }}><b>{n}</b><b>{d}</b></span>;
}

export default function Fractions() {
  const tool = useTool(def);
  const { state: s, act, w, locale } = tool;
  const two = s.mode !== "show";
  const value = (f) => f[0] / f[1];
  const sign = Math.sign(value(s.a) - value(s.b));
  const raw = result(s.mode, s.a, s.b);
  const total = raw && s.answer && simple(raw);
  const steps = s.answer && s.steps ? stepsOf(s.mode, s.a, s.b) : [];
  // The same size as a decimal number and as a percentage.
  const number = (f, options) => new Intl.NumberFormat(locale, { maximumFractionDigits: 3, ...options }).format(value(f));
  const rounded = Number((value(s.a) * 1000).toFixed(6)) % 1 ? "≈" : "=";
  const name = (f) => w("drawing", { n: f[0], d: f[1] });
  return (
    <Stage tool={tool} drag={{ parts: { a: { x: { id: "top", span: s.a[1] * Math.max(1, Math.ceil(s.a[0] / s.a[1])) }, y: { id: "bottom", span: 12 } }, b: { x: { id: "top2", span: s.b[1] * Math.max(1, Math.ceil(s.b[0] / s.b[1])) }, y: { id: "bottom2", span: 12 } } } }} controls={["top", "bottom", "top2", "bottom2"]}>
      <div className="lab-sum">
        <Written fraction={s.a} color={colors[0]} />
        {two && <><span>{SIGNS[s.mode] ?? (sign > 0 ? ">" : sign < 0 ? "<" : "=")}</span><Written fraction={s.b} color={colors[1]} /></>}
        {total && <><span>=</span>{total[0] < 0 && <span>−</span>}<Written fraction={[Math.abs(total[0]), total[1]]} color={colors[2]} /></>}
        {SIGNS[s.mode] && raw && !s.answer && <><span>=</span><span>?</span></>}
        {!two && <span className="lab-same">{rounded} {number(s.a)} {rounded} {number(s.a, { style: "percent", maximumFractionDigits: 1 })}</span>}
      </div>
      <div className="lab-drawings" data-view={s.view}>
        <Drawing pull="a" fraction={s.a} view={s.view} color={colors[0]} label={name(s.a)} onPick={tool.watching ? null : (n) => act("top", n)} />
        {two && <Drawing pull="b" fraction={s.b} view={s.view} color={colors[1]} label={name(s.b)} onPick={tool.watching ? null : (n) => act("top2", n)} />}
        {total && total[0] >= 0 && total[0] / total[1] <= 6 && <Drawing fraction={total} view={s.view} color={colors[2]} label={name(total)} />}
      </div>
      {s.mode === "compare" && sign === 0 && <p className="kit-note">{w("equal", { a: s.a.join("/"), b: s.b.join("/") })}</p>}
      {s.mode === "divide" && !raw && <p className="kit-note">{w("byZero")}</p>}
      {steps.length > 0 && <ol className="lab-way">{steps.map(([id, text]) => <li key={id}><span>{w(id)}</span><b dir="ltr">{text}</b></li>)}</ol>}
      {!tool.watching && (
        <div className="kit-controls">
          <Step label={w("top")} value={s.a[0]} min={0} max={s.a[1] * 3} onChange={(n) => act("top", n)} />
          <Step label={w("bottom")} value={s.a[1]} min={1} max={Math.max(WIDEST, s.a[1])} onChange={(n) => act("bottom", n)} />
          {two && <Step label={w("top2")} value={s.b[0]} min={0} max={s.b[1] * 3} onChange={(n) => act("top2", n)} />}
          {two && <Step label={w("bottom2")} value={s.b[1]} min={1} max={Math.max(WIDEST, s.b[1])} onChange={(n) => act("bottom2", n)} />}
        </div>
      )}
      <p className="tool-hint">{w("hint")}</p>
    </Stage>
  );
}
