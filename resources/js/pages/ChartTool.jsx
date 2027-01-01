import PropTypes from "prop-types";
import { useEffect, useMemo, useState } from "react";
import { PiMinusBold, PiPencilSimpleBold, PiPlayFill, PiPlusBold, PiTrashBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { Look } from "../modules/kit/look";
import MathField from "../modules/kit/MathField";
import { IconButton, useKitWords } from "../modules/kit/ui";
import { useViewer } from "../modules/kit/useTool";
import { useShare } from "../pair";
import { loadSaved, save } from "../utils/words";
import { compile } from "../utils/mathExpr";
import { boardWords } from "./boardWords";

// A chart from "label: value" lines (bars, line or pie), or the graphs of functions of x.

const storageKey = "ftt-chart";
const kinds = ["bar", "line", "pie", "func"];
// In this order, never cycled: neighbours stay apart also for colour-blind eyes.
const colors = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];
const ranges = [2, 5, 10, 20, 50, 100];
const W = 600;
const H = 360;

const number = (value) => new Intl.NumberFormat(document.documentElement.lang || undefined, { maximumFractionDigits: 2 }).format(value);

// "Elma: 5", "Elma 5", "Elma; 5" or just "5".
export const rows = (text) => text.split("\n").map((line, i) => {
  const found = line.match(/^(.*?)[\s:;=\t]*(-?\d+(?:[.,]\d+)?)\s*$/);
  if (!found) return null;
  return { label: found[1].trim() || String(i + 1), value: Number(found[2].replace(",", ".")) };
}).filter((row) => row && Math.abs(row.value) <= 1e12).slice(0, 40);

// The same list with another value in row `n` (as counted by rows()).
export const withValue = (text, n, value) => {
  let seen = -1;
  const mark = /\d\.\d/.test(text) ? "." : ",";
  return text.split("\n").map((line) => {
    if (!rows(line).length) return line;
    seen += 1;
    if (seen !== n) return line;
    return line.replace(/-?\d+(?:[.,]\d+)?(\s*)$/, (_, end) => `${String(value).replace(".", mark)}${end}`);
  }).join("\n");
};

