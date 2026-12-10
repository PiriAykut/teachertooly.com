import PropTypes from "prop-types";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// The toolbar's name labels: when the mouse rests on a tool (or the keyboard reaches it), its
// name shows beside it at once, without the browser's slow tooltip. Moving along the bar the
// label follows straight away. Touch screens get none, as there a long press arranges the bar.
// It sits outside the bar (which scrolls and clips), above it, or beside it when the bar is
// on the left or the right. The name comes from each tool's aria-label (or data-tip).
export default function DockTip({ frameRef, side, hint = null }) {
  const [tip, setTip] = useState(null); // { text, hint, box }
  const tipRef = useRef(null);
  const [shift, setShift] = useState(0);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    let timer = null;
    let open = false;
    const itemOf = (target) => {
      const item = target?.closest?.(".dock-item");
      return item && frame.contains(item) && !item.hasAttribute("data-editing") ? item : null;
    };
    const show = (item, now) => {
      clearTimeout(timer);
      const run = () => {
        // data-tip, when a tool has one, says a little more than its name (a shortcut).
        const text = item.dataset.tip ?? item.getAttribute("aria-label");
        if (!text) return;
        open = true;
        // Only the tools themselves can be held to arrange the bar.
        setTip({ text, hint: item.classList.contains("dock-all") ? null : hint, box: item.getBoundingClientRect() });
      };
      if (now || open) run();
      else timer = setTimeout(run, 250);
    };
    const hide = () => {
      clearTimeout(timer);
      open = false;
      setTip(null);
    };
    const over = (event) => {
      if (event.pointerType !== "mouse") return;
      const item = itemOf(event.target);
      if (item) show(item);
    };
    const out = (event) => {
      if (event.pointerType !== "mouse") return;
      if (!itemOf(event.relatedTarget)) hide();
    };
    const focus = (event) => {
      const item = itemOf(event.target);
      if (item && event.target.matches(":focus-visible")) show(item, true);
    };
    frame.addEventListener("pointerover", over);
    frame.addEventListener("pointerout", out);
    frame.addEventListener("focusin", focus);
    frame.addEventListener("focusout", hide);
    frame.addEventListener("pointerdown", hide);
    frame.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      clearTimeout(timer);
      frame.removeEventListener("pointerover", over);
      frame.removeEventListener("pointerout", out);
      frame.removeEventListener("focusin", focus);
      frame.removeEventListener("focusout", hide);
      frame.removeEventListener("pointerdown", hide);
      frame.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [frameRef, hint]);

  // Kept inside the window: a label near the edge slides in instead of being cut off.
  useLayoutEffect(() => {
    if (!tip || !tipRef.current) return;
    const box = tipRef.current.getBoundingClientRect();
    const room = 8;
    if (box.left - shift < room) setShift(room - (box.left - shift));
    else if (box.right - shift > window.innerWidth - room) setShift(window.innerWidth - room - (box.right - shift));
    else if (shift) setShift(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tip]);

  if (!tip) return null;
  const { box } = tip;
  const gap = 10;
  const place = side === "left"
    ? { left: box.right + gap, top: box.top + box.height / 2, translate: "0 -50%" }
    : side === "right"
      ? { left: box.left - gap, top: box.top + box.height / 2, translate: "-100% -50%" }
      : { left: box.left + box.width / 2 + (side === "bottom" ? shift : 0), top: box.top - gap, translate: "-50% -100%" };
  return createPortal(
    <div ref={tipRef} className="dock-tip" data-side={side} role="tooltip" style={place}>
      <b>{tip.text}</b>
      {tip.hint && <small>{tip.hint}</small>}
    </div>,
    document.fullscreenElement ?? document.body,
  );
}

DockTip.propTypes = {
  frameRef: PropTypes.shape({ current: PropTypes.any }).isRequired,
  side: PropTypes.oneOf(["bottom", "left", "right"]).isRequired,
  hint: PropTypes.string,
};
