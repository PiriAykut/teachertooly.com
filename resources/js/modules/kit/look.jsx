/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiHandGrabbingBold, PiHouseBold, PiMagnifyingGlassMinusBold, PiMagnifyingGlassPlusBold } from "react-icons/pi";
import { beganIn, belongs, onTwoFingers, onWheel, usedBy, wheelBy } from "./hands";
import useLookShare from "./lookShare";
import { useViewer } from "./useTool";
import { createContext, useCallback, useEffect, useRef, useState } from "react";

// Looking closer at any tool: the picture is enlarged inside its own frame (buttons, the wheel,
// two fingers) and then moved in every direction by dragging. What is pressed or dragged in the tool
// itself keeps working; hand(false) gives the whole picture back to the tool.
//   const look = useLook(on, tell);   tell({ k, x, y }) is told of every change made here: times
//   larger, and the place in the middle as parts of the whole; look.apply(…) shows another screen's
//   <div ref={look.frame}><div ref={look.stage}>…</div></div>
// A drawing that has this itself (./Scene.jsx, or <Stage look={false}>) is left alone.

// A 3D picture in the tool says that it brings its own.
export const OwnLook = createContext(null);
const MOST = 6;
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

// Something under the pointer that the wheel turns.
function scrolls(target, frame) {
  for (let node = target; node && node !== frame.parentElement; node = node.parentElement) if (node.scrollHeight > node.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(node).overflowY)) return true;
  return false;
}

// Would the wheel move the page or a panel here? Then it enlarges only over a drawing.
function pageScrolls(frame) {
  for (let node = frame.parentElement; node; node = node.parentElement) {
    if (node.scrollHeight <= node.clientHeight + 1) continue;
    const { overflowY } = getComputedStyle(node);
    if (/auto|scroll/.test(overflowY) || (node === document.scrollingElement && !/hidden|clip/.test(overflowY))) return true;
  }
  return false;
}
function overDrawing(target, frame) {
  const drawing = target.closest(".kit-canvas, svg, canvas"), b = frame.getBoundingClientRect();
  for (let node = drawing; node && frame.contains(node); node = node.parentElement?.closest("svg")) {
    const a = node.getBoundingClientRect();
    if (a.width * a.height > b.width * b.height * 0.15) return true;
  }
  return false;
}
// May a finger here take part in a pinch? Something pressed may ("maybe"), something dragged may not,
// nor the keys that two hands play.
function pinches(target, frame) {
  if (!belongs(target, frame)) return "yes";
  const one = target.closest("button, a[href], label, summary, [role='button'], [role='switch'], [tabindex]");
  if (!one || one.closest("svg, [draggable='true'], [role='slider'], .lab-ar-key, .su-keys, .kit-handle")) return "no";
  return getComputedStyle(target).cursor === "pointer" ? "maybe" : "no";
}

