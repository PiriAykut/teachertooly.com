/* eslint-disable react/prop-types */
import { Canvas, Handle } from "../kit/ui";
import { mod, rad } from "./earth.logic";
import { Globe, Glow, MoonFace, Stars } from "./earthParts";
import { heightAt, MONTH, WINDOW } from "./moonphases.logic";
import { clamp } from "./science.logic";
import { Arrow, T } from "./scienceParts";

// The three seen from above, from the Earth and from the side, where there is no 3D.
const [EX, EY, FAR] = [300, 182, 98];
function Sky({ phase, kind, off, height }) {
  const r = 70;
  if (kind?.startsWith("solar")) {
    // From the best place on the Earth: only a partial eclipse has the Moon pass to one side.
    const [x, y] = [(off / WINDOW) * r * 2.1, kind === "solarPart" ? -Math.sign(height) * r * (0.35 + (Math.abs(height) - 0.95) * 1.6) : 0];
    const full = Math.hypot(x, y) < 4;
    return (
      <>
        <radialGradient id="ea-mo-corona"><stop offset=".55" stopColor="#f8fafc" stopOpacity=".95" /><stop offset=".72" stopColor="#dbeafe" stopOpacity=".35" /><stop offset="1" stopColor="#dbeafe" stopOpacity="0" /></radialGradient>
        {full && <circle r={r * 1.5} fill="url(#ea-mo-corona)" />}
        <circle r={r * 0.86} fill={full ? "#020617" : "#fde047"} /><circle cx={x} cy={y} r={r * 0.88} fill={full ? "#020617" : "#16203d"} />
      </>
    );
  }
  return (
    <>
      <MoonFace r={r} phase={phase} glow />
      {kind && <><clipPath id="ea-mo-disc"><circle r={r} /></clipPath><g clipPath="url(#ea-mo-disc)"><circle cx={(-off / WINDOW) * r * 3.5} cy={(height / 0.95) * r * 3.3} r={r * 2.6} fill="#7c2d12" opacity=".86" /></g></>}
    </>
  );
}

