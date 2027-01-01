/* eslint-disable react/prop-types */
import { serverNow } from "../../pair";
import { bonds, looks } from "./bonding.logic";
import { raisedText } from "./chem.logic";
import { Pic, useIds } from "./chemParts";
import { Arrow, T } from "./scienceParts";

// The steps as a drawing, where there is no 3D. Its last step stands for both last ones.
const ion = (e, charge) => `${e}${raisedText(`${Math.abs(charge) > 1 ? Math.abs(charge) : ""}${charge > 0 ? "+" : "-"}`)}`;
function Lattice({ m, x, charge, w }) {
  return (
    <g>
      {Array.from({ length: 12 }, (_, n) => { const [col, row] = [n % 4, Math.floor(n / 4)]; const metal = (col + row) % 2 === 0; const r = metal ? 17 : 21.5; return <g key={n} transform={`translate(${col * 39} ${row * 39})`}><circle r={r} fill={looks[metal ? m : x][0]} stroke={looks[metal ? m : x][1]} strokeWidth="2.5" /><T y="5" size="s">{ion(metal ? m : x, metal ? charge : -charge)}</T></g>; })}
      <T x="58" y="-34" size="s">{w("crystal")}</T>
    </g>
  );
}

export default function BondingFlat({ kind, step, w, way, given, ionic, charge, atoms, electrons, label }) {
  const id = useIds();
  const one = bonds[kind], last = step >= 3;
  const spread = ionic && one.sides.length === 1 && last ? way : 0;
  const scale = ionic && one.sides.length === 1 ? 1.12 : ionic ? 1 : one.around.length === 4 ? 0.96 : 1.18;
  const beat = last ? Math.sin(serverNow() / 320) : 0;
  return (
    <Pic width={500} height={330} label={label}>
      <defs><radialGradient id={id("b")}><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#e6eefb" /></radialGradient>
        {atoms.map(({ e }, n) => <radialGradient key={n} id={id(`a${n}`)}><stop offset="0" stopColor={looks[e][0]} /><stop offset="1" stopColor={looks[e][0]} stopOpacity=".28" /></radialGradient>)}</defs>
      <rect width="500" height="330" rx="14" fill={`url(#${id("b")})`} />
      <g transform={`translate(${250 - spread * 98} ${one.around?.length === 3 ? 150 : 166}) scale(${scale - spread * 0.28})`}>
        {atoms.map(({ e, at, r, empty = 0, charge: q }, n) => (
          <g key={n} transform={`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)})`}>
            <circle r={r} fill={`url(#${id(`a${n}`)})`} opacity={1 - empty * 0.75} />
            <circle r={r} fill="none" stroke={looks[e][1]} strokeWidth="2.5" strokeDasharray={empty > 0.5 ? "4 7" : undefined} opacity={1 - empty * 0.65} />
            <circle r={e === "H" ? 15 : 21} fill={looks[e][0]} stroke={looks[e][1]} strokeWidth="2" /><T y={e === "H" ? 6 : 7} size={e === "H" ? "m" : "l"}>{e}</T>
            {q && given > 0.9 && ((half) => <><path d={`M${-half - 3} ${-half}h-7v${2 * half}h7M${half + 3} ${-half}h7v${2 * half}h-7`} fill="none" stroke="#475569" strokeWidth="3" /><g transform={`translate(${half + 7} ${-half - 15})`}><circle r="16" fill={q > 0 ? "#dc2626" : "#1d4ed8"} /><T y="5.500" color="#fff">{`${Math.abs(q) > 1 ? Math.abs(q) : ""}${q > 0 ? "+" : "−"}`}</T></g></>)(empty ? 28 : r + 7)}
          </g>
        ))}
        {!ionic && given > 0 && one.around.map(([e, deg, many], n) => { const r = one.mid === "H" ? 36 : 50; const far = r - 12; const [x, y] = [Math.cos((deg * Math.PI) / 180) * far + atoms[0].at[0], Math.sin((deg * Math.PI) / 180) * far + atoms[0].at[1]]; return <ellipse key={`${e}${n}`} cx={x} cy={y} rx={17 + beat} ry={13 + many * 7.5} transform={`rotate(${deg} ${x} ${y})`} fill="#fde047" opacity={given * 0.55} />; })}
        {electrons.map(({ at, of, moved, second }, n) => <circle key={n} cx={at[0].toFixed(1)} cy={at[1].toFixed(1)} r={moved ? 6.6 : 5.6} fill={second && !ionic && of === atoms[0].e ? "#fff" : looks[of][1]} stroke={second && !ionic && of === atoms[0].e ? looks[of][1] : "#fff"} strokeWidth={second && !ionic && of === atoms[0].e ? 2.6 : 1.4} />)}
        {ionic && last && one.sides.length === 1 && <><Arrow x1={-36} y1={74 - beat} x2={-8} y2={74 - beat} color="#dc2626" width={5} /><Arrow x1={36} y1={74 - beat} x2={8} y2={74 - beat} color="#1d4ed8" width={5} /></>}
      </g>
      {spread > 0 && <g transform="translate(346 138)" opacity={spread}><Lattice m={one.metal} x={one.non} charge={charge} w={w} /></g>}
    </Pic>
  );
}
