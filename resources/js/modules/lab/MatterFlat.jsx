/* eslint-disable react/prop-types */
import { useEffect, useReducer, useRef } from "react";
import { Canvas, stillness, useFrame } from "../kit/ui";
import { BOX, makeParticles, moveParticles, substances } from "./matter.logic";
import { Arrow } from "./scienceParts";

// The particle model in the plane, for devices that show no 3D.
export default function MatterFlat({ s, w, read }) {
  const [, draw] = useReducer((n) => n + 1, 0);
  const particles = useRef(null);
  particles.current ??= makeParticles();
  const now = read();
  const { heat } = now;
  const still = stillness();
  const step = (seconds) => moveParticles(particles.current, now, seconds);
  useFrame(!still, (seconds) => { step(Math.min(seconds, 0.033)); draw(); });
  // With reduced motion: no dance, only the picture of where the particles end up.
  const settle = useRef(step);
  settle.current = step;
  const rough = Math.round(heat / 2);
  useEffect(() => {
    if (!still) return;
    for (let n = 0; n < 120; n += 1) settle.current(0.033);
    draw();
  }, [still, rough, s.kind]);
  useEffect(() => {
    if (!still || !s.way) return undefined;
    const timer = setInterval(draw, 1000);
    return () => clearInterval(timer);
  }, [still, s.way]);
  const { color } = substances[s.kind];
  return (
    <Canvas width={364} height={376} label={w("scene", { name: w(s.kind) })}>
      <rect x="18" y="20" width={BOX.width + 8} height={BOX.height + 8} rx="14" fill="#f8fafc" stroke="#475569" strokeWidth="5" />
      <rect x="60" y="333" width="244" height="12" rx="6" fill={s.way > 0 ? "#ef4444" : s.way < 0 ? "#38bdf8" : "#cbd5e1"} />
      {s.way > 0 && [100, 140, 180, 220, 260].map((x) => <path key={x} d={`M${x} 372q-12 -12 0 -24q12 12 0 24z`} fill="#f97316" />)}
      {s.way < 0 && [100, 140, 180, 220, 260].map((x) => <Arrow key={x} x1={x} y1={350} x2={x} y2={370} color="#0284c7" width={3} head={9} />)}
      <g transform="translate(22 24)">{particles.current.map((p, n) => <circle key={n} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={BOX.r} fill={color} stroke="#fff" strokeWidth="1.5" />)}</g>
    </Canvas>
  );
}
