import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import {
  PiArrowUUpLeftBold,
  PiBroomBold,
  PiCheckBold,
  PiCaretDownBold,
  PiCaretUpBold,
  PiCircleBold,
  PiCursorBold,
  PiEraserBold,
  PiLineSegmentBold,
  PiPencilSimpleBold,
  PiRectangleBold,
  PiSquareBold,
  PiTextTBold,
  PiTriangleBold,
  PiXBold,
} from "react-icons/pi";
import inkAt from "./inkPick";
import { useI18n } from "../../i18n";

// "select" draws nothing: it lets the shapes on the board be picked up while the bar is open.
const selectName = { tr: "Seç ve taşı", en: "Select and move" };

const sizeName = { tr: ["Çubuğu küçült", "Çubuğu büyüt"], en: ["Shrink the bar", "Show the whole bar"] };

const tools = [
  ["select", "select", PiCursorBold],
  ["brush", "pen", PiPencilSimpleBold],
  ["text", "text", PiTextTBold],
  ["eraser", "eraser", PiEraserBold],
  ["line", "line", PiLineSegmentBold],
  ["rectangle", "rectangle", PiRectangleBold],
  ["square", "square", PiSquareBold],
  ["circle", "circle", PiCircleBold],
  ["triangle", "triangle", PiTriangleBold],
];

const inks = [
  ["black", "#1e293b"],
  ["red", "#dc2626"],
  ["orange", "#f59e0b"],
  ["green", "#16a34a"],
  ["blue", "#2563eb"],
  ["purple", "#9333ea"],
];

const freehand = (tool) => tool === "brush" || tool === "eraser";

// The pen size slider sets the letters' size when writing: 5 (the pen's usual size) gives 36 px.
const textSize = (width) => Math.round(18 + width * 3.5);

