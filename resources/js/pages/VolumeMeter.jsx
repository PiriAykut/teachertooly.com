import { useEffect, useRef, useState } from "react";
import { PiBellRingingBold, PiBellSlashBold, PiMicrophoneBold, PiMicrophoneSlashBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { useShare } from "../pair";
import { onCue, outlet, relay } from "../sound";

// How long the room has to stay over the limit before the alarm goes off,
// so a single cough or dropped book doesn't trigger it.
const HOLD_MS = 1200;
const COOLDOWN_MS = 5000;

// A soft two-tone "ding-dong": noticeable without being harsh.
const ding = (given = false) => {
  // The microphone is on this device alone: the one that is heard is told.
  if (given !== true) relay("ding", true);
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContext();
    const out = outlet(context);
    [[660, 0], [523, 0.35]].forEach(([frequency, delay]) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.3, context.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + delay + 0.6);
      oscillator.connect(gain).connect(out);
      oscillator.start(context.currentTime + delay);
      oscillator.stop(context.currentTime + delay + 0.65);
    });
    setTimeout(() => context.close().catch(() => {}), 1500);
  } catch {
    // The on-screen alarm still shows without sound.
  }
};

onCue("ding", () => ding(true));

export default function VolumeMeter() {
  const { t } = useI18n();
  const [level, setLevel] = useState(0);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const session = useRef(null);
  const [limit, setLimit] = useState(70);
  const [sound, setSound] = useState(true);
  const [alarm, setAlarm] = useState(false);
  useShare("tool:noise", { limit, sound }, { limit: setLimit, sound: setSound });
  const settings = useRef({ limit, sound });
  settings.current = { limit, sound };

  const release = () => {
    const current = session.current;
    session.current = null;
    if (!current) return;
    clearInterval(current.interval);
    clearTimeout(current.alarmTimer);
    current.stream?.getTracks().forEach((track) => track.stop());
    current.context?.close().catch(() => {});
  };

  useEffect(() => release, []);

  const start = async () => {
    if (session.current) return;
    const current = {};
    session.current = current;
    setError("");
    setStatus("pending");

    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!navigator.mediaDevices?.getUserMedia || !AudioContext) {
        throw new Error(t("noise.unavailable"));
      }
      current.context = new AudioContext();
      await current.context.resume();
      if (session.current !== current) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (session.current !== current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      current.stream = stream;
      const analyser = current.context.createAnalyser();
      const source = current.context.createMediaStreamSource(stream);
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      current.interval = setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
        const db = 20 * Math.log10(rms);
        const value = Math.round(Math.max(0, Math.min(100, ((db + 60) / 60) * 100)));
        setLevel(value);
        const now = performance.now();
        if (value < settings.current.limit) {
          current.loudSince = null;
        } else {
          current.loudSince ??= now;
          if (now - current.loudSince >= HOLD_MS && now - (current.lastAlarm ?? -Infinity) >= COOLDOWN_MS) {
            current.lastAlarm = now;
            setAlarm(true);
            if (settings.current.sound) ding();
            clearTimeout(current.alarmTimer);
            current.alarmTimer = setTimeout(() => setAlarm(false), 2500);
          }
        }
      }, 100);
      setStatus("active");
    } catch (cause) {
      if (session.current !== current) return;
      release();
      setStatus("idle");
      setError(cause.name === "NotAllowedError" ? t("noise.denied") : cause.message || t("noise.failed"));
    }
  };

  const active = status === "active";
  // Colors follow the teacher's own limit rather than fixed numbers.
  const zone = !active ? null
    : level < limit - 20 ? { label: t("noise.quiet"), bar: "bg-brand-600", text: "text-brand-800" }
    : level < limit ? { label: t("noise.loud"), bar: "bg-amber-500", text: "text-amber-700" }
    : { label: t("noise.tooLoud"), bar: "bg-red-600", text: "text-red-700" };

  return (
    <div className="tool-stack">
      <div className="tool-readout" data-state={alarm ? "alarm" : undefined} style={{ "--chars": alarm ? 7 : 4 }}>
        {alarm ? t("noise.alarm") : `${level}%`}
      </div>
      <div className="relative">
        <div className="progress-track h-5" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level} aria-label={t("noise.level")}>
          <span className={zone?.bar} style={{ width: `${level}%` }} />
        </div>
        <span className="noise-limit" style={{ insetInlineStart: `${limit}%` }} aria-hidden="true" />
      </div>
      <p className={`tool-status ${zone?.text ?? "text-slate-500"}`} role="status">
        {zone?.label ?? t("noise.off")}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-[11rem] flex-1 items-center gap-3">
          <span className="field-label whitespace-nowrap">{t("noise.limit")}</span>
          <input type="range" min="30" max="95" step="5" value={limit} className="min-w-0 flex-1 accent-red-600"
            onChange={(event) => setLimit(Number(event.target.value))} />
          <span className="w-10 text-end text-sm font-semibold tabular-nums">{limit}%</span>
        </label>
        <button type="button" className="secondary-button px-3" aria-pressed={sound}
          aria-label={t("noise.alarmSound")} title={sound ? t("timer.soundOn") : t("timer.soundOff")}
          onClick={() => setSound((on) => !on)}>
          {sound ? <PiBellRingingBold aria-hidden="true" /> : <PiBellSlashBold aria-hidden="true" />}
        </button>
      </div>
      {error && <p className="tool-error" role="alert">{error}</p>}
      <button className={active ? "secondary-button" : "primary-button"} disabled={status === "pending"} onClick={active ? () => {
        release();
        setLevel(0);
        setAlarm(false);
        setStatus("idle");
      } : start}>
        {active ? <PiMicrophoneSlashBold aria-hidden="true" /> : <PiMicrophoneBold aria-hidden="true" />}
        {active ? t("noise.stop") : status === "pending" ? t("common.waitingMic") : t("noise.start")}
      </button>
    </div>
  );
}
