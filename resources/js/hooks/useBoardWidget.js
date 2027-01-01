import { useEffect, useRef, useState } from "react";

// `onMove`: told when it is moved by hand.
export default function useBoardWidget(initialPosition, resize, onMove) {
  const ref = useRef(null);
  const gesture = useRef(null);
  const [position, setPosition] = useState(initialPosition);
  const [selected, setSelected] = useState(false);

  useEffect(() => {
    const deselect = (event) => {
      if (!ref.current?.contains(event.target)) setSelected(false);
    };
    document.addEventListener("pointerdown", deselect);
    return () => document.removeEventListener("pointerdown", deselect);
  }, []);

  const start = (event, resizing = false) => {
    if (event.button !== 0 || !event.isPrimary) return;
    setSelected(true);
    if (!resizing && event.target.closest("button, textarea, .kit-scene, .kit-strip[data-edge]")) return;

    const rect = ref.current.getBoundingClientRect();
    gesture.current = {
      resizing,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
    };
    ref.current.setPointerCapture(event.pointerId);
  };

  const move = (event) => {
    if (!gesture.current || !event.isPrimary) return;
    const { resizing, offsetX, offsetY } = gesture.current;
    const board = ref.current.offsetParent;
    // On the whole screen there is no board to move or size it on.
    if (!board) return;
    const bounds = board.getBoundingClientRect();
    if (resizing) {
      const rect = ref.current.getBoundingClientRect();
      resize(
        Math.min(event.clientX, bounds.right - 8) - rect.left,
        Math.min(event.clientY, bounds.bottom - 8) - rect.top,
      );
      return;
    }

    onMove?.();
    setPosition({
      x: Math.max(0, Math.min(event.clientX - bounds.left - offsetX, board.clientWidth - ref.current.offsetWidth - 10)),
      y: Math.max(0, Math.min(event.clientY - bounds.top - offsetY, board.clientHeight - ref.current.offsetHeight - 10)),
    });
  };

  return {
    position,
    setPosition,
    selected,
    setSelected,
    widgetProps: {
      ref,
      onPointerDown: start,
      onPointerMove: move,
      onLostPointerCapture: () => { gesture.current = null; },
    },
    startResize: (event) => {
      event.stopPropagation();
      // Dragging the corner must not select the words on the page.
      event.preventDefault();
      start(event, true);
    },
  };
}

// Tells the board whenever a widget's saved state changes (position, size, text…),
// without re-running on every render. Values are compared by their JSON form.
export function useReport(value, onChange) {
  const callback = useRef(onChange);
  callback.current = onChange;
  const serialized = JSON.stringify(value);
  useEffect(() => {
    callback.current?.(JSON.parse(serialized));
  }, [serialized]);
}
