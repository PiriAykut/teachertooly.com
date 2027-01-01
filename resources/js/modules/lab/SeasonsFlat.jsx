/* eslint-disable react/prop-types */
import { Canvas, Handle } from "../kit/ui";
import { mod, rad } from "./earth.logic";
import { Globe, Glow, Stars } from "./earthParts";
import { clamp } from "./science.logic";
import { Arrow, T } from "./scienceParts";
import { YEAR, yearAngle } from "./seasons.logic";

// The Earth's way round the Sun and the Earth from near, where there is no 3D.
const marks = [80, 172, 266, 355];
const [CX, CY, RX, RY] = [212, 112, 168, 70];
const spot = (day) => { const a = (yearAngle(day) + 90) * rad; return [CX + RX * Math.cos(a), CY - RY * Math.sin(a), a / rad]; };
function Small({ day, tilt, r, dim }) {
  const [x, y, a] = spot(day);
  return (
    <g transform={`translate(${x} ${y})`} opacity={dim ? 0.45 : 1}>
      <line y1={-r - 12} y2={r + 12} transform={`rotate(${tilt})`} stroke="#fff" strokeWidth={dim ? 1.5 : 2.5} />
      <circle r={r} fill="#3b93dd" /><path d={`M${-r * 0.6} ${-r * 0.3}q${r * 0.5} ${-r * 0.7} ${r * 0.9} 0t${-r * 0.3} ${r * 0.7}t${-r * 0.6} ${-r * 0.7}`} fill="#5fb878" transform={`rotate(${tilt})`} />
      <path d={`M0 ${-r}A${r} ${r} 0 0 1 0 ${r}Z`} transform={`rotate(${-a})`} fill="#020617" opacity=".62" />
    </g>
  );
}

export default function SeasonsFlat({ s, act, w, live, day, sun, label, turkish }) {
  const [x, y] = spot(day);
  const drag = (kind, at) => {
    if (kind === "down" && (at.x > 410 || at.y > 226)) return false;
    const a = Math.atan2((CY - at.y) / RY, (at.x - CX) / RX) / rad;
    act("date", clamp(Math.round(mod(((a - 90) / 360) * YEAR + 79, YEAR)) + 1, 1, 365));
    return undefined;
  };
  const [gx, gy, r] = [612, 116, 76];
  const [half, up] = [r * Math.cos(s.latitude * rad), -r * Math.sin(s.latitude * rad)];
  const edge = Math.abs(sun) < 0.01 ? 0 : clamp(-up * Math.tan(sun * rad), -half, half);
  return (
    <Canvas width={800} height={232} label={label} style={{ background: "linear-gradient(#141f45, #0a1024)" }} onPoint={!live ? undefined : drag}>
      <Stars width={800} height={232} />
      <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="none" stroke="#5b6b95" strokeWidth="2" strokeDasharray="5 6" />
      <g transform={`translate(${CX} ${CY})`}><Glow r={25} id="ea-se-sun" /></g>
      {marks.map((d) => <Small key={d} day={d} tilt={s.tilt} r={11} dim />)}
      <Handle x={0} y={0} label={w("date")} onKey={!live ? undefined : (dx, dy) => act("date", mod(Math.round(day) - 1 + (dx || -dy) * 5, 365) + 1)}>
        <circle cx={x} cy={y} r="30" fill="transparent" /><Small day={day} tilt={s.tilt} r={18} />
      </Handle>
      {[-54, -18, 18, 54].map((at) => <Arrow key={at} x1={462} y1={gy + at} x2={502} y2={gy + at} color="#fcd34d" width={3} head={10} />)}
      <g transform={`translate(${gx} ${gy}) rotate(${-sun})`}>
        <line y1={-r - 20} y2={r + 20} stroke="#fff" strokeWidth="3" />
        <Globe r={r} lon={35 - day * 30} id="ea-se-globe" />
        <line x1={-r} x2={r} stroke="#e2e8f0" strokeWidth="1.5" strokeDasharray="5 5" opacity=".8" />
      </g>
      <path d={`M${gx} ${gy - r}A${r} ${r} 0 0 1 ${gx} ${gy + r}Z`} fill="#020617" opacity=".62" />
      <g transform={`translate(${gx} ${gy}) rotate(${-sun})`}>
        <line x1={-half} x2={half} y1={up} y2={up} stroke="#64748b" strokeWidth="6" strokeLinecap="round" />
        {edge > -half && <line x1={-half} x2={edge} y1={up} y2={up} stroke="#fde047" strokeWidth="6" strokeLinecap="round" />}
        <T x="0" y={-r - 26} color="#fff">{turkish ? "K" : "N"}</T><T x="0" y={r + 38} color="#fff">{turkish ? "G" : "S"}</T>
      </g>
    </Canvas>
  );
}
