import { PiScreencastDuotone, PiWarningDuotone } from "react-icons/pi";
import { useI18n } from "../../i18n";
import { setPaused, usePair } from "../../pair";

const words = {
  tr: { on: "Eşitleme açık · duraklatmak için dokunun", off: "Eşitleme duraklatıldı · bu ekranı paylaşmak için dokunun", down: "Sunucuya ulaşılamıyor, eşitleme yapılamıyor · duraklatmak için dokunun" },
  en: { on: "Syncing is on · tap to pause", off: "Syncing is paused · tap to share this screen", down: "Cannot reach the server: nothing is syncing · tap to pause" },
};

// Like a phone's "second screen" button: there only on a paired device.
export default function PairToggle() {
  const { lang } = useI18n();
  const { room, paused, online } = usePair();
  const down = !paused && !online;
  if (!room) return null;
  const label = (words[lang] ?? words.en)[paused ? "off" : down ? "down" : "on"];
  return (
    <button type="button" className="icon-button pair-toggle" aria-pressed={!paused} data-down={down || undefined} aria-label={label} title={label}
      onClick={() => setPaused(!paused)}>
      {down ? <PiWarningDuotone aria-hidden="true" /> : <PiScreencastDuotone aria-hidden="true" />}
    </button>
  );
}
