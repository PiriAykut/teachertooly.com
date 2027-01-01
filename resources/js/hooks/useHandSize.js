import { useEffect, useRef } from "react";
import { onTwoFingers, onWheel, wheelBy } from "../modules/kit/hands";

// Two fingers, or the wheel with Ctrl, enlarge a page in a frame with scroll bars; the wheel alone
// scrolls it. `set(step)` is told the size that `choose(times)` makes of what the hand asks for, and
// `size` is how large the page is now. `set` null: off. The place under the hand stays there.
export default function useHandSize(frameRef, set, size, choose) {
  const latest = useRef({});
  latest.current = { set, size, choose };
  const on = Boolean(set);
  useEffect(() => {
    const frame = frameRef.current;
    if (!on || !frame) return undefined;
    let start = 1, told = null, spot = null, wheel = { at: -Infinity, by: 1 };
    const place = ({ clientX, clientY }) => {
      const box = frame.getBoundingClientRect(), scale = box.width / frame.offsetWidth || 1;
      return { x: (clientX - box.left) / scale, y: (clientY - box.top) / scale };
    };
    // As a part of the page, which is drawn anew in another size a moment later.
    const hold = (event) => {
      const { x, y } = place(event);
      spot = { x, y, across: (frame.scrollLeft + x) / frame.scrollWidth, along: (frame.scrollTop + y) / frame.scrollHeight, until: performance.now() + 1200 };
    };
    const back = () => {
      if (!spot || performance.now() > spot.until) return;
      frame.scrollLeft = spot.across * frame.scrollWidth - spot.x;
      frame.scrollTop = spot.along * frame.scrollHeight - spot.y;
    };
    const ask = (by) => {
      const next = latest.current.choose(start * by);
      if (next === told) return;
      told = next;
      if (spot) spot.until = performance.now() + 1200;
      latest.current.set(next);
    };
    const begin = (event) => { start = latest.current.size; told = null; hold(event); };
    const offFingers = onTwoFingers(frame, {
      start: begin,
      move: ({ to, by }) => { Object.assign(spot, place(to), { until: performance.now() + 1200 }); ask(by); back(); },
    });
    const offWheel = onWheel(frame, (event) => {
      if (!event.ctrlKey && !event.metaKey) { spot = null; return false; }
      if (event.timeStamp - wheel.at > 400) { wheel.by = 1; begin(event); }
      wheel.at = event.timeStamp;
      wheel.by = Math.max(0.2, Math.min(5, wheel.by * wheelBy(event)));
      ask(wheel.by);
      return true;
    });
    const watch = new ResizeObserver(back);
    for (const one of frame.children) watch.observe(one);
    return () => { offFingers(); offWheel(); watch.disconnect(); };
  }, [on, frameRef]);
}
