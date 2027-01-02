import { useLayoutEffect } from "react";

// A tool in a panel resized by hand, or on the whole screen, grows and shrinks as one piece:
// it is laid out near its usual width and then scaled to the room there is. A transform (not
// font sizes) keeps every part in proportion, and pointer positions stay right.

const MIN = 0.55;
const MAX = 3.5;

// `least`: a width the layout never goes below (settings at the side need two columns).
export default function usePanelFit(panel, active, base, least = 0) {
  useLayoutEffect(() => {
    const content = active && panel.current?.querySelector(".classroom-panel-content");
    if (!content) return undefined;
    let frame = 0;
    const narrow = Math.max(base * 0.8, least);
    // The tool's own height at the width in use: only a change of it needs a new scale.
    let last = null;

    const heightAt = (tool, width) => {
      Object.assign(tool.style, { width: `${width}px`, height: "auto" });
      return tool.offsetHeight;
    };

    const fit = (force) => {
      const tool = content.firstElementChild;
      if (!tool) return;
      const pad = getComputedStyle(content);
      const room = {
        w: content.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight),
        h: content.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom),
      };
      if (room.w <= 0 || room.h <= 0) return;
      content.dataset.fit = "true";
      const height = tool.style.height;
      if (!force && last?.tool === tool && heightAt(tool, last.width) === last.natural) {
        tool.style.height = height;
        return;
      }
      // The widest the layout may become, so that a wide screen scales it up instead of stretching it.
      const widthFor = (scale) => Math.min(room.w / scale, base * 1.45);
      // Narrower layouts are tried too: what is drawn from its width (a month, a clock) is then lower.
      const widthThatFits = (scale) => [1, base / widthFor(scale), narrow / widthFor(scale)]
        .map((part) => widthFor(scale) * Math.min(1, part))
        .find((width) => width >= narrow - 0.5 && heightAt(tool, width) * scale <= room.h);
      let scale;
      let width = widthThatFits(MIN);
      if (width) {
        let low = MIN;
        let high = MAX;
        for (let i = 0; i < 9; i += 1) {
          const middle = (low + high) / 2;
          const found = widthThatFits(middle);
          if (found) [low, width] = [middle, found];
          else high = middle;
        }
        scale = low;
      } else {
        // More than fits even small (a long list): keep it readable and let it scroll.
        scale = Math.max(MIN, Math.min(1, room.w / narrow));
        width = widthFor(scale);
      }
      const natural = heightAt(tool, width);
      last = { tool, width, natural };
      Object.assign(tool.style, {
        height: `${Math.max(natural, room.h / scale)}px`,
        transform: `scale(${scale})`,
        left: `${parseFloat(pad.paddingLeft) + Math.max(0, (room.w - width * scale) / 2)}px`,
        top: pad.paddingTop,
      });
    };

    let asked = 0;
    let due = 0;
    const later = (force) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { asked = performance.now(); fit(force); });
    };
    // A tool that moves changes on every frame, and each look at its height lays it all out again.
    const changed = () => {
      if (due) return;
      const wait = Math.max(0, asked + 250 - performance.now());
      if (!wait) { asked = performance.now(); later(false); } else due = setTimeout(() => { due = 0; later(false); }, wait);
    };
    const size = new ResizeObserver(() => later(true));
    size.observe(content);
    const changes = new MutationObserver(changed);
    changes.observe(content, { childList: true, characterData: true, subtree: true });
    const loaded = () => later(false);
    content.addEventListener("load", loaded, true);
    fit(true);

    return () => {
      clearTimeout(due);
      cancelAnimationFrame(frame);
      size.disconnect();
      changes.disconnect();
      content.removeEventListener("load", loaded, true);
      delete content.dataset.fit;
      const tool = content.firstElementChild;
      if (tool) ["width", "height", "transform", "left", "top"].forEach((name) => { tool.style[name] = ""; });
    };
  }, [panel, active, base, least]);
}
