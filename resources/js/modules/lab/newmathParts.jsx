/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newmath.css";
import { Canvas } from "../kit/ui";
import { signed } from "./mathCore";
import { T } from "./scienceParts";

// A drawing made for the width it has (useBox of ./mathParts): its units are pixels.
export const Fit = ({ className = "", ...rest }) => <Canvas className={`lab-nm-fit ${className}`} {...rest} />;

export const ticks = (from, to, step) => {
  const out = [];
  for (let n = Math.ceil(from / step - 1e-9); n * step <= to + 1e-9; n += 1) out.push(Number((n * step).toFixed(6)) || 0);
  return out;
};
// Grid, axes and their numbers. `win`: [left, right, bottom, top] in the numbers of the graph; X, Y turn
// those into places; `box`: [x, y, width, height] of the picture.
export function Axes({ win: [x0, x1, y0, y1], X, Y, stepX, stepY, box: [bx, by, bw, bh], number, nameX = "x", nameY = "y" }) {
  const ax = Math.min(by + bh - 20, Math.max(by + 6, Y(0)));
  const ay = Math.min(bx + bw - 6, Math.max(bx + 26, X(0)));
  return (
    <g>
      {ticks(x0, x1, stepX).map((v) => <line key={v} x1={X(v)} x2={X(v)} y1={by} y2={by + bh} stroke="#e8edf3" strokeWidth="1.2" />)}
      {ticks(y0, y1, stepY).map((v) => <line key={v} x1={bx} x2={bx + bw} y1={Y(v)} y2={Y(v)} stroke="#e8edf3" strokeWidth="1.2" />)}
      <path d={`M${bx} ${ax}H${bx + bw - 3}M${ay} ${by + bh}V${by + 3}`} stroke="#64748b" strokeWidth="1.8" fill="none" />
      <path d={`M${bx + bw} ${ax}l-9 -4.5v9ZM${ay} ${by}l-4.5 9h9Z`} fill="#64748b" />
      {ticks(x0, x1, stepX).filter((v) => v && X(v) > bx + 12 && X(v) < bx + bw - 24).map((v) => <T key={v} x={X(v)} y={ax + 16} size="s" soft halo>{signed(number(v))}</T>)}
      {ticks(y0, y1, stepY).filter((v) => v && Y(v) > by + 14 && Y(v) < by + bh - 6).map((v) => <T key={v} x={ay - 6} y={Y(v) + 4} size="s" soft halo anchor="end">{signed(number(v))}</T>)}
      <T x={bx + bw - 8} y={ax - 9} size="s" style={{ fontStyle: "italic" }}>{nameX}</T><T x={ay + 9} y={by + 13} size="s" anchor="start" style={{ fontStyle: "italic" }}>{nameY}</T>
    </g>
  );
}
// A letter with an arrow over it, in a drawing and in a text.
export function VecName({ x, y, children, color, size = 20 }) {
  const wide = String(children).length * size * 0.5;
  return (
    <g transform={`translate(${x} ${y})`}>
      <T halo color={color} style={{ fontSize: size, fontStyle: "italic", fontWeight: 800 }}>{children}</T>
      <path d={`M${-wide / 2 - 1} ${-size * 0.82}h${wide + 3}m-4 -3.4l4 3.4l-4 3.4`} fill="none" stroke="#fff" strokeWidth="5" opacity=".9" /><path d={`M${-wide / 2 - 1} ${-size * 0.82}h${wide + 3}m-4 -3.4l4 3.4l-4 3.4`} fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
export const Vec = ({ children }) => <span className="lab-nm-vec">{children}</span>;
