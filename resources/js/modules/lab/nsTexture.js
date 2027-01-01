import { useEffect, useState } from "react";

// Grounds made of noise: small pictures worked out once on the device, nothing is downloaded.
const made = new Map();
function noise(seed) {
  const grid = Array.from({ length: 4096 }, (_, n) => { const x = Math.sin((n + seed * 97.3) * 127.1) * 43758.5453; return x - Math.floor(x); });
  const at = (x, y) => grid[(((y % 64) + 64) % 64) * 64 + (((x % 64) + 64) % 64)];
  const soft = (u) => u * u * (3 - 2 * u);
  return (x, y) => {
    const [cx, cy] = [Math.floor(x), Math.floor(y)], [u, v] = [soft(x - cx), soft(y - cy)];
    return (at(cx, cy) * (1 - u) + at(cx + 1, cy) * u) * (1 - v) + (at(cx, cy + 1) * (1 - u) + at(cx + 1, cy + 1) * u) * v;
  };
}
// paint(x, y, n) gives [r, g, b]; n(x, y) is soft noise 0…1. Returns a picture address.
export function painted(name, width, height, paint) {
  if (!made.has(name)) {
    const sheet = document.createElement("canvas");
    sheet.width = width; sheet.height = height;
    const pen = sheet.getContext("2d"), data = pen.createImageData(width, height), n = noise(name.length + name.charCodeAt(0));
    for (let y = 0, k = 0; y < height; y += 1) for (let x = 0; x < width; x += 1, k += 4) { const c = paint(x, y, n); data.data[k] = c[0]; data.data[k + 1] = c[1]; data.data[k + 2] = c[2]; data.data[k + 3] = 255; }
    pen.putImageData(data, 0, 0);
    made.set(name, sheet.toDataURL("image/jpeg", 0.88));
  }
  return made.get(name);
}
export function usePainted(name, width, height, paint) {
  const [url, setUrl] = useState(() => made.get(name) ?? null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setUrl(painted(name, width, height, paint)); }, [name]);
  return url;
}
const mix = (a, b, u) => a.map((v, k) => v + (b[k] - v) * u);
export const wood = (x, y, n) => {
  const rings = n(x * 0.006, y * 0.05) * 7 + n(x * 0.02, y * 0.4) * 0.5;
  const line = Math.abs((rings % 1) - 0.5) * 2;
  return mix([232, 205, 166], [214, 180, 134], line * 0.6 + n(x * 0.05, y * 1.3) * 0.35).map((v) => v + n(x * 0.9, y * 0.9) * 8);
};
// The grounds moths sit on, from pale to black.
const bark = (light, dark, moss = null) => (x, y, n) => {
  const crack = Math.abs(n(x * 0.045 + n(x * 0.02, y * 0.012) * 3, y * 0.009) - 0.5) * 2;
  const rough = n(x * 0.16, y * 0.05) * 0.5 + n(x * 0.5, y * 0.22) * 0.3 + n(x, y * 0.9) * 0.2;
  let c = mix(dark, light, Math.min(1, crack * 2.6) * 0.45 + rough * 0.55);
  if (moss) { const patch = n(x * 0.022 + 9, y * 0.022); if (patch > 0.5) c = mix(c, moss, Math.min(0.85, (patch - 0.5) * 5) * (0.55 + n(x * 0.33, y * 0.33) * 0.45)); }
  return c;
};
const grain = (light, dark, size) => (x, y, n) => {
  const soft = n(x * 0.02, y * 0.03) * 0.35 + n(x * 0.11, y * 0.11) * 0.2, fine = n(x * size, y * size) * 0.3 + n(x * size * 2.3 + 5, y * size * 2.3) * 0.25;
  return mix(dark, light, Math.min(1, soft + fine));
};
export const moths = {
  lichen: bark([244, 241, 231], [206, 200, 186], [238, 240, 226]), sand: grain([236, 212, 168], [192, 158, 108], 0.9), soil: grain([146, 104, 70], [92, 60, 38], 0.35), soot: bark([66, 60, 56], [24, 21, 20]),
};
