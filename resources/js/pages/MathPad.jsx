import { useEffect, useRef, useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiPencilSimpleBold, PiPlayFill } from "react-icons/pi";
import { useI18n } from "../i18n";
import { useShare } from "../pair";
import { loadSaved, save } from "../utils/words";
import { toMathML } from "../utils/mathExpr";
import { boardWords } from "./boardWords";

// Formulas written in plain keys and shown typeset (the browser's own MathML), all at once
// or one line at a time.

const storageKey = "ftt-mathpad";
// [what the key shows, what it writes]
const keys = [["√", "sqrt()"], ["x²", "^2"], ["xⁿ", "^"], ["a⁄b", "()/()"], ["π", "pi"], ["±", "+-"], ["≤", "<="], ["≥", ">="], ["≠", "!="], ["×", "×"], ["÷", "÷"], ["∑", "sum_(i=1)^n "], ["∫", "int_a^b "], ["∞", "infinity"]];

export default function MathPad() {
  const { lang } = useI18n();
  const words = boardWords(lang);
  const [saved] = useState(() => loadSaved(storageKey));
  const [text, setText] = useState(saved.text ?? "");
  const [editing, setEditing] = useState(saved.editing ?? true);
  // How many lines are in view when going step by step; 0 shows them all.
  const [shown, setShown] = useState(saved.shown ?? 0);
  useShare("tool:mathpad", { text, editing, shown }, { text: setText, editing: setEditing, shown: setShown });
  useEffect(() => save(storageKey, { text, editing, shown }), [text, editing, shown]);
  const box = useRef(null);

  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 40);

  const insert = (piece) => {
    const field = box.current;
    const from = field.selectionStart;
    const next = text.slice(0, from) + piece + text.slice(field.selectionEnd);
    setText(next);
    // The cursor goes inside the first empty brackets, else after what was written.
    const gap = piece.indexOf("()");
    const to = from + (gap >= 0 ? gap + 1 : piece.length);
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(to, to);
    });
  };

  if (editing || !lines.length) {
    return (
      <form className="tool-stack" onSubmit={(event) => { event.preventDefault(); if (lines.length) setEditing(false); }}>
        <div className="math-keys">
          {keys.map(([label, piece]) => (
            <button key={label} type="button" onClick={() => insert(piece)}>{label}</button>
          ))}
        </div>
        <label className="tool-stack">
          <span className="field-label">{words("formulas")}</span>
          <textarea ref={box} className="tool-input word-list-input" dir="ltr" value={text} spellCheck={false}
            placeholder={words("formulasPlaceholder")} onChange={(event) => setText(event.target.value)} />
        </label>
        {lines.length > 0 && <div className="math-preview" dangerouslySetInnerHTML={{ __html: toMathML(lines.at(-1)) }} />}
        <p className="tool-hint">{words("mathHint")}</p>
        <button className="primary-button" disabled={!lines.length}>
          <PiPlayFill aria-hidden="true" />
          {words("show")}
        </button>
      </form>
    );
  }

  const count = shown ? Math.min(shown, lines.length) : lines.length;
  return (
    <div className="tool-stack">
      <div className="math-lines">
        {lines.slice(0, count).map((line, i) => (
          // toMathML escapes everything that was typed.
          <div key={i} dangerouslySetInnerHTML={{ __html: toMathML(line) }} />
        ))}
      </div>
      <div className="tool-actions">
        {lines.length > 1 && (
          <>
            <button type="button" className="secondary-button" aria-pressed={shown > 0} onClick={() => setShown(shown ? 0 : 1)}>
              {words(shown ? "all" : "step")}
            </button>
            {shown > 0 && (
              <>
                <button type="button" className="secondary-button px-3" aria-label={words("prev")} disabled={count <= 1} onClick={() => setShown(count - 1)}>
                  <PiArrowLeftBold className="rtl-flip" aria-hidden="true" />
                </button>
                <button type="button" className="primary-button" disabled={count >= lines.length} onClick={() => setShown(count + 1)}>
                  <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
                  {words("next")} {count}/{lines.length}
                </button>
              </>
            )}
          </>
        )}
        <button type="button" className="secondary-button px-3" aria-label={words("edit")} title={words("edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
