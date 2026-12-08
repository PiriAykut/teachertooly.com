import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Brings the block named in the address (#id of its heading) into view and marks it. Blocks
// above it may still be loading and push it down, so it is followed for a moment, until the
// reader scrolls or touches the page.
export default function useHashFocus() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!hash) return undefined;
    let marked = null;
    const show = () => {
      const block = document.getElementById(hash.slice(1))?.closest("section");
      if (!block) return;
      if (block !== marked) {
        marked?.removeAttribute("data-focused");
        marked = block;
        block.setAttribute("data-focused", "");
        block.setAttribute("tabindex", "-1");
        block.focus({ preventScroll: true });
      }
      block.scrollIntoView({ block: "center" });
    };
    const timer = setInterval(show, 200);
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    const stop = () => {
      clearInterval(timer);
      events.forEach((name) => window.removeEventListener(name, stop));
    };
    events.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    const done = setTimeout(stop, 2500);
    show();
    return () => {
      stop();
      clearTimeout(done);
      marked?.removeAttribute("data-focused");
    };
  }, [hash, key]);
}
