import { PiArrowCounterClockwiseBold, PiPauseFill, PiPlayFill } from "react-icons/pi";
import useStopwatch from "../hooks/useStopwatch";
import { useI18n } from "../i18n";
import { useShare } from "../pair";

const pad = (value) => String(value).padStart(2, "0");

export default function StopWatch() {
  const { t } = useI18n();
  const { elapsed, running, toggle, reset, shared, restore } = useStopwatch(31);
  useShare("tool:stopwatch", { shared }, { shared: restore });
  const minutes = Math.floor(elapsed / 60000);
  const seconds = Math.floor(elapsed / 1000) % 60;
  const hundredths = Math.floor(elapsed / 10) % 100;
  const main = `${pad(minutes)}:${pad(seconds)}`;

  return (
    <div className="tool-stack">
      {/* Hundredths are set smaller: they blur anyway, minutes and seconds are what the room reads. */}
      <div className="tool-readout" style={{ "--chars": main.length + 1.8 }} role="timer" aria-label={t("stopwatch.label", { minutes, seconds })}>
        {main}<span className="text-[.5em] font-medium opacity-70">.{pad(hundredths)}</span>
      </div>
      <div className="tool-actions">
        <button className="primary-button" onClick={toggle}>
          {running ? <PiPauseFill aria-hidden="true" /> : <PiPlayFill aria-hidden="true" />}
          {running ? t("common.pause") : elapsed ? t("common.resume") : t("common.start")}
        </button>
        <button className="secondary-button" onClick={reset} disabled={!elapsed}>
          <PiArrowCounterClockwiseBold aria-hidden="true" />
          {t("common.reset")}
        </button>
      </div>
    </div>
  );
}
