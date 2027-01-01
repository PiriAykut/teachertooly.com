import { useEffect } from "react";

// An enlarged page in a frame with scroll bars is moved by dragging it, in every direction. A finger
// does that by itself. `on`: false leaves the mouse to the page (to select words, say).
export default function useDragScroll(frameRef, on = true) {
  useEffect(() => {
    const frame = frameRef.current;
    if (!on || !frame) return undefined;
    let drag = null, moved = false;
    const loose = () => frame.scrollWidth > frame.clientWidth + 1 || frame.scrollHeight > frame.clientHeight + 1;
    const show = () => { frame.style.cursor = loose() ? (drag?.far ? "grabbing" : "grab") : ""; };
    const down = (event) => {
      moved = false;
      if (event.pointerType !== "mouse" || event.button !== 0 || !loose() || event.target.closest("button, a, input, select, textarea")) return;
      const box = frame.getBoundingClientRect();
      // The scroll bars keep their own drag.
      const scale = box.width / frame.offsetWidth || 1;
      if (event.clientX > box.left + (frame.clientLeft + frame.clientWidth) * scale || event.clientY > box.top + (frame.clientTop + frame.clientHeight) * scale) return;
      // On the board this would move the whole card.
      event.stopPropagation();
      event.preventDefault();
      frame.focus?.({ preventScroll: true });
      drag = { x: event.clientX, y: event.clientY, left: frame.scrollLeft, top: frame.scrollTop, scale, far: false };
      frame.setPointerCapture(event.pointerId);
    };
    const move = (event) => {
      if (!drag) { if (event.pointerType === "mouse") show(); return; }
      const x = event.clientX - drag.x, y = event.clientY - drag.y;
      if (!drag.far && Math.hypot(x, y) > 4) { drag.far = moved = true; show(); }
      if (drag.far) { frame.scrollLeft = drag.left - x / drag.scale; frame.scrollTop = drag.top - y / drag.scale; }
    };
    const up = () => { drag = null; show(); };
    const click = (event) => { if (moved) { moved = false; event.stopPropagation(); event.preventDefault(); } };
    const list = [["pointerdown", down], ["pointermove", move], ["lostpointercapture", up], ["pointercancel", up], ["click", click, true]];
    for (const [name, run, early] of list) frame.addEventListener(name, run, early);
    return () => { for (const [name, run, early] of list) frame.removeEventListener(name, run, early); frame.style.cursor = ""; };
  }, [frameRef, on]);
}
