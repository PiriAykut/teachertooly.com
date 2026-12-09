/* eslint-disable react/prop-types */
import { useEffect, useId, useRef, useState } from "react";
import { PiCheckBold, PiMagnifyingGlassBold } from "react-icons/pi";

// A choice kept behind an icon: the button shows only the icon (its name and what is chosen
// are in its tooltip and for screen readers), and a press opens the list. A choice other
// than the usual one lights the button, so filtered numbers are never mistaken for all of
// them. Long lists get a box to narrow them by typing. Options are [value, label] pairs.

// "istanbul" finds "İstanbul".
const fold = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ı/g, "i");

export default function IconSelect({ icon: Icon, label, value, options, onChange, usual }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const box = useRef(null);
  const listId = useId();
  const chosen = options.find(([key]) => key === value)?.[1] ?? "";
  const searchable = options.length > 10;
  const shown = query.trim() ? options.filter(([, text]) => fold(text).includes(fold(query.trim()))) : options;

  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => { if (!box.current?.contains(event.target)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    // Start where the choice is: in the search box, or on the chosen line.
    (box.current.querySelector(".is-search input") ?? box.current.querySelector('[aria-selected="true"]') ?? box.current.querySelector("[role=option]"))?.focus();
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const close = (refocus) => {
    setOpen(false);
    setQuery("");
    if (refocus) box.current?.querySelector(".is-button")?.focus();
  };
  const choose = (key) => { onChange(key); close(true); };
  const keys = (event) => {
    if (event.key === "Escape") { event.stopPropagation(); close(true); return; }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const lines = [...box.current.querySelectorAll("[role=option]")];
    if (!lines.length) return;
    const at = lines.indexOf(document.activeElement);
    lines[(at + (event.key === "ArrowDown" ? 1 : -1) + lines.length) % lines.length].focus();
  };

  return (
    <span ref={box} className="is" onKeyDown={open ? keys : undefined}>
      <button type="button" className="secondary-button adm-icon is-button" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        data-active={value !== usual ? "" : undefined} title={`${label}: ${chosen}`} aria-label={`${label}: ${chosen}`}
        onClick={() => (open ? close(false) : setOpen(true))}>
        <Icon aria-hidden="true" />
      </button>
      {open && (
        <div className="is-pop">
          <p className="is-title">{label}</p>
          {searchable && (
            <label className="is-search">
              <PiMagnifyingGlassBold aria-hidden="true" />
              <input type="text" inputMode="search" autoComplete="off" spellCheck={false} aria-label={label} value={query} onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => { if (event.key === "Enter" && shown.length) choose(shown[0][0]); }} />
            </label>
          )}
          <ul id={listId} role="listbox" aria-label={label}>
            {shown.map(([key, text]) => (
              <li key={key} role="presentation">
                <button type="button" role="option" aria-selected={key === value} onClick={() => choose(key)}>
                  <span>{text}</span>
                  {key === value && <PiCheckBold aria-hidden="true" />}
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="is-none">—</li>}
          </ul>
        </div>
      )}
    </span>
  );
}
