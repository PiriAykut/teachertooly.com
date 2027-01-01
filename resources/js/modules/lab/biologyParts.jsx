/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./biology.css";
import { Canvas } from "../kit/ui";
import { T, useNarrow } from "./scienceParts";

// A drawing with names beside it. names: [{ id, text, at: [x, y] what is meant, to: [x, y] the
// text, side: -1 | 1, strong }]. On a narrow screen only `crop` ([x, y, width, height]) is shown,
// with numbers in the drawing and the names in a list below it.
export function Scene({ width, height, crop = null, label, names = [], children, top = null, limit = 560, ...rest }) {
  const [box, narrow] = useNarrow(limit);
  const k = crop ? crop[2] / 340 : 1;
  const seen = typeof children === "function" ? children(narrow) : children;
  return (
    <div ref={box} className="lab-bi-scene">
      <Canvas width={width} height={height} label={label} {...(narrow && crop ? { viewBox: crop.join(" ") } : {})} {...rest}>
        {seen}
        {!narrow && names.map(({ id, text, at, to, side = 1, strong }) => (
          <g key={id} style={{ pointerEvents: "none" }}>
            <path d={`M${at[0]} ${at[1]}L${to[0] - side * 6} ${to[1] - 5}`} stroke="#334155" strokeWidth={strong ? 2.4 : 1.2} fill="none" />
            <circle cx={at[0]} cy={at[1]} r={strong ? 4.5 : 3.2} fill="#0f172a" stroke="#fff" strokeWidth="1.2" />
            <T x={to[0]} y={to[1]} anchor={side < 0 ? "end" : "start"} style={{ fontSize: 15, fontWeight: strong ? 800 : 500 }}>{text}</T>
          </g>
        ))}
        {narrow && names.map(({ id, at }, n) => (
          <g key={id} transform={`translate(${at[0]} ${at[1]}) scale(${k})`} style={{ pointerEvents: "none" }}>
            <circle r="9.5" fill="#0f172a" stroke="#fff" strokeWidth="1.5" /><text y="4.5" textAnchor="middle" style={{ fontSize: 12.5, fontWeight: 700, fill: "#fff" }}>{n + 1}</text>
          </g>
        ))}
        {typeof top === "function" ? top(narrow) : top}
      </Canvas>
      {narrow && names.length > 0 && <ol className="lab-bi-names">{names.map(({ id, text, strong }, n) => <li key={id} data-strong={strong || undefined}><b>{n + 1}</b>{text}</li>)}</ol>}
    </div>
  );
}
// Text that keeps its size: for drawings that are shown about as large as they are made.
export const Word = ({ size = 14, style, ...rest }) => <T style={{ fontSize: size, ...style }} {...rest} />;
// A pipe with a wall: a vessel, a gut.
export const Tube = ({ d, wide = 26, wall = 3.5, color, edge, cap = "butt", ...rest }) => (
  <g fill="none" strokeLinecap={cap} strokeLinejoin="round" {...rest}><path d={d} stroke={edge} strokeWidth={wide + wall * 2} /><path d={d} stroke={color} strokeWidth={wide} /><path d={d} stroke="#fff" strokeWidth={wide * 0.22} opacity=".22" transform={`translate(${-wide * 0.2} ${-wide * 0.12})`} /></g>
);
// Soft light on round things: fill={`url(#${id})`}
export const Ball = ({ id, light, color, dark, cx = "38%", cy = "32%" }) => <radialGradient id={id} cx={cx} cy={cy} r="75%"><stop offset="0" stopColor={light} /><stop offset=".55" stopColor={color} /><stop offset="1" stopColor={dark} /></radialGradient>;
export const Fade = ({ id, from, to, turn = false }) => <linearGradient id={id} x1="0" y1="0" x2={turn ? 1 : 0} y2={turn ? 0 : 1}><stop offset="0" stopColor={from} /><stop offset="1" stopColor={to} /></linearGradient>;
// Head (from the side) and chest (from the front) of a person, 300 wide; the neck is at x = 160.
export const Bust = ({ bottom = 352 }) => (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs><Fade id="bi-skin" from="#fbe3cf" to="#f3cba9" /></defs>
      <path d={`M142 122C142 110 138 104 128 104C112 106 106 102 107 92C100 90 102 84 105 82C100 80 100 75 103 72C92 72 88 66 92 62C98 54 100 46 102 38C106 12 132 2 158 6C192 10 206 38 200 66C198 84 188 92 186 108C186 118 190 124 204 130C236 138 262 140 272 166C280 190 286 250 292 ${bottom}H28C34 250 40 190 48 166C58 140 92 136 122 130C136 128 142 128 142 122Z`} fill="url(#bi-skin)" stroke="#e8b893" strokeWidth="3" />
      <path d="M128 4C160 -4 208 14 202 66C200 78 196 84 192 90C186 78 192 70 186 62C178 64 172 58 174 48C160 46 150 40 146 26C134 30 118 30 105 32C108 16 116 8 128 4Z" fill="#6b4632" />
      <path d="M104 84q7 1 12 -2" fill="none" stroke="#b5655a" strokeWidth="2.8" /><path d="M116 46q7 -4 13 0" fill="none" stroke="#6b4632" strokeWidth="2.6" /><ellipse cx="121" cy="54" rx="3.4" ry="3.8" fill="#3b2a20" /><path d="M178 58q8 2 6 11t-9 6" fill="#f1c29c" stroke="#e8b893" strokeWidth="2.4" />
    </g>
);
// A measured line: lines: [{ color, points: [[x, y]…], dashed }] in the values of the axes.
export function Plot({ x, y, width, height, across, up, lines, now = null, marks = [], title, foot }) {
  const X = (value) => x + ((value - across[0]) / (across[1] - across[0])) * width;
  const Y = (value) => y + height - ((value - up[0]) / (up[1] - up[0])) * height;
  return (
    <g>
      {marks.map((value) => <g key={value}><line x1={x} x2={x + width} y1={Y(value)} y2={Y(value)} stroke="#e2e8f0" strokeWidth="1.5" /><T x={x - 6} y={Y(value) + 4} anchor="end" soft style={{ fontSize: 12 }}>{value}</T></g>)}
      <path d={`M${x} ${y}V${y + height}H${x + width}`} fill="none" stroke="#64748b" strokeWidth="2.2" />
      {lines.map((line, n) => line.points.length > 1 && <polyline key={n} points={line.points.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(" ")} fill="none" stroke={line.color} strokeWidth="4" strokeDasharray={line.dashed ? "7 6" : undefined} strokeLinejoin="round" strokeLinecap="round" />)}
      {now !== null && <line x1={X(now)} x2={X(now)} y1={y} y2={y + height} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />}
      {lines.map((line, n) => line.points.length > 0 && !line.dashed && <circle key={n} cx={X(line.points.at(-1)[0])} cy={Y(line.points.at(-1)[1])} r="6" fill={line.color} stroke="#fff" strokeWidth="2" />)}
      {title && <T x={x} y={y - 10} anchor="start" style={{ fontSize: 13 }}>{title}</T>}
      {foot && <T x={x + width} y={y + height + 20} anchor="end" soft style={{ fontSize: 12.5 }}>{foot}</T>}
    </g>
  );
}
