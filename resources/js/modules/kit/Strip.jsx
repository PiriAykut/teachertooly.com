/* eslint-disable react/prop-types */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

// Buttons in one row. What does not fit is reached by dragging the row (mouse), swiping (touch),
// the wheel, or the Tab key; the edge that has more behind it fades. `current`: what is chosen,
// so that it comes into view when it changes.
export default function Strip({ children, className = "", current, ...rest }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const moved = useRef(false);
  const [edge, setEdge] = useState("");

  const look = useCallback(() => {
    const row = ref.current;
    if (!row) return;
    const most = row.scrollWidth - row.clientWidth;
    // From right to left the browser counts down from zero.
    const at = Math.abs(row.scrollLeft);
    setEdge(most < 2 ? "" : at < 2 ? "end" : at > most - 2 ? "start" : "both");
  }, []);
  useLayoutEffect(() => {
    look();
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(look);
    watch.observe(ref.current);
    [...ref.current.children].forEach((child) => watch.observe(child));
    return () => watch.disconnect();
  }, [look, children]);

  useEffect(() => {
    const row = ref.current;
    const one = row.querySelector('[aria-pressed="true"], [aria-current="true"], [aria-selected="true"]');
    if (!one || row.scrollWidth <= row.clientWidth) return;
    const [a, b] = [row.getBoundingClientRect(), one.getBoundingClientRect()];
    // A zoomed or scaled tool: the screen's pixels are not the row's own.
    const scale = a.width / row.offsetWidth || 1;
    const room = 36 * scale;
    if (b.left < a.left + room) row.scrollLeft -= (a.left + room - b.left) / scale;
    else if (b.right > a.right - room) row.scrollLeft += (b.right - a.right + room) / scale;
  }, [current]);

  // The wheel turns the row only while it has somewhere to go; then the page scrolls again.
  useEffect(() => {
    const row = ref.current;
    const turn = (event) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || row.scrollWidth <= row.clientWidth) return;
      const before = row.scrollLeft;
      row.scrollLeft += getComputedStyle(row).direction === "rtl" ? -event.deltaY : event.deltaY;
      if (row.scrollLeft !== before) event.preventDefault();
    };
    row.addEventListener("wheel", turn, { passive: false });
    return () => row.removeEventListener("wheel", turn);
  }, []);

  const down = (event) => {
    moved.current = false;
    // A finger scrolls by itself.
    if (event.pointerType !== "mouse" || event.button !== 0 || !edge) return;
    drag.current = { x: event.clientX, from: ref.current.scrollLeft, id: event.pointerId };
  };
  const move = (event) => {
    const now = drag.current;
    if (!now) return;
    const by = event.clientX - now.x;
    if (!moved.current) {
      if (Math.abs(by) < 6) return;
      moved.current = true;
      ref.current.setPointerCapture(now.id);
      ref.current.dataset.dragging = "";
    }
    ref.current.scrollLeft = now.from - by;
  };
  const up = () => { drag.current = null; delete ref.current?.dataset.dragging; };
  // Letting go at the end of a drag must not press the button under the pointer.
  const click = (event) => {
    if (!moved.current) return;
    moved.current = false;
    event.preventDefault();
    event.stopPropagation();
  };
  return (
    <div ref={ref} className={`kit-strip ${className}`} data-edge={edge || undefined} onScroll={look} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => !moved.current && up()} onLostPointerCapture={up} onClickCapture={click} onDragStart={(event) => event.preventDefault()} {...rest}>{children}</div>
  );
}
