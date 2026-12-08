import PropTypes from "prop-types";
import { useState } from "react";
import { PiArrowCounterClockwiseBold, PiBroomBold, PiCaretLeftBold, PiCaretRightBold, PiFilePlusBold, PiFloppyDiskBold, PiTrashBold, PiXBold } from "react-icons/pi";
import Modal from "../Modal";
import ConfirmDialog from "../ConfirmDialog";

// While a plan is on the board: its pages, the way to an empty board and back, and what to
// do with the changes made during the lesson.
export default function PlanBar({ session, active, lessons, words }) {
  const [asking, setAsking] = useState(null); // "end" | "revert" | "drop"
  const page = session.pages.indexOf(active);
  const clean = active === session.clean;
  const at = page >= 0 ? page : session.pages.indexOf(session.last);

  const button = (label, Icon, onClick, props = {}) => (
    <button type="button" className="icon-button" aria-label={label} title={label} disabled={lessons.busy} onClick={onClick} {...props}>
      <Icon aria-hidden="true" />
    </button>
  );

  return (
    <div className="plan-bar board-chip" data-popover role="toolbar" aria-label={session.plan.name}>
      <b className="plan-name" title={session.plan.name}>{session.plan.name}</b>
      {button(words("previous"), PiCaretLeftBold, () => lessons.go(clean ? at : at - 1), { disabled: lessons.busy || (!clean && at <= 0), className: "icon-button rtl-flip" })}
      <span className="plan-page" aria-live="polite">{clean ? words("cleanShort") : `${at + 1} / ${session.pages.length}`}</span>
      {button(words("next"), PiCaretRightBold, () => lessons.go(clean ? at : at + 1), { disabled: lessons.busy || (!clean && at >= session.pages.length - 1), className: "icon-button rtl-flip" })}
      {button(words(clean ? "backToPlan" : "clean"), PiBroomBold, lessons.toggleClean, { "aria-pressed": clean })}
      {button(words(clean ? "keepClean" : "addPage"), PiFilePlusBold, lessons.addPage)}
      {!clean && session.pages.length > 1 && button(words("dropPage"), PiTrashBold, () => setAsking("drop"))}
      {button(words("save"), PiFloppyDiskBold, lessons.save)}
      {button(words("revert"), PiArrowCounterClockwiseBold, () => setAsking("revert"))}
      {button(words("end"), PiXBold, () => setAsking("end"))}

      {asking === "end" && (
        <Modal title={words("endTitle")} onClose={() => setAsking(null)}>
          <p className="tool-hint">{words("endText")}</p>
          <div className="adm-dialog-foot">
            <button type="button" className="secondary-button" onClick={() => { setAsking(null); lessons.end(false); }}>{words("endDiscard")}</button>
            <button type="button" className="primary-button" onClick={() => { setAsking(null); lessons.end(true); }}>{words("endSave")}</button>
          </div>
        </Modal>
      )}
      <ConfirmDialog open={asking === "revert"} title={words("revert")} message={words("revertText")} confirmLabel={words("revert")}
        cancelLabel={words("cancel")} onCancel={() => setAsking(null)} onConfirm={() => { setAsking(null); lessons.revert(); }} />
      <ConfirmDialog open={asking === "drop"} title={words("dropPage")} message={words("dropText")} confirmLabel={words("dropPage")}
        cancelLabel={words("cancel")} onCancel={() => setAsking(null)} onConfirm={() => { setAsking(null); lessons.dropPage(); }} />
    </div>
  );
}

PlanBar.propTypes = { session: PropTypes.object.isRequired, active: PropTypes.string.isRequired, lessons: PropTypes.object.isRequired, words: PropTypes.func.isRequired };
