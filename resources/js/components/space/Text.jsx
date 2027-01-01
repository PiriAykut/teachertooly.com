import PropTypes from "prop-types";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PiCaretDownBold, PiMinusBold, PiPlusBold, PiProhibitBold } from "react-icons/pi";
import useBoardWidget, { useReport } from "../../hooks/useBoardWidget";
import WidgetHandles from "./WidgetHandles";
import { useI18n } from "../../i18n";

const LINE_HEIGHT = 1.25;
const PADDING = 8;
// A box with a colour behind it gets more room, so it reads as a card or sticky note.
const CARD_PADDING = 18;

// Typefaces for board text, all with full Turkish support. `scale` evens out how
// big each one looks at the same size (handwriting fonts run small).
const boardFonts = [
  { id: "clear", family: "Lexend, 'Readex Pro', Onest, 'Noto Sans Devanagari', 'Noto Sans Bengali', 'Noto Sans JP', sans-serif", scale: 1 },
  { id: "reading", family: "Andika, sans-serif", scale: 1.05 },
  { id: "rounded", family: "Fredoka, sans-serif", scale: 1.05 },
  { id: "handwriting", family: "Caveat, cursive", scale: 1.3 },
  { id: "classic", family: "Merriweather, serif", scale: 0.95 },
];

// The pen colours, plus white for dark backgrounds and pictures.
const textColors = [
  ["black", "#1e293b"],
  ["red", "#dc2626"],
  ["orange", "#f59e0b"],
  ["green", "#16a34a"],
  ["blue", "#2563eb"],
  ["purple", "#9333ea"],
  ["white", "#ffffff"],
];

// Colours behind the text: sticky-note pastels, white for busy pictures, dark for chalk-style
// white text. Labels reuse the colour names the table and text pickers already have.
const backgroundColors = [
  ["table.color.yellow", "#fef08a"],
  ["table.color.pink", "#fbcfe8"],
  ["table.color.green", "#bbf7d0"],
  ["table.color.blue", "#bfdbfe"],
  ["table.color.purple", "#e9d5ff"],
  ["text.color.white", "#ffffff"],
  ["text.color.black", "#1e293b"],
];

