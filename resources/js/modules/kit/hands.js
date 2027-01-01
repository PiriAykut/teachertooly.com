import { useCallback, useEffect, useRef } from "react";

// The mouse wheel and two fingers (of one hand or of two, on a large board), the same in every tool.

const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
export const wheelBy = (event) => {
  // A trackpad's pinch comes as many small turns of the wheel with Ctrl.
  const pace = event.deltaMode ? 0.06 : event.ctrlKey && Math.abs(event.deltaY) < 50 ? 0.01 : 0.0022;
  return Math.exp(-clamp(event.deltaY, -120, 120) * pace);
};

// One roll of the wheel stays with what it began on: a page that is being scrolled does not stop at a
// picture that comes under the mouse, and a picture made whole again does not let the page jump.
const PAUSE = 250;
const roll = { at: -Infinity, from: null, used: null };
let watched = false;
function watchWheel() {
  if (watched) return;
  watched = true;
  window.addEventListener("wheel", (event) => {
    if (event.timeStamp - roll.at > PAUSE) Object.assign(roll, { from: event.target, used: null });
    roll.at = event.timeStamp;
  }, { capture: true, passive: true });
}
export const beganIn = (box) => !roll.from || box.contains(roll.from);
export const usedBy = (box) => roll.used === box;

// Calls turn(event) for the wheel over `box`; what it answers: true, it was used; false, the page gets it.
export function onWheel(box, turn) {
  watchWheel();
  const run = (event) => {
    if (event.defaultPrevented) return;
    if (turn(event)) roll.used = box;
    else if (!usedBy(box)) return;
    event.preventDefault();
  };
  box.addEventListener("wheel", run, { passive: false });
  return () => box.removeEventListener("wheel", run);
}

// Two fingers on `box`.
//   accept(touch)  "yes": this finger may pinch; "maybe": it may be a press, so only once the fingers
//                  clearly move apart or together; "no": it holds a part of the tool
//   start(middle)  the gesture begins; a drag begun by the first finger is called off in the tool
//   move({ from, to, by })  the middle then and now (clientX, clientY), and how many times further apart
export function onTwoFingers(box, { accept = () => "yes", start, move }) {
  const down = new Map();
  const dropped = new Set();
  let pinch = null, calling = false, quiet = -Infinity;
  const middle = ([a, b]) => ({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 });
  const apart = ([a, b]) => Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));

  const pressed = (event) => { if (event.pointerType === "touch" && !calling) down.set(event.pointerId, event); };
  const rest = (event) => {
    if (calling) return;
    const gone = event.type !== "pointermove";
    if (down.has(event.pointerId)) { if (gone) down.delete(event.pointerId); else down.set(event.pointerId, event); }
    if (!dropped.has(event.pointerId)) return;
    event.stopImmediatePropagation();
    if (gone) dropped.delete(event.pointerId);
  };
  // What was pressed by the two fingers is not a click.
  const click = (event) => { if (event.timeStamp - quiet < 400 || pinch?.on) { event.stopImmediatePropagation(); event.preventDefault(); } };
  const begin = (touches) => {
    calling = true;
    for (const [id, one] of down) {
      dropped.add(id);
      one.target.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, composed: true, pointerId: id, pointerType: "touch", isPrimary: one.isPrimary, clientX: one.clientX, clientY: one.clientY }));
    }
    calling = false;
    pinch = { on: true, from: middle(touches), far: apart(touches) };
    start(pinch.from);
  };
  const touch = (event) => {
    if (event.touches.length !== 2) { pinch = null; return; }
    const touches = [...event.touches];
    const answers = touches.map((one) => (box.contains(one.target) ? accept(one) : "no"));
    if (answers.includes("no")) return;
    if (answers.includes("maybe")) { pinch = { on: false, far: apart(touches) }; return; }
    if (event.cancelable) event.preventDefault();
    begin(touches);
  };
  const spread = (event) => {
    if (!pinch || event.touches.length !== 2) return;
    if (event.cancelable) event.preventDefault();
    const touches = [...event.touches], far = apart(touches);
    if (!pinch.on) {
      if (Math.abs(far - pinch.far) < 24) return;
      begin(touches);
    }
    move({ from: pinch.from, to: middle(touches), by: far / pinch.far });
  };
  const end = (event) => {
    if (event.touches.length >= 2 || !pinch) return;
    if (pinch.on) quiet = event.timeStamp;
    pinch = null;
  };
  const open = { passive: false };
  const list = [["pointerdown", pressed, true], ["pointermove", rest, true], ["pointerup", rest, true], ["pointercancel", rest, true], ["click", click, true], ["touchstart", touch, open], ["touchmove", spread, open], ["touchend", end], ["touchcancel", end]];
  for (const [name, run, how] of list) box.addEventListener(name, run, how);
  return () => { for (const [name, run, how] of list) box.removeEventListener(name, run, how); };
}

