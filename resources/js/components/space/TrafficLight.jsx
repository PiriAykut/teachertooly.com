import PropTypes from "prop-types";
import { useState } from "react";
import { PiDotsSixBold } from "react-icons/pi";
import useBoardWidget, { useReport } from "../../hooks/useBoardWidget";
import WidgetHandles from "./WidgetHandles";
import { useI18n } from "../../i18n";

const lamps = [
  { id: "red", color: "#ef4444" },
  { id: "yellow", color: "#facc15" },
  { id: "green", color: "#22c55e" },
];

const TrafficLight = ({ initialSize, initialPosition, initialLight = "red", onChange, onDelete }) => {
  const { t } = useI18n();
  const [light, setLight] = useState(initialLight);
  const [size, setSize] = useState(initialSize);
  const { position, selected, widgetProps, startResize } = useBoardWidget(initialPosition, (width) => {
    setSize(Math.max(12, Math.min(64, width / 5)));
  });

  useReport({ x: position.x, y: position.y, size, light }, onChange);

  return (
    <div
      {...widgetProps}
      data-layer="tools"
      className="board-widget z-[2] flex flex-col bg-slate-900 text-slate-500"
      data-selected={selected}
      style={{
        left: position.x,
        top: position.y,
        width: size * 5,
        fontSize: size,
        gap: "0.5em",
        padding: "0 0.7em 0.8em",
        borderRadius: "1.1em",
      }}
    >
      {/* The lamps are buttons, so this strip is where the housing is grabbed. */}
      <div className="grid place-items-center" style={{ height: "1.5em", marginBottom: "-0.4em" }} aria-hidden="true">
        <PiDotsSixBold />
      </div>
      {lamps.map(({ id, color }) => (
        <button
          key={id}
          type="button"
          className="traffic-lamp"
          style={{ "--lamp": color }}
          aria-pressed={light === id}
          aria-label={t(`traffic.${id}`)}
          title={t(`traffic.${id}`)}
          onClick={() => setLight(id)}
        />
      ))}
      {selected && <WidgetHandles label={t("widget.trafficLight")} onDelete={onDelete} startResize={startResize} />}
    </div>
  );
};

TrafficLight.propTypes = {
  initialSize: PropTypes.number.isRequired,
  initialPosition: PropTypes.object.isRequired,
  initialLight: PropTypes.string,
  onChange: PropTypes.func,
  onDelete: PropTypes.func.isRequired,
};

export default TrafficLight;
