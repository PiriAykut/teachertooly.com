/* eslint-disable react/prop-types */
import { useEffect, useId, useRef, useState } from "react";

// The Moon as the eye sees it from the northern half of the Earth: its real near side, lit from
// where the Sun stands. phase: degrees from new moon; kind, off, height: an eclipse.
const SIZE = 200;
const rad = Math.PI / 180;

function paint(canvas, map, { phase, kind, off, height }) {
  const pen = canvas.getContext("2d"), image = pen.createImageData(SIZE, SIZE), { width, height: rows, data } = map;
  const sun = [Math.sin(phase * rad), -Math.cos(phase * rad)], r = SIZE / 2 - 3, lunar = kind?.startsWith("lunar");
  // The Earth's shadow is 2.6 times as wide as the Moon.
  const [sx, sy] = [(-off / 7) * 3.5, (height / 0.95) * -3.3];
  for (let j = 0; j < SIZE; j += 1) for (let i = 0; i < SIZE; i += 1) {
    const x = (i + 0.5 - SIZE / 2) / r, y = (SIZE / 2 - j - 0.5) / r, d = x * x + y * y, k = (j * SIZE + i) * 4;
    if (d > 1.03) continue;
    const z = Math.sqrt(Math.max(0, 1 - d)), lon = Math.atan2(x, z), lat = Math.asin(Math.max(-1, Math.min(1, y)));
    const at = (Math.min(rows - 1, Math.floor((0.5 - lat / Math.PI) * rows)) * width + Math.floor((lon / 2 / Math.PI + 0.5) * width)) * 4;
    // A full moon is bright up to its edge; near the line between light and dark it is dim.
    const light = Math.min(1, Math.max(0, x * sun[0] + z * sun[1]) ** 0.55 * 1.12);
    let [red, green, blue] = [0, 1, 2].map((n) => data[at + n] * (light * 1.08 + 0.055 + (n === 2 ? 0.02 : 0)));
    if (lunar) { const deep = Math.min(1, Math.max(0, (2.68 - Math.hypot(x - sx, y - sy)) / 0.16)); red *= 1 - deep * 0.4; green *= 1 - deep * 0.79; blue *= 1 - deep * 0.89; }
    image.data[k] = red; image.data[k + 1] = green; image.data[k + 2] = blue;
    image.data[k + 3] = 255 * Math.min(1, Math.max(0, (1.015 - d) * r / 2));
  }
  pen.putImageData(image, 0, 0);
}

export default function MoonDisc({ phase, kind = null, off = 0, height = 0 }) {
  const canvas = useRef(null), id = useId();
  const [map, setMap] = useState(null);
  const solar = kind?.startsWith("solar");
  useEffect(() => {
    let gone = false;
    import("./spaceMaps").then(({ surface }) => { if (!gone) setMap(surface("moon")); }, () => {});
    return () => { gone = true; };
  }, []);
  useEffect(() => { if (map && canvas.current && !solar) paint(canvas.current, map, { phase, kind, off, height }); }, [map, phase, kind, off, height, solar]);
  if (!solar) return <canvas ref={canvas} width={SIZE} height={SIZE} />;
  // From the best place on the Earth: only a partial eclipse has the Moon pass to one side.
  const [x, y] = [(off / 7) * 62, kind === "solarPart" ? -Math.sign(height) * 30 * (0.35 + (Math.abs(height) - 0.95) * 1.6) : 0], full = Math.hypot(x, y) < 2;
  return (
    <svg viewBox="-50 -50 100 100">
      <radialGradient id={id}><stop offset=".5" stopColor="#f8fafc" stopOpacity=".95" /><stop offset=".68" stopColor="#dbeafe" stopOpacity=".4" /><stop offset="1" stopColor="#dbeafe" stopOpacity="0" /></radialGradient>
      {full && <><circle r="49" fill={`url(#${id})`} />{Array.from({ length: 14 }, (_, n) => <path key={n} d={`M-2.5 -28L0 ${-38 - (n % 3) * 5}L2.5 -28Z`} transform={`rotate(${n * 25.7 + 8})`} fill="#eef4ff" opacity=".4" />)}</>}
      <circle r="28" fill={full ? "#05070f" : "#fde047"} /><circle cx={x} cy={y} r="28.6" fill={full ? "#05070f" : "#0b1226"} />
    </svg>
  );
}
