import { useEffect } from "react";

// The panel's tables are moved by holding them with the mouse, in every direction. A table that
// has no height of its own to scroll moves the page instead. Fingers already scroll by themselves.
const TABLES = ".an-scroll, .adm-table-wrap";
// Less than this is a click, not a drag.
const SLACK = 5;

const overflows = (element, side) => {
  const page = element === document.scrollingElement;
  const room = side === "x" ? element.scrollWidth - element.clientWidth : element.scrollHeight - element.clientHeight;
  return room > 1 && (page || /auto|scroll/.test(getComputedStyle(element)[side === "x" ? "overflowX" : "overflowY"]));
};
// The nearest thing around the pointer that scrolls that way.
const scroller = (element, side) => {
  for (let at = element; at; at = at.parentElement) if (overflows(at, side)) return at;
  return null;
};
const tableAt = (target) => (target instanceof Element ? target.closest(TABLES) : null);

export function useDragScroll() {
  useEffect(() => {
    let drag = null;
    const over = (event) => {
      const table = tableAt(event.target);
      if (table) table.toggleAttribute("data-grab", overflows(table, "x") || overflows(table, "y"));
    };
    const down = (event) => {
      const table = tableAt(event.target);
      if (!table || event.pointerType !== "mouse" || event.button !== 0 || event.target.closest("input, select, textarea")) return;
      // A press on the table's own scroll bar is the scroll bar's.
      const box = table.getBoundingClientRect();
      if (event.clientX - box.left - table.clientLeft > table.clientWidth || event.clientY - box.top - table.clientTop > table.clientHeight) return;
      const x = scroller(table, "x");
      const y = scroller(table, "y");
      if (!x && !y) return;
      drag = { table, x, y, fromX: event.clientX, fromY: event.clientY, left: x?.scrollLeft, top: y?.scrollTop, moving: false };
    };
    const move = (event) => {
      if (!drag) return;
      // Let go outside the window.
      if (!(event.buttons & 1)) return stop();
      const dx = event.clientX - drag.fromX;
      const dy = event.clientY - drag.fromY;
      if (!drag.moving) {
        if (Math.hypot(dx, dy) < SLACK) return;
        drag.moving = true;
        window.getSelection()?.removeAllRanges();
        document.documentElement.setAttribute("data-dragging", "");
      }
      if (drag.x) drag.x.scrollLeft = drag.left - dx;
      if (drag.y) drag.y.scrollTop = drag.top - dy;
    };
    const stop = () => {
      if (drag?.moving) {
        document.documentElement.removeAttribute("data-dragging");
        // The button under the pointer is not pressed by letting go of the table.
        const swallow = (event) => { event.preventDefault(); event.stopPropagation(); };
        window.addEventListener("click", swallow, { capture: true, once: true });
        setTimeout(() => window.removeEventListener("click", swallow, true), 0);
      }
      drag = null;
    };
    const native = (event) => { if (drag) event.preventDefault(); };
    const events = [["pointerover", over], ["pointerdown", down], ["pointermove", move], ["pointerup", stop], ["pointercancel", stop], ["blur", stop], ["dragstart", native]];
    events.forEach(([name, listener]) => window.addEventListener(name, listener));
    return () => {
      stop();
      events.forEach(([name, listener]) => window.removeEventListener(name, listener));
    };
  }, []);
}
