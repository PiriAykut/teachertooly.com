import { useEffect, useRef } from "react";
import { useRemotePull } from "./bus";
import { belongs } from "./hands";
import { useKitWords } from "./ui";

// A picture that is itself the control: dragging it changes a value without a break.
//   <Stage drag={{ x: "hour", y: { id: "size", span: 4 }, parts: { cart: { x: "speed" } } }}>
// An axis is the id of a "step" control, or { id, span, wrap } or, for what has no control,
// { label, value, set(value), span, min, max, step, wrap }.
//   span   how much the value changes over the whole width (x, to the right) or height (y, upwards) of
//          the drawing; negative: the other way round. Left out: all that is possible.
//   wrap   after the last one comes the first again (months, hours)
// `parts`: what lies inside an element with data-pull="name" has its own axes ({} for none).
// With both axes, the way the drag begins decides which one it is.

const SLOP = 6;

export function axisOf(axis, controls) {
  if (!axis) return null;
  const own = typeof axis === "string" ? { id: axis } : axis;
  const control = own.id ? controls.find((one) => one.id === own.id && !one.disabled) : null;
  if (own.id && !control) return null;
  const all = { min: -Infinity, max: Infinity, step: 0, ...control, ...own };
  return Number.isFinite(all.value) ? { ...all, span: all.span ?? all.max - all.min } : null;
}
// The value after moving by `part` of the drawing.
export function pulled({ value, min, max, step, span, wrap }, part) {
  let next = value + part * span;
  if (step) next = (Number.isFinite(min) ? min : 0) + Math.round((next - (Number.isFinite(min) ? min : 0)) / step) * step;
  if (wrap) {
    const round = max - min + step;
    next = ((((next - min) % round) + round) % round) + min;
  }
  return Number(Math.min(max, Math.max(min, next)).toFixed(6));
}
export const axesOf = (drag) => (drag ? [drag, ...Object.values(drag.parts ?? {})] : []);

// The same by a paired phone: what can be dragged, by name ("" is the picture itself) ...
export const partsOf = (drag, controls) => [["", drag], ...Object.entries(drag.parts ?? {})]
  .map(([id, one]) => ({ id, x: axisOf(one.x, controls)?.label ?? "", y: axisOf(one.y, controls)?.label ?? "" }))
  .filter((one, n, all) => (one.x || one.y) && all.findIndex((other) => other.x === one.x && other.y === one.y) === n);
// ... and a step of its hand, counted from the value the gesture `g` began with.
export function pullStep(held, { g, part, way, by }, drag, controls) {
  const same = held?.g === g && held.part === part && held.way === way;
  const axis = same ? held.axis : axisOf((part ? drag.parts?.[part] : drag)?.[way], controls);
  return axis ? { held: { g, part, way, axis }, axis, value: pulled(axis, by) } : null;
}
const controlsNow = (tool) => (tool.def?.controls ? tool.def.controls(tool.state, tool.w).filter(Boolean) : tool.controls);

export default function usePull(frame, tool, drag) {
  const now = useRef(null);
  now.current = { tool, drag };
  const on = Boolean(drag) && !tool.watching;
  const k = useKitWords();
  const remote = useRef(null);
  useRemotePull(tool.id, on ? {
    list: () => {
      const parts = partsOf(drag, tool.controls);
      return parts.length ? [{ id: "pull", type: "pull", label: k("pullPad"), parts, words: { x: k("pullX"), y: k("pullY") } }] : [];
    },
    run: (step) => {
      const next = pullStep(remote.current, step, drag, controlsNow(tool));
      if (!next) return;
      remote.current = next.held;
      if (next.axis.set) next.axis.set(next.value); else tool.act(next.axis.id, next.value);
    },
  } : null);
  useEffect(() => {
    const box = frame.current;
    if (!on || !box) return undefined;
    let held = null, swallow = false, asked = 0;
    const apply = () => {
      asked = 0;
      if (!held?.axis) return;
      const next = pulled(held.axis, held.part);
      if (next === held.last) return;
      held.last = next;
      if (held.axis.set) held.axis.set(next); else now.current.tool.act(held.axis.id, next);
    };
    const drop = () => { cancelAnimationFrame(asked); asked = 0; held = null; box.removeAttribute("data-pulling"); };
    const down = (event) => {
      swallow = false;
      if (!event.isPrimary) { drop(); return; }
      if (event.button !== 0) return;
      const { target } = event;
      const part = target.closest("[data-pull]");
      const named = part && box.contains(part) ? now.current.drag.parts?.[part.dataset.pull] : null;
      // Places to tap in a drawing may be dragged over; buttons and handles may not.
      const drawn = target.closest("svg") && !target.closest("button, a[href], label, input, select, textarea, [role='slider'], [role='switch']");
      if (!named && (target.closest(".kit-handle, .kit-scene") || (!drawn && belongs(target, box)))) return;
      const axes = named ?? now.current.drag;
      if (!axes.x && !axes.y) return;
      held = { live: named ? null : target.closest("[data-live]"), id: event.pointerId, x: event.clientX, y: event.clientY, axes, area: (target.closest(".kit-canvas") ?? part ?? box).getBoundingClientRect() };
    };
    const move = (event) => {
      if (!held || event.pointerId !== held.id) return;
      const dx = event.clientX - held.x, dy = event.clientY - held.y;
      if (!held.axis) {
        // The drawing itself took hold of something there.
        if (held.live?.hasAttribute("data-held")) { held = null; return; }
        if (Math.hypot(dx, dy) < SLOP) return;
        const { tool: t } = now.current;
        const controls = controlsNow(t);
        const x = axisOf(held.axes.x, controls), y = axisOf(held.axes.y, controls);
        held.way = x && (!y || Math.abs(dx) >= Math.abs(dy)) ? "x" : "y";
        held.axis = held.way === "x" ? x : y;
        if (!held.axis) { held = null; return; }
        // A finger that moves up or down over a picture that only goes sideways scrolls.
        if (held.way === "x" && !y && Math.abs(dy) > Math.abs(dx) * 1.5) { held = null; return; }
        held.last = held.axis.value;
        box.setPointerCapture(event.pointerId);
        box.setAttribute("data-pulling", held.way);
      }
      held.part = held.way === "x" ? dx / held.area.width : -dy / held.area.height;
      if (!asked) asked = requestAnimationFrame(apply);
    };
    const up = (event) => {
      if (!held || event.pointerId !== held.id) return;
      swallow = Boolean(held.axis);
      if (held.axis && event.type === "pointerup") apply();
      drop();
    };
    // Letting go after a drag is not a press of what lies there.
    const click = (event) => { if (!swallow) return; swallow = false; event.stopPropagation(); event.preventDefault(); };
    const list = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up]];
    for (const [name, run] of list) box.addEventListener(name, run);
    box.addEventListener("click", click, true);
    return () => {
      for (const [name, run] of list) box.removeEventListener(name, run);
      box.removeEventListener("click", click, true);
      drop();
    };
  }, [on, frame]);
  if (!on) return null;
  const whole = [axisOf(drag.x, tool.controls), axisOf(drag.y, tool.controls)];
  const any = axesOf(drag).map((one) => [axisOf(one.x, tool.controls), axisOf(one.y, tool.controls)]);
  return {
    way: any.some(([, y]) => y) ? "xy" : any.some(([x]) => x) ? "x" : undefined,
    whole: whole.some(Boolean),
    across: [...new Set(any.map(([x]) => x?.label).filter(Boolean))], up: [...new Set(any.map(([, y]) => y?.label).filter(Boolean))],
  };
}
