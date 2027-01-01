/* eslint-disable react/prop-types */
import { nucleus } from "./atom.logic";
import { Pic, useIds } from "./chemParts";
import { T } from "./scienceParts";

// The shell model as a drawing, where there is no 3D.
const [CX, CY] = [200, 172];
export default function AtomFlat({ s, w, t, shells, label }) {
  const id = useIds();
  const core = nucleus(s.p, s.n);
  const grow = shells.length < 3 ? 1.3 : 1;
  return (
    <Pic width={400} height={344} label={label}>
      <defs>
        <radialGradient id={id("b")}><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#e3ecfa" /></radialGradient>
        {[["p", "#fecaca", "#dc2626"], ["n", "#e2e8f0", "#64748b"], ["e", "#bfdbfe", "#1d4ed8"]].map(([key, light, dark]) => <radialGradient key={key} id={id(key)} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor={light} /><stop offset=".55" stopColor={dark} /><stop offset="1" stopColor={dark} /></radialGradient>)}
      </defs>
      <rect width="400" height="344" rx="14" fill={`url(#${id("b")})`} />
      {shells.map((count, n) => {
        const r = (76 + n * 28) * grow;
        return (
          <g key={n}>
            <circle cx={CX} cy={CY} r={r} fill="none" stroke="#93a8c4" strokeWidth="1.8" strokeDasharray="5 5" />
            {Array.from({ length: count }, (_, k) => { const turn = (k / count) * Math.PI * 2 - Math.PI / 2 + (t * (n % 2 ? -1 : 1) * 1.1) / (1 + n * 0.45); return <g key={k} transform={`translate(${(CX + Math.cos(turn) * r).toFixed(1)} ${(CY + Math.sin(turn) * r).toFixed(1)})`}><circle r="9" fill={`url(#${id("e")})`} /><path d="M-4 0h8" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></g>; })}
          </g>
        );
      })}
      {core.map(({ proton, x, y }, n) => <g key={n} transform={`translate(${(CX + x * grow).toFixed(1)} ${(CY + y * grow).toFixed(1)}) scale(${grow})`}><circle r="9.500" fill={`url(#${id(proton ? "p" : "n")})`} stroke="#fff" strokeWidth=".7" />{proton && <path d="M-4 0h8M0 -4v8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />}</g>)}
      {[["p", s.p], ["n", s.n], ["e", s.e]].map(([key, count], n) => <g key={key} transform={`translate(18 ${20 + n * 22})`}><circle r="8" fill={`url(#${id(key)})`} /><T x="15" y="5" anchor="start" size="s" halo>{`${count} ${w(key)}`}</T></g>)}
    </Pic>
  );
}
