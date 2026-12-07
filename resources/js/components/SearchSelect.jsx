import PropTypes from "prop-types";
import { useEffect, useId, useRef, useState } from "react";
import { PiCaretDownBold } from "react-icons/pi";

// A choice from a long list: one box that shows what is chosen and, when opened, narrows the
// list as it is typed in. Works with the mouse, touch and the keyboard.

// "istanbul" finds "İstanbul", "mugla" finds "Muğla".
const fold = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ı/g, "i");

export default function SearchSelect({ id, value, options, onChange, placeholder = "", required = false, className = "", ...rest }) {
  const [query, setQuery] = useState(null); // null: closed
  const [active, setActive] = useState(0);
  const listId = useId();
  const list = useRef(null);
  const open = query !== null;
  const selected = options.find(([key]) => key === value)?.[1] ?? "";
  const shown = open ? options.filter(([, label]) => fold(label).includes(fold(query.trim()))) : [];

  const start = () => {
    if (open) return;
    setQuery("");
    setActive(Math.max(0, options.findIndex(([key]) => key === value)));
  };
  const choose = (key) => {
    onChange(key);
    setQuery(null);
  };
  const press = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) return start();
      setActive((now) => Math.max(0, Math.min(shown.length - 1, now + (event.key === "ArrowDown" ? 1 : -1))));
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      if (shown[active]) choose(shown[active][0]);
    } else if (event.key === "Escape" && open) {
      event.stopPropagation();
      setQuery(null);
    }
    return undefined;
  };
  useEffect(() => {
    list.current?.querySelector("[data-active]")?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  return (
    <span className={`ss ${className}`}>
      <input id={id} className="tool-input w-full" type="text" role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={open && shown[active] ? `${listId}-${active}` : undefined} autoComplete="off" spellCheck={false}
        required={required} placeholder={(open && selected) || placeholder} value={open ? query : selected}
        onFocus={start} onClick={start} onBlur={() => setQuery(null)} onKeyDown={press}
        onChange={(event) => { setQuery(event.target.value); setActive(0); }} {...rest} />
      <PiCaretDownBold aria-hidden="true" />
      {open && (
        // Pressing in the list must not take the focus from the box, which would close it.
        <ul ref={list} id={listId} role="listbox" className="ss-list" onMouseDown={(event) => event.preventDefault()}>
          {shown.map(([key, label], index) => (
            <li key={key} id={`${listId}-${index}`} role="option" aria-selected={key === value} data-active={index === active ? "" : undefined}
              onMouseEnter={() => setActive(index)} onClick={() => choose(key)}>
              {label}
            </li>
          ))}
          {shown.length === 0 && <li className="ss-none">—</li>}
        </ul>
      )}
    </span>
  );
}

SearchSelect.propTypes = {
  id: PropTypes.string,
  value: PropTypes.string.isRequired,
  // [value, label] pairs, in the order to show them.
  options: PropTypes.arrayOf(PropTypes.array).isRequired,
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  required: PropTypes.bool,
  className: PropTypes.string,
};
