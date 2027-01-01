import PropTypes from "prop-types";
import { PiArrowSquareOutBold, PiLinkBold } from "react-icons/pi";
import useBoardWidget, { useReport } from "../../hooks/useBoardWidget";
import WidgetHandles from "./WidgetHandles";
import { useI18n } from "../../i18n";
import { hostOf } from "../../utils/url";

// A link pinned to the board. The card itself is for dragging; the button opens the
// page in a new tab, so moving a card never opens it by accident.
export default function LinkCard({ url, title, initialPosition, onChange, onDelete }) {
  const { t } = useI18n();
  const { position, selected, widgetProps } = useBoardWidget(initialPosition, () => {});

  useReport({ x: position.x, y: position.y }, onChange);

  return (
    <div
      {...widgetProps}
      data-layer="media"
      className="board-widget link-card z-[4]"
      data-selected={selected}
      style={{ left: position.x, top: position.y }}
    >
      <span className="link-card-icon" aria-hidden="true"><PiLinkBold /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-lg font-semibold text-slate-900">{title || hostOf(url)}</span>
        <span className="block truncate text-sm text-slate-500">{hostOf(url)}</span>
      </span>
      <button type="button" className="primary-button shrink-0 px-4"
        onClick={() => window.open(url, "_blank", "noopener,noreferrer")}>
        <PiArrowSquareOutBold aria-hidden="true" />
        {t("link.open")}
      </button>
      {selected && <WidgetHandles label={t("link.widget")} onDelete={onDelete} />}
    </div>
  );
}

LinkCard.propTypes = {
  url: PropTypes.string.isRequired,
  title: PropTypes.string,
  initialPosition: PropTypes.shape({ x: PropTypes.number.isRequired, y: PropTypes.number.isRequired }).isRequired,
  onChange: PropTypes.func,
  onDelete: PropTypes.func.isRequired,
};
