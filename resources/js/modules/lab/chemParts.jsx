/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./chemistry.css";
import { useId } from "react";
import { Canvas } from "../kit/ui";
import { chem, mixed, pseudo } from "./chem.logic";
import { clamp } from "./science.logic";
import { T } from "./scienceParts";

// Glassware, liquids, bubbles, flames and small graphs the chemistry tools are drawn with.
// What moves is a function of the time `t` in seconds, so a paused picture is a still one.

export const useIds = () => { const id = useId().replace(/[^a-z0-9]/gi, ""); return (name) => `ch${id}${name}`; };
export const Pics = ({ children, side }) => <div className="lab-ch-pics" style={side ? { "--side": side } : undefined}>{children}</div>;
export const Pic = ({ className = "", ...rest }) => <Canvas className={`lab-ch-pic ${className}`} {...rest} />;
export const Say = ({ head, tone, children }) => <p className="lab-sc-say" role="status" data-tone={tone}><b>{head}</b><span>{children}</span></p>;
// An equation in large type; `lang` turns the states into the letters used in that language.
export const Equation = ({ children, lang }) => <p className="lab-ch-eq" dir="ltr">{chem(children, lang)}</p>;

// The wall and the bench everything stands on. `top`: where the bench begins.
export function Bench({ width, height, top = height - 46 }) {
  const id = useIds();
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id={id("w")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f8fbff" /><stop offset="1" stopColor="#dfe9f5" /></linearGradient>
        <linearGradient id={id("t")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e7d3b8" /><stop offset="1" stopColor="#c9a87c" /></linearGradient>
      </defs>
      <rect width={width} height={height} rx="14" fill={`url(#${id("w")})`} />
      <path d={`M0 ${top}H${width}V${height - 14}a14 14 0 0 1 -14 14H14a14 14 0 0 1 -14 -14Z`} fill={`url(#${id("t")})`} />
      <rect y={top} width={width} height="4" fill="#f5e8d3" />
    </g>
  );
}
export const Shade = ({ x, y, rx, ry = 7 }) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#0f172a" opacity=".13" />;

// Glass: a dark thin line, a white shine on the left.
const GLASS = { fill: "none", stroke: "#7b93ad", strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" };
// x, y: the middle of the floor. `level`: how high the liquid stands. Children are in the liquid.
export function Beaker({ x, y, w = 150, h = 170, level = 0, fill = "#bfe3f7", opacity = 0.85, marks = true, children }) {
  const [l, r, ry, top, line] = [x - w / 2, x + w / 2, w * 0.075, y - h, y - level];
  return (
    <g>
      <Shade x={x} y={y + 2} rx={w * 0.56} />
      <ellipse cx={x} cy={top} rx={w / 2 + 4} ry={ry} fill="#fff" opacity=".35" />
      {level > 0 && <path d={`M${l} ${line}V${y - 12}q0 12 14 12H${r - 14}q14 0 14 -12V${line}Z`} fill={fill} opacity={opacity} />}
      {level > 0 && <ellipse cx={x} cy={line} rx={w / 2} ry={Math.min(ry, level)} fill={mixed(fill, "#ffffff", 0.45)} opacity={opacity} />}
      {children}
      <path d={`M${l - 8} ${top}q8 2 8 10V${y - 12}q0 12 14 12H${r - 14}q14 0 14 -12V${top + 10}q0 -8 8 -10`} {...GLASS} />
      <ellipse cx={x} cy={top} rx={w / 2 + 7} ry={ry} {...GLASS} strokeWidth="2.5" />
      <path d={`M${l + 11} ${top + 24}V${y - 24}`} stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".65" />
      {marks && [0.25, 0.5, 0.75].map((part) => <path key={part} d={`M${r - 4} ${y - h * part}h-${part === 0.5 ? 22 : 14}`} stroke="#7b93ad" strokeWidth="2" opacity=".8" />)}
    </g>
  );
}
// A conical flask. The liquid follows its slope.
export function Flask({ x, y, w = 160, h = 180, neck = 46, level = 0, fill = "#bfe3f7", opacity = 0.85, children }) {
  const slope = h * 0.68;
  const half = (up) => (up >= slope ? neck / 2 : w / 2 - ((w - neck) / 2) * (up / slope));
  const at = half(level);
  return (
    <g>
      <Shade x={x} y={y + 2} rx={w * 0.55} />
      {level > 0 && <path d={`M${x - at} ${y - level}L${x - w / 2 + 3} ${y - 10}q-2 10 10 10H${x + w / 2 - 13}q12 0 10 -10L${x + at} ${y - level}Z`} fill={fill} opacity={opacity} />}
      {level > 0 && <ellipse cx={x} cy={y - level} rx={at} ry={at * 0.13} fill={mixed(fill, "#ffffff", 0.45)} opacity={opacity} />}
      {children}
      <path d={`M${x - neck / 2 - 5} ${y - h}h5V${y - slope}L${x - w / 2 + 3} ${y - 10}q-2 10 10 10H${x + w / 2 - 13}q12 0 10 -10L${x + neck / 2} ${y - slope}V${y - h}h5`} {...GLASS} />
      <ellipse cx={x} cy={y - h} rx={neck / 2 + 5} ry="5" {...GLASS} strokeWidth="2.5" />
      <path d={`M${x - neck / 2 + 6} ${y - slope - 6}L${x - w / 2 + 24} ${y - 26}`} stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".6" />
    </g>
  );
}
// A test tube (or a measuring cylinder with `flat`), standing up; x, y: the lowest point.
export function Tube({ x, y, w = 40, h = 150, level = 0, fill = "#bfe3f7", opacity = 0.85, flat = false, children }) {
  const [l, r, round] = [x - w / 2, x + w / 2, flat ? 4 : w / 2];
  const line = y - level;
  const body = (top) => `M${l} ${top}V${y - round}${flat ? `v${round}H${r}v${-round}` : `a${round} ${round} 0 0 0 ${w} 0`}V${top}`;
  return (
    <g>
      {level > 0 && level >= round && <path d={`${body(line)}Z`} fill={fill} opacity={opacity} />}
      {level > 0 && level < round && <path d={`M${x - Math.sqrt(round * round - (round - level) ** 2)} ${line}A${round} ${round} 0 0 0 ${x + Math.sqrt(round * round - (round - level) ** 2)} ${line}Z`} fill={fill} opacity={opacity} />}
      {level >= round && <ellipse cx={x} cy={line} rx={w / 2} ry={w * 0.09} fill={mixed(fill, "#ffffff", 0.45)} opacity={opacity} />}
      {children}
      <path d={body(y - h)} {...GLASS} />
      <ellipse cx={x} cy={y - h} rx={w / 2 + 4} ry={Math.max(3, w * 0.1)} {...GLASS} strokeWidth="2.5" />
      <path d={`M${l + w * 0.2} ${y - h + 16}V${y - round - 6}`} stroke="#fff" strokeWidth={Math.max(3, w * 0.1)} strokeLinecap="round" opacity=".65" />
      {flat && <path d={`M${l - 16} ${y + 6}q0 -6 8 -6H${r + 8}q8 0 8 6Z`} fill="#c5d5e6" stroke="#7b93ad" strokeWidth="2" />}
    </g>
  );
}

// Bubbles rising from `low` to `high` between x ± half; `count` of them on the way.
export function Bubbles({ x, half, low, high, count = 14, t, r = 5, speed = 0.55, color = "#fff", seed = 0 }) {
  return Array.from({ length: Math.round(count) }, (_, n) => {
    const own = pseudo(n + seed);
    const way = (t * speed * (0.7 + own * 0.7) + pseudo(n + seed, 2)) % 1;
    const size = r * (0.45 + 0.75 * pseudo(n + seed, 3)) * (0.5 + way * 0.6);
    return <circle key={n} cx={(x + (pseudo(n + seed, 4) * 2 - 1) * half + Math.sin(t * 3 + n) * 2.5).toFixed(1)} cy={(low + (high - low) * way).toFixed(1)} r={size.toFixed(1)} fill={color} fillOpacity=".4" stroke={color} strokeWidth="1.4" opacity={way > 0.94 ? (1 - way) / 0.06 : 1} />;
  });
}
// Froth standing on a surface: `high` tall, `half` to each side.
export function Foam({ x, half, y, high, t = 0, color = "#ffffff", edge = "#cbd5e1", over = 0 }) {
  if (high < 2) return null;
  const rows = Math.max(1, Math.round(high / 9));
  return Array.from({ length: rows }, (_, row) => Array.from({ length: Math.max(3, Math.round(half / 6)) }, (__, n, all = Math.max(3, Math.round(half / 6))) => {
    const key = row * 31 + n;
    const r = 5.5 + pseudo(key) * 5;
    return <circle key={key} cx={(x + (((n + 0.5 + (row % 2 ? 0.25 : -0.25)) / all) * 2 - 1) * (half + over) + (pseudo(key, 2) - 0.5) * 11).toFixed(1)} cy={(y - (row + 0.4) * (high / rows) + (pseudo(key, 3) - 0.5) * 8 + Math.sin(t * 2 + key) * 1.1).toFixed(1)} r={r.toFixed(1)} fill={color} stroke={edge} strokeWidth=".9" />;
  }));
}
// A flame; x, y: the middle of its foot.
export function Flame({ x, y, size = 60, t = 0, colors = ["#3b82f6", "#93c5fd", "#eff6ff"], opacity = 0.9 }) {
  const shape = (s, lean) => `M${x} ${y}C${x - s * 0.34} ${y} ${x - s * 0.3} ${y - s * 0.42} ${x + lean * 0.6} ${y - s}C${x + s * 0.3} ${y - s * 0.42} ${x + s * 0.34} ${y} ${x} ${y}Z`;
  const wave = (n) => Math.sin(t * (9 + n * 2.3) + n) * size * 0.04;
  return <g opacity={opacity}>{colors.map((color, n) => <path key={n} d={shape(size * (1 - n * 0.27) * (1 + Math.sin(t * 11 + n * 2) * 0.03), wave(n))} fill={color} />)}</g>;
}
export function Burner({ x, y, size = 46, t = 0, on = true, colors }) {
  return (
    <g>
      {on && <Flame x={x} y={y - 40} size={size} t={t} colors={colors} />}
      <rect x={x - 8} y={y - 42} width="16" height="36" rx="2" fill="#94a3b8" /><rect x={x - 5} y={y - 42} width="4" height="36" fill="#e2e8f0" opacity=".8" />
      <rect x={x - 11} y={y - 20} width="22" height="9" rx="2" fill="#64748b" /><path d={`M${x - 26} ${y}q2 -9 14 -9h24q12 0 14 9Z`} fill="#475569" />
    </g>
  );
}
// A thermometer standing at x, its bulb at y; the column follows `value` between low and high.
export function Thermo({ x, y, h = 120, value, low = 0, high = 100, color = "#dc2626" }) {
  const up = clamp((value - low) / (high - low), 0, 1) * (h - 22);
  return (
    <g>
      <rect x={x - 7} y={y - h} width="14" height={h} rx="7" fill="#fff" stroke="#94a3b8" strokeWidth="2" />
      {[0, 0.2, 0.4, 0.6, 0.8, 1].map((part) => <path key={part} d={`M${x + 1} ${y - 14 - part * (h - 22)}h5`} stroke="#64748b" strokeWidth="1.3" />)}
      <rect x={x - 2.5} y={y - 12 - up} width="5" height={up + 12} rx="2.5" fill={color} /><circle cx={x} cy={y} r="10" fill={color} stroke="#94a3b8" strokeWidth="2" /><circle cx={x - 3} cy={y - 3} r="2.6" fill="#fff" opacity=".7" />
    </g>
  );
}
// Drops falling from y to `to`, one after the other.
export const Drops = ({ x, y, to, t, rate = 2, color = "#60a5fa", r = 4.5 }) => [0, 0.5].map((shift) => { const way = (t * rate + shift) % 1; return <path key={shift} d={`M${x} ${(y + (to - y) * way * way - r * 1.9).toFixed(1)}q${r} ${r * 1.5} ${r} ${r * 2}a${r} ${r} 0 0 1 ${-2 * r} 0q0 -${r * 0.5} ${r} -${r * 2}Z`} fill={color} />; });
// A dropper, its tip at x, y.
export const Dropper = ({ x, y, fill = "#93c5fd" }) => (
  <g><path d={`M${x - 3} ${y}L${x - 7} ${y - 22}V${y - 62}H${x + 7}V${y - 22}L${x + 3} ${y}Z`} fill="#fff" fillOpacity=".7" stroke="#7b93ad" strokeWidth="2.2" /><path d={`M${x - 2} ${y - 3}L${x - 5} ${y - 22}V${y - 42}H${x + 5}V${y - 22}L${x + 2} ${y - 3}Z`} fill={fill} /><path d={`M${x - 10} ${y - 62}h20v-7q0 -25 -10 -25t-10 25Z`} fill="#dc2626" /><path d={`M${x - 5} ${y - 70}q0 -12 4 -15`} stroke="#fff" strokeWidth="2.5" fill="none" opacity=".6" strokeLinecap="round" /></g>
);

// A graph: axes, a light grid, numbers; children(X, Y) draw in it.
export function Graph({ x, y, w, h, x0 = 0, x1, y0 = 0, y1, stepX, stepY, nameX, nameY, number, children }) {
  const X = (value) => x + ((value - x0) / (x1 - x0)) * w;
  const Y = (value) => y + h - ((value - y0) / (y1 - y0)) * h;
  const list = (from, to, step) => Array.from({ length: Math.floor((to - from) / step + 1e-6) + 1 }, (_, n) => from + n * step);
  return (
    <g>
      {list(x0, x1, stepX).map((value) => <g key={value}><path d={`M${X(value)} ${y}v${h}`} stroke="#e6ecf3" /><T x={X(value)} y={y + h + 17} size="s" soft>{number(value)}</T></g>)}
      {list(y0, y1, stepY).map((value) => <g key={value}><path d={`M${x} ${Y(value)}h${w}`} stroke="#e6ecf3" /><T x={x - 7} y={Y(value) + 4} anchor="end" size="s" soft>{number(value)}</T></g>)}
      <path d={`M${x} ${y - 6}V${y + h}H${x + w + 6}`} fill="none" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />
      <T x={x - 4} y={y - 13} anchor="start" size="s">{nameY}</T><T x={x + w + 4} y={y + h + 36} anchor="end" size="s">{nameX}</T>
      {children(X, Y)}
    </g>
  );
}
export const line = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