// Round numbers that cover from..to in about `count` steps.
function ticks(from, to, count = 5) {
  const span = to - from || 1;
  const raw = span / count;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const step = unit * [1, 2, 2.5, 5, 10].find((m) => unit * m >= raw);
  const out = [];
  for (let v = Math.floor(from / step) * step; v <= to + step * 0.999; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

function Columns({ data, line, onValue }) {
  const [over, setOver] = useState(null);
  // While a bar is dragged the scale stays as it was, or the bar would run away from the hand.
  const [held, setHeld] = useState(null);
  const marks = held?.marks ?? ticks(Math.min(0, ...data.map((d) => d.value)), Math.max(0, ...data.map((d) => d.value)));
  const [low, high] = [marks[0], marks.at(-1)];
  const left = 56;
  const bottom = H - 40;
  const y = (value) => bottom - ((value - low) / (high - low || 1)) * (bottom - 20);
  // Whole numbers stay whole.
  const step = Math.max(high - low >= 5 && data.every((d) => Number.isInteger(d.value)) ? 1 : 0, 10 ** Math.floor(Math.log10((high - low || 1) / 50)));
  const pull = (event) => {
    const svg = event.currentTarget.ownerSVGElement;
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse()).y;
    return Number((Math.round(Math.min(high, Math.max(low, low + ((bottom - at) / (bottom - 20)) * (high - low))) / step) * step).toFixed(6));
  };
  const drag = onValue ? (i) => ({
    style: { cursor: "ns-resize", touchAction: "none" },
    onPointerDown: (event) => { if (!event.isPrimary || event.button) return; setOver(i); setHeld({ i, marks, y: event.clientY, far: false }); event.currentTarget.setPointerCapture(event.pointerId); },
    onPointerMove: (event) => {
      if (held?.i !== i || (!held.far && Math.abs(event.clientY - held.y) < 5)) return;
      if (!held.far) setHeld({ ...held, far: true });
      onValue(i, pull(event));
    },
    onPointerUp: () => setHeld(null), onPointerCancel: () => setHeld(null),
  }) : (i) => ({ onPointerDown: () => setOver(i) });
  const slot = (W - left - 8) / data.length;
  const x = (i) => left + slot * (i + 0.5);
  const thick = Math.min(64, slot * 0.68);
  const every = Math.ceil(data.length / 10);
  // A bar's far end is rounded, the end on the baseline is square.
  const bar = (i, value) => {
    const top = y(value);
    const base = y(0);
    const height = Math.abs(base - top);
    const r = Math.min(4, height, thick / 2);
    const from = x(i) - thick / 2;
    const up = value >= 0 ? 1 : -1;
    return `M${from},${base}V${top + r * up}Q${from},${top} ${from + r},${top}H${from + thick - r}Q${from + thick},${top} ${from + thick},${top + r * up}V${base}Z`;
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label={data.map((d) => `${d.label}: ${number(d.value)}`).join(", ")}>
      {marks.map((mark) => (
        <g key={mark}>
          <line x1={left} x2={W - 8} y1={y(mark)} y2={y(mark)} className={mark === 0 ? "chart-axis" : "chart-grid"} />
          <text x={left - 8} y={y(mark) + 4} textAnchor="end">{number(mark)}</text>
        </g>
      ))}
      {line ? (
        <>
          <polyline fill="none" stroke={colors[0]} strokeWidth="3" strokeLinejoin="round" points={data.map((d, i) => `${x(i)},${y(d.value)}`).join(" ")} />
          {data.map((d, i) => <circle key={i} cx={x(i)} cy={y(d.value)} r={over === i ? 8 : 5} fill={colors[0]} stroke="#fff" strokeWidth="2" />)}
        </>
      ) : data.map((d, i) => <path key={i} d={bar(i, d.value)} fill={colors[0]} opacity={over === null || over === i ? 1 : 0.55} />)}
      {data.map((d, i) => (
        <g key={i}>
          {(data.length <= 12 || over === i) && <text x={x(i)} y={y(d.value) + (d.value >= 0 ? -9 : 18)} textAnchor="middle" className="chart-value">{number(d.value)}</text>}
          {(i % every === 0 || over === i) && <text x={x(i)} y={H - 18} textAnchor="middle">{d.label.length > 12 ? `${d.label.slice(0, 11)}…` : d.label}</text>}
          <rect x={x(i) - slot / 2} y="0" width={slot} height={bottom} fill="transparent" onPointerEnter={() => setOver(i)} onPointerLeave={() => setOver(null)} {...drag(i)}>
            <title>{`${d.label}: ${number(d.value)}`}</title>
          </rect>
        </g>
      ))}
    </svg>
  );
}
Columns.propTypes = { data: PropTypes.array.isRequired, line: PropTypes.bool, onValue: PropTypes.func };

function Pie({ data, other }) {
  const positive = data.filter((d) => d.value > 0);
  // Eight colours: past that the smallest are told together.
  let slices = positive;
  if (positive.length > colors.length) {
    const kept = new Set([...positive].sort((a, b) => b.value - a.value).slice(0, colors.length - 1));
    slices = [...positive.filter((d) => kept.has(d)), { label: other, value: positive.filter((d) => !kept.has(d)).reduce((sum, d) => sum + d.value, 0) }];
  }
  const total = slices.reduce((sum, d) => sum + d.value, 0);
  const point = (part, r = 150) => [160 + r * Math.sin(part * 2 * Math.PI), 160 - r * Math.cos(part * 2 * Math.PI)];
  let done = 0;
  return (
    <div className="chart-pie">
      <svg viewBox="0 0 320 320" className="chart-svg" role="img" aria-label={slices.map((d) => `${d.label}: ${number(d.value)}`).join(", ")}>
        {slices.map((slice, i) => {
          const from = done;
          done += slice.value / total;
          const title = <title>{`${slice.label}: ${number(slice.value)} (%${number((slice.value / total) * 100)})`}</title>;
          if (slices.length === 1) return <circle key={i} cx="160" cy="160" r="150" fill={colors[0]}>{title}</circle>;
          return <path key={i} d={`M160,160L${point(from)}A150,150 0 ${done - from > 0.5 ? 1 : 0} 1 ${point(done)}Z`} fill={colors[i]} stroke="#fff" strokeWidth="2">{title}</path>;
        })}
      </svg>
      <ul className="chart-legend">
        {slices.map((slice, i) => (
          <li key={i}><i style={{ background: colors[i] }} />{slice.label}<b>{number(slice.value)} · %{number((slice.value / total) * 100)}</b></li>
        ))}
      </ul>
    </div>
  );
}
Pie.propTypes = { data: PropTypes.array.isRequired, other: PropTypes.string.isRequired };

function Graph({ functions, range }) {
  const [over, setOver] = useState(null);
  const size = 480;
  const samples = 481;
  const curves = functions.map((item) => Array.from({ length: samples }, (_, i) => item.f(-range + (2 * range * i) / (samples - 1))));
  const sx = (x) => ((x + range) / (2 * range)) * size;
  const sy = (y) => size - sx(y);
  // Broken where the function has no value or leaps across the picture (1/x, tan x).
  const path = (values) => {
    let out = "";
    let down = false;
    values.forEach((y, i) => {
      const before = values[i - 1];
      if (!Number.isFinite(y) || Math.abs(y) > range * 20 || (down && Math.abs(y - before) > range * 2 && Math.sign(y) !== Math.sign(before))) {
        down = false;
        if (!Number.isFinite(y) || Math.abs(y) > range * 20) return;
      }
      out += `${down ? "L" : "M"}${sx(-range + (2 * range * i) / (samples - 1)).toFixed(1)},${sy(y).toFixed(1)}`;
      down = true;
    });
    return out;
  };
  const marks = ticks(-range, range, 8).filter((v) => Math.abs(v) <= range);
  const move = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    setOver(((event.clientX - box.left) / box.width) * 2 * range - range);
  };
  return (
    <>
      <svg viewBox={`0 0 ${size} ${size}`} className="chart-svg chart-graph" role="img" aria-label={functions.map((item) => item.text).join(", ")}
        onPointerMove={move} onPointerDown={move} onPointerLeave={() => setOver(null)}>
        {marks.map((mark) => (
          <g key={mark}>
            <line x1={sx(mark)} x2={sx(mark)} y1="0" y2={size} className={mark === 0 ? "chart-axis" : "chart-grid"} />
            <line x1="0" x2={size} y1={sy(mark)} y2={sy(mark)} className={mark === 0 ? "chart-axis" : "chart-grid"} />
            {mark !== 0 && Math.abs(mark) < range && <text x={sx(mark)} y={sy(0) + 15} textAnchor="middle">{number(mark)}</text>}
            {mark !== 0 && Math.abs(mark) < range && <text x={sx(0) - 6} y={sy(mark) + 4} textAnchor="end">{number(mark)}</text>}
          </g>
        ))}
        {curves.map((values, i) => <path key={i} d={path(values)} fill="none" stroke={colors[i]} strokeWidth="3" strokeLinejoin="round" />)}
        {over !== null && functions.map((item, i) => {
          const y = item.f(over);
          return Number.isFinite(y) && Math.abs(y) <= range ? <circle key={i} cx={sx(over)} cy={sy(y)} r="5" fill={colors[i]} stroke="#fff" strokeWidth="2" /> : null;
        })}
      </svg>
      <ul className="chart-legend" dir="ltr">
        {functions.map((item, i) => {
          const y = over === null ? null : item.f(over);
          return <li key={i}><i style={{ background: colors[i] }} />{item.text}{over !== null && <b>x = {number(over)}, y = {Number.isFinite(y) ? number(y) : "—"}</b>}</li>;
        })}
      </ul>
    </>
  );
}
Graph.propTypes = { functions: PropTypes.array.isRequired, range: PropTypes.number.isRequired };

