import { useEffect, useRef, useState } from "react";

// Twice the coordinate plane's unit, so the numbers read from the back of the class.
const UNIT = 80;

// A number line behind the drawing layer: one axis across the middle of the board that
// starts at 0 near the left edge, with a numbered tick per unit and a short tick at each
// half. Redrawn on resize so it always spans the board.
export default function NumberLine() {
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
  const cy = Math.round(h / 2);
  // On a narrow board the zero moves closer to the edge to leave room for more numbers.
  const start = w < 640 ? 32 : UNIT;
  const ticks = [];
  for (let x = start; x <= w - 48; x += UNIT) ticks.push(x);
  const halves = ticks.map((x) => x + UNIT / 2).filter((x) => x <= w - 40);

  return (
    <svg ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      {w > 0 && (
        <>
          <g stroke="#334155" fill="#334155">
            <line x1={start} y1={cy} x2={w - 12} y2={cy} strokeWidth="3" />
            <path d={`M ${w - 4} ${cy} l -16 -8 v 16 z`} stroke="none" />
            {halves.map((x) => <line key={`h${x}`} x1={x} y1={cy - 7} x2={x} y2={cy + 7} strokeWidth="2" />)}
            {ticks.map((x) => <line key={`t${x}`} x1={x} y1={cy - 14} x2={x} y2={cy + 14} strokeWidth="3" />)}
          </g>
          <g fill="#334155" fontSize="22" fontWeight="600" fontFamily="Lexend, sans-serif" textAnchor="middle">
            {ticks.map((x, index) => <text key={`n${x}`} x={x} y={cy + 44}>{index}</text>)}
          </g>
        </>
      )}
    </svg>
  );
}
