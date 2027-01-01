import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { PiArrowsClockwiseBold, PiXBold } from "react-icons/pi";
import { useReport } from "../../hooks/useBoardWidget";
import { useI18n } from "../../i18n";

// One centimetre on the board: the same unit as the coordinate plane and millimetre paper.
const CM = 40;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// A measuring tool pinned to the board at one point (its pivot): the ruler's zero mark,
// the protractor's centre. Dragging the body moves the pivot; dragging the round handle
// swings the tool around the pivot and stretches it, in one movement.
function usePivot(initial, minLength, maxLength) {
  const ref = useRef(null);
  const gesture = useRef(null);
  const [state, setState] = useState(initial);
  const [selected, setSelected] = useState(false);

  useEffect(() => {
    const deselect = (event) => {
      if (!ref.current?.contains(event.target)) setSelected(false);
    };
    document.addEventListener("pointerdown", deselect);
    return () => document.removeEventListener("pointerdown", deselect);
  }, []);

  // Where the pointer is on the board, and from the pivot: how far and in which direction.
  const read = (event, pivot) => {
    const box = ref.current.offsetParent.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    return { x, y, w: box.width, h: box.height, distance: Math.hypot(x - pivot.x, y - pivot.y), angle: Math.atan2(y - pivot.y, x - pivot.x) * 180 / Math.PI };
  };

  const start = (kind) => (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    setSelected(true);
    if (kind === "move" && event.target.closest("button, [data-turn]")) return;
    event.stopPropagation();
    const at = read(event, state);
    gesture.current = kind === "move"
      ? { kind, dx: at.x - state.x, dy: at.y - state.y }
      : { kind, turn: at.angle - state.angle, stretch: at.distance - state.length };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const move = (event) => {
    const active = gesture.current;
    if (!active || !event.isPrimary) return;
    setState((current) => {
      const at = read(event, current);
      if (active.kind === "move") return { ...current, x: clamp(at.x - active.dx, 0, at.w), y: clamp(at.y - active.dy, 0, at.h) };
      let angle = at.angle - active.turn;
      // Settles on the common angles (every 15°) when it is within two degrees of one.
      const near = Math.round(angle / 15) * 15;
      if (Math.abs(angle - near) < 2) angle = near;
      angle = ((angle + 180) % 360 + 360) % 360 - 180;
      return { ...current, angle: Math.round(angle * 10) / 10, length: Math.round(clamp(at.distance - active.stretch, minLength, maxLength)) };
    });
  };

  const end = () => { gesture.current = null; };

  return {
    ref,
    state,
    selected,
    body: { onPointerDown: start("move"), onPointerMove: move, onLostPointerCapture: end },
    handle: { "data-turn": true, onPointerDown: start("turn"), onPointerMove: move, onLostPointerCapture: end },
  };
}

const shape = PropTypes.shape({ x: PropTypes.number, y: PropTypes.number, angle: PropTypes.number, length: PropTypes.number });

// A centimetre ruler. The pivot is the zero mark on its measuring (top) edge.
export function Ruler({ initial, onChange, onDelete }) {
  const { t } = useI18n();
  const { ref, state, selected, body, handle } = usePivot(initial, 5 * CM, 40 * CM);
  const { x, y, angle, length } = state;
  useReport(state, onChange);

  const pad = 12;
  const width = length + pad * 2;
  const marks = Math.floor(length / (CM / 10));
  let ticks = "";
  for (let i = 0; i <= marks; i += 1) ticks += `M${pad + i * (CM / 10)} 0v${i % 10 === 0 ? 22 : i % 5 === 0 ? 15 : 9}`;

  return (
    <div ref={ref} {...body} dir="ltr" data-layer="tools" className="measure" data-selected={selected}
      style={{ width, height: 64, transform: `translate(${x}px, ${y}px) rotate(${angle}deg) translate(${-pad}px, 0)` }}>
      <svg width={width} height="64" role="img" aria-label={t("dock.ruler")}>
        <rect className="measure-body" x=".75" y=".75" width={width - 1.5} height="62.5" rx="10" />
        <path className="measure-ticks" d={ticks} />
        <g className="measure-numbers" fontSize="14" textAnchor="middle">
          {Array.from({ length: Math.floor(length / CM) + 1 }, (_, cm) => <text key={cm} x={pad + cm * CM} y="40">{cm}</text>)}
          <text x={width - pad} y="57" fontSize="11" textAnchor="end">cm</text>
        </g>
      </svg>
      <div {...handle} className="measure-handle" title={t("measure.turn")} style={{ left: width + 8, top: 10 }} aria-hidden="true">
        <PiArrowsClockwiseBold />
      </div>
      {selected && (
        <button type="button" className="widget-handle" data-kind="delete" style={{ left: -20, right: "auto", rotate: `${-angle}deg` }}
          aria-label={t("common.removeNamed", { name: t("widget.ruler") })} title={t("common.remove")} onClick={onDelete}>
          <PiXBold aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

Ruler.propTypes = { initial: shape.isRequired, onChange: PropTypes.func, onDelete: PropTypes.func.isRequired };

// A half-circle protractor. The pivot is the centre of its base line; `length` is its radius.
export function Protractor({ initial, onChange, onDelete }) {
  const { t } = useI18n();
  const { ref, state, selected, body, handle } = usePivot(initial, 130, 460);
  const { x, y, angle, length: r } = state;
  useReport(state, onChange);

  const pad = 12;
  const c = r + pad;
  const width = c * 2;
  const height = c + 26;
  const point = (degrees, radius) => [c + radius * Math.cos(degrees * Math.PI / 180), c - radius * Math.sin(degrees * Math.PI / 180)];
  let fine = "";
  let strong = "";
  for (let degrees = 0; degrees <= 180; degrees += 1) {
    const [x1, y1] = point(degrees, r);
    const [x2, y2] = point(degrees, r - (degrees % 10 === 0 ? 16 : degrees % 5 === 0 ? 11 : 6));
    const segment = `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
    if (degrees % 10 === 0) strong += segment;
    else fine += segment;
  }
  const size = clamp(r * 0.055, 10, 15);
  const tens = Array.from({ length: 19 }, (_, index) => index * 10);

  return (
    <div ref={ref} {...body} dir="ltr" data-layer="tools" className="measure" data-selected={selected}
      style={{ width, height, transform: `translate(${x}px, ${y}px) rotate(${angle}deg) translate(${-c}px, ${-c}px)`, transformOrigin: "0 0" }}>
      <svg width={width} height={height} role="img" aria-label={t("dock.protractor")}>
        <path className="measure-body" d={`M${pad} ${c}A${r} ${r} 0 0 1 ${c + r} ${c}V${c + 14}a10 10 0 0 1 -10 10H${pad + 10}a10 10 0 0 1 -10 -10Z`} />
        <path className="measure-ticks" d={fine} />
        <path className="measure-ticks" strokeWidth="1.6" d={strong} />
        {/* The base line, the 90° line and a small ring at the centre to set on the angle's corner. */}
        <path className="measure-ticks" d={`M${pad} ${c}H${c + r}M${c} ${c}V${c - r * 0.42}`} />
        <circle className="measure-centre" cx={c} cy={c} r="5" />
        <g className="measure-numbers" fontSize={size} textAnchor="middle">
          {tens.map((degrees) => {
            const [tx, ty] = point(degrees, r - 28);
            return <text key={degrees} x={tx} y={ty + size * 0.35}>{degrees}</text>;
          })}
        </g>
        {/* The same scale counted from the other side, as on a real protractor. */}
        {r >= 190 && (
          <g className="measure-numbers" fontSize={size * 0.8} textAnchor="middle" opacity=".6">
            {tens.filter((degrees) => degrees % 180 !== 0).map((degrees) => {
              const [tx, ty] = point(degrees, r - 50);
              return <text key={degrees} x={tx} y={ty + size * 0.3}>{180 - degrees}</text>;
            })}
          </g>
        )}
      </svg>
      <div {...handle} className="measure-handle" title={t("measure.turn")} style={{ left: width + 6, top: c - 10 }} aria-hidden="true">
        <PiArrowsClockwiseBold />
      </div>
      {selected && (
        <button type="button" className="widget-handle" data-kind="delete" style={{ left: -22, right: "auto", top: c - 6, rotate: `${-angle}deg` }}
          aria-label={t("common.removeNamed", { name: t("widget.protractor") })} title={t("common.remove")} onClick={onDelete}>
          <PiXBold aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

Protractor.propTypes = { initial: shape.isRequired, onChange: PropTypes.func, onDelete: PropTypes.func.isRequired };