// A dragged line or figure as a shape on the board, which can be selected afterwards.
// Null for a mere tap.
const asShape = ({ tool, color, width, start, end }) => {
  let dx = end.x - start.x;
  let dy = end.y - start.y;
  if (tool === "square" || tool === "circle") {
    const size = Math.max(Math.abs(dx), Math.abs(dy));
    dx = (dx < 0 ? -1 : 1) * size;
    dy = (dy < 0 ? -1 : 1) * size;
  }
  if (Math.hypot(dx, dy) < 8) return null;
  if (tool === "line") {
    const length = Math.hypot(dx, dy);
    const angle = Math.round((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    return { kind: "line", x: start.x + dx / 2 - length / 2, y: start.y + dy / 2 - 14, w: length, h: 28, angle, color, width };
  }
  const kind = { rectangle: "rect", square: "rect", circle: "ellipse", triangle: "triangle" }[tool];
  return {
    kind, color, width, fill: "outline",
    x: Math.min(start.x, start.x + dx), y: Math.min(start.y, start.y + dy), w: Math.abs(dx), h: Math.abs(dy),
    // A triangle dragged upwards points down, as it was drawn.
    angle: tool === "triangle" && dy < 0 ? 180 : 0,
  };
};

// Draws one finished or in-progress operation onto a context.
const drawOp = (context, op) => {
  context.save();
  context.globalCompositeOperation = op.tool === "eraser" ? "destination-out" : "source-over";
  context.strokeStyle = op.color;
  context.lineWidth = op.width;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  if (freehand(op.tool)) {
    const [first, ...rest] = op.points;
    context.moveTo(first.x, first.y);
    if (!rest.length) context.lineTo(first.x + 0.01, first.y);
    for (const point of rest) context.lineTo(point.x, point.y);
  } else {
    const { start, end } = op;
    let width = end.x - start.x;
    let height = end.y - start.y;
    if (op.tool === "square" || op.tool === "circle") {
      const size = Math.max(Math.abs(width), Math.abs(height));
      width = (width < 0 ? -1 : 1) * size;
      height = (height < 0 ? -1 : 1) * size;
    }
    if (op.tool === "line") {
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
    } else if (op.tool === "circle") {
      context.ellipse(start.x + width / 2, start.y + height / 2, Math.abs(width) / 2, Math.abs(height) / 2, 0, 0, Math.PI * 2);
    } else if (op.tool === "triangle") {
      context.moveTo(start.x + width / 2, start.y);
      context.lineTo(start.x + width, start.y + height);
      context.lineTo(start.x, start.y + height);
      context.closePath();
    } else {
      context.rect(start.x, start.y, width, height);
    }
  }
  context.stroke();
  context.restore();
};

// Lifts the ink under the mask and puts it down again `dx`, `dy` away (canvas pixels).
const moveInk = (context, { mask, image, x, y, dx, dy }) => {
  context.save();
  context.resetTransform();
  context.globalCompositeOperation = "destination-out";
  context.drawImage(mask, x, y);
  context.globalCompositeOperation = "source-over";
  context.drawImage(image, x + dx, y + dy);
  context.restore();
};

const wipe = (canvas) => {
  const context = canvas.getContext("2d");
  context.save();
  context.resetTransform();
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.restore();
};

export default function Draw({ enabled, showOptions, onClose, initialInk = null, apiRef, onChange, onShape, onText }) {
  const { t, lang } = useI18n();
  const name = (key) => (key === "select" ? selectName[lang] ?? selectName.en : t(`draw.${key}`));
  const [tool, setTool] = useState("brush");
  const erasing = tool === "eraser";
  const [color, setColor] = useState(inks[0][1]);
  const [brushWidth, setBrushWidth] = useState(5);
  const [eraserWidth, setEraserWidth] = useState(28);
  const [opCount, setOpCount] = useState(0);
  const canvasRef = useRef(null);
  // The visible canvas is resized with the window; `ink` keeps everything
  // drawn so far at the largest size seen, so shrinking never loses work.
  const inkRef = useRef(null);
  // Every stroke is also kept as data, which is what makes undo possible.
  const ops = useRef([]);
  const current = useRef(null);
  // A drawing restored from the last session sits underneath the strokes made since.
  const base = useRef(null);
  const [hasBase, setHasBase] = useState(false);
  const notify = useRef(onChange);
  notify.current = onChange;

  // Reopening the tools with the eraser still armed is an easy way to wipe work by accident.
  useEffect(() => {
    if (enabled) setTool((active) => active === "eraser" ? "brush" : active);
  }, [enabled]);

  const picking = enabled && tool === "select";
  // "text": a tap on the bare board starts a text box there, in the chosen colour and size.
  // The canvas lets touches through meanwhile, so texts already there can be typed in and moved.
  const writing = enabled && tool === "text";
  useEffect(() => {
    const shell = canvasRef.current?.closest(".board-shell");
    if (shell) shell.dataset.erasing = enabled && erasing ? "true" : "false";
  }, [enabled, erasing]);

  // A line picked by tapping it: framed, with a cross that removes all of it.
  const [picked, setPicked] = useState(null);
  // The bar can be shrunk to the essentials, leaving more of the board free.
  const [small, setSmall] = useState(false);
  const barRef = useRef(null);
  // The corner buttons sit just above the bar, however many rows it takes.
  useEffect(() => {
    const bar = barRef.current;
    const shell = canvasRef.current?.closest(".board-shell");
    if (!bar || !shell) return undefined;
    const observer = new ResizeObserver(() => shell.style.setProperty("--draw-bar-h", `${bar.offsetHeight}px`));
    observer.observe(bar);
    return () => {
      observer.disconnect();
      shell.style.removeProperty("--draw-bar-h");
    };
  }, [enabled, showOptions]);
  const pending = useRef(null);
  const pickAt = (event) => {
    const point = pointAt(event);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const found = inkAt(inkRef.current, point.x * ratio, point.y * ratio, 12 * ratio);
    setPicked(found && { ...found, ratio });
    return Boolean(found);
  };
  // Is there ink within a few pixels of this spot?
  const onInk = (point, reach = 6) => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const side = Math.round(reach * ratio * 2);
    return inkRef.current.getContext("2d").getImageData(
      Math.max(0, point.x * ratio - side / 2), Math.max(0, point.y * ratio - side / 2), side, side,
    ).data.some((value, i) => i % 4 === 3 && value > 60);
  };
  const removePicked = () => {
    commit({ tool: "remove", mask: picked.mask, x: picked.x, y: picked.y });
    replay();
    setPicked(null);
  };
  // Dragging the frame carries the line with it.
  const drag = useRef(null);
  const startDrag = (event) => {
    if (event.button !== 0 || !event.isPrimary || event.target.closest("button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // The line's own pixels, in their colours.
    const image = document.createElement("canvas");
    image.width = picked.width;
    image.height = picked.height;
    const context = image.getContext("2d");
    context.drawImage(picked.mask, 0, 0);
    context.globalCompositeOperation = "source-in";
    context.drawImage(inkRef.current, -picked.x, -picked.y);
    drag.current = { from: { x: event.clientX, y: event.clientY }, picked, op: { tool: "move", mask: picked.mask, image, x: picked.x, y: picked.y, dx: 0, dy: 0 } };
  };
  const dragTo = (event) => {
    const g = drag.current;
    if (!g || !event.isPrimary) return;
    const { ratio } = g.picked;
    const board = canvasRef.current;
    // Part of the line always stays on the board, so it can be picked up again.
    const hold = (value, size, limit) => Math.round(Math.max(20 - size, Math.min(limit - 20, value)));
    g.op.dx = hold(g.op.x + (event.clientX - g.from.x) * ratio, g.picked.width, board.width) - g.op.x;
    g.op.dy = hold(g.op.y + (event.clientY - g.from.y) * ratio, g.picked.height, board.height) - g.op.y;
    showInk();
    moveInk(board.getContext("2d"), g.op);
    setPicked({ ...g.picked, x: g.op.x + g.op.dx, y: g.op.y + g.op.dy });
  };
  const endDrag = () => {
    const g = drag.current;
    drag.current = null;
    if (!g || (!g.op.dx && !g.op.dy)) return;
    commit(g.op);
    replay();
  };
  useEffect(() => {
    if (erasing && enabled) setPicked(null);
  }, [erasing, enabled]);

  // While the canvas lets touches through (not drawing, or "select"), a tap on the bare
  // board still finds the line under it.
  const pickRef = useRef(pickAt);
  pickRef.current = pickAt;
  const passing = !enabled || picking || writing;
  const touchRef = useRef(null);
  touchRef.current = (event, reach) => onInk(pointAt(event), reach) && pickAt(event);
  const writeRef = useRef(null);
  const writingNow = useRef(false);
  writingNow.current = writing;
  writeRef.current = (point) => {
    const size = textSize(brushWidth);
    // The click lands inside the first line, a little after its start.
    const remove = onText({ x: Math.round(point.x - 10), y: Math.round(point.y - size * 0.75), color, fontSize: size });
    // Kept in the history like a drawn figure, so "undo" takes the text away again.
    ops.current.push({ tool: "shape", remove });
    setOpCount(ops.current.length);
  };
  useEffect(() => {
    const board = canvasRef.current.parentElement;
    if (!writing) return undefined;
    board.style.cursor = "text";
    // Pressed on the bare board (not on a text, note or tool): a new text starts there.
    const down = (event) => {
      if (event.target !== board || event.button !== 0 || !event.isPrimary) return;
      // Not stopped: the press still reaches the page, so the text chosen before lets go.
      // The new one starts once the press is over, or that same press would close it.
      event.preventDefault();
      setPicked(null);
      const point = pointAt(event);
      setTimeout(() => writeRef.current(point));
    };
    board.addEventListener("pointerdown", down, true);
    return () => {
      board.style.cursor = "";
      board.removeEventListener("pointerdown", down, true);
    };
  }, [writing]);
  useEffect(() => {
    const board = canvasRef.current.parentElement;
    const down = (event) => {
      // With the text tool, the bare board belongs to the new text (see above).
      if (event.target.closest(".ink-picked") || (writingNow.current && event.target === board)) return;
      // The drawing lies over notes and pictures, so a tap on a line there means the line.
      const widget = event.target.closest(".board-widget:not(.curtain, .measure)");
      const reachable = event.target === board || (widget && !event.target.closest("button, .widget-handle, .corner-resize"));
      if (passing && reachable && event.button === 0 && touchRef.current(event, widget ? 4 : 12)) {
        event.preventDefault();
        event.stopPropagation();
      } else if (event.target !== canvasRef.current) setPicked(null);
    };
    // Heard before the note or picture underneath takes the touch as its own.
    board.addEventListener("pointerdown", down, true);
    return () => board.removeEventListener("pointerdown", down, true);
  }, [passing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    inkRef.current = document.createElement("canvas");
    const resize = () => {
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight) return;
      const width = Math.round(clientWidth * ratio);
      const height = Math.round(clientHeight * ratio);
      if (canvas.width === width && canvas.height === height) return;

      const ink = inkRef.current;
      if (ink.width < width || ink.height < height) {
        const expanded = document.createElement("canvas");
        expanded.width = Math.max(width, ink.width);
        expanded.height = Math.max(height, ink.height);
        expanded.getContext("2d").drawImage(ink, 0, 0);
        inkRef.current = expanded;
      }
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      context.drawImage(inkRef.current, 0, 0);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      inkRef.current.getContext("2d").setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    return () => observer.disconnect();
  }, []);

  // Restore the saved drawing once, when the board first loads.
  useEffect(() => {
    if (!initialInk) return;
    let cancelled = false;
    createImageBitmap(initialInk).then((bitmap) => {
      if (cancelled) return;
      base.current = bitmap;
      const ink = inkRef.current;
      if (ink.width < bitmap.width || ink.height < bitmap.height) {
        const expanded = document.createElement("canvas");
        expanded.width = Math.max(bitmap.width, ink.width);
        expanded.height = Math.max(bitmap.height, ink.height);
        expanded.getContext("2d").setTransform(ink.getContext("2d").getTransform());
        inkRef.current = expanded;
      }
      setHasBase(true);
      replay();
    }).catch(() => {});
    return () => { cancelled = true; };
    // Only the drawing the board was loaded with matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (apiRef) {
    apiRef.current = {
      isEmpty: () => !base.current && !ops.current.some((op) => op.tool !== "shape"),
      toBlob: () => new Promise((resolve) => inkRef.current.toBlob(resolve, "image/png")),
      // A paired device's drawing replaces this one; null clears it.
      load: async (blob) => {
        const bitmap = blob ? await createImageBitmap(blob) : null;
        base.current = bitmap;
        ops.current = [];
        setOpCount(0);
        setHasBase(Boolean(bitmap));
        setPicked(null);
        const ink = inkRef.current;
        if (bitmap && (ink.width < bitmap.width || ink.height < bitmap.height)) {
          const expanded = document.createElement("canvas");
          expanded.width = Math.max(bitmap.width, ink.width);
          expanded.height = Math.max(bitmap.height, ink.height);
          expanded.getContext("2d").setTransform(ink.getContext("2d").getTransform());
          inkRef.current = expanded;
        }
        replay();
      },
    };
  }

  const pointAt = (event) => {
    const bounds = canvasRef.current.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  };

  // Repaints the visible canvas from the saved ink.
  const showInk = () => {
    const canvas = canvasRef.current;
    wipe(canvas);
    const context = canvas.getContext("2d");
    context.save();
    context.resetTransform();
    context.drawImage(inkRef.current, 0, 0);
    context.restore();
  };

  const commit = (op) => {
    ops.current.push(op);
    setOpCount(ops.current.length);
    notify.current?.();
  };

  const replay = () => {
    wipe(inkRef.current);
    const context = inkRef.current.getContext("2d");
    if (base.current) {
      context.save();
      context.resetTransform();
      context.drawImage(base.current, 0, 0);
      context.restore();
    }
    for (const op of ops.current) {
      if (op.tool === "clear") wipe(inkRef.current);
      else if (op.tool === "remove") {
        context.save();
        context.resetTransform();
        context.globalCompositeOperation = "destination-out";
        context.drawImage(op.mask, op.x, op.y);
        context.restore();
      } else if (op.tool === "move") moveInk(context, op);
      else if (op.tool !== "shape") drawOp(context, op);
    }
    showInk();
  };

  // While the pen is on the board, everything around it (name, top buttons, drawing bar)
  // steps out of the way; it comes back as soon as the stroke ends.
  const setStroking = (on) => {
    const shell = canvasRef.current?.closest(".board-shell");
    if (shell) shell.dataset.stroking = on ? "true" : "false";
  };

  const begin = (point) => {
    setStroking(true);
    if (freehand(tool)) {
      current.current = { tool, color, width, points: [point] };
      for (const canvas of [canvasRef.current, inkRef.current]) drawOp(canvas.getContext("2d"), current.current);
    } else {
      current.current = { tool, color, width: brushWidth, start: point, end: point };
    }
  };

  const finish = (event) => {
    // Touched a line and let go without moving: that line is picked, nothing is drawn.
    const tap = pending.current;
    pending.current = null;
    if (tap && event) pickRef.current(event);
    setStroking(false);
    const op = current.current;
    current.current = null;
    if (!op) return;
    if (!freehand(op.tool)) {
      if (event) op.end = pointAt(event);
      // The preview goes; the figure itself lives on the board as a shape.
      showInk();
      const shape = asShape(op);
      if (!shape) return;
      // Kept in the history only so that "undo" can take the shape away again.
      ops.current.push({ tool: "shape", remove: onShape(shape) });
      setOpCount(ops.current.length);
      return;
    }
    commit(op);
  };

  const width = erasing ? eraserWidth : brushWidth;

  // With the eraser, the pointer becomes a ring exactly as wide as what it rubs out.
  // It is moved directly (no re-render) so it keeps up with a fast hand.
  const ringRef = useRef(null);
  const moveRing = (event) => {
    const ring = ringRef.current;
    if (!ring) return;
    const { x, y } = pointAt(event);
    ring.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    ring.style.opacity = "1";
  };
  const hideRing = () => {
    if (ringRef.current) ringRef.current.style.opacity = "0";
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        data-layer="ink"
        className={`absolute inset-0 z-[18] h-full w-full touch-none ${!enabled || picking || writing ? "pointer-events-none" : erasing ? "cursor-none" : "cursor-crosshair"}`}
        onPointerEnter={erasing ? moveRing : undefined}
        onPointerLeave={hideRing}
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          setPicked(null);
          const point = pointAt(event);
          // On existing ink, wait: a tap picks the line, a drag draws from here.
          if (!erasing && onInk(point)) pending.current = point;
          else begin(point);
        }}
        onPointerMove={(event) => {
          if (erasing) moveRing(event);
          const waiting = pending.current;
          if (waiting && event.isPrimary) {
            const at = pointAt(event);
            if (Math.hypot(at.x - waiting.x, at.y - waiting.y) < 6) return;
            pending.current = null;
            begin(waiting);
          }
          const op = current.current;
          if (!op || !event.isPrimary) return;
          const point = pointAt(event);
          if (freehand(op.tool)) {
            const segment = { ...op, points: [op.points.at(-1), point] };
            op.points.push(point);
            for (const canvas of [canvasRef.current, inkRef.current]) drawOp(canvas.getContext("2d"), segment);
          } else {
            op.end = point;
            showInk();
            drawOp(canvasRef.current.getContext("2d"), op);
          }
        }}
        onPointerUp={finish}
        onLostPointerCapture={() => finish()}
      />
      {picked && (
        <div className="ink-picked" onPointerDown={startDrag} onPointerMove={dragTo} onLostPointerCapture={endDrag} style={{
          left: picked.x / picked.ratio, top: picked.y / picked.ratio,
          width: picked.width / picked.ratio, height: picked.height / picked.ratio,
        }}>
          <button type="button" className="widget-handle ink-remove" aria-label={t("common.remove")} title={t("common.remove")} onClick={removePicked}>
            <PiXBold aria-hidden="true" />
          </button>
        </div>
      )}
      {enabled && erasing && (
        <div ref={ringRef} className="eraser-ring" aria-hidden="true" style={{ width: eraserWidth, height: eraserWidth }} />
      )}
      {enabled && showOptions && (
        <section ref={barRef} className="draw-bar" data-small={small || undefined} aria-label={t("draw.tools")}>
          <div className="draw-group" role="group" aria-label={t("draw.tool")}>
            {tools.map(([value, key, Icon]) => (
              <button key={value} type="button" className="icon-button" aria-label={name(key)} title={name(key)}
                aria-pressed={tool === value} onClick={() => setTool(value)}>
                <Icon aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="draw-group draw-extra" role="group" aria-label={t("draw.color")}>
            {inks.map(([key, value]) => (
              <button key={value} type="button" className="ink-swatch" aria-label={t(`draw.${key}`)} title={t(`draw.${key}`)}
                aria-pressed={!erasing && color === value}
                onClick={() => {
                  setColor(value);
                  if (erasing) setTool("brush");
                }}>
                <span style={{ backgroundColor: value }} />
              </button>
            ))}
            <input type="color" aria-label={t("draw.customColor")} title={t("draw.customColor")} value={color}
              className="color-well ms-1 h-9 w-9"
              onChange={(event) => {
                setColor(event.target.value);
                if (erasing) setTool("brush");
              }} />
          </div>
          <label className="draw-group draw-extra gap-2 px-1" title={t(erasing ? "draw.eraserSize" : tool === "text" ? "draw.textSize" : "draw.penSize")}>
            <span className="sr-only">{t(erasing ? "draw.eraserSize" : tool === "text" ? "draw.textSize" : "draw.penSize")}</span>
            <span className="grid h-11 w-8 place-items-center" aria-hidden="true">
              <span className="rounded-full" style={{
                width: Math.min(28, Math.max(3, width)),
                height: Math.min(28, Math.max(3, width)),
                backgroundColor: erasing ? "#cbd5e1" : color,
              }} />
            </span>
            <input type="range" min="1" max="48" value={width} className="w-24 accent-brand-600"
              onChange={(event) => {
                const next = Number(event.target.value);
                if (erasing) setEraserWidth(next);
                else setBrushWidth(next);
              }} />
          </label>
          <div className="draw-group">
            <button type="button" className="icon-button" aria-label={t("draw.undo")} title={t("draw.undo")} disabled={!opCount}
              onClick={() => {
                ops.current.pop()?.remove?.();
                setPicked(null);
                setOpCount(ops.current.length);
                replay();
                notify.current?.();
              }}>
              <PiArrowUUpLeftBold aria-hidden="true" />
            </button>
            {/* Wipes what was drawn, and only that: texts, pictures and open tools stay.
                It can be undone, so it does not ask first. */}
            <button type="button" className="secondary-button ms-1 px-3" title={t("draw.clear")}
              disabled={(!opCount && !hasBase) || ops.current.at(-1)?.tool === "clear"}
              onClick={() => {
                setPicked(null);
                commit({ tool: "clear" });
                replay();
              }}>
              <PiBroomBold aria-hidden="true" />
              <span className="max-lg:sr-only">{t("draw.clear")}</span>
            </button>
            <button type="button" className="icon-button" aria-expanded={!small}
              aria-label={(sizeName[lang] ?? sizeName.en)[small ? 1 : 0]} title={(sizeName[lang] ?? sizeName.en)[small ? 1 : 0]}
              onClick={() => setSmall(!small)}>
              {small ? <PiCaretUpBold aria-hidden="true" /> : <PiCaretDownBold aria-hidden="true" />}
            </button>
            <button type="button" className="primary-button ms-1 px-4" onClick={onClose}>
              <PiCheckBold aria-hidden="true" />
              {t("draw.done")}
            </button>
          </div>
        </section>
      )}
    </>
  );
}

Draw.propTypes = {
  enabled: PropTypes.bool.isRequired,
  showOptions: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  initialInk: PropTypes.instanceOf(Blob),
  apiRef: PropTypes.object,
  onChange: PropTypes.func,
  onShape: PropTypes.func.isRequired,
  onText: PropTypes.func.isRequired,
};
