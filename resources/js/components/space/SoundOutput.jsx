import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { PiCheckBold, PiDeviceMobileDuotone, PiMonitorDuotone, PiSpeakerHighDuotone } from "react-icons/pi";
import { useI18n } from "../../i18n";
import { chooseSound, useSoundHere, useSoundOutput } from "../../sound";
import { soundName } from "../../soundTarget";
import words from "./remoteWords";

// Chooses which of the paired devices is heard. Nothing shows while there is only one.

function useNames() {
  const { lang } = useI18n();
  const w = words[lang] ?? words.en;
  return { w, nameOf: (one, me) => [soundName(one) || w.screen, one.id === me && `(${w.here})`].filter(Boolean).join(" ") };
}

// In the row of a player's own buttons.
export default function SoundOutput() {
  const { w, nameOf } = useNames();
  const output = useSoundOutput();
  if (!output) return null;
  return (
    <label className="sound-output" title={w.output}>
      <PiSpeakerHighDuotone aria-hidden="true" />
      <select aria-label={w.output} value={output.target ?? ""} onChange={(event) => chooseSound(Number(event.target.value))}>
        {output.devices.map((one) => <option key={one.id} value={one.id}>{nameOf(one, output.me)}</option>)}
      </select>
    </label>
  );
}

// Among the board's own buttons at the top: for every sound, whatever makes it.
export function SoundButton() {
  const { w, nameOf } = useNames();
  const output = useSoundOutput();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (event.type === "keydown" ? event.key === "Escape" : !box.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close, true);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close, true);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  if (!output) return null;
  const target = output.devices.find((one) => one.id === output.target);
  const label = target ? `${w.output}: ${nameOf(target, output.me)}` : w.output;
  return (
    <span className="sound-corner" ref={box}>
      <button type="button" className="icon-button" aria-haspopup="true" aria-expanded={open} aria-label={label} title={label} onClick={() => setOpen(!open)}>
        <PiSpeakerHighDuotone aria-hidden="true" />
      </button>
      {open && (
        <div className="sound-menu surface" role="group" aria-label={w.output}>
          <b>{w.output}</b>
          {output.devices.map((one) => {
            const Icon = one.kind === "phone" ? PiDeviceMobileDuotone : PiMonitorDuotone;
            return (
              <button key={one.id} type="button" aria-pressed={one.id === output.target} onClick={() => { chooseSound(one.id); setOpen(false); }}>
                <Icon aria-hidden="true" />
                <span dir="auto">{nameOf(one, output.me)}</span>
                {one.id === output.target && <PiCheckBold aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </span>
  );
}

// Under a player of files that only this device has: they cannot be heard from another one.
export function OwnSoundNote({ show = true }) {
  const { w } = useNames();
  const here = useSoundHere();
  return show && !here ? <p className="tool-hint" role="status">{w.own}</p> : null;
}
OwnSoundNote.propTypes = { show: PropTypes.bool };
