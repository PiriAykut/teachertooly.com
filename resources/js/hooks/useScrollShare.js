import { useEffect, useRef } from "react";
import useLookShare from "../modules/kit/lookShare";

// Where a page with scroll bars stands goes to the other screens, as parts of the way: { x, y } from 0
// to 1. Each screen has its own size. `key` null: nothing is shared.
export default function useScrollShare(key, frameRef, on = true) {
  const wanted = useRef(null);
  // What this hook does itself is not the reader's own scrolling.
  const quiet = useRef(0);
  const go = () => {
    const frame = frameRef.current;
    if (!frame || !wanted.current) return;
    quiet.current = performance.now() + 250;
    frame.scrollLeft = wanted.current.x * (frame.scrollWidth - frame.clientWidth);
    frame.scrollTop = wanted.current.y * (frame.scrollHeight - frame.clientHeight);
  };
  const tell = useLookShare(key, (value) => {
    if (![value?.x, value?.y].every(Number.isFinite)) return;
    wanted.current = value;
    go();
  });
  const latest = useRef(go);
  latest.current = go;
  useEffect(() => {
    const frame = frameRef.current;
    if (!on || !key || !frame) return undefined;
    const part = (at, all) => (all > 1 ? Math.round((at / all) * 1e4) / 1e4 : 0);
    const moved = () => {
      if (performance.now() < quiet.current) return;
      wanted.current = null;
      tell({ x: part(frame.scrollLeft, frame.scrollWidth - frame.clientWidth), y: part(frame.scrollTop, frame.scrollHeight - frame.clientHeight) });
    };
    frame.addEventListener("scroll", moved, { passive: true });
    // Another page or size: the place that was asked for stays in view.
    const watch = new ResizeObserver(() => latest.current());
    for (const one of frame.children) watch.observe(one);
    latest.current();
    return () => { frame.removeEventListener("scroll", moved); watch.disconnect(); };
  }, [key, on, frameRef, tell]);
}
