import { useEffect, useState } from "react";
import { invert, rings } from "./earth";

// The countries' shapes, fetched once and when first needed: as paths for the flat map, and as
// rings in the map's units and in degrees.
let ready = null;
let coming = null;
const load = () => {
  coming ??= import("../../../pages/admin/worldMap.data").then(({ COUNTRIES, VIEW }) => {
    const shapes = Object.fromEntries(Object.entries(COUNTRIES).map(([id, path]) => [id, rings(path)]));
    const labels = Object.fromEntries(Object.entries(shapes).map(([id, list]) => {
      // The name goes in the middle of the largest part.
      const size = (ring) => Math.abs(ring.reduce((sum, [x, y], n) => { const [a, b] = ring[(n + 1) % ring.length]; return sum + x * b - a * y; }, 0)) / 2;
      const main = list.reduce((best, ring) => (size(ring) > size(best) ? ring : best));
      let [area, cx, cy] = [0, 0, 0];
      main.forEach(([x, y], n) => { const [a, b] = main[(n + 1) % main.length]; const k = x * b - a * y; area += k; cx += (x + a) * k; cy += (y + b) * k; });
      const xs = main.map((p) => p[0]);
      return [id, { x: cx / (3 * area), y: cy / (3 * area), wide: Math.max(...xs) - Math.min(...xs), size: size(main) }];
    }));
    ready = { view: VIEW, paths: COUNTRIES, shapes, labels, degrees: null };
    return ready;
  });
  coming.catch(() => { coming = null; });
  return coming;
};
export const inDegrees = (earth) => {
  earth.degrees ??= Object.fromEntries(Object.entries(earth.shapes).map(([id, list]) => [id, list.map((ring) => ring.map(([x, y]) => invert(x, y)))]));
  return earth.degrees;
};

export default function useEarth() {
  const [state, setState] = useState(ready ? { earth: ready } : {});
  useEffect(() => {
    let gone = false;
    if (!ready) load().then((earth) => { if (!gone) setState({ earth }); }, () => { if (!gone) setState({ failed: true }); });
    return () => { gone = true; };
  }, []);
  return state;
}
