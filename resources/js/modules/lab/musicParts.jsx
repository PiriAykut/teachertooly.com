/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useRef } from "react";
import { BOTTOM, isBlack, ledgers, midiOf, nameOf } from "./music.logic";

// The staff, its clefs, notes and a keyboard, drawn for the music tools.

// A stroke of changing width along points [x, y, width], as one filled outline.
function brush(points) {
  const at = (n) => points[Math.min(points.length - 1, Math.max(0, n))];
  const line = [];
  for (let n = 0; n < points.length - 1; n += 1) {
    for (let k = 0; k < 10; k += 1) {
      const t = k / 10;
      line.push([0, 1, 2].map((i) => { const [a, b, c, d] = [at(n - 1)[i], at(n)[i], at(n + 1)[i], at(n + 2)[i]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }));
    }
  }
  line.push(at(points.length - 1));
  const side = (sign) => line.map(([x, y, w], n) => {
    const [a, b] = [line[Math.max(0, n - 1)], line[Math.min(line.length - 1, n + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return `${(x - ((b[1] - a[1]) / long) * (w / 2) * sign).toFixed(3)} ${(y + ((b[0] - a[0]) / long) * (w / 2) * sign).toFixed(3)}`;
  });
  return `M${side(1).join("L")}L${side(-1).reverse().join("L")}Z`;
}
// In units of the gap between two lines; 0 is the line the clef names (G or F), y goes down.
const clefs = {
  treble: brush([[0.1, 0.42, 0.06], [-0.3, 0.3, 0.1], [-0.42, -0.1, 0.16], [-0.15, -0.55, 0.22], [0.3, -0.62, 0.3], [0.74, -0.25, 0.34], [0.76, 0.38, 0.3], [0.3, 0.9, 0.18], [-0.35, 0.94, 0.18], [-0.98, 0.5, 0.28], [-1.16, -0.25, 0.36], [-0.82, -1.05, 0.38], [-0.15, -1.8, 0.36], [0.42, -2.55, 0.34], [0.6, -3.3, 0.26], [0.42, -3.98, 0.1], [0.08, -3.85, 0.12], [-0.16, -3.1, 0.18], [-0.1, -2.2, 0.15], [0.12, -0.8, 0.13], [0.36, 0.8, 0.13], [0.48, 1.75, 0.13], [0.3, 2.35, 0.13], [-0.12, 2.5, 0.12], [-0.45, 2.25, 0.1]]),
  bass: brush([[-0.85, 0.05, 0.1], [-0.82, -0.5, 0.14], [-0.35, -0.98, 0.16], [0.25, -0.92, 0.3], [0.68, -0.35, 0.4], [0.66, 0.45, 0.36], [0.25, 1.25, 0.24], [-0.4, 1.9, 0.14], [-1.05, 2.3, 0.04]]),
};
export function Clef({ kind, x, y, gap, color = "#1e293b" }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${gap})`} fill={color} aria-hidden="true">
      <path d={clefs[kind]} />
      {kind === "treble" ? <circle cx="-0.36" cy="2.12" r=".3" /> : <><circle cx="-0.56" cy="0" r=".32" /><circle cx="1.4" cy="-0.5" r=".17" /><circle cx="1.4" cy="0.5" r=".17" /></>}
    </g>
  );
}
// `bottom`: where the lowest line is.
export const staffY = (step, clef, bottom, gap) => bottom - ((step - BOTTOM[clef]) * gap) / 2;
export function Staff({ x, bottom, width, gap, clef }) {
  return (
    <g>
      {[0, 1, 2, 3, 4].map((n) => <line key={n} x1={x} x2={x + width} y1={bottom - n * gap} y2={bottom - n * gap} stroke="#64748b" strokeWidth="2" />)}
      <path d={`M${x} ${bottom}V${bottom - gap * 4}M${x + width} ${bottom}V${bottom - gap * 4}`} stroke="#64748b" strokeWidth="2.5" />
      <Clef kind={clef} x={x + gap * 2} y={bottom - (clef === "treble" ? 1 : 3) * gap} gap={gap} />
    </g>
  );
}
export function Note({ x, step, clef, bottom, gap, beats = 1, sharp = false, color = "#1e293b", label = null, labelY = null, size = 15 }) {
  const y = staffY(step, clef, bottom, gap);
  const up = step < BOTTOM[clef] + 4;
  const r = gap * 0.62;
  const stem = up ? [x + r * 0.93, y - gap * 3.3] : [x - r * 0.93, y + gap * 3.3];
  const whole = beats >= 4;
  return (
    <g>
      {ledgers(step, clef).map((at) => <line key={at} x1={x - gap * 1.05} x2={x + gap * 1.05} y1={staffY(at, clef, bottom, gap)} y2={staffY(at, clef, bottom, gap)} stroke="#64748b" strokeWidth="2.5" />)}
      {!whole && <line x1={stem[0]} x2={stem[0]} y1={y} y2={stem[1]} stroke={color} strokeWidth={Math.max(2, gap * 0.14)} strokeLinecap="round" />}
      {beats < 1 && <path d={up ? `M${stem[0]} ${stem[1]}c2 ${gap * 0.9} ${gap * 1.3} ${gap * 0.9} ${gap * 0.7} ${gap * 2.2}` : `M${stem[0]} ${stem[1]}c2 ${-gap * 0.9} ${gap * 1.3} ${-gap * 0.9} ${gap * 0.7} ${-gap * 2.2}`} fill="none" stroke={color} strokeWidth={gap * 0.18} strokeLinecap="round" />}
      <ellipse cx={x} cy={y} rx={r} ry={gap * 0.44} transform={`rotate(-20 ${x} ${y})`} fill={beats >= 2 ? "#fff" : color} stroke={color} strokeWidth={beats >= 2 ? gap * 0.2 : 1.5} />
      {beats % 1 === 0.5 && beats > 1 && <circle cx={x + gap} cy={y - gap * 0.25} r={gap * 0.15} fill={color} />}
      {sharp && <text x={x - gap * 1.15} y={y + gap * 0.5} textAnchor="middle" style={{ fontSize: gap * 1.5, fontWeight: 700, fill: color }}>♯</text>}
      {label && <text x={x} y={labelY} textAnchor="middle" style={{ fontSize: size, fontWeight: 700, fill: color }}>{label}</text>}
    </g>
  );
}

const colors = ["#ef4444", "#f97316", "#ca8a04", "#16a34a", "#0891b2", "#2563eb", "#9333ea"];
// The colours of the children's bells: do red, re orange … si purple.
export const colorOf = (step) => colors[step % 7];

// White keys from step `from` for `count` keys, black ones between them. `lit(midi)`: colour or null.
export function Keyboard({ from, count, width, height, lang, lit, names = true, onPress = null, mark = null, size = 19 }) {
  const wide = width / count;
  const under = useRef(null);
  const whites = Array.from({ length: count }, (_, n) => from + n);
  const blacks = whites.slice(0, -1).filter((step) => isBlack(midiOf(step) + 1));
  const press = (midi) => (onPress ? {
    role: "button", tabIndex: 0, "aria-label": nameOf(midi, lang), className: "lab-ar-key",
    // A finger that slides goes on to the next key.
    onPointerDown: (event) => { if (event.button > 0) return; if (event.target.hasPointerCapture?.(event.pointerId)) event.target.releasePointerCapture(event.pointerId); under.current = midi; onPress(midi); },
    onPointerEnter: (event) => { if (event.buttons & 1 && under.current !== midi) { under.current = midi; onPress(midi); } },
    onKeyDown: (event) => { if ((event.key === "Enter" || event.key === " ") && !event.repeat) { event.preventDefault(); onPress(midi); } },
  } : {});
  return (
    <g>
      <rect x="-5" y="-8" width={width + 10} height={height + 13} rx="8" fill="#1e293b" />
      {whites.map((step, n) => {
        const midi = midiOf(step);
        const on = lit(midi);
        return (
          <g key={step} transform={`translate(${n * wide} 0)`} {...press(midi)}>
            <path d={`M1 0H${wide - 1}V${height - 9}q0 8 -8 8H9q-8 0 -8 -8Z`} fill={on ?? "#fff"} stroke="#94a3b8" strokeWidth="1" />
            {!on && <path d={`M2 ${height - 16}H${wide - 2}V${height - 9}q0 7 -8 7H10q-8 0 -8 -7Z`} fill="#e2e8f0" />}
            {mark === midi && <circle cx={wide / 2} cy={height - 58} r={Math.min(12, wide * 0.24)} fill="#f97316" className="lab-ar-pulse" style={{ opacity: 1 }} />}
            {names && <text x={wide / 2} y={height - 24} textAnchor="middle" style={{ fontSize: Math.min(size, wide * 0.46), fontWeight: 700, fill: on ? "#fff" : "#475569" }}>{nameOf(midi, lang)}</text>}
          </g>
        );
      })}
      {blacks.map((step) => {
        const midi = midiOf(step) + 1;
        const on = lit(midi);
        const w = wide * 0.6;
        return (
          <g key={step} transform={`translate(${(step - from + 1) * wide - w / 2} 0)`} {...press(midi)}>
            <path d={`M0 0H${w}V${height * 0.6}q0 5 -5 5H5q-5 0 -5 -5Z`} fill={on ?? "#0f172a"} />
            {!on && <path d={`M${w * 0.18} 0H${w * 0.82}V${height * 0.54}H${w * 0.18}Z`} fill="#334155" />}
            {mark === midi && <circle cx={w / 2} cy={height * 0.48} r={w * 0.3} fill="#f97316" />}
          </g>
        );
      })}
    </g>
  );
}
