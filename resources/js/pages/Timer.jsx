import { useEffect, useRef, useState } from "react";
import {
  PiArrowCounterClockwiseBold,
  PiMinusBold,
  PiPauseFill,
  PiPlayFill,
  PiPlusBold,
  PiSpeakerHighBold,
  PiSpeakerSlashBold,
} from "react-icons/pi";
import { useI18n } from "../i18n";
import { serverNow, useShared } from "../pair";
import { outlet } from "../sound";

const presets = [1, 2, 5, 10, 15, 20, 30];

const formatTime = (ms) => {
  const seconds = Math.ceil(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const rest = `${String(Math.floor((seconds % 3600) / 60)).padStart(hours ? 2 : 1, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  return hours ? `${hours}:${rest}` : rest;
};

// Three short beeps, so the end of the timer is noticed even when nobody is watching the board.
const chime = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContext();
    const out = outlet(context);
    [0, 0.3, 0.6].forEach((delay) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = 880;
      gain.gain.setValueAtTime(0.25, context.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + delay + 0.22);
      oscillator.connect(gain).connect(out);
      oscillator.start(context.currentTime + delay);
      oscillator.stop(context.currentTime + delay + 0.24);
    });
    setTimeout(() => context.close().catch(() => {}), 1500);
  } catch {
    // Sound is a bonus; the visual "time's up" state still shows.
  }
};

export default function Timer() {
  const { t } = useI18n();
  const [minutes, setMinutes] = useState("5");
  const [remaining, setRemaining] = useState(null);
  const [deadline, setDeadline] = useState(null);
  const [sound, setSound] = useState(true);
  const soundRef = useRef(sound);
  soundRef.current = sound;

  const duration = Number(minutes) * 60000;
  const valid = minutes !== "" && Number.isFinite(duration) && duration >= 1000 && duration <= 24 * 3600000;
  const running = deadline !== null;
  const finished = remaining === 0;
  const time = formatTime(remaining ?? (valid ? duration : 0));
  const progress = remaining === null || !valid ? 1 : remaining / duration;

  useEffect(() => {
    if (deadline === null) return;
    const interval = setInterval(() => {
      const timeLeft = Math.max(0, deadline - performance.now());
      setRemaining(timeLeft);
      if (!timeLeft) {
        setDeadline(null);
        if (soundRef.current) chime();
      }
    }, 100);
    return () => clearInterval(interval);
  }, [deadline]);

  const share = useShared("tool:timer", (shared) => {
    setMinutes(shared.minutes);
    if (shared.endsAt) {
      const left = Math.max(0, shared.endsAt - serverNow());
      setRemaining(left);
      // One that ran out while this device was away does not ring again.
      setDeadline(left ? performance.now() + left : null);
    } else {
      setDeadline(null);
      setRemaining(shared.left);
    }
  }, () => (deadline === null
    ? { minutes, left: remaining }
    : { minutes, endsAt: serverNow() + Math.max(0, deadline - performance.now()) }));

  const chooseMinutes = (value) => {
    setMinutes(String(value));
    setRemaining(null);
    share({ minutes: String(value), left: null });
  };

  // The time itself is dragged sideways: a minute for every few pixels.
  const pulled = useRef(null);
  const pull = running || finished ? {} : {
    "data-pull": "",
    onPointerDown: (event) => { if (event.isPrimary && !event.button) { pulled.current = { x: event.clientX, from: Math.round(Number(minutes)) || 1, last: null }; event.currentTarget.setPointerCapture(event.pointerId); } },
    onPointerMove: (event) => {
      if (!pulled.current) return;
      const { x, from, last } = pulled.current;
      const next = Math.min(1440, Math.max(1, from + Math.trunc((event.clientX - x) / 9)));
      if (last === null && next === from) return;
      if (next !== last) { pulled.current.last = next; chooseMinutes(next); }
    },
    onPointerUp: () => { pulled.current = null; }, onPointerCancel: () => { pulled.current = null; },
  };

  const toggle = () => {
    if (running) {
      const left = Math.max(0, deadline - performance.now());
      setRemaining(left);
      setDeadline(null);
      share({ minutes, left });
      return;
    }
    const timeLeft = remaining || duration;
    setRemaining(timeLeft);
    setDeadline(performance.now() + timeLeft);
    share({ minutes, endsAt: serverNow() + timeLeft });
  };

  const whole = Math.round(Number(minutes)) || 0;

  return (
    <div className="tool-stack">
      <div className="tool-readout" data-state={finished ? "done" : undefined} style={{ "--chars": time.length }} role="timer" {...pull}>
        {time}
      </div>
      {finished
        ? <p className="tool-status text-brand-900" role="status">{t("timer.timesUp")}</p>
        : <div className="progress-track" aria-hidden="true"><span style={{ width: `${progress * 100}%` }} /></div>}

      <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label={t("timer.quickMinutes")}>
        {presets.map((preset) => (
          <button key={preset} type="button" className="chip" disabled={running}
            aria-pressed={Number(minutes) === preset} aria-label={t("timer.minutesNamed", { n: preset })}
            onClick={() => chooseMinutes(preset)}>
            {preset}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-center gap-2">
        <button type="button" className="secondary-button px-3" aria-label={t("timer.oneLess")} disabled={running || whole <= 1}
          onClick={() => chooseMinutes(Math.max(1, whole - 1))}>
          <PiMinusBold aria-hidden="true" />
        </button>
        <label className="flex items-center gap-2">
          <input
            className="tool-input w-20 text-center font-semibold tabular-nums"
            type="number"
            inputMode="decimal"
            min="0.02"
            max="1440"
            step="any"
            value={minutes}
            disabled={running}
            onChange={(event) => chooseMinutes(event.target.value)}
          />
          <span className="field-label">{t("timer.min")}</span>
        </label>
        <button type="button" className="secondary-button px-3" aria-label={t("timer.oneMore")} disabled={running || whole >= 1440}
          onClick={() => chooseMinutes(Math.min(1440, whole + 1))}>
          <PiPlusBold aria-hidden="true" />
        </button>
      </div>

      <div className="tool-actions">
        <button className="primary-button" onClick={toggle} disabled={!valid}>
          {running ? <PiPauseFill aria-hidden="true" /> : <PiPlayFill aria-hidden="true" />}
          {running ? t("common.pause") : remaining ? t("common.resume") : t("common.start")}
        </button>
        <button className="secondary-button" disabled={remaining === null}
          onClick={() => { setDeadline(null); setRemaining(null); share({ minutes, left: null }); }}>
          <PiArrowCounterClockwiseBold aria-hidden="true" />
          {t("common.reset")}
        </button>
        <button type="button" className="secondary-button px-3" aria-pressed={sound}
          aria-label={t("timer.sound")} title={sound ? t("timer.soundOn") : t("timer.soundOff")}
          onClick={() => setSound((on) => !on)}>
          {sound ? <PiSpeakerHighBold aria-hidden="true" /> : <PiSpeakerSlashBold aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
