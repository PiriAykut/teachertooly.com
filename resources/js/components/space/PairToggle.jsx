import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { PiPauseCircleDuotone, PiScreencastDuotone, PiWarningDuotone } from "react-icons/pi";
import { useI18n } from "../../i18n";
import { isPaired, refreshPair, setPaused, usePair } from "../../pair";
import { accountsEnabled } from "../../account";

const words = {
  tr: { on: "Eşitleme açık · duraklatmak için dokunun", off: "Eşitleme duraklatıldı · bu ekranı paylaşmak için dokunun", down: "Sunucuya ulaşılamıyor, eşitleme yapılamıyor · duraklatmak için dokunun" },
  en: { on: "Syncing is on · tap to pause", off: "Syncing is paused · tap to share this screen", down: "Cannot reach the server: nothing is syncing · tap to pause" },
};

// Like a phone's "second screen" button. Without a pairing it is a plain button that opens the
// pairing page; with one it is lit, and pauses or resumes the syncing.
export default function PairToggle() {
  const { lang, t } = useI18n();
  const navigate = useNavigate();
  const { room, paused, online } = usePair();
  const down = !paused && !online;
  const paired = isPaired(room);
  const waiting = Boolean(room);
  // Syncing does not say who is there: ask now and then, so the button follows devices that
  // join or leave while the board is open.
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refreshPair().catch(() => {});
    }, 10000);
    return () => clearInterval(timer);
  }, [waiting]);

  if (!accountsEnabled) return null;
  if (!paired) {
    const open = () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      navigate("/pair");
    };
    return (
      <button type="button" className="icon-button pair-toggle" aria-label={t("land.pair.cta")} title={t("land.pair.cta")} onClick={open}>
        <PiScreencastDuotone aria-hidden="true" />
      </button>
    );
  }
  const label = (words[lang] ?? words.en)[paused ? "off" : down ? "down" : "on"];
  return (
    <button type="button" className="icon-button pair-toggle" aria-pressed={!paused} data-down={down || undefined} aria-label={label} title={label}
      onClick={() => setPaused(!paused)}>
      {/* Paused has its own mark, so it is not taken for "not paired". */}
      {down ? <PiWarningDuotone aria-hidden="true" /> : paused ? <PiPauseCircleDuotone aria-hidden="true" /> : <PiScreencastDuotone aria-hidden="true" />}
    </button>
  );
}
