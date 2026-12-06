import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { PiArrowClockwiseBold, PiArrowsOutSimpleBold, PiCopyBold, PiXBold } from "react-icons/pi";
import { useI18n } from "../../i18n";
import { useReport } from "../../hooks/useBoardWidget";

// Shapes and arrows on the board. Each is drawn in a 100×100 box that stretches to the
// shape's width and height, so strokes keep their thickness at any size. A selected shape
// can be moved, stretched from its corner and turned from the round handle; the bar under
// it changes its colour and how it is filled.

const star = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 20 : 48;
  const a = (Math.PI / 5) * i - Math.PI / 2;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(52 + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");

export const shapeKinds = {
  rect: { size: [200, 140], el: <rect x="2" y="2" width="96" height="96" /> },
  rounded: { size: [200, 140], el: <rect x="2" y="2" width="96" height="96" rx="14" /> },
  ellipse: { size: [160, 160], el: <ellipse cx="50" cy="50" rx="48" ry="48" /> },
  triangle: { size: [180, 160], el: <polygon points="50,2 98,98 2,98" /> },
  right: { size: [170, 160], el: <polygon points="2,2 2,98 98,98" /> },
  diamond: { size: [170, 170], el: <polygon points="50,2 98,50 50,98 2,50" /> },
  hexagon: { size: [180, 160], el: <polygon points="26,2 74,2 98,50 74,98 26,98 2,50" /> },
  star: { size: [170, 170], el: <polygon points={star} /> },
  bubble: { size: [220, 150], el: <path d="M12 2H88Q98 2 98 12V60Q98 70 88 70H44L22 97L28 70H12Q2 70 2 60V12Q2 2 12 2Z" /> },
  arrow: { size: [260, 96], fill: "solid", el: <polygon points="2,34 64,34 64,4 98,50 64,96 64,66 2,66" /> },
  double: { size: [280, 96], fill: "solid", el: <polygon points="2,50 30,4 30,34 70,34 70,4 98,50 70,96 70,66 30,66 30,96" /> },
  line: { size: [260, 28], line: true, el: <line x1="0" y1="50" x2="100" y2="50" /> },
};

export const shapeColors = ["#1e293b", "#2563eb", "#dc2626", "#16a34a", "#f59e0b", "#9333ea", "#ffffff"];
const fills = ["outline", "soft", "solid"];

const turn = (x, y, deg) => {
  const r = (deg * Math.PI) / 180;
  return { x: x * Math.cos(r) - y * Math.sin(r), y: x * Math.sin(r) + y * Math.cos(r) };
};

export default function Shape({ kind, initial, onChange, onDelete, onCopy }) {
  const { t } = useI18n();
  const spec = shapeKinds[kind] ?? shapeKinds.rect;
  const ref = useRef(null);
  const gesture = useRef(null);
  const [box, setBox] = useState(() => ({
    x: initial.x, y: initial.y,
    w: initial.w ?? spec.size[0], h: initial.h ?? spec.size[1], angle: initial.angle ?? 0,
  }));
  const [color, setColor] = useState(initial.color ?? shapeColors[1]);
  const [fill, setFill] = useState(initial.fill ?? spec.fill ?? "outline");
  const [selected, setSelected] = useState(false);

  useReport({ ...box, color, fill }, onChange);

  useEffect(() => {
    const deselect = (event) => {
      if (!ref.current?.contains(event.target)) setSelected(false);
    };
    document.addEventListener("pointerdown", deselect);
    return () => document.removeEventListener("pointerdown", deselect);
  }, []);

  const boardPoint = (event) => {
    const bounds = ref.current.offsetParent.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  };

  const start = (mode) => (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    setSelected(true);
    // The handles start their own gesture; the shape itself must not take it over.
    if (mode === "move" && event.target.closest("button, .shape-resize, .shape-bar")) return;
    const p = boardPoint(event);
    // Resizing keeps the opposite (top-left) corner where it is on the board.
    const corner = turn(-box.w / 2, -box.h / 2, box.angle);
    gesture.current = { mode, from: p, box, anchor: { x: box.x + box.w / 2 + corner.x, y: box.y + box.h / 2 + corner.y } };
    ref.current.setPointerCapture(event.pointerId);
  };

  const move = (event) => {
    const g = gesture.current;
    if (!g || !event.isPrimary) return;
    const p = boardPoint(event);
    const board = ref.current.offsetParent;
    if (g.mode === "move") {
      setBox({
        ...g.box,
        x: Math.max(-g.box.w / 2, Math.min(g.box.x + p.x - g.from.x, board.clientWidth - g.box.w / 2)),
        y: Math.max(-g.box.h / 2, Math.min(g.box.y + p.y - g.from.y, board.clientHeight - g.box.h / 2)),
      });
    } else if (g.mode === "resize") {
      const local = turn(p.x - g.anchor.x, p.y - g.anchor.y, -g.box.angle);
      const w = Math.max(spec.line ? 40 : 30, Math.min(2000, local.x));
      const h = spec.line ? g.box.h : Math.max(24, Math.min(1400, local.y));
      const half = turn(w / 2, h / 2, g.box.angle);
      setBox({ ...g.box, w, h, x: g.anchor.x + half.x - w / 2, y: g.anchor.y + half.y - h / 2 });
    } else {
      const cx = g.box.x + g.box.w / 2;
      const cy = g.box.y + g.box.h / 2;
      let angle = (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90;
      angle = ((Math.round(angle) % 360) + 360) % 360;
      // Snaps to every 15° when close, so straight and diagonal are easy to hit.
      const snap = Math.round(angle / 15) * 15;
      if (Math.abs(snap - angle) <= 4) angle = snap % 360;
      setBox({ ...g.box, angle });
    }
  };

  const solid = fill === "solid";
  const label = t(`shapes.${kind}`);
  const tint = color === "#ffffff" ? "rgb(255 255 255 / 0.35)" : `${color}33`;
  const reach = Math.hypot(box.w, box.h) / 2;

  return (
    <div ref={ref} className="board-widget shape-widget z-[5]" data-selected={selected}
      style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
      onPointerDown={start("move")} onPointerMove={move} onLostPointerCapture={() => { gesture.current = null; }}>
      <div className="shape-body" style={{ transform: `rotate(${box.angle}deg)` }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={label}
          fill={spec.line ? "none" : solid ? color : fill === "soft" ? tint : "none"}
          stroke={spec.line ? color : solid ? "rgb(0 0 0 / 0.18)" : color}
          strokeWidth={solid && !spec.line ? 2 : initial.width ?? (spec.line ? 6 : 5)} strokeLinejoin="round" strokeLinecap="round">
          {spec.el}
        </svg>
        {selected && (
          <>
            <button type="button" className="widget-handle shape-rotate" aria-label={t("shapes.rotate")} title={t("shapes.rotate")}
              onPointerDown={start("rotate")}>
              <PiArrowClockwiseBold aria-hidden="true" />
            </button>
            <div className="widget-handle shape-resize" aria-hidden="true" onPointerDown={start("resize")}>
              <PiArrowsOutSimpleBold className="rotate-90" />
            </div>
          </>
        )}
      </div>
      {selected && (
        <div className="shape-bar" style={{ top: box.h / 2 + reach + 14 }}>
          {shapeColors.map((value) => (
            <button key={value} type="button" className="shape-swatch" aria-pressed={color === value} style={{ background: value }}
              aria-label={t("shapes.color")} onClick={() => setColor(value)} />
          ))}
          {!spec.line && (
            <span className="shape-fills">
              {fills.map((value) => (
                <button key={value} type="button" className="shape-fill" data-fill={value} aria-pressed={fill === value}
                  title={t(`shapes.fill.${value}`)} aria-label={t(`shapes.fill.${value}`)} onClick={() => setFill(value)}
                  style={{ "--c": color }} />
              ))}
            </span>
          )}
          <button type="button" className="shape-tool" aria-label={t("shapes.copy")} title={t("shapes.copy")}
            onClick={() => onCopy({ ...box, color, fill, width: initial.width })}>
            <PiCopyBold aria-hidden="true" />
          </button>
          <button type="button" className="shape-tool" data-kind="delete" aria-label={t("common.removeNamed", { name: label })} title={t("common.remove")}
            onClick={onDelete}>
            <PiXBold aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

Shape.propTypes = {
  kind: PropTypes.string.isRequired,
  initial: PropTypes.shape({ x: PropTypes.number.isRequired, y: PropTypes.number.isRequired, width: PropTypes.number }).isRequired,
  onChange: PropTypes.func,
  onDelete: PropTypes.func.isRequired,
  onCopy: PropTypes.func.isRequired,
};
