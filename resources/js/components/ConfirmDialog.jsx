import PropTypes from "prop-types";
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { PiWarningBold } from "react-icons/pi";

// A centered "are you sure?" window for actions that can't be undone.
// Focus starts on Cancel (the safe choice); Escape or a tap outside also cancels.
// It is placed on the body (in full screen: on the element filling the screen), never inside its caller.
export default function ConfirmDialog({ open, title, message, confirmLabel, cancelLabel, onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  const dialogRef = useRef(null);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    cancelRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCancel();
      }
      // Keep Tab inside the window while it is open.
      if (event.key === "Tab") {
        const buttons = [...dialogRef.current.querySelectorAll("button")];
        const index = buttons.indexOf(document.activeElement);
        const next = event.shiftKey ? (index <= 0 ? buttons.length - 1 : index - 1) : (index + 1) % buttons.length;
        event.preventDefault();
        buttons[next].focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      previous?.focus?.();
    };
  }, [open, onCancel]);

  if (!open) return null;

  return createPortal(
    <div className="dialog-backdrop" data-popover onPointerDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
      <div ref={dialogRef} className="dialog" role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={messageId}>
        <span className="dialog-icon" aria-hidden="true"><PiWarningBold /></span>
        <h2 id={titleId} className="text-xl font-semibold tracking-tight text-slate-950">{title}</h2>
        <p id={messageId} className="text-base leading-relaxed text-slate-600">{message}</p>
        <div className="mt-2 flex w-full flex-col-reverse gap-2 sm:flex-row">
          <button ref={cancelRef} type="button" className="secondary-button flex-1" onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className="primary-button flex-1 bg-red-600 hover:bg-red-700 active:bg-red-800" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>,
    document.fullscreenElement ?? document.body,
  );
}

ConfirmDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  title: PropTypes.string.isRequired,
  message: PropTypes.string.isRequired,
  confirmLabel: PropTypes.string.isRequired,
  cancelLabel: PropTypes.string.isRequired,
  onConfirm: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};
