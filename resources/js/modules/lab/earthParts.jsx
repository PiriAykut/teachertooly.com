/* eslint-disable react/prop-types */
import "./earth.css";
import { useMemo } from "react";
import useEarth, { inDegrees } from "./visual/useEarth";
import { turnedBy } from "./visual/earth";

// Pictures the Earth and sky tools share.

export const Stars = ({ width, height, count = 80 }) => <g fill="#fff">{Array.from({ length: count }, (_, n) => <circle key={n} cx={(n * 197.3) % width} cy={(n * 91.7 + n * n * 3.1) % height} r={n % 9 ? 0.9 : 1.7} opacity={0.3 + (n % 4) * 0.15} />)}</g>;

export const Glow = ({ r, id = "ea-sun" }) => (
  <>
    <radialGradient id={`${id}-glow`}><stop offset="0.35" stopColor="#fde68a" stopOpacity=".75" /><stop offset="1" stopColor="#f59e0b" stopOpacity="0" /></radialGradient>
    <radialGradient id={id}><stop offset="0" stopColor="#fffbeb" /><stop offset=".6" stopColor="#fde047" /><stop offset="1" stopColor="#f59e0b" /></radialGradient>
    <circle r={r * 1.9} fill={`url(#${id}-glow)`} /><circle r={r} fill={`url(#${id})`} />
  </>
);

// The continents on a globe seen from far away, with `lon` in the middle.
export function Land({ lon = 0, lat = 0, r, fill = "#5fb878" }) {
  const { earth } = useEarth();
  const coasts = useMemo(() => earth && Object.values(inDegrees(earth)).flat().filter((ring) => ring.length > 6), [earth]);
  const turn = Math.round(lon * 2) / 2;
  const d = useMemo(() => {
    if (!coasts) return "";
    const see = turnedBy(turn, lat);
    let out = "";
    for (const ring of coasts) {
      let front = false;
      const points = ring.map(([a, b]) => {
        const [x, y, z] = see(a, b);
        if (z > 0) { front = true; return `${(x * r).toFixed(1)},${(y * r).toFixed(1)}`; }
        // Behind the edge: moved on to the edge itself.
        const far = Math.hypot(x, y) || 1;
        return `${((x / far) * r).toFixed(1)},${((y / far) * r).toFixed(1)}`;
      });
      if (front) out += `M${points.join("L")}Z`;
    }
    return out;
  }, [coasts, turn, lat, r]);
  return d ? <path d={d} fill={fill} stroke={fill} strokeWidth=".8" strokeLinejoin="round" /> : null;
}
export function Globe({ r, lon, lat, id = "ea-globe", children }) {
  return (
    <g>
      <radialGradient id={id} cx=".36" cy=".34" r=".75"><stop offset="0" stopColor="#7cc4f5" /><stop offset=".6" stopColor="#2f86d3" /><stop offset="1" stopColor="#174d8c" /></radialGradient>
      <circle r={r + 5} fill="#7dd3fc" opacity=".18" /><circle r={r} fill={`url(#${id})`} />
      <Land lon={lon} lat={lat} r={r} />
      {children}
    </g>
  );
}

// The Moon as it is lit: `phase` in degrees from new moon, its right side first (northern half of the Earth).
const seas = [[-0.32, -0.38, 0.27], [0.12, -0.42, 0.2], [0.36, -0.14, 0.18], [-0.5, 0.02, 0.24], [0.52, -0.42, 0.1], [-0.18, 0.3, 0.2], [0.3, 0.18, 0.14]];
const craters = [[-0.1, 0.72, 0.09], [0.42, 0.55, 0.06], [-0.42, 0.58, 0.05], [0.68, 0.18, 0.05], [0.05, 0.02, 0.05], [-0.15, -0.72, 0.05], [0.2, 0.62, 0.05]];
export function MoonFace({ r, phase = 180, plain = false, glow = false }) {
  const c = Math.cos((phase * Math.PI) / 180);
  const waxing = phase % 360 < 180;
  // The half towards the Sun, and the ellipse that is added to it or taken from it.
  const lit = `M0 ${-r}A${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r}A${(Math.abs(c) * r).toFixed(2)} ${r} 0 0 ${(c > 0) === waxing ? 0 : 1} 0 ${-r}Z`;
  const body = (shade) => (
    <>
      <circle r={r} fill={shade ? "#2a3350" : "#ece8dc"} />
      {!plain && <g fill={shade ? "#232b45" : "#b9b5a8"} opacity={shade ? 1 : 0.75}>{seas.map(([x, y, k]) => <ellipse key={x} cx={x * r} cy={y * r} rx={k * r} ry={k * r * 0.82} />)}</g>}
      {!plain && !shade && craters.map(([x, y, k]) => <circle key={x} cx={x * r} cy={y * r} r={k * r} fill="#f8f5ec" stroke="#a8a497" strokeWidth={r * 0.015} />)}
    </>
  );
  const id = `ea-moon-${Math.round(r)}-${Math.round(phase * 10)}`;
  return (
    <g>
      {glow && <circle r={r * 1.18} fill="#e2e8f0" opacity={0.03 + 0.07 * (1 - c)} />}
      {body(true)}
      <clipPath id={id}><path d={lit} /></clipPath>
      <g clipPath={`url(#${id})`}>{body(false)}</g>
    </g>
  );
}
