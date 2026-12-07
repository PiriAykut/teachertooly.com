import PropTypes from "prop-types";
import { useEffect, useRef } from "react";
import { PiXBold } from "react-icons/pi";

// A small window over the page, for one short form: a title, a close button, and whatever
// is put inside. Escape or a tap outside closes it; focus starts in its first field.
export default function Modal({ title, onClose, wide = false, children }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close.current();
      }
    };
    document.addEventListener("keydown", onKey, true);
    ref.current?.querySelector("input")?.focus();
    return () => document.removeEventListener("keydown", onKey, true);
  }, []);
  return (
    <div className="dialog-backdrop" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={ref} className={wide ? "dialog adm-dialog adm-dialog-wide" : "dialog adm-dialog"} role="dialog" aria-modal="true" aria-label={title}>
        <div className="adm-dialog-head">
          <h2>{title}</h2>
          <button type="button" className="icon-button" aria-label="×" onClick={onClose}><PiXBold aria-hidden="true" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

Modal.propTypes = { title: PropTypes.string.isRequired, onClose: PropTypes.func.isRequired, wide: PropTypes.bool, children: PropTypes.node.isRequired };
