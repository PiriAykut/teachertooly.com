/* eslint-disable react/prop-types */
import { Canvas } from "../kit/ui";
import { needs, onWay } from "./photoelectric.logic";
import { Arrow, T } from "./scienceParts";

// The tube as a still drawing, for screens without 3D.
export default function PhotoelectricFlat({ data, names, label }) {
  const list = data.K > 0 ? Array.from({ length: Math.round(data.bright / 6) }, (_, n) => ({ at: onWay(needs(data.K, ((n * 0.618) % 1) * 0.98), data.volts, 0.25 + (n % 5) * 0.16), y: 150 + ((n * 37) % 90) - 45 })).filter(({ at }) => !at.back && at.far < 1) : [];
  return (
    <Canvas width={480} height={330} label={label}>
      <rect x="50" y="70" width="380" height="160" rx="80" fill="#eaf4f9" stroke="#9fb6c8" strokeWidth="3" />
      <path d="M50 150H20V290H150M430 150H460V290H330M220 290H260" fill="none" stroke="#475569" strokeWidth="4" />
      {data.bright > 0 && <path d="M250 8L285 30L150 185L122 125Z" fill={data.colour} opacity={0.15 + data.bright / 250} />}
      <path d="M244 2l48 32l14 -20l-48 -32Z" fill="#37424f" />
      <rect x="116" y="96" width="12" height="108" rx="4" fill={data.face} stroke="#475569" /><rect x="352" y="102" width="9" height="96" rx="4" fill="#b8c1ca" stroke="#475569" />
      <path d="M50 150H116M361 150H430" stroke="#64748b" strokeWidth="5" />
      {list.map(({ at, y }, n) => <circle key={n} cx={134 + at.far * 212} cy={y} r="5" fill="#1d6ff2" />)}
      {list.length > 0 && <Arrow x1={190} y1={216} x2={260} y2={216} color="#1d6ff2" />}
      {[[150, data.voltText, data.voltName], [260, data.ampText, data.ampName]].map(([x, text, name]) => <g key={x}><rect x={x} y="262" width="88" height="56" rx="10" fill="#33404f" /><T x={x + 44} y="288" color="#dcf5e3">{text}</T><T x={x + 44} y="308" size="s" color="#e2e8f0">{name}</T></g>)}
      {names.slice(0, 2).map((one, n) => <T key={one.id} x={n ? 356 : 122} y="88" size="s" halo>{one.text}</T>)}
    </Canvas>
  );
}
