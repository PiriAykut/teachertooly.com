/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useLayoutEffect, useRef, useState } from "react";
import { Canvas, Controls } from "../kit/ui";
import { TABLE } from "./matPieces";

// How wide a drawing may be: a drawing made for its own width keeps readable numbers on a narrow
// screen, and one larger than `most` simply grows.
export function useBox(most, least = 280) {
  const ref = useRef(null);
  const [width, setWidth] = useState(most);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box || typeof ResizeObserver === "undefined") return undefined;
    const measure = () => { if (box.clientWidth) setWidth(Math.round(Math.min(most, Math.max(least, box.clientWidth)))); };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, [most, least]);
  return [ref, width];
}

// What is pressed in a lesson comes first (`main`, ids of controls); everything else the tool
// offers follows. `never`: for the phone only. Spread over <Stage>.
export function useDeck(tool, main, never = []) {
  const shown = tool.controls.map(({ id }) => id).filter((id) => !main.includes(id) && !never.includes(id));
  return {
    controls: false,
    aside: (
      <>
        <Controls tool={tool} only={main} />
        <Controls tool={tool} only={shown} />
      </>
    ),
  };
}

const ways = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

// A table with loose pieces on it (./matPieces.js) and a tray of new ones below. Dragging from the
// tray or pressing there puts one on the table; dragging back to the tray takes it away.
//   sizeOf(t) → [w, h] · draw(t, piece) · nameOf(t) · behind: what is drawn on the table itself
export function Table({ pieces, tray, sizeOf, draw, nameOf, label, trayLabel, onAdd, onMove, onRemove, onTap, behind, watching = false, height = TABLE.height }) {
  const [box, width] = useBox(TABLE.width);
  const [held, setHeld] = useState(null);
  const scale = Math.max(0.56, width / TABLE.width);
  const trayScale = Math.min(1, scale * 1.15);
  // The tray: as many rows as its pieces need.
  const places = [];
  let [x, rowTop, rowHigh] = [8, 0, 0];
  let first = 0;
  const center = (until) => { const spare = (width - x) / 2; for (let n = first; n < until; n += 1) places[n].x += spare; first = until; };
  for (const t of tray) {
    const [w, h] = sizeOf(t).map((v) => Math.max(40, v * trayScale));
    if (x + w + 4 > width && x > 8) { center(places.length); x = 8; rowTop += rowHigh + 8; rowHigh = 0; }
    places.push({ t, x: x + w / 2, top: rowTop, w, h });
    x += w + 8;
    rowHigh = Math.max(rowHigh, h);
  }
  center(places.length);
  const trayHeight = watching ? 0 : rowTop + rowHigh + 16;
  const full = height + trayHeight;
  const trayY = (p) => height + 8 + p.top + Math.max(...places.filter((o) => o.top === p.top).map((o) => o.h)) / 2;

  // Nothing hangs over the edge, however narrow the table is here.
  const at = (p) => [width, height].map((side, n) => {
    const half = Math.min(side / 2, (sizeOf(p.t)[n] * scale) / 2 + 3);
    return Math.min(side - half, Math.max(half, (n ? p.y : p.x) * side));
  });
  const hit = (point) => {
    for (const p of [...pieces].reverse()) {
      const [w, h] = sizeOf(p.t).map((v) => Math.max(30, v * scale) / 2 + 3);
      const [px, py] = at(p);
      if (Math.abs(px - point.x) <= w && Math.abs(py - point.y) <= h) return { id: p.id, t: p.t, x: px, y: py };
    }
    for (const p of places) if (Math.abs(p.x - point.x) <= p.w / 2 + 3 && Math.abs(trayY(p) - point.y) <= p.h / 2 + 3) return { id: 0, t: p.t, x: p.x, y: trayY(p) };
    return null;
  };
  const onPoint = (kind, point) => {
    if (kind === "down") {
      const found = hit(point);
      if (!found) return false;
      setHeld({ ...found, dx: found.x - point.x, dy: found.y - point.y, from: point, far: false });
      return true;
    }
    if (!held) return undefined;
    const now = { ...held, x: point.x + held.dx, y: point.y + held.dy, far: held.far || Math.hypot(point.x - held.from.x, point.y - held.from.y) > 6 };
    if (kind === "move") { setHeld(now); return undefined; }
    setHeld(null);
    const place = { x: now.x / width, y: now.y / height };
    if (!now.far) { if (now.id) onTap?.(now.id); else onAdd(now.t); } else if (point.y > height - 2) { if (now.id) onRemove(now.id); } else if (now.id) onMove({ id: now.id, ...place });
    else onAdd(now.t, place);
    return undefined;
  };
  const onKey = (p) => (event) => {
    const way = ways[event.key];
    if (way) onMove({ id: p.id, x: p.x + way[0] * 0.02, y: p.y + way[1] * 0.05 });
    else if (event.key === "Delete" || event.key === "Backspace") onRemove(p.id);
    else if ((event.key === "Enter" || event.key === " ") && onTap) onTap(p.id);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  const shown = held?.far ? held : null;
  return (
    <div ref={box}>
      <Canvas width={width} height={full} label={label} onPoint={watching ? undefined : onPoint}>
        {behind?.({ width, height, scale })}
        {pieces.filter((p) => p.id !== shown?.id).map((p) => (
          <g key={p.id} className="kit-handle" transform={`translate(${at(p).join(" ")}) scale(${scale})`} {...(watching ? {} : { tabIndex: 0, role: "button", "aria-label": nameOf(p.t), onKeyDown: onKey(p) })}>{draw(p.t, p)}</g>
        ))}
        {!watching && (
          <g>
            <rect x="0" y={height} width={width} height={trayHeight} fill="#f1f5f9" />
            <line x1="0" x2={width} y1={height} y2={height} stroke="#cbd5e1" strokeWidth="1.5" />
            {trayLabel && <title>{trayLabel}</title>}
            {places.map((p) => (
              <g key={p.t} className="kit-handle" transform={`translate(${p.x} ${trayY(p)}) scale(${trayScale})`} tabIndex={0} role="button" aria-label={`${trayLabel}: ${nameOf(p.t)}`} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onAdd(p.t); } }}>{draw(p.t, null)}</g>
            ))}
          </g>
        )}
        {shown && <g transform={`translate(${shown.x} ${shown.y}) scale(${scale * 1.08})`} opacity={shown.id && shown.y > height ? 0.45 : 0.92}>{draw(shown.t, null)}</g>}
      </Canvas>
    </div>
  );
}
