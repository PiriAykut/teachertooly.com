import { useLayoutEffect } from "react";

// With its settings at the side a tool's picture becomes as large as its column is high, so that
// only the settings scroll: a 3D model gets lower, anything else is made smaller as one piece (a
// scale, so nothing in it moves to another line). What would get too small to read, such as a long
// list, keeps its size and scrolls by itself.
const LEAST = 0.7;
const LOWEST = 240;

export default function useRoom(frame, stage, active) {
  useLayoutEffect(() => {
    const look = frame.current;
    const content = look?.closest(".classroom-panel-content");
    if (!active || !content) return undefined;
    const whole = () => {
      Object.assign(look.style, { scale: "", marginBottom: "", maxHeight: "", transformOrigin: "" });
      look.style.removeProperty("--scene-room");
    };
    const over = () => look.scrollHeight - look.clientHeight;
    const fit = () => {
      // A closer look is moved by hand; it keeps the size it has.
      if (look.hasAttribute("data-near")) return;
      const at = look.scrollTop;
      whole();
      // On the whole screen hooks/usePanelFit does this for the tool as a whole.
      if (content.dataset.fit || over() < 2) return;
      const model = look.querySelector(".kit-scene");
      if (model) {
        look.style.setProperty("--scene-room", `${Math.max(LOWEST, Math.floor(model.offsetHeight - over()))}px`);
        if (over() < 2) return;
      }
      const room = look.clientHeight;
      const full = look.scrollHeight;
      const scale = Math.floor((room / full) * 1000) / 1000;
      if (scale < LEAST) {
        look.scrollTop = at;
        return;
      }
      Object.assign(look.style, { scale: String(scale), transformOrigin: "top center", maxHeight: "none", marginBottom: `${Math.floor(full * (scale - 1))}px` });
    };
    const size = new ResizeObserver(fit);
    [content, stage.current].forEach((one) => size.observe(one));
    fit();
    return () => {
      size.disconnect();
      whole();
    };
  }, [frame, stage, active]);
}
