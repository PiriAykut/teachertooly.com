import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { PiMinusBold, PiPlusBold, PiXBold } from "react-icons/pi";
import { useI18n } from "../../i18n";
import { useShare } from "../../pair";

const MIN = 80;
const MAX = 520;

// A spotlight: the board goes dark except for one circle, which follows the finger.
// While it is on, touches move the light instead of reaching what is on the board.
export default function Spotlight({ onClose }) {
  const { t } = useI18n();
  const ref = useRef(null);
  const dragging = useRef(false);
  const [spot, setSpot] = useState(null);
  const [radius, setRadius] = useState(180);

  // Starts in the middle of the board.
  useEffect(() => {
    const box = ref.current.getBoundingClientRect();
    setSpot({ x: box.width / 2, y: box.height / 2 - 40, w: box.width, h: box.height });
  }, []);

  // Paired devices light the same place; each keeps its own board size.
  useShare("tool:spot", { at: spot && { x: spot.x, y: spot.y }, radius }, {
    at: (at) => at && setSpot((now) => now && { ...now, ...at }),
    radius: setRadius,
  });

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const follow = (event) => {
    if (!event.isPrimary) return;
    const box = ref.current.getBoundingClientRect();
    setSpot({ x: event.clientX - box.left, y: event.clientY - box.top, w: box.width, h: box.height });
  };

  // The buttons ride just under the light, or above it when there is no room below.
  const below = spot && spot.y + radius + 76 < spot.h;
  const controls = spot && {
    left: Math.max(96, Math.min(spot.w - 96, spot.x)),
    top: below ? spot.y + radius + 14 : Math.max(12, spot.y - radius - 70),
  };

  return (
    <div
      ref={ref}
      className="spotlight"
      data-popover
      style={spot ? { background: `radial-gradient(circle at ${spot.x}px ${spot.y}px, transparent ${radius - 3}px, rgb(2 6 23 / .88) ${radius}px)` } : undefined}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        dragging.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        follow(event);
      }}
      onPointerMove={(event) => {
        if (dragging.current) follow(event);
      }}
      onLostPointerCapture={() => { dragging.current = false; }}
    >
      {spot && (
        <div className="spotlight-controls" style={controls} onPointerDown={(event) => event.stopPropagation()}>
          <button type="button" className="icon-button" aria-label={t("spotlight.smaller")} title={t("spotlight.smaller")}
            disabled={radius <= MIN} onClick={() => setRadius((value) => Math.max(MIN, value - 40))}>
            <PiMinusBold aria-hidden="true" />
          </button>
          <button type="button" className="icon-button" aria-label={t("spotlight.bigger")} title={t("spotlight.bigger")}
            disabled={radius >= MAX} onClick={() => setRadius((value) => Math.min(MAX, value + 40))}>
            <PiPlusBold aria-hidden="true" />
          </button>
          <button type="button" className="icon-button" aria-label={t("spotlight.close")} title={t("spotlight.close")} onClick={onClose}>
            <PiXBold aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

Spotlight.propTypes = { onClose: PropTypes.func.isRequired };
