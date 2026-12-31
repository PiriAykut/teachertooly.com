import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { PiMinusBold, PiPlusBold } from "react-icons/pi";
import { useI18n } from "../../i18n";
import { stepSeconds } from "../../utils/names";

/** Draws the tool again as each second passes until `ends` (by `clock`). */
// eslint-disable-next-line react-refresh/only-export-components
export function useSeconds(running, ends, clock) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!running) return undefined;
    const timer = setTimeout(() => tick((n) => n + 1), ((ends - clock()) % 1000 + 1000) % 1000 + 5);
    return () => clearTimeout(timer);
  });
}

/** The seconds still to go, in a ring that empties. Give it a `key` per countdown. */
export default function Countdown({ at, ends, now }) {
  // Set once: a new delay would make the running animation jump.
  const [ring] = useState(() => ({ animationDuration: `${ends - at}ms`, animationDelay: `${at - now}ms` }));
  const left = Math.max(1, Math.min(Math.ceil((ends - now) / 1000), Math.round((ends - at) / 1000)));
  return (
    <span className="countdown" role="timer">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44" />
        <circle className="countdown-ring" cx="50" cy="50" r="44" pathLength="100" style={ring} />
      </svg>
      <b key={left}>{left}</b>
    </span>
  );
}
Countdown.propTypes = { at: PropTypes.number.isRequired, ends: PropTypes.number.isRequired, now: PropTypes.number.isRequired };

/** How long a countdown lasts, with − and +. */
export function Duration({ seconds, min, disabled, onChange }) {
  const { t } = useI18n();
  return (
    <div className="tool-control duration" role="group" aria-label={t("names.duration")}>
      <span className="field-label">{t("names.duration")}</span>
      <button type="button" className="secondary-button px-3" aria-label={`${t("names.duration")}: ${t("groups.less")}`} disabled={disabled || seconds <= min}
        onClick={() => onChange(stepSeconds(seconds, false, min))}>
        <PiMinusBold aria-hidden="true" />
      </button>
      <output aria-live="polite">{t("names.seconds", { n: seconds })}</output>
      <button type="button" className="secondary-button px-3" aria-label={`${t("names.duration")}: ${t("groups.more")}`} disabled={disabled || seconds >= 60}
        onClick={() => onChange(stepSeconds(seconds, true, min))}>
        <PiPlusBold aria-hidden="true" />
      </button>
    </div>
  );
}
Duration.propTypes = { seconds: PropTypes.number.isRequired, min: PropTypes.number, disabled: PropTypes.bool, onChange: PropTypes.func.isRequired };
Duration.defaultProps = { min: 1, disabled: false };
