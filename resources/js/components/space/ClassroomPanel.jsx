import PropTypes from "prop-types";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PiArrowsInSimpleBold, PiCornersOutBold, PiSidebarSimpleBold, PiXBold } from "react-icons/pi";
import useBoardWidget from "../../hooks/useBoardWidget";
import usePanelFit from "../../hooks/usePanelFit";
import { useI18n } from "../../i18n";
import { moduleTools } from "../../modules/registry";
import { offerSide, setSide, SIDE, sideLikely, useSide, useSideable } from "../../modules/side";
import { useMirror } from "../../pair";
import { freeSpot } from "./freeSpot";

// Older tools made of one large display with the settings after it; the newer ones say it themselves.
const sideTools = new Set(["timer", "stopwatch", "classclock", "metronome", "volumemeter", "table", "timetable", "dayboard"]);
const newTools = new Set(moduleTools.map((tool) => tool.id));
// The panels on the board now: key -> {x, w}.
const open = new Map();

export default function ClassroomPanel({ label, Icon, shareKey, kind, initialWidth = 368, tall = false, scales = false, index, inset, layout, layer, front, onFocus, onClose, children }) {
  const { t } = useI18n();
  const id = shareKey.replace("panel:", "");
  const sideable = useSideable(id);
  const side = useSide(id) && sideable;
  useLayoutEffect(() => (sideTools.has(id) ? offerSide(id) : undefined), [id]);
  const [width, setWidth] = useState(initialWidth);
  // Panels open side by side so one never hides another; extra rows step down
  // just far enough to leave the row above's title bar reachable.
  const [start] = useState(() => {
    // A dock on the side takes a strip of the board; panels open beside it.
    const left = inset?.left ?? 0;
    const columns = Math.max(1, Math.floor((window.innerWidth - 16 - left - (inset?.right ?? 0)) / 384));
    const row = Math.floor(index / columns);
    // Lower rows never start so low that a tall tool would open cut short above the dock.
    // A tall tool always opens just under the header, where it has the most room.
    const usual = { x: left + 16 + (index % columns) * 384 + (row % 2) * 24, y: tall ? 88 : Math.min(88 + row * 60, Math.max(88, window.innerHeight - 640)) };
    const wide = initialWidth + ((newTools.has(id) || sideTools.has(id)) && sideLikely(id) ? SIDE : 0);
    const spot = freeSpot(usual, wide, [...open].filter(([key]) => key !== shareKey).map(([, one]) => one), left + 16, window.innerWidth - 16 - (inset?.right ?? 0));
    // Noted at once: after a reload all panels open together.
    open.set(shareKey, { x: spot.x, w: wide });
    return tall ? { ...spot, y: 88 } : spot;
  });
  const [maxHeight, setMaxHeight] = useState(null);
  // Only a panel resized by hand has a height of its own; until then it fits its content.
  const [height, setHeight] = useState(null);
  // Put somewhere by hand: it may then stand lower than where tools open.
  const [moved, setMoved] = useState(false);
  const { position, setPosition, widgetProps, startResize } = useBoardWidget(start, (next, tallness) => {
    // A list a tool opens at its side comes on top of the panel's own width (--panel-extra).
    const extra = parseFloat(getComputedStyle(widgetProps.ref.current).getPropertyValue("--panel-extra")) || 0;
    setWidth(Math.max(280, next - extra));
    setHeight(Math.max(180, Math.round(tallness)));
    setMaxHeight(null);
  }, () => setMoved(true));
  useEffect(() => {
    open.set(shareKey, { x: position.x, w: width + (side ? SIDE : 0) });
    return () => { open.delete(shareKey); };
  }, [shareKey, position.x, width, side]);
  // The tool alone on the whole screen.
  const [full, setFull] = useState(false);
  useEffect(() => {
    const follow = () => setFull(document.fullscreenElement === widgetProps.ref.current);
    document.addEventListener("fullscreenchange", follow);
    return () => document.removeEventListener("fullscreenchange", follow);
    // widgetProps.ref is a stable ref object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const toggleFull = () => {
    if (full) document.exitFullscreen().catch(() => {});
    else widgetProps.ref.current.requestFullscreen().catch(() => {});
  };

  usePanelFit(widgetProps.ref, scales && (height !== null || full), (initialWidth ?? 368) - 32 + (side ? SIDE : 0), side ? 592 : 0);

  // Paired devices keep each tool in the same place and size.
  useMirror(shareKey, { x: position.x, y: position.y, w: width, h: height, m: moved }, (shared) => {
    setPosition({ x: shared.x, y: shared.y });
    setWidth(shared.w);
    setHeight(shared.h ?? null);
    setMoved(shared.m === true);
  });

  // "Arrange tools" hands every open panel a tile; each one moves and sizes itself to it.
  useEffect(() => {
    if (!layout) return;
    setPosition({ x: layout.x, y: layout.y });
    setWidth(layout.w);
    setHeight(null);
    setMaxHeight(layout.h);
    setMoved(false);
    // Only a new arrangement (a new version number) should move the panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout?.version]);
  const { onPointerDown, ...panelProps } = widgetProps;

  // A panel that is little more than its title bar (a tool shrunk, or squeezed into a small
  // tile) has no room for the corner grip: it would lie over the buttons.
  const [compact, setCompact] = useState(false);
  useLayoutEffect(() => {
    const panel = widgetProps.ref.current;
    if (!panel || typeof ResizeObserver === "undefined") return undefined;
    const measure = () => {
      setCompact(panel.offsetHeight < 120);
      // Not on the whole screen: that is not its height on the board.
      if (document.fullscreenElement !== panel) panel.style.setProperty("--panel-tall", `${panel.offsetHeight}px`);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(panel);
    return () => watch.disconnect();
    // widgetProps.ref is a stable ref object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Clean view: when nobody is using the panel, its buttons, labels and title bar fade
  // away and only the tool itself (clock, timer digits, wheel…) stays. A mouse brings
  // them back by hovering; on a touch board, a tap does, and they stay for a few seconds.
  // Settings at the side stay in view when nobody is at the tool; only large displays (a clock, a
  // timer) and tools with their settings below are left with what they show.
  const steady = side && !sideTools.has(id);
  const [resting, setIdle] = useState(false);
  const idle = resting && !steady;
  const idleTimer = useRef(null);
  const hovering = useRef(false);
  const sleepIn = useCallback((delay) => {
    clearTimeout(idleTimer.current);
    if (delay == null) return;
    idleTimer.current = setTimeout(() => {
      const panel = widgetProps.ref.current;
      // Never hide while someone is typing or choosing something inside it.
      if (hovering.current || panel?.contains(document.activeElement)) return;
      setIdle(true);
    }, delay);
    // widgetProps.ref is a stable ref object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const wake = (delay) => {
    setIdle(false);
    sleepIn(delay);
  };

  useEffect(() => {
    sleepIn(3000);
    return () => clearTimeout(idleTimer.current);
  }, [sleepIn]);

  // Some tools are all controls: with those hidden only an empty white strip would be left,
  // so the title bar stays instead, with the icon, the name and the close button.
  const [bare, setBare] = useState(false);
  useLayoutEffect(() => {
    if (!idle) {
      setBare(false);
      return;
    }
    const content = widgetProps.ref.current?.querySelector(".classroom-panel-content");
    if (!content) return;
    const measure = () => {
      const shown = [...content.querySelectorAll("svg, canvas, img, video, iframe, input, textarea, meter, progress")]
        .some((el) => el.getBoundingClientRect().height > 24);
      // A short line of text on its own (a hint, a count) says nothing without the tool's name.
      setBare(content.offsetHeight < 56 || (content.offsetHeight < 120 && !shown));
    };
    measure();
    // What a tool shows can arrive later (a file being read, a change from the phone):
    // look again, with the content back in view.
    let frame = 0;
    let due = 0;
    let looked = 0;
    const again = () => {
      due = 0;
      looked = performance.now();
      setBare(false);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    // A tool that moves may change on every frame; a few looks a second are enough.
    const watch = new MutationObserver(() => {
      if (!due) due = setTimeout(again, Math.max(0, looked + 300 - performance.now()));
    });
    watch.observe(content, { childList: true, subtree: true });
    return () => {
      watch.disconnect();
      clearTimeout(due);
      cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idle]);

  return (
    <section
      {...panelProps}
      aria-label={label}
      className="classroom-panel"
      data-tool={id}
      data-layer={kind}
      data-front={front}
      data-side={(side && sideTools.has(id)) || undefined}
      data-idle={idle}
      data-bare={idle && bare}
      data-compact={compact}
      data-sized={height !== null}
      data-moved={moved}
      data-arranged={maxHeight !== null}
      style={{ "--panel-x": `${position.x}px`, "--panel-y": `${position.y}px`, "--panel-w": `${width}px`, "--panel-h": `${height}px`,
        // One made big by hand lies over the dock, so its own buttons and corner stay in reach.
        zIndex: front && height !== null ? 51 : layer, ...(maxHeight ? { maxHeight } : {}) }}
      onPointerDownCapture={(event) => {
        onFocus();
        if (event.pointerType !== "mouse") wake(4000);
      }}
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        hovering.current = true;
        wake(null);
      }}
      onPointerMove={(event) => {
        panelProps.onPointerMove?.(event);
        if (event.pointerType === "mouse" && idle) wake(null);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        hovering.current = false;
        sleepIn(1000);
      }}
      onFocusCapture={() => {
        onFocus();
        wake(null);
      }}
      onBlurCapture={() => sleepIn(1500)}
    >
      {/* No visible title: the tool speaks for itself. The bar stays as the place to grab
          and close it; the name is still there for screen readers and as a tooltip. */}
      <header className="classroom-panel-header" onPointerDown={onPointerDown} title={`${label} · ${t("board.dragToMove")}`}>
        <Icon className="shrink-0 text-2xl text-brand-600" aria-hidden="true" />
        <h2 className={idle && bare ? "min-w-0 truncate font-semibold" : "sr-only"}>{label}</h2>
        <span className="panel-grip" aria-hidden="true" />
        {sideable && (
          <button type="button" className="icon-button panel-side" aria-pressed={side} aria-label={t(side ? "side.below" : "side.right")} title={t(side ? "side.below" : "side.right")} onClick={() => setSide(id, !side)}>
            <PiSidebarSimpleBold className="-scale-x-100 rtl:scale-x-100" aria-hidden="true" />
          </button>
        )}
        {document.fullscreenEnabled && (
          <button type="button" className="icon-button" aria-pressed={full} aria-label={t(full ? "board.exitFullscreen" : "board.fullscreen")}
            title={t(full ? "board.exitFullscreen" : "board.fullscreen")} onClick={toggleFull}>
            {full ? <PiArrowsInSimpleBold aria-hidden="true" /> : <PiCornersOutBold aria-hidden="true" />}
          </button>
        )}
        <button type="button" className="icon-button" aria-label={t("common.closeNamed", { name: label })} title={t("common.close")} onClick={onClose}>
          <PiXBold aria-hidden="true" />
        </button>
      </header>
      <div className="classroom-panel-content">{children}</div>
      <div className="classroom-panel-resize" aria-hidden="true" title={t("board.dragToResize")} onPointerDown={startResize} />
    </section>
  );
}

ClassroomPanel.propTypes = {
  label: PropTypes.string.isRequired,
  shareKey: PropTypes.string.isRequired,
  kind: PropTypes.string,
  Icon: PropTypes.elementType.isRequired,
  initialWidth: PropTypes.number,
  tall: PropTypes.bool,
  scales: PropTypes.bool,
  index: PropTypes.number.isRequired,
  inset: PropTypes.shape({ left: PropTypes.number, right: PropTypes.number }),
  layout: PropTypes.shape({ x: PropTypes.number, y: PropTypes.number, w: PropTypes.number, h: PropTypes.number, version: PropTypes.number }),
  layer: PropTypes.number.isRequired,
  front: PropTypes.bool.isRequired,
  onFocus: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  children: PropTypes.node.isRequired,
};
