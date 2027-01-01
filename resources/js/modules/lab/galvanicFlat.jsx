/* eslint-disable react/prop-types */
import { Canvas } from "../kit/ui";
import { Beaker } from "./chemParts";
import { Arrow, T } from "./scienceParts";

// The cell as a still drawing, for screens without 3D.
export default function GalvanicFlat({ data, label }) {
  const [a, b] = data.toRight ? [120, 190] : [190, 120];
  return (
    <Canvas width={560} height={330} label={label}>
      <path d="M130 120V40H240M320 40H430V120" fill="none" stroke="#2b3440" strokeWidth="5" strokeLinejoin="round" />
      <rect x="232" y="12" width="96" height="62" rx="12" fill="#33404f" /><T x="280" y="42" size="l" color="#dcf5e3">{data.voltText}</T><T x="280" y="64" size="s" color="#e2e8f0">{data.voltName}</T>
      {data.flows && <Arrow x1={a + 30} y1={26} x2={b + 30} y2={26} color="#ca8a04" />}
      {data.sides.map((one, n) => (
        <g key={n}>
          <Beaker x={n ? 410 : 150} y={314} w={170} h={150} level={104} fill={one.water} marks={false} />
          <rect x={n ? 415 : 115} y="112" width="30" height="170" rx="4" fill={one.face} stroke="#475569" />
          <T x={n ? 430 : 130} y="106" size="s" halo>{one.name}</T>
        </g>
      ))}
      {data.bridge && <><path d="M210 260V180Q210 146 244 146H316Q350 146 350 180V260" fill="none" stroke="#9fb6c8" strokeWidth="24" /><path d="M210 259V180Q210 146 244 146H316Q350 146 350 180V259" fill="none" stroke="#f6efdc" strokeWidth="18" /></>}
    </Canvas>
  );
}
