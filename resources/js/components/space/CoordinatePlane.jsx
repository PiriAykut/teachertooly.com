import { useEffect, useRef, useState } from "react";

const UNIT = 40;

// A coordinate plane behind the drawing layer: a square grid, x and y axes through
// the middle of the board with arrowheads, and numbered ticks. Redrawn on resize so
// the axes always stay centered and the grid lines stay crisp.
export default function CoordinatePlane() {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const element = ref.current;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ w: Math.round(width), h: Math.round(height) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const { w, h } = size;
  // Snap the origin to the grid so axes sit exactly on grid lines.
  const cx = Math.round(w / 2 / UNIT) * UNIT;
  const cy = Math.round(h / 2 / UNIT) * UNIT;
  const xs = [];
  for (let x = cx % UNIT; x <= w; x += UNIT) xs.push(x);
  const ys = [];
  for (let y = cy % UNIT; y <= h; y += UNIT) ys.push(y);

  return (
    <svg ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      {w > 0 && (
        <>
          <g stroke="#cbd5e1" strokeWidth="1">
            {xs.map((x) => <line key={`x${x}`} x1={x + 0.5} y1="0" x2={x + 0.5} y2={h} />)}
            {ys.map((y) => <line key={`y${y}`} x1="0" y1={y + 0.5} x2={w} y2={y + 0.5} />)}
          </g>
          <g stroke="#334155" strokeWidth="2.5" fill="#334155">
            <line x1="6" y1={cy} x2={w - 6} y2={cy} />
            <line x1={cx} y1="6" x2={cx} y2={h - 6} />
            <path d={`M ${w - 4} ${cy} l -14 -7 v 14 z`} stroke="none" />
            <path d={`M 4 ${cy} l 14 -7 v 14 z`} stroke="none" />
            <path d={`M ${cx} 4 l -7 14 h 14 z`} stroke="none" />
            <path d={`M ${cx} ${h - 4} l -7 -14 h 14 z`} stroke="none" />
          </g>
          <g fill="#475569" fontSize="13" fontWeight="600" fontFamily="Lexend, sans-serif">
            {xs.filter((x) => x !== cx && x > 24 && x < w - 24).map((x) => (
              <g key={`tx${x}`}>
                <line x1={x} y1={cy - 5} x2={x} y2={cy + 5} stroke="#334155" strokeWidth="2" />
                <text x={x} y={cy + 20} textAnchor="middle">{(x - cx) / UNIT}</text>
              </g>
            ))}
            {ys.filter((y) => y !== cy && y > 24 && y < h - 24).map((y) => (
              <g key={`ty${y}`}>
                <line x1={cx - 5} y1={y} x2={cx + 5} y2={y} stroke="#334155" strokeWidth="2" />
                <text x={cx - 9} y={y + 4.5} textAnchor="end">{(cy - y) / UNIT}</text>
              </g>
            ))}
            <text x={cx - 9} y={cy + 20} textAnchor="end">0</text>
            <text x={w - 14} y={cy - 12} textAnchor="end" fontSize="17" fontStyle="italic">x</text>
            <text x={cx + 14} y="22" fontSize="17" fontStyle="italic">y</text>
          </g>
        </>
      )}
    </svg>
  );
}
