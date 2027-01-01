import PropTypes from "prop-types";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PiCopyBold } from "react-icons/pi";
import WidgetHandles from "./WidgetHandles";
import useBoardWidget, { useReport } from "../../hooks/useBoardWidget";
import { useI18n } from "../../i18n";

// A square paper note, slightly askew, in handwriting. The letters shrink as more is
// written, so the text always fits the paper. The bar under a selected note changes its
// colour, makes a copy or removes it.

export const noteColors = [
  ["table.color.yellow", "#fde68a"],
  ["table.color.pink", "#fbcfe8"],
  ["table.color.blue", "#bae6fd"],
  ["table.color.green", "#bbf7d0"],
  ["table.color.purple", "#ddd6fe"],
  ["sticky.orange", "#fed7aa"],
];

const FONT = "Caveat, 'Comic Neue', cursive";

export default function StickyNote({ initial, fresh = false, onChange, onDelete, onCopy }) {
  const { t } = useI18n();
  const [text, setText] = useState(initial.text ?? "");
  const [size, setSize] = useState(initial.size ?? 220);
  const [color, setColor] = useState(initial.color ?? noteColors[0][1]);
  const [tilt] = useState(() => initial.tilt ?? Math.round((Math.random() * 6 - 3) * 10) / 10);
  const [fontSize, setFontSize] = useState(32);
  // The handwriting font may arrive after the first paint; the fit is measured again then.
  const [fontReady, setFontReady] = useState(false);
  const textareaRef = useRef(null);
  const { position, selected, setSelected, widgetProps, startResize } = useBoardWidget({ x: initial.x, y: initial.y }, (w, h) => {
    setSize(Math.round(Math.max(120, Math.min(640, Math.max(w, h)))));
  });

  useReport({ x: position.x, y: position.y, size, color, tilt, text }, onChange);

  // Biggest letters (up to a fifth of the note) at which the words still fit.
  useLayoutEffect(() => {
    const area = textareaRef.current;
    if (!area) return;
    const room = size - 36;
    let next = Math.round(size / 5);
    area.style.fontSize = `${next}px`;
    // A word wider than the paper also counts as not fitting, so words are never split.
    while (next > 14 && (area.scrollHeight > room || area.scrollWidth > area.clientWidth + 1)) {
      next -= 2;
      area.style.fontSize = `${next}px`;
    }
    setFontSize(next);
  }, [text, size, fontReady]);

  useEffect(() => {
    let live = true;
    document.fonts?.load("32px Caveat").then(() => live && setFontReady(true)).catch(() => {});
    return () => { live = false; };
  }, []);

  return (
    <div {...widgetProps} data-layer="texts" className="board-widget sticky-note z-[6]" data-selected={selected}
      style={{ left: position.x, top: position.y, width: size, height: size, "--note": color, "--tilt": `${tilt}deg` }}>
      <div className="sticky-paper">
        <textarea ref={textareaRef} className="sticky-text" autoFocus={fresh} value={text} spellCheck={false} placeholder={t("sticky.placeholder")}
          aria-label={t("sticky.label")} style={{ fontFamily: FONT, fontSize }}
          onFocus={() => setSelected(true)} onChange={(event) => setText(event.target.value)} />
      </div>
      {selected && (
        <>
          <WidgetHandles label={t("sticky.label")} onDelete={onDelete} startResize={startResize} showMove />
          <div className="sticky-bar">
            {noteColors.map(([label, value]) => (
              <button key={value} type="button" className="shape-swatch" aria-pressed={color === value} style={{ background: value }}
                aria-label={t(label)} title={t(label)} onClick={() => setColor(value)} />
            ))}
            <button type="button" className="shape-tool" aria-label={t("shapes.copy")} title={t("shapes.copy")}
              onClick={() => onCopy({ x: position.x, y: position.y, size, color, text })}>
              <PiCopyBold aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

StickyNote.propTypes = {
  initial: PropTypes.shape({ x: PropTypes.number.isRequired, y: PropTypes.number.isRequired }).isRequired,
  onChange: PropTypes.func,
  onDelete: PropTypes.func.isRequired,
  onCopy: PropTypes.func.isRequired,
  fresh: PropTypes.bool,
};