const Text = ({ initialText, initialPosition, initialWidth, initialFontSize, initialFont = "clear", initialColor = "#1e293b", initialBackground = null, onChange, onDelete }) => {
  const { t } = useI18n();
  const [text, setText] = useState(initialText);
  const [width, setWidth] = useState(initialWidth);
  const [fontSize, setFontSize] = useState(initialFontSize);
  const [fontId, setFontId] = useState(initialFont);
  const [color, setColor] = useState(initialColor);
  const [background, setBackground] = useState(initialBackground);
  const padding = background ? CARD_PADDING : PADDING;
  // Which list under the toolbar is open: "font", "color", "background" or none.
  const [picker, setPicker] = useState(null);
  const toggle = (name) => setPicker((open) => (open === name ? null : name));
  const font = boardFonts.find((item) => item.id === fontId);
  const textareaRef = useRef(null);
  const lines = useRef(1);

  // The box is always exactly as tall as its text. Dragging the corner sets the
  // width and, from the height dragged to, how big the letters are.
  const { position, selected, setSelected, widgetProps, startResize } = useBoardWidget(initialPosition, (w, h) => {
    setWidth(Math.max(120, w));
    const perLine = (h - padding * 2) / lines.current / LINE_HEIGHT;
    setFontSize(Math.round(Math.max(16, Math.min(200, perLine))));
  });

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    textarea.style.height = "0px";
    textarea.style.height = `${textarea.scrollHeight}px`;
    lines.current = Math.max(1, Math.round(textarea.scrollHeight / (fontSize * LINE_HEIGHT)));
  }, [text, width, fontSize, fontId, background]);

  // Webfonts arrive after first paint; re-measure once they have, so the box fits.
  useEffect(() => {
    document.fonts?.load(`${fontSize}px ${font.family}`).then(() => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      textarea.style.height = "0px";
      textarea.style.height = `${textarea.scrollHeight}px`;
    });
  }, [font, fontSize]);

  useReport({ text, x: position.x, y: position.y, width, fontSize, fontId, color, background }, onChange);

  // A note left empty would be invisible and impossible to find again, so it
  // removes itself once the teacher moves on. A restored note starts out unselected.
  const wasSelected = useRef(false);
  useEffect(() => {
    if (!selected) setPicker(null);
    if (wasSelected.current && !selected && !text.trim()) onDelete();
    wasSelected.current = selected;
  }, [selected, text, onDelete]);

  return (
    <div
      {...widgetProps}
      data-layer="texts"
      className={`board-widget z-[4] ${background ? "text-card" : selected ? "bg-white/90" : ""}`}
      data-selected={selected}
      style={{ left: position.x, top: position.y, width, padding, backgroundColor: background ?? undefined }}
    >
      <textarea
        ref={textareaRef}
        autoFocus={!initialText}
        rows={1}
        aria-label={t("widget.boardText")}
        placeholder={t("widget.typeHere")}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onFocus={() => setSelected(true)}
        style={{ fontSize: fontSize * font.scale, lineHeight: LINE_HEIGHT, fontFamily: font.family, color }}
        className="block w-full resize-none overflow-hidden border-none bg-transparent p-0 font-medium outline-none placeholder:text-slate-400"
      />
      {selected && (
        <>
          <WidgetHandles label={t("widget.text")} onDelete={onDelete} startResize={startResize} showMove />
          {/* One slim row: font, size, text colour, background. A choice that needs a list
              opens it just under the row, one at a time. */}
          <div className="text-toolbar" onPointerDown={(event) => event.preventDefault()}>
            <div className="text-toolbar-row">
              <button type="button" className="text-tool text-tool-font" aria-expanded={picker === "font"} title={t("text.font")}
                style={{ fontFamily: font.family }} onClick={() => toggle("font")}>
                {t(`text.font.${fontId}`)}
                <PiCaretDownBold className="text-xs opacity-60" aria-hidden="true" />
              </button>
              <span className="text-tool-divider" aria-hidden="true" />
              <button type="button" className="text-tool" aria-label={t("text.smaller")} title={t("text.smaller")} disabled={fontSize <= 16}
                onClick={() => setFontSize((size) => Math.max(16, Math.round(size / 1.2)))}>
                <PiMinusBold aria-hidden="true" />
              </button>
              <span className="min-w-[2.25rem] text-center text-sm font-semibold tabular-nums text-slate-600" aria-live="polite">{fontSize}</span>
              <button type="button" className="text-tool" aria-label={t("text.bigger")} title={t("text.bigger")} disabled={fontSize >= 200}
                onClick={() => setFontSize((size) => Math.min(200, Math.round(size * 1.2)))}>
                <PiPlusBold aria-hidden="true" />
              </button>
              <span className="text-tool-divider" aria-hidden="true" />
              <button type="button" className="text-tool" aria-expanded={picker === "color"} aria-label={t("text.color")} title={t("text.color")}
                onClick={() => toggle("color")}>
                <span className="text-tool-letter" style={{ "--swatch": color }}>A</span>
              </button>
              <button type="button" className="text-tool" aria-expanded={picker === "background"} aria-label={t("text.background")} title={t("text.background")}
                onClick={() => toggle("background")}>
                <span className="text-tool-fill" style={{ background: background ?? undefined }} data-empty={!background}>
                  {!background && <PiProhibitBold aria-hidden="true" />}
                </span>
              </button>
            </div>
            {picker === "font" && (
              <div className="text-toolbar-panel" role="radiogroup" aria-label={t("text.font")}>
                {boardFonts.map(({ id, family, scale }) => (
                  <button key={id} type="button" role="radio" aria-checked={fontId === id}
                    className="text-font-option" style={{ fontFamily: family, fontSize: `${scale}rem` }}
                    onClick={() => {
                      setFontId(id);
                      setPicker(null);
                    }}>
                    {t(`text.font.${id}`)}
                  </button>
                ))}
              </div>
            )}
            {picker === "color" && (
              <div className="text-toolbar-panel" role="group" aria-label={t("text.color")}>
                {textColors.map(([key, value]) => (
                  <button key={key} type="button" className="ink-swatch" aria-label={t(`text.color.${key}`)} title={t(`text.color.${key}`)}
                    aria-pressed={color === value} onClick={() => setColor(value)}>
                    <span style={{ backgroundColor: value }} />
                  </button>
                ))}
                <input type="color" aria-label={t("draw.customColor")} title={t("draw.customColor")} value={color}
                  className="color-well ms-1" onChange={(event) => setColor(event.target.value)} />
              </div>
            )}
            {picker === "background" && (
              <div className="text-toolbar-panel" role="group" aria-label={t("text.background")}>
                <button type="button" className="ink-swatch" aria-label={t("text.noBackground")} title={t("text.noBackground")}
                  aria-pressed={!background} onClick={() => setBackground(null)}>
                  <span className="grid place-items-center bg-white text-slate-400"><PiProhibitBold aria-hidden="true" /></span>
                </button>
                {backgroundColors.map(([key, value]) => (
                  <button key={value} type="button" className="ink-swatch" aria-label={t(key)} title={t(key)}
                    aria-pressed={background === value}
                    onClick={() => {
                      setBackground(value);
                      // Dark card, light letters; light card, dark letters.
                      if (value === "#1e293b" && color === "#1e293b") setColor("#ffffff");
                      if (value !== "#1e293b" && color === "#ffffff") setColor("#1e293b");
                    }}>
                    <span className="rounded-lg" style={{ backgroundColor: value }} />
                  </button>
                ))}
                <input type="color" aria-label={t("text.customBackground")} title={t("text.customBackground")} value={background ?? "#fef08a"}
                  className="color-well ms-1" onChange={(event) => setBackground(event.target.value)} />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

Text.propTypes = {
  initialText: PropTypes.string.isRequired,
  initialPosition: PropTypes.object.isRequired,
  initialWidth: PropTypes.number.isRequired,
  initialFontSize: PropTypes.number.isRequired,
  initialFont: PropTypes.string,
  initialColor: PropTypes.string,
  initialBackground: PropTypes.string,
  onChange: PropTypes.func,
  onDelete: PropTypes.func.isRequired,
};

export default Text;