// The wheel and two fingers for a picture that keeps its own place (a map, a graph, a globe).
// Gives back the ref for the element around the picture.
//   look: null, or { from(), move(start, { dx, dy, by }), limit(start, by) }: the same as a phone's steps
//         (./bus.js useRemoteLook) in heights of the picture; limit gives how many times larger it may get
//   picture: which element inside it is the picture
export default function useHands(look, picture = ".kit-canvas, canvas") {
  const ref = useRef(null);
  const latest = useRef(null);
  latest.current = look;
  const on = Boolean(look);
  // From the middle of the picture, in its heights.
  const place = useCallback((event) => {
    const box = (ref.current.querySelector(picture) ?? ref.current).getBoundingClientRect();
    return { x: (event.clientX - box.left - box.width / 2) / box.height, y: (event.clientY - box.top - box.height / 2) / box.height };
  }, [picture]);
  useEffect(() => {
    const box = ref.current;
    if (!on || !box) return undefined;
    // What lay under the hand stays under it.
    const go = (start, by, at, to = at) => latest.current?.move(start, { dx: to.x - at.x + at.x * (1 - by), dy: to.y - at.y + at.y * (1 - by), by });
    let turn = null;
    const offWheel = onWheel(box, (event) => {
      if (!event.ctrlKey && !event.metaKey && !beganIn(box)) return false;
      const at = place(event);
      if (!turn || event.timeStamp - turn.time > PAUSE || Math.hypot(at.x - turn.at.x, at.y - turn.at.y) > 0.003) turn = { start: latest.current.from(), by: 1, at };
      const was = turn.by;
      turn.by = latest.current.limit(turn.start, was * wheelBy(event));
      turn.time = event.timeStamp;
      // As small as it gets: the page may scroll.
      if (turn.by === was) return event.ctrlKey || event.metaKey || event.deltaY < 0;
      go(turn.start, turn.by, turn.at);
      return true;
    });
    let start = null;
    const offFingers = onTwoFingers(box, {
      start: () => { start = latest.current?.from(); },
      move: ({ from, to, by }) => { if (start && latest.current) go(start, latest.current.limit(start, by), place(from), place(to)); },
    });
    return () => { offWheel(); offFingers(); };
  }, [on, place]);
  return ref;
}

// Is it something of the tool that is pressed or dragged? Never a part that fills the picture.
const controls = "button, input, select, textarea, a[href], label, summary, video, audio, iframe, [contenteditable='true'], [role='slider'], [role='button'], [role='switch'], [draggable='true'], [tabindex]:not([tabindex='-1']), .kit-strip[data-edge]";
export function belongs(target, frame) {
  const one = target.closest(controls);
  const big = (node) => { const a = node.getBoundingClientRect(), b = frame.getBoundingClientRect(); return a.width * a.height > b.width * b.height * 0.5; };
  if (one && frame.contains(one) && !big(one)) return true;
  const drawing = target.closest(".kit-canvas, svg, canvas");
  if (drawing === target) return false;
  const own = getComputedStyle(target).cursor;
  return !["auto", "default", "text", "none"].includes(own) && !(drawing && own === getComputedStyle(drawing).cursor) && !big(target);
}