export default function useLook(on, tell) {
  const say = useRef(tell);
  say.current = tell;
  const frame = useRef(null);
  const stage = useRef(null);
  const at = useRef({ k: 1, x: 0, y: 0 });
  // The same as parts of the whole: what stays when the frame changes its size.
  const middle = useRef({ k: 1, x: 0.5, y: 0.5 });
  const [near, setNear] = useState(1);
  const [hand, setHand] = useState(true);
  const moving = useRef(true);
  moving.current = hand;

  // (x, y): the corner of the enlarged picture, in the frame's own pixels.
  const put = useCallback(({ k, x, y }, quiet = false) => {
    const box = frame.current, inner = stage.current;
    if (!box || !inner) return;
    k = clamp(k, 1, MOST);
    if (k < 1.02) k = 1;
    at.current = { k, x: clamp(x, box.clientWidth * (1 - k), 0), y: clamp(y, box.clientHeight * (1 - k), 0) };
    inner.style.transform = k === 1 ? "" : `translate(${at.current.x}px, ${at.current.y}px) scale(${k})`;
    box.toggleAttribute("data-near", k > 1);
    setNear(k);
    if (k === 1) setHand(true);
    if (quiet || !box.clientWidth) return;
    const was = middle.current;
    const round = (v) => Math.round(v * 1e4) / 1e4;
    middle.current = { k: round(k), x: round((box.clientWidth / 2 - at.current.x) / box.clientWidth / k), y: round((box.clientHeight / 2 - at.current.y) / box.clientHeight / k) };
    if (was.k !== middle.current.k || was.x !== middle.current.x || was.y !== middle.current.y) say.current?.(middle.current);
  }, []);
  const apply = useCallback((view) => {
    const box = frame.current;
    if (![view?.k, view?.x, view?.y].every(Number.isFinite)) return;
    middle.current = { k: clamp(view.k, 1, MOST), x: view.x, y: view.y };
    if (!box?.clientWidth) return;
    const { k, x, y } = middle.current;
    put({ k, x: box.clientWidth * (0.5 - x * k), y: box.clientHeight * (0.5 - y * k) }, true);
  }, [put]);
  // The place on the screen in the frame's pixels; a panel may itself be scaled.
  const place = (event) => {
    const box = frame.current.getBoundingClientRect(), scale = box.width / frame.current.offsetWidth || 1;
    return { x: (event.clientX - box.left) / scale, y: (event.clientY - box.top) / scale, scale };
  };
  const zoom = useCallback((by, spot) => {
    const box = frame.current;
    if (!box) return;
    const { k, x, y } = at.current, next = clamp(k * by, 1, MOST), { x: px, y: py } = spot ?? { x: box.clientWidth / 2, y: box.clientHeight / 2 };
    put({ k: next, x: px - (px - x) * next / k, y: py - (py - y) * next / k });
  }, [put]);
  const home = useCallback(() => put({ k: 1, x: 0, y: 0 }), [put]);

  const was = useRef(on);
  useEffect(() => { if (was.current && !on) home(); was.current = on; }, [on, home]);
  // Another size of the panel: the same place stays in the middle.
  useEffect(() => {
    const watch = new ResizeObserver(() => { if (middle.current.k > 1) apply(middle.current); });
    watch.observe(frame.current);
    return () => watch.disconnect();
  }, [apply]);
  const from = useCallback(() => at.current, []);
  // A step from elsewhere (../kit/bus.js useRemoteLook).
  const move = useCallback((start, { dx, dy, by }) => {
    const box = frame.current;
    if (!box) return;
    const k = clamp(start.k * by, 1, MOST), [cx, cy] = [box.clientWidth / 2, box.clientHeight / 2];
    put({ k, x: cx - (cx - start.x) * k / start.k + dx * box.clientHeight, y: cy - (cy - start.y) * k / start.k + dy * box.clientHeight });
  }, [put]);
  useEffect(() => {
    const box = frame.current;
    if (!on || !box) return undefined;
    let drag = null, again = false, swallow = false;
    const down = (event) => {
      swallow = false;
      if (again || at.current.k === 1 || !moving.current || !event.isPrimary || (event.button !== 0 && event.button !== 1) || belongs(event.target, box)) return;
      event.stopPropagation();
      const { x, y, scale } = place(event);
      drag = { id: event.pointerId, x, y, from: at.current, target: event.target, far: false, slop: 5 / scale, event };
    };
    const move = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      event.stopPropagation();
      const { x, y } = place(event);
      if (!drag.far) {
        if (Math.hypot(x - drag.x, y - drag.y) < drag.slop) return;
        drag.far = true;
        box.setPointerCapture(event.pointerId);
        box.setAttribute("data-moving", "");
      }
      put({ k: drag.from.k, x: drag.from.x + x - drag.x, y: drag.from.y + y - drag.y });
    };
    const up = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const { far, target, event: first } = drag;
      drag = null;
      box.removeAttribute("data-moving");
      event.stopPropagation();
      if (far || event.type !== "pointerup" || event.button !== 0) { swallow = far; return; }
      // Only a tap: the tool gets it after all.
      again = true;
      for (const [kind, one] of [["pointerdown", first], ["pointerup", event]]) target.dispatchEvent(new PointerEvent(kind, { bubbles: true, cancelable: true, composed: true, pointerId: one.pointerId, pointerType: one.pointerType, isPrimary: true, clientX: one.clientX, clientY: one.clientY, button: 0, buttons: kind === "pointerdown" ? 1 : 0 }));
      again = false;
    };
    // Letting go after a drag is not a press of what lies there.
    const click = (event) => { if (!swallow) return; swallow = false; event.stopPropagation(); event.preventDefault(); };
    const turn = (event) => {
      const held = event.ctrlKey || event.metaKey, whole = at.current.k === 1;
      if (!held) {
        if (scrolls(event.target, box) || !beganIn(box)) return false;
        if (whole && (event.deltaY >= 0 || event.target.closest("input, select, textarea") || (!usedBy(box) && !overDrawing(event.target, box) && pageScrolls(box)))) return false;
      }
      const by = wheelBy(event);
      // From the whole picture even the smallest turn is a beginning (put() takes less than that as whole).
      zoom(whole && by > 1 ? Math.max(1.03, by) : by, place(event));
      return true;
    };
    let pinch = null;
    const offFingers = onTwoFingers(box, {
      accept: ({ target }) => pinches(target, box),
      start: () => { drag = null; box.removeAttribute("data-moving"); pinch = at.current; },
      move: ({ from, to, by }) => {
        const first = place(from), now = place(to), k = clamp(pinch.k * by, 1, MOST);
        put({ k, x: now.x - (first.x - pinch.x) * k / pinch.k, y: now.y - (first.y - pinch.y) * k / pinch.k });
      },
    });
    const offWheel = onWheel(box, turn);
    const list = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["click", click]];
    for (const [name, run] of list) box.addEventListener(name, run, true);
    return () => {
      for (const [name, run] of list) box.removeEventListener(name, run, true);
      offFingers();
      offWheel();
    };
  }, [on, put, zoom]);
  return { frame, stage, near, hand, setHand, zoom, home, apply, from, move, most: near >= MOST };
}

// The same for a picture outside the kit (pages/ChartTool.jsx), with its buttons in the corner.
export function Look({ children, words, share = null }) {
  const told = useLookShare(share, (view) => look.apply(view));
  const look = useLook(!useViewer(), told);
  return (
    <div className="kit-look-box">
      <div ref={look.frame} className="kit-look"><div ref={look.stage} className="kit-stage">{children}</div></div>
      <LookButtons look={look} words={words} />
    </div>
  );
}
const LookButton = ({ Icon, label, ...rest }) => <button type="button" className="icon-button" aria-label={label} title={label} {...rest}><Icon aria-hidden="true" /></button>;
export function LookButtons({ look, words: w }) {
  return (
    <span className="kit-look-tools" data-noprint>
      {look.near > 1 && (
        <>
          <LookButton Icon={PiHouseBold} label={w("whole")} onClick={look.home} />
          <LookButton Icon={PiHandGrabbingBold} label={w("hand")} aria-pressed={look.hand} onClick={() => look.setHand(!look.hand)} />
          <LookButton Icon={PiMagnifyingGlassMinusBold} label={w("smaller")} onClick={() => look.zoom(1 / 1.4)} />
        </>
      )}
      <LookButton Icon={PiMagnifyingGlassPlusBold} label={w("bigger")} disabled={look.most} onClick={() => look.zoom(1.4)} />
    </span>
  );
}