export default function MoonphasesFlat({ s, act, w, live, days, phase, name, kind, off, then, height }) {
  const a = (180 + phase) * rad;
  const [mx, my] = [EX + FAR * Math.cos(a), EY - FAR * Math.sin(a)];
  const drag = (what, at) => {
    if (what === "down" && Math.hypot(at.x - EX, at.y - EY) > 165) return false;
    act("age", clamp(Math.round((mod(Math.atan2(EY - at.y, at.x - EX) / rad - 180, 360) / 360) * MONTH * 2) / 2, 0, 29.5));
    return undefined;
  };
  // The side view: the same Moon, seen along the ground of the orbit.
  const [sx, sy] = [642, 322];
  const [nx, ny] = [sx + 96 * Math.cos(a), sy - height * 7.4];
  const ring = Array.from({ length: 36 }, (_, n) => `${(sx + 96 * Math.cos((180 + n * 10) * rad)).toFixed(1)},${(sy - heightAt(days, s.tilted, n * 10) * 7.4).toFixed(1)}`).join("L");
  return (
    <Canvas width={800} height={400} label={`${w("moon")}: ${w(kind ?? name)}`} style={{ background: "radial-gradient(circle at 20% 40%, #1b2a55, #0a1024 70%)" }} onPoint={live === false ? undefined : drag}>
      <Stars width={800} height={400} />
      <g transform={`translate(-34 ${EY})`}><Glow r={80} id="ea-mo-sun" /></g>
      {[-96, -48, 0, 48, 96].map((y) => <Arrow key={y} x1={74} y1={EY + y} x2={122} y2={EY + y} color="#fcd34d" width={3} opacity=".8" />)}
      <T x="98" y={EY + 134} size="s" color="#fde68a" className="lab-sc-wide">{w("sunlight")}</T>
      <linearGradient id="ea-mo-dark"><stop offset="0" stopColor="#000" stopOpacity=".7" /><stop offset="1" stopColor="#000" stopOpacity="0" /></linearGradient>
      <path d={`M${EX} ${EY - 29}L${EX + 180} ${EY - 14}v28L${EX} ${EY + 29}Z`} fill="url(#ea-mo-dark)" />
      <circle cx={EX} cy={EY} r={FAR} fill="none" stroke="#7c8db5" strokeWidth="2" strokeDasharray="5 6" />
      {Array.from({ length: 8 }, (_, n) => { const b = (180 + n * 45) * rad; return <g key={n} transform={`translate(${EX + 145 * Math.cos(b)} ${EY - 145 * Math.sin(b)})`} opacity={Math.round(phase / 45) % 8 === n ? 1 : 0.5}><MoonFace r={15.5} phase={n * 45} plain />{Math.round(phase / 45) % 8 === n && <circle r="20" fill="none" stroke="#fff" strokeWidth="2" />}</g>; })}
      {kind?.startsWith("solar") && <path d={`M${mx} ${my - 12}L${EX - 26} ${EY - 2}v4L${mx} ${my + 12}Z`} fill="#000" opacity=".75" />}
      <g transform={`translate(${EX} ${EY})`}>
        <Globe r={29} lon={phase + 90} lat={90} id="ea-mo-earth" /><path d="M0 -29A29 29 0 0 1 0 29Z" fill="#020617" opacity=".62" />
        {kind?.startsWith("solar") && <circle cx="-25" cy="0" r="5" fill="#000" />}
      </g>
      <Handle x={mx} y={my} label={w("age")} onKey={live === false ? undefined : (dx, dy) => act("age", mod(Math.round(mod(days, MONTH) * 2) / 2 + (dx || -dy) * 0.5, 30))}>
        <circle r="26" fill="transparent" />
        <circle r="14" fill={kind?.startsWith("lunar") ? "#b45309" : "#ece8dc"} stroke="#fff" strokeWidth="2" /><path d="M0 -14A14 14 0 0 1 0 14Z" fill="#020617" opacity={kind?.startsWith("lunar") ? 0.25 : 0.78} />
      </Handle>
      <T x={EX} y="384" size="s" color="#94a3b8" className="lab-sc-wide">{w("above")}</T>
      <g transform="translate(650 116)"><Sky phase={phase} kind={kind} off={off} height={then} /></g>
      <T x="650" y="26" size="s" color="#cbd5e1">{w("seen")}</T>
      <rect x="500" y="228" width="284" height="160" rx="16" fill="#0f1b3d" stroke="#2c3d6e" strokeWidth="1.5" />
      <T x="642" y="251" size="s" color="#cbd5e1">{w("side")}</T>
      <line x1="512" x2="772" y1={sy} y2={sy} stroke="#fcd34d" strokeWidth="1.5" strokeDasharray="4 6" opacity=".7" />
      <path d={`M${sx} ${sy - 20}L${sx + 122} ${sy - 9}v18L${sx} ${sy + 20}Z`} fill="#000" opacity=".6" />
      <path d={`M${nx} ${ny - 7}L${nx + 92} ${ny - 1}v2L${nx} ${ny + 7}Z`} fill="#000" opacity={name === "newMoon" ? 0.75 : 0} />
      {[-26, 26].map((y) => <Arrow key={y} x1={510} y1={sy + y} x2={534} y2={sy + y} color="#fcd34d" width={2.5} head={9} />)}
      <path d={`M${ring}Z`} fill="none" stroke="#93a5d1" strokeWidth="2" />
      <circle cx={sx} cy={sy} r="20" fill="#2f86d3" /><path d={`M${sx} ${sy - 20}a20 20 0 0 1 0 40Z`} fill="#020617" opacity=".6" />
      <circle cx={nx} cy={ny} r="8.5" fill={kind?.startsWith("lunar") ? "#b45309" : "#ece8dc"} stroke="#0f1b3d" strokeWidth="1.5" />
    </Canvas>
  );
}
