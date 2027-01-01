/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./mechanics.css";
import { useId } from "react";
import { T } from "./scienceParts";

// What the mechanics tools are drawn with.

export const placeWords = { place: ["Yer", "Place"], earth: ["Dünya", "Earth"], moon: ["Ay", "Moon"], mars: ["Mars", "Mars"], jupiter: ["Jüpiter", "Jupiter"] };
export const red = "#dc2626";
export const blue = "#2563eb";
export const green = "#16a34a";
export const amber = "#d97706";
export const violet = "#7c3aed";

// A name for what is referred to inside one drawing ("url(#…)").
export const useName = () => `me${useId().replace(/\W/g, "")}`;
// A shading: colours from the left to the right, or with `down` from the top.
export const Fade = ({ id, colors, down = false }) => (
  <linearGradient id={id} x1="0" y1="0" x2={down ? 0 : 1} y2={down ? 1 : 0}>{colors.map((color, n) => <stop key={n} offset={n / (colors.length - 1)} stopColor={color} />)}</linearGradient>
);
export const Ball = ({ id, colors }) => <radialGradient id={id} cx=".35" cy=".3" r=".8">{colors.map((color, n) => <stop key={n} offset={n / (colors.length - 1)} stopColor={color} />)}</radialGradient>;
export const metal = ["#94a3b8", "#f1f5f9", "#cbd5e1", "#7b8aa0"];

export const Two = ({ a, b, children }) => <div className="lab-me-two" style={{ "--a": `${a}fr`, "--b": `${b}fr` }}>{children}</div>;

// A small graph inside a drawing. `down`: the upright axis grows downwards (a depth).
export function Plot({ x, y, width, height, maxX, maxY, stepX, stepY, labelX, labelY, number, curves = [], dots = [], now = null, down = false }) {
  const X = (value) => x + (Math.min(value, maxX) / maxX) * width;
  const Y = (value) => (down ? y + (value / maxY) * height : y + height - (value / maxY) * height);
  const marks = (max, step) => Array.from({ length: Math.floor(max / step + 1e-6) + 1 }, (_, n) => n * step);
  const edge = down ? y : y + height;
  return (
    <g>
      {marks(maxY, stepY).map((value) => <g key={value}><line x1={x} x2={x + width} y1={Y(value)} y2={Y(value)} stroke="#e2e8f0" />{value > 0 && <T x={x - 7} y={Y(value) + 5} anchor="end" size="s" soft>{number(value, 2)}</T>}</g>)}
      {marks(maxX, stepX).map((value) => <g key={value}><line x1={X(value)} x2={X(value)} y1={y} y2={y + height} stroke="#e2e8f0" /><T x={X(value)} y={down ? y - 8 : y + height + 18} size="s" soft>{number(value, 2)}</T></g>)}
      <path d={`M${x} ${down ? y + height : y}V${edge}H${x + width}`} fill="none" stroke="#64748b" strokeWidth="2" />
      {curves.map(({ points, color, dashed, thick = 3.5, pale }, n) => <polyline key={n} points={points.filter(([a]) => a <= maxX + 1e-6).map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(" ")} fill="none" stroke={color} strokeWidth={thick} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dashed ? "7 6" : undefined} opacity={pale ? 0.35 : 1} />)}
      {dots.map(({ x: a, y: b, color }, n) => <circle key={n} cx={X(a)} cy={Y(b)} r="5" fill="#fff" stroke={color} strokeWidth="3" />)}
      {now && <circle cx={X(now.x)} cy={Y(now.y)} r="8" fill={now.color ?? red} stroke="#fff" strokeWidth="2.5" />}
      <T x={x + width} y={down ? y + height + 20 : y + height + 36} anchor="end" size="s">{labelX}</T>
      <T x={down ? x + 8 : x - 2} y={down ? y + height - 8 : y - 10} anchor="start" size="s">{labelY}</T>
    </g>
  );
}

// A round dial from 0 to `max`.
export function Dial({ x, y, r, value, max, unit, number, parts = 5 }) {
  const turn = (part) => (-225 + 270 * Math.min(1, Math.max(0, part))) * (Math.PI / 180);
  const at = (part, far) => [x + Math.cos(turn(part)) * far, y + Math.sin(turn(part)) * far];
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#fff" stroke="#475569" strokeWidth="6" />
      <circle cx={x} cy={y} r={r - 6} fill="none" stroke="#e2e8f0" strokeWidth="3" />
      {Array.from({ length: parts * 2 + 1 }, (_, n) => { const big = n % 2 === 0; const [a, b] = at(n / (parts * 2), r - 8); const [c, d] = at(n / (parts * 2), r - (big ? 18 : 13)); const [e, f] = at(n / (parts * 2), r - 28); return <g key={n}><line x1={a} y1={b} x2={c} y2={d} stroke="#334155" strokeWidth={big ? 3 : 1.5} />{big && <T x={e} y={f + 4} size="s" soft className="lab-sc-wide">{number((max * n) / (parts * 2), 1)}</T>}</g>; })}
      <line x1={x} y1={y} x2={at(value / max, r - 18)[0]} y2={at(value / max, r - 18)[1]} stroke={red} strokeWidth="4" strokeLinecap="round" />
      <circle cx={x} cy={y} r="7" fill="#334155" />
      <T x={x} y={y + r * 0.62} size="s">{unit}</T>
    </g>
  );
}

// The round end of an axis that carries a wheel or a pulley.
export const Screw = ({ x, y, r = 6 }) => <circle cx={x} cy={y} r={r} fill="#475569" stroke="#e2e8f0" strokeWidth="2" />;
