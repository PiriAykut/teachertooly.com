/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./math.css";
import { PiArrowsClockwiseBold, PiEyeBold, PiEyeSlashBold } from "react-icons/pi";
import { Canvas, Handle, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { among, int, isInt, put, roll, shuffled } from "./mathCore";
import { useBox, useDeck } from "./mathParts";

const words = {
  mode: ["Çalışma", "Activity"], table: ["Tablo", "Table"], practice: ["Alıştırma", "Practice"],
  size: ["Büyüklük", "Size"], upTo: ["1–{n}", "1–{n}"], hideAll: ["Sonuçları Gizle", "Hide Results"], openAll: ["Hepsini Aç", "Show All"],
  area: ["Alan Modeli", "Area Model"], row: ["Satır", "Row"], col: ["Sütun", "Column"],
  kind: ["Soru Türü", "Question Type"], mul: ["Çarpma", "Multiply"], div: ["Bölme", "Divide"], gap: ["Eksik Çarpan", "Missing Factor"], mix: ["Karışık", "Mixed"],
  only: ["Hangi Sayılar", "Which Table"], all: ["Hepsi", "All"], of: ["{n}'ler", "{n}s"], new: ["Yeni Soru", "New Question"], zero: ["Puanı Sıfırla", "Reset Score"], answer: ["Cevabı Göster", "Show Answer"],
  grid: ["Çarpım tablosu. Seçili: {a} çarpı {b}", "Times table. Chosen: {a} times {b}"], cell: ["{a} çarpı {b}", "{a} times {b}"], dots: ["{a} satır, {b} sütun nokta", "{a} rows of {b} dots"],
  score: ["{n} / {m} doğru", "{n} of {m} right"], right: ["Doğru!", "Right!"], wrong: ["Doğru cevap: {v}", "The right answer is {v}"],
  groups: ["{a} tane {b}", "{a} groups of {b}"], hint: ["Bir kutuya dokunun ya da parmağınızı tabloda gezdirin.", "Tap a square or move your finger over the table."], hintHidden: ["Sonucu görmek için kutuya dokunun.", "Tap a square to see its result."],
};
const KINDS = ["mul", "div", "gap", "mix"];

function ask(s) {
  for (let tries = 0; ; tries += 1) {
    const a = s.only || roll(1, s.size);
    const b = roll(1, s.size);
    if (tries < 20 && s.q && s.q.a === a && s.q.b === b) continue;
    const kind = s.kind === "mix" ? ["mul", "div", "gap"][roll(0, 2)] : s.kind;
    const right = kind === "mul" ? a * b : b;
    const near = kind === "mul" ? [right + a, right - a, right + b, right - b, right + 1, right + 10, right - 1, right + 2] : [right + 1, right - 1, right + 2, right - 2, right + 3, right + 4];
    const wrong = [...new Set(near)].filter((n) => n > 0 && n !== right);
    const options = shuffled([right, ...shuffled(wrong.slice(0, 5)).slice(0, 3)]);
    return { ...s, q: { a, b, kind, options, picked: 0 } };
  }
}
const rightOf = ({ a, b, kind }) => (kind === "mul" ? a * b : b);
const initial = () => ask({ mode: "table", size: 10, a: 6, b: 7, area: true, hidden: false, open: [], kind: "mix", only: 0, q: null, good: 0, all: 0 });

export const def = {
  id: "multiplication",
  words,
  initial,
  check: (s) => (["table", "practice"].includes(s.mode) && [10, 12].includes(s.size) && isInt(s.a, 1, s.size) && isInt(s.b, 1, s.size) && Array.isArray(s.open) && s.open.length <= 144 && s.open.every((n) => isInt(n, 0, 143)) && KINDS.includes(s.kind) && isInt(s.only, 0, s.size)
    && isInt(s.good, 0, 1e6) && isInt(s.all, s.good, 1e6) && isInt(s.q.a, 1, 12) && isInt(s.q.b, 1, 12) && ["mul", "div", "gap"].includes(s.q.kind) && Array.isArray(s.q.options) && s.q.options.length === 4 && s.q.options.every((n) => isInt(n, 1, 999)) && isInt(s.q.picked, -1, 999)
    ? { ...s, area: Boolean(s.area), hidden: Boolean(s.hidden) } : null),
  reduce(s, action, value) {
    switch (action) {
      case "mode": return put(s, { mode: among(value, ["table", "practice"], s.mode) });
      case "size": return value === s.size || ![10, 12].includes(value) ? s : ask({ ...s, size: value, a: Math.min(s.a, value), b: Math.min(s.b, value), only: Math.min(s.only, value), open: [] });
      case "a": return put(s, { a: int(value, 1, s.size, s.a) });
      case "b": return put(s, { b: int(value, 1, s.size, s.b) });
      // A square is chosen; with the results hidden it also opens.
      case "pick": {
        if (!value || !isInt(value.a, 1, s.size) || !isInt(value.b, 1, s.size)) return s;
        const at = (value.a - 1) * 12 + value.b - 1;
        const open = s.hidden && value.open && !s.open.includes(at) ? [...s.open, at] : s.open;
        return put(s, { a: value.a, b: value.b, open });
      }
      case "area": return put(s, { area: Boolean(value) });
      case "hidden": return Boolean(value) === s.hidden ? s : { ...s, hidden: Boolean(value), open: [] };
      case "openAll": return s.hidden ? { ...s, hidden: false, open: [] } : s;
      case "kind": return KINDS.includes(value) && value !== s.kind ? ask({ ...s, kind: value }) : s;
      case "only": { const only = int(value, 0, s.size, s.only); return only === s.only ? s : ask({ ...s, only }); }
      case "new": return ask(s);
      case "answer": return s.q.picked ? s : { ...s, q: { ...s.q, picked: -1 } };
      case "guess": return s.q.picked || !s.q.options.includes(value) ? s : { ...s, q: { ...s.q, picked: value }, all: s.all + 1, good: s.good + (value === rightOf(s.q) ? 1 : 0) };
      case "zero": return s.all ? { ...s, good: 0, all: 0 } : s;
      default: return s;
    }
  },
  controls: (s, w) => (s.mode === "table" ? [
    { id: "hidden", type: "toggle", label: w("hideAll"), value: s.hidden },
    { id: "area", type: "toggle", label: w("area"), value: s.area },
    { id: "a", type: "step", label: w("row"), value: s.a, min: 1, max: s.size },
    { id: "b", type: "step", label: w("col"), value: s.b, min: 1, max: s.size },
  ] : [
    { id: "new", type: "button", label: w("new"), icon: PiArrowsClockwiseBold, main: true },
    { id: "answer", type: "button", label: w("answer"), icon: PiEyeBold, disabled: s.q.picked !== 0 },
    { id: "guess", type: "choice", label: w("practice"), options: s.q.options.map((id) => ({ id, label: String(id) })) },
    { id: "kind", type: "choice", label: w("kind"), value: s.kind, options: KINDS.map((id) => ({ id, label: w(id) })) },
    { id: "only", type: "choice", label: w("only"), value: s.only, options: Array.from({ length: s.size + 1 }, (_, n) => ({ id: n, label: n ? String(n) : w("all") })) },
    { id: "zero", type: "button", label: w("zero"), disabled: !s.all },
  ]).concat([
    { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["table", "practice"].map((id) => ({ id, label: w(id) })) },
    { id: "size", type: "choice", label: w("size"), value: s.size, options: [10, 12].map((n) => ({ id: n, label: w("upTo", { n }) })) },
  ]),
};

function Table({ tool }) {
  const { state: s, act, w, watching } = tool;
  const [box, width] = useBox(608);
  const many = s.size + 1;
  const cw = width / many;
  const ch = s.size === 10 ? 35 : 31;
  const size = Math.min(19, cw * 0.46);
  const seen = (a, b) => !s.hidden || s.open.includes((a - 1) * 12 + b - 1);
  const onPoint = (kind, point) => {
    const [b, a] = [Math.floor(point.x / cw), Math.floor(point.y / ch)];
    if (a >= 1 && b >= 1 && a <= s.size && b <= s.size && (kind !== "up")) act("pick", { a, b, open: kind === "down" });
    return true;
  };
  return (
    <div ref={box}>
      <Canvas width={width} height={ch * many} label={w("grid", { a: s.a, b: s.b })} onPoint={watching ? undefined : onPoint}>
        <rect width={width} height={ch} fill="rgb(var(--brand-50))" /><rect width={cw} height={ch * many} fill="rgb(var(--brand-50))" />
        <text x={cw / 2} y={ch / 2 + 7} fontSize="20" textAnchor="middle">×</text>
        {Array.from({ length: s.size }, (_, n) => n + 1).map((a) => Array.from({ length: s.size }, (_, n) => n + 1).map((b) => {
          const chosen = a === s.a && b === s.b;
          const cross = (a === s.a && b <= s.b) || (b === s.b && a <= s.a);
          const inside = s.area && a <= s.a && b <= s.b;
          return (
            <g key={`${a}:${b}`}>
              <rect x={b * cw + 1} y={a * ch + 1} width={cw - 2} height={ch - 2} rx="5" fill={chosen ? "#f59e0b" : inside ? `rgb(var(--brand-${cross ? 200 : 100}))` : cross ? "rgb(var(--brand-100))" : a === b ? "#eef2f7" : "#f8fafc"} />
              <text x={(b + 0.5) * cw} y={a * ch + ch / 2 + size * 0.36} fontSize={size} textAnchor="middle" style={chosen ? { fontWeight: 800 } : undefined}>{seen(a, b) ? a * b : chosen ? "?" : ""}</text>
            </g>
          );
        }))}
        {Array.from({ length: s.size }, (_, n) => n + 1).map((n) => (
          <g key={n}>
            {[[(n + 0.5) * cw, ch / 2, n === s.b], [cw / 2, (n + 0.5) * ch, n === s.a]].map(([x, y, on], way) => (
              <g key={way}>{on && <rect x={x - cw / 2 + 2} y={y - ch / 2 + 2} width={cw - 4} height={ch - 4} rx="6" fill="rgb(var(--brand-600))" />}<text x={x} y={y + size * 0.36} fontSize={size} textAnchor="middle" style={{ fontWeight: 800, fill: on ? "#fff" : "rgb(var(--brand-800))" }}>{n}</text></g>
            ))}
          </g>
        ))}
        {!watching && <Handle x={(s.b + 0.5) * cw} y={(s.a + 0.5) * ch} label={w("cell", { a: s.a, b: s.b })} onKey={(dx, dy) => act("pick", { a: s.a + dy, b: s.b + dx, open: false })} onPress={() => act("pick", { a: s.a, b: s.b, open: true })}><rect x={-cw / 2 + 1} y={-ch / 2 + 1} width={cw - 2} height={ch - 2} rx="5" fill="transparent" stroke="#b45309" strokeWidth="2.5" /></Handle>}
      </Canvas>
    </div>
  );
}

function Dots({ a, b, label }) {
  const step = 22;
  return (
    <Canvas width={b * step + 12} height={a * step + 12} label={label} style={{ maxWidth: Math.min(440, b * 30 + 16), marginInline: "auto" }}>
      {Array.from({ length: a * b }, (_, n) => <circle key={n} cx={6 + ((n % b) + 0.5) * step} cy={6 + (Math.floor(n / b) + 0.5) * step} r="7.5" fill={Math.floor(n / b) % 2 ? "rgb(var(--brand-400))" : "rgb(var(--brand-600))"} />)}
    </Canvas>
  );
}

export default function Multiplication() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const practice = s.mode === "practice";
  const deck = useDeck(tool, practice ? ["new", "answer", "mode"] : ["hidden", "area", "mode", "size"], practice ? ["guess"] : ["a", "b"]);
  const seen = !s.hidden || s.open.includes((s.a - 1) * 12 + s.b - 1);
  const value = s.a * s.b;
  const { q } = s;
  const right = rightOf(q);
  const shown = q.picked ? right : "?";
  const score = s.all ? w("score", { n: s.good, m: s.all }) : "";
  const Eye = s.hidden ? PiEyeSlashBold : null;
  return (
    <Stage tool={tool} {...deck}>
      {!practice && (
        <>
          <div className="lab-sum" dir="ltr">
            <span>{s.a} × {s.b} =</span><b className="lab-number">{seen ? value : "?"}</b>
            {seen && <small className="lab-soft">{value} ÷ {s.a} = {s.b}{s.a !== s.b && <> · {value} ÷ {s.b} = {s.a}</>}</small>}
          </div>
          <Table tool={tool} />
          <p className="tool-hint">{Eye && <Eye aria-hidden="true" style={{ display: "inline", marginInlineEnd: 4 }} />}{w(s.hidden ? "hintHidden" : "hint")}</p>
        </>
      )}
      {practice && (
        <div className="lab-quiz">
          <p className="lab-ask" dir="ltr">
            {q.kind === "mul" && <>{q.a} × {q.b} = <b>{shown}</b></>}
            {q.kind === "div" && <>{q.a * q.b} ÷ {q.a} = <b>{shown}</b></>}
            {q.kind === "gap" && <>{q.a} × <b>{shown}</b> = {q.a * q.b}</>}
          </p>
          <div className="lab-options">
            {q.options.map((n) => <button key={n} type="button" className="kit-tap" disabled={watching || q.picked !== 0} data-good={(q.picked !== 0 && n === right) || undefined} data-bad={(q.picked === n && n !== right) || undefined} onClick={() => act("guess", n)}>{n}</button>)}
          </div>
          <p className={`kit-note ${q.picked === right ? "kit-good" : q.picked > 0 ? "kit-bad" : ""}`} role="status">{q.picked === right ? w("right") : q.picked ? w("wrong", { v: right }) : score}</p>
          {q.picked !== 0 && <><Dots a={q.a} b={q.b} label={w("dots", { a: q.a, b: q.b })} /><p className="kit-note">{w("groups", { a: q.a, b: q.b })}{s.all > 0 && ` · ${score}`}</p></>}
        </div>
      )}
    </Stage>
  );
}
