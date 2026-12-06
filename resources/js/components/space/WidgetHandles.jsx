import PropTypes from "prop-types";
import { useI18n } from "../../i18n";
import { PiArrowsOutCardinalBold, PiArrowsOutSimpleBold, PiXBold } from "react-icons/pi";

// Controls shown around a selected board widget. They are large enough to hit
// with a finger and sit outside the widget so they never cover its content.
export default function WidgetHandles({ label, onDelete, startResize, showMove = false }) {
  const { t } = useI18n();
  return (
    <>
      {showMove && (
        <div className="widget-handle" data-kind="move" aria-hidden="true">
          <PiArrowsOutCardinalBold />
        </div>
      )}
      <button type="button" className="widget-handle" data-kind="delete" aria-label={t("common.removeNamed", { name: label })} title={t("common.remove")} onClick={onDelete}>
        <PiXBold aria-hidden="true" />
      </button>
      {startResize && (
        <div className="widget-handle" data-kind="resize" aria-hidden="true" onPointerDown={startResize}>
          <PiArrowsOutSimpleBold className="rotate-90" />
        </div>
      )}
    </>
  );
}

WidgetHandles.propTypes = {
  label: PropTypes.string.isRequired,
  onDelete: PropTypes.func.isRequired,
  startResize: PropTypes.func,
  showMove: PropTypes.bool,
};
