/* eslint-disable react/prop-types */
import { useEffect, useId, useRef, useState } from "react";

// The Moon as the eye sees it from the northern half of the Earth: its real near side, lit from
// where the Sun stands. phase: degrees from new moon; kind, off, height: an eclipse.
const SIZE = 200;
const rad = Math.PI / 180;

// Where each point of the disc lies on the ball and in the map: worked out once, [k, x, y, z, place, cover].
let points = null;
function pointsOf({ width, height: rows }) {
  if (points) return points;
  const r = SIZE / 2 - 3, list = [];
  for (let j = 0; j < SIZE; j += 1) for (let i = 0; i < SIZE; i += 1) {
    const x = (i + 0.5 - SIZE / 2) / r, y = (SIZE / 2 - j - 0.5) / r, d = x * x + y * y;
    if (d > 1.03) continue;
    const z = Math.sqrt(Math.max(0, 1 - d)), lon = Math.atan2(x, z), lat = Math.asin(Math.max(-1, Math.min(1, y)));
    list.push((j * SIZE + i) * 4, x, y, z, (Math.min(rows - 1, Math.floor((0.5 - lat / Math.PI) * rows)) * width + Math.floor((lon / 2 / Math.PI + 0.5) * width)) * 4, 255 * Math.min(1, Math.max(0, (1.015 - d) * r / 2)));
  }
  points = new Float32Array(list);
  return points;
}

function paint(canvas, map, { phase, kind, off, height }) {
  const pen = canvas.getContext("2d"), image = pen.createImageData(SIZE, SIZE), out = image.data, { data } = map, all = pointsOf(map);
  const sun = [Math.sin(phase * rad), -Math.cos(phase * rad)], lunar = kind?.startsWith("lunar");
  // The Earth's shadow is 2.6 times as wide as the Moon.
  const [sx, sy] = [(-off / 7) * 3.5, (height / 0.95) * -3.3];
  for (let n = 0; n < all.length; n += 6) {
    const k = all[n], x = all[n + 1], y = all[n + 2], z = all[n + 3], at = all[n + 4];
    // A full moon is bright up to its edge; near the line between light and dark it is dim.
    const light = Math.min(1, Math.max(0, x * sun[0] + z * sun[1]) ** 0.55 * 1.12);
    const lit = light * 1.08 + 0.055;
    let red = data[at] * lit, green = data[at + 1] * lit, blue = data[at + 2] * (lit + 0.02);
    if (lunar) { const deep = Math.min(1, Math.max(0, (2.68 - Math.hypot(x - sx, y - sy)) / 0.16)); red *= 1 - deep * 0.4; green *= 1 - deep * 0.79; blue *= 1 - deep * 0.89; }
    out[k] = red; out[k + 1] = green; out[k + 2] = blue; out[k + 3] = all[n + 5];
  }
  pen.putImageData(image, 0, 0);
}

export default function MoonDisc({ phase, kind = null, off = 0, height = 0 }) {
  const canvas = useRef(null), id = useId();
  const [map, setMap] = useState(null);
  const solar = kind?.startsWith("solar");
  useEffect(() => {
    let gone = false;
    Promise.all([import("./mapMaker"), import("./spaceMaps")]).then(([{ prepare }, { surface }]) => prepare(["moon"]).then(() => { if (!gone) setMap(surface("moon")); })).catch(() => {});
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
