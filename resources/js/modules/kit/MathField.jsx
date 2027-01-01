/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiBackspaceBold, PiKeyboardBold, PiTrashBold } from "react-icons/pi";
import { toMathML, whyNot } from "../../utils/mathExpr";
import { IconButton } from "./ui";
import Strip from "./Strip";
import { useWords } from "./useTool";

// A function of x is written here: typed, or pressed on keys that say what they do (a board has no
// keyboard). Below it stands what was understood, as it is written in a book, or what is wrong.
const words = {
  keys: ["Matematik Tuşları", "Maths Keys"], ready: ["Hazır", "Ready-Made"], back: ["Sil", "Delete"], clear: ["Tümünü Sil", "Clear All"], left: ["İmleci Sola Al", "Move Left"], right: ["İmleci Sağa Al", "Move Right"],
  empty: ["Bir fonksiyon yazın. Örneğin: x^2 - 4", "Write a function, for example x^2 - 4"],
  word: ["“{piece}” tanınmadı. Değişken x olmalı; kök için sqrt ya da √ kullanın.", "“{piece}” is not known. The variable is x; for a root use sqrt or √."],
  end: ["Burada bir şey eksik: bir sayı ya da x bekleniyor.", "Something is missing here: a number or x is expected."],
  relation: ["“{piece}” kullanılamaz; yalnızca fonksiyonun kendisini yazın.", "“{piece}” cannot be used; write only the function itself."],
  mark: ["“{piece}” işareti anlaşılamadı.", "The sign “{piece}” could not be read."],
  open: ["Bir parantez açık kaldı: “)” ekleyin.", "A bracket is still open: add “)”."],
  close: ["Fazladan bir “)” var.", "There is one “)” too many."],
  other: ["Bu ifade anlaşılamadı.", "This could not be read."],
};
// [what stands on the key, what it writes]. "|" is where the cursor goes, "#" takes what was selected.
const KEYS = [["x", "x"], ["x²", "^2"], ["xⁿ", "^(#|)"], ["a⁄b", "(#|)/()"], ["√", "sqrt(#|)"], ["ⁿ√", "root(3, #|)"], ["|x|", "abs(#|)"], ["(", "("], [")", ")"], ["π", "pi"], ["sin", "sin(#|)"], ["cos", "cos(#|)"], ["tan", "tan(#|)"], ["cot", "cot(#|)"], ["e", "e"], ["ln", "ln(#|)"], ["log", "log(#|)"]];
const PAD = ["7", "8", "9", ["÷", "/"], "back", "4", "5", "6", ["×", "*"], "clear", "1", "2", "3", ["−", " - "], "left", "0", [",", "."], ["+", " + "], "right"];
const READY = [["x²", "x^2"], ["x³", "x^3"], ["2x + 1", "2x + 1"], ["√x", "sqrt(x)"], ["1/x", "1/x"], ["|x|", "abs(x)"], ["2ˣ", "2^x"], ["eˣ", "e^x"], ["ln x", "ln(x)"], ["sin x", "sin(x)"], ["cos x", "cos(x)"], ["tan x", "tan(x)"]];

export const reasonOf = (w, found) => w(found.code in words ? found.code : "other", found);
export const mathWords = words;

