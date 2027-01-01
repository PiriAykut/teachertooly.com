/* eslint-disable react/prop-types */
import { useRef } from "react";
import { Canvas } from "../kit/ui";
import { HEIGHT, openOf, WIDTH } from "./molecule.logic";
import { colours } from "./moleculeColours";
import { T } from "./scienceParts";

const size = (e) => (e === "H" ? 18 : 25);

// The drawing in the plane: the structural formula, and the model where there is no 3D.
export default function MoleculeFlat({ s, act, w, live }) {
  const held = useRef(null);
  const point = (kind, p) => {
    if (kind === "down") {
      const near = s.atoms.map((atom, n) => [Math.hypot(atom.x - p.x, atom.y - p.y), n]).sort((a, b) => a[0] - b[0])[0];
      const n = near && near[0] < 32 ? near[1] : null;
      const at = n === null ? s.bonds.map(([a, b], k) => [Math.hypot((s.atoms[a].x + s.atoms[b].x) / 2 - p.x, (s.atoms[a].y + s.atoms[b].y) / 2 - p.y), k]).sort((a, b) => a[0] - b[0])[0] : null;
      held.current = { n, bond: at && at[0] < 24 ? at[1] : null, from: p, dx: n === null ? 0 : s.atoms[n].x - p.x, dy: n === null ? 0 : s.atoms[n].y - p.y, moved: false };
      return true;
    }
    const now = held.current;
    if (!now) return undefined;
    if (kind === "move") {
      if (!now.moved && Math.hypot(p.x - now.from.x, p.y - now.from.y) < 7) return undefined;
      now.moved = true;
      if (now.n !== null) act("move", { n: now.n, x: p.x + now.dx, y: p.y + now.dy });
      return undefined;
    }
    held.current = null;
    if (now.moved) return undefined;
    if (now.n !== null) act("pick", now.n);
    else if (now.bond !== null) act("bond", now.bond);
    else act("pick", null);
    return undefined;
  };
  const balls = s.view !== "letters";
  const keys = (n) => (event) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (way) act("move", { n, x: s.atoms[n].x + way[0] * 10, y: s.atoms[n].y + way[1] * 10 });
    else if (event.key === "Enter" || event.key === " ") act("pick", n);
    else if (event.key === "Delete" && s.pick === n) act("remove");
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  return (
    <Canvas width={WIDTH} height={HEIGHT} label={w("scene")} onPoint={live ? point : undefined} style={{ background: "#fff" }}>
      {s.bonds.map(([a, b, order], k) => {
        const [p, q] = [s.atoms[a], s.atoms[b]];
        const long = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        const [nx, ny] = [-(q.y - p.y) / long, (q.x - p.x) / long];
        // In the formula the line stops short of the letters.
        const cut = (e) => (balls ? 0 : Math.min(long / 3, e === "H" ? 13 : 16));
        const [ux, uy] = [(q.x - p.x) / long, (q.y - p.y) / long];
        const press = live ? { role: "button", tabIndex: 0, className: "lab-sc-spot", "aria-label": w("bond", { n: k + 1, order }), onKeyDown: (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); act("bond", k); } } } : {};
        return (
          <g key={`${a}-${b}`} {...press}>
            {Array.from({ length: order }, (_, n) => { const off = (n - (order - 1) / 2) * (balls ? 11 : 8); return <line key={n} x1={p.x + nx * off + ux * cut(p.e)} y1={p.y + ny * off + uy * cut(p.e)} x2={q.x + nx * off - ux * cut(q.e)} y2={q.y + ny * off - uy * cut(q.e)} stroke={balls ? "#94a3b8" : "#1e293b"} strokeWidth={balls ? (order > 1 ? 6 : 9) : 3.5} strokeLinecap="round" />; })}
            <circle cx={(p.x + q.x) / 2} cy={(p.y + q.y) / 2} r="22" fill="transparent" />
          </g>
        );
      })}
      {s.atoms.map((atom, n) => {
        const left = openOf(s, n);
        const r = size(atom.e);
        return (
          <g key={n} transform={`translate(${atom.x} ${atom.y})`} {...(live ? { role: "button", tabIndex: 0, className: "lab-sc-spot", "aria-label": w("atom", { e: atom.e, n: n + 1 }), "aria-pressed": s.pick === n, onKeyDown: keys(n) } : {})}>
            <circle r={balls ? r : r - 6} fill={balls ? colours[atom.e][0] : "#fff"} stroke={balls ? "#475569" : "none"} strokeWidth="2" />
            {balls && <ellipse cx={-r * 0.32} cy={-r * 0.42} rx={r * 0.34} ry={r * 0.22} fill="#fff" opacity=".45" />}
            {s.pick === n && <circle r={r + 6} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="4" strokeDasharray="9 5" />}
            <text y={balls ? 7 : 9} fontSize={balls ? 20 : 27} textAnchor="middle" style={{ fontWeight: 800, fill: balls ? colours[atom.e][1] : "#0f172a" }}>{atom.e}</text>
            {left > 0 && <g transform={`translate(${r * 0.85} ${-r * 0.85})`}><circle r="11" fill="#f97316" stroke="#fff" strokeWidth="2" /><text y="5" fontSize="15" textAnchor="middle" style={{ fontWeight: 800, fill: "#fff" }}>{left}</text></g>}
          </g>
        );
      })}
      {!s.atoms.length && <T x={WIDTH / 2} y={HEIGHT / 2} soft>{w("empty")}</T>}
    </Canvas>
  );
}