export default function ChartTool() {
  const { lang } = useI18n();
  const words = boardWords(lang);
  const [saved] = useState(() => loadSaved(storageKey));
  const [kind, setKind] = useState(kinds.includes(saved.kind) ? saved.kind : "bar");
  const [title, setTitle] = useState(saved.title ?? "");
  const [data, setData] = useState(saved.data ?? "");
  const [funcs, setFuncs] = useState(saved.funcs ?? "");
  const look = useKitWords();
  const [range, setRange] = useState(saved.range ?? 10);
  const [editing, setEditing] = useState(saved.editing ?? true);
  const values = { kind, title, data, funcs, range, editing };
  useShare("tool:chart", values, { kind: setKind, title: setTitle, data: setData, funcs: setFuncs, range: setRange, editing: setEditing });
  useEffect(() => save(storageKey, { kind, title, data, funcs, range, editing }), [kind, title, data, funcs, range, editing]);

  const viewer = useViewer();
  const table = useMemo(() => rows(data), [data]);
  const lines = funcs.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 4);
  const functions = lines.map((text) => ({ text, f: compile(text) })).filter((item) => item.f);
  const fields = funcs.split("\n").slice(0, 4);
  const func = kind === "func";
  const ready = func ? functions.length > 0 : kind === "pie" ? table.some((row) => row.value > 0) : table.length > 0;
  const zoom = (by) => setRange(ranges[Math.max(0, Math.min(ranges.length - 1, ranges.indexOf(range) + by))] ?? 10);

  const choices = (
    <div className="segmented chart-kinds" role="radiogroup">
      {kinds.map((item) => (
        <button key={item} type="button" role="radio" aria-checked={kind === item} onClick={() => setKind(item)}>{words(item)}</button>
      ))}
    </div>
  );

  if (editing || !ready) {
    return (
      <form className="tool-stack" onSubmit={(event) => { event.preventDefault(); if (ready) setEditing(false); }}>
        {choices}
        <label className="tool-stack">
          <span className="field-label">{words("title")}</span>
          <input className="tool-input w-full" value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} />
        </label>
        {func ? fields.map((text, i) => (
          <MathField key={i} value={text} mark={colors[i]} lead={`${"fghk"[i]}(x) =`} label={`${"fghk"[i]}(x)`} ready={fields.length === 1 || !text.trim()}
            onChange={(next) => setFuncs(fields.map((old, n) => (n === i ? next : old)).join("\n"))}>
            {fields.length > 1 && <IconButton Icon={PiTrashBold} label={look("removeFunc")} onClick={() => setFuncs(fields.filter((_, n) => n !== i).join("\n"))} />}
          </MathField>
        )) : (
          <label className="tool-stack">
            <span className="field-label">{words("data")}</span>
            <textarea className="tool-input word-list-input" dir="auto" spellCheck={false} value={data}
              placeholder={words("dataPlaceholder")} onChange={(event) => setData(event.target.value)} />
          </label>
        )}
        {func && fields.length < 4 && <button type="button" className="secondary-button" onClick={() => setFuncs([...fields, ""].join("\n"))}><PiPlusBold aria-hidden="true" />{look("addFunc")}</button>}
        {!func && data.trim() && !ready && <p className="tool-hint" role="status">{words("needData")}</p>}
        <button className="primary-button" disabled={!ready}>
          <PiPlayFill aria-hidden="true" />
          {words("show")}
        </button>
      </form>
    );
  }

  return (
    <div className="tool-stack">
      {choices}
      {title && <h3 className="chart-title">{title}</h3>}
      <Look words={look} share="look:chart">{func ? <Graph functions={functions} range={range} /> : kind === "pie" ? <Pie data={table} other={words("other")} /> : <Columns data={table} onValue={viewer ? undefined : (n, value) => setData((text) => withValue(text, n, value))} line={kind === "line"} />}</Look>
      <div className="tool-actions">
        {func && (
          <>
            <button type="button" className="secondary-button px-3" aria-label={words("bigger")} disabled={range === ranges[0]} onClick={() => zoom(-1)}><PiPlusBold aria-hidden="true" /></button>
            <button type="button" className="secondary-button px-3" aria-label={words("smaller")} disabled={range === ranges.at(-1)} onClick={() => zoom(1)}><PiMinusBold aria-hidden="true" /></button>
          </>
        )}
        <button type="button" className="secondary-button" onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
          {words("edit")}
        </button>
      </div>
    </div>
  );
}