export default function MathField({ value, onChange, label, lead = null, mark = null, letters = [], max = 80, readOnly = false, children = null, ready = true }) {
  const w = useWords(words);
  const input = useRef(null);
  const [open, setOpen] = useState(false);
  const place = useRef(null);
  const wrong = whyNot(value, letters);
  useEffect(() => {
    if (place.current === null || !input.current) return;
    input.current.setSelectionRange(place.current, place.current);
    place.current = null;
  });
  const put = (text, at) => { if (text.length > max) return; place.current = at; if (text === value) input.current?.setSelectionRange(at, at); onChange(text); };
  const range = () => { const el = input.current; const focused = el && document.activeElement === el; return focused ? [el.selectionStart, el.selectionEnd] : [value.length, value.length]; };
  const write = (piece) => {
    const [from, to] = range(), held = value.slice(from, to);
    let text = piece.replace("#", held);
    // With something selected the cursor goes on to the next empty bracket, or behind it all.
    let at = text.indexOf("|");
    text = text.replace("|", "");
    if (held && at >= 0) { const gap = text.indexOf("()"); at = gap >= 0 ? gap + 1 : text.length; }
    input.current?.focus({ preventScroll: true });
    put(value.slice(0, from) + text + value.slice(to), from + (at < 0 ? text.length : at));
  };
  const erase = () => {
    const [from, to] = range();
    input.current?.focus({ preventScroll: true });
    if (from !== to) { put(value.slice(0, from) + value.slice(to), from); return; }
    // "sqrt(" goes in one press, as it came.
    const size = value.slice(0, from).match(/(?:[a-z]{2,}\(|\^\(| [+-] )$/)?.[0].length ?? 1;
    put(value.slice(0, Math.max(0, from - size)) + value.slice(from), Math.max(0, from - size));
  };
  const step = (by) => { const [from] = range(); const at = Math.min(value.length, Math.max(0, from + by)); input.current?.focus({ preventScroll: true }); input.current?.setSelectionRange(at, at); };
  const own = { back: [PiBackspaceBold, erase], clear: [PiTrashBold, () => put("", 0)], left: [PiArrowLeftBold, () => step(-1)], right: [PiArrowRightBold, () => step(1)] };
  // A key must not take the cursor out of the field.
  const stay = (event) => event.preventDefault();
  return (
    <div className="kit-math" dir="ltr">
      <div className="kit-math-line">
        {mark && <i style={{ background: mark }} aria-hidden="true" />}
        {lead && <span>{lead}</span>}
        <input ref={input} className="tool-input" value={value} maxLength={max} readOnly={readOnly} spellCheck={false} autoCapitalize="off" autoComplete="off" autoCorrect="off" inputMode={open ? "none" : "text"} aria-label={label} aria-invalid={Boolean(wrong) && wrong.code !== "empty"} onChange={(event) => onChange(event.target.value)} />
        {!readOnly && <IconButton Icon={PiKeyboardBold} label={w("keys")} pressed={open} onClick={() => { setOpen(!open); if (!open) input.current?.focus({ preventScroll: true }); }} />}
        {children}
      </div>
      {wrong ? <p className="kit-math-wrong" data-empty={wrong.code === "empty" || undefined} role="status" dir="auto">{reasonOf(w, wrong)}</p>
        // toMathML escapes everything that was typed.
        : <div className="kit-math-book" aria-hidden="true">{mark && <i style={{ background: mark }} />}{lead && <span>{lead}</span>}<span dangerouslySetInnerHTML={{ __html: toMathML(value, letters) }} /></div>}
      {open && !readOnly && (
        <div className="kit-math-keys" role="group" aria-label={w("keys")} onPointerDown={stay}>
          {ready && <div className="kit-math-ready" dir="auto"><span className="kit-label">{w("ready")}</span><Strip dir="ltr">{READY.map(([name, text]) => <button key={name} type="button" className="chip" onClick={() => put(text, text.length)}>{name}</button>)}</Strip></div>}
          <div className="kit-math-pad">
            <div>{[...KEYS, ...letters.map((one) => [one, one])].map(([name, piece]) => <button key={name} type="button" onClick={() => write(piece)}>{name}</button>)}</div>
            <div>{PAD.map((one) => {
              const [Icon, press] = own[one] ?? [];
              if (Icon) return <button key={one} type="button" aria-label={w(one)} title={w(one)} onClick={press}><Icon aria-hidden="true" /></button>;
              const [name, piece] = Array.isArray(one) ? one : [one, one];
              return <button key={name} type="button" data-soft={/\d/.test(name) ? "" : undefined} data-wide={name === "0" ? "" : undefined} onClick={() => write(piece)}>{name}</button>;
            })}</div>
          </div>
        </div>
      )}
    </div>
  );
}
