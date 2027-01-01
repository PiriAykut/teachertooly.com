import PropTypes from "prop-types";
import { useState } from "react";
import { PiArrowsOutCardinalBold } from "react-icons/pi";
import useBoardWidget, { useReport } from "../../hooks/useBoardWidget";
import WidgetHandles from "./WidgetHandles";
import { useI18n } from "../../i18n";

// A curtain: a solid sheet over part of the board. Drag it aside or shrink it from its
// corner to reveal what is underneath a little at a time. It covers open tools too.
export default function Curtain({ initial, onChange, onDelete }) {
  const { t } = useI18n();
  const [size, setSize] = useState({ w: initial.w, h: initial.h });
  const { position, selected, widgetProps, startResize } = useBoardWidget({ x: initial.x, y: initial.y }, (width, height) => {
    setSize({ w: Math.max(120, width), h: Math.max(80, height) });
  });

  useReport({ x: position.x, y: position.y, ...size }, onChange);

  return (
    <div
      {...widgetProps}
      data-layer="tools"
      className="board-widget curtain"
      data-selected={selected}
      role="img"
      aria-label={t("dock.curtain")}
      style={{ left: position.x, top: position.y, width: size.w, height: size.h }}
    >
      <PiArrowsOutCardinalBold className="curtain-grip" aria-hidden="true" />
      {selected && <WidgetHandles label={t("widget.curtain")} onDelete={onDelete} startResize={startResize} />}
    </div>
  );
}

Curtain.propTypes = {
  initial: PropTypes.shape({ x: PropTypes.number, y: PropTypes.number, w: PropTypes.number, h: PropTypes.number }).isRequired,
  onChange: PropTypes.func,
  onDelete: PropTypes.func.isRequired,
};
