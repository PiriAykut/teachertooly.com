import { useEffect, useRef, useState } from "react";
import { PiDownloadSimpleBold, PiMicrophoneBold, PiPauseFill, PiPlayFill, PiStopFill } from "react-icons/pi";
import useStopwatch from "../hooks/useStopwatch";
import { useI18n } from "../i18n";
import { OwnSoundNote } from "../components/space/SoundOutput";
import { useRemoteTool } from "../modules/kit/bus";
import { useWords } from "../modules/kit/useTool";

// What only the phone's remote says.
const words = {
  ask: ["Tahtanın mikrofonu kayda başlasın mı?", "Start recording with the board's microphone?"], state: ["Durum", "State"],
  touch: ["Tarayıcı sesi açmadı. Tahtaya bir kez dokunup yeniden deneyin", "The browser did not allow the sound. Touch the board once and try again"],
  ready: ["Kayıt hazır", "The recording is ready"], note: ["Ses Kaydı", "Sound Recording"], play: ["Kaydı Dinlet", "Play The Recording"], hush: ["Dinletmeyi Durdur", "Stop Playing"],
};

const audioExtensions = {
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/webm": "webm",
};

export default function SoundRecording() {
  const { t } = useI18n();
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(null);
  const [title, setTitle] = useState("");
  const session = useRef(null);
  const preview = useRef(null);
  const save = useRef(null);
  const [playing, setPlaying] = useState(false);
  const w = useWords(words);
  const { elapsed, toggle, reset } = useStopwatch();

  useEffect(() => () => {
    const current = session.current;
    session.current = null;
    if (!current) return;
    if (current.recorder && current.recorder.state !== "inactive") current.recorder.stop();
    current.stream?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => () => {
    if (recording) URL.revokeObjectURL(recording.url);
  }, [recording]);

  const start = async () => {
    if (session.current) return;
    const current = {};
    session.current = current;
    setError("");
    setStatus("pending");
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new Error(t("rec.unavailable"));
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (session.current !== current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      current.stream = stream;
      const recorder = new MediaRecorder(stream);
      current.recorder = recorder;
      const chunks = [];
      recorder.ondataavailable = ({ data }) => {
        if (data.size) chunks.push(data);
      };
      recorder.onerror = () => {
        if (session.current !== current) return;
        current.failed = true;
        reset();
        setError(t("rec.stoppedUnexpectedly"));
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        if (session.current !== current) return;
        session.current = null;
        setStatus("idle");
        reset();
        if (current.failed) return;
        if (!chunks.length) {
          setError(t("rec.noAudio"));
          return;
        }
        const type = recorder.mimeType || chunks[0].type;
        const blob = new Blob(chunks, { type });
        setRecording({
          url: URL.createObjectURL(blob),
          extension: audioExtensions[type.split(";")[0]] || "audio",
        });
      };
      recorder.start();
      setStatus("recording");
      setRecording(null);
      setPlaying(false);
      toggle();
    } catch (cause) {
      if (session.current !== current) return;
      current.stream?.getTracks().forEach((track) => track.stop());
      session.current = null;
      setStatus("idle");
      setError(cause.name === "NotAllowedError" ? t("rec.denied") : cause.message || t("rec.failed"));
    }
  };

  const pauseOrResume = () => {
    const recorder = session.current?.recorder;
    if (recorder?.state === "recording") {
      recorder.pause();
      setStatus("paused");
      toggle();
    } else if (recorder?.state === "paused") {
      recorder.resume();
      setStatus("recording");
      toggle();
    }
  };

  const finish = () => {
    const recorder = session.current?.recorder;
    if (!recorder || recorder.state === "inactive") return;
    recorder.stop();
    setStatus("saving");
  };

  const active = status === "recording" || status === "paused";
  const startLabel = status === "pending" ? t("common.waitingMic") : status === "saving" ? t("rec.preparing") : recording ? t("rec.again") : t("rec.start");
  // A paired phone presses the same buttons; the microphone and the file are the board's own.
  useRemoteTool("soundrecording", (action, value) => {
    if (action === "start") start();
    if (action === "stop") finish();
    if (action === "pause") pauseOrResume();
    if (action === "title") setTitle(value);
    if (action === "save") save.current?.click();
    if (action === "play") {
      if (playing) preview.current?.pause();
      // A board nobody has touched since it opened may not make a sound by itself.
      else preview.current?.play().then(() => setError(""), () => setError(w("touch")));
    }
  }, () => [
    error && { id: "error", type: "info", label: w("note"), value: error },
    active && { id: "state", type: "info", label: w("state"), value: status === "paused" ? t("rec.paused") : t("rec.recording") },
    ...(active ? [
      { id: "stop", type: "button", main: true, label: t("rec.stop") },
      { id: "pause", type: "button", label: status === "paused" ? t("common.resume") : t("common.pause") },
    ] : [{ id: "start", type: "button", main: !recording, label: startLabel, confirm: w("ask"), disabled: status !== "idle" }]),
    ...(recording ? [
      { id: "ready", type: "info", label: w("state"), value: w("ready") },
      { id: "play", type: "button", main: true, label: w(playing ? "hush" : "play") },
      { id: "title", type: "text", label: t("rec.fileName"), value: title, max: 120 },
      { id: "save", type: "button", label: t("rec.download") },
    ] : []),
  ].filter(Boolean));
  const seconds = Math.floor(elapsed / 1000);
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div className="tool-stack">
      <div className="tool-readout" data-state={status === "recording" ? "live" : undefined} style={{ "--chars": time.length + 1 }} role="timer">
        {status === "recording" && <span className="recording-dot me-[.25em] inline-block h-[.35em] w-[.35em] rounded-full bg-white align-middle" aria-hidden="true" />}
        {time}
      </div>
      {active && <p className="tool-status text-slate-700" role="status">{status === "paused" ? t("rec.paused") : t("rec.recording")}</p>}
      {error && <p className="tool-error" role="alert">{error}</p>}
      {active ? (
        <div className="tool-actions">
          <button className="primary-button" onClick={finish}>
            <PiStopFill aria-hidden="true" />
            {t("rec.stop")}
          </button>
          <button className="secondary-button" onClick={pauseOrResume}>
            {status === "paused" ? <PiPlayFill aria-hidden="true" /> : <PiPauseFill aria-hidden="true" />}
            {status === "paused" ? t("common.resume") : t("common.pause")}
          </button>
        </div>
      ) : (
        <button className="primary-button" onClick={start} disabled={status !== "idle"}>
          <PiMicrophoneBold aria-hidden="true" />
          {startLabel}
        </button>
      )}
      {recording && (
        <div className="tool-stack border-t border-slate-200 pt-3">
          <audio ref={preview} className="w-full" controls src={recording.url} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} aria-label={t("rec.preview")} />
          <OwnSoundNote />
          <label className="tool-stack">
            <span className="field-label">{t("rec.fileName")}</span>
            <input className="tool-input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t("rec.defaultName")} />
          </label>
          <a ref={save} className="secondary-button" href={recording.url} download={`${title.trim() || t("rec.defaultName")}.${recording.extension}`}>
            <PiDownloadSimpleBold aria-hidden="true" />
            {t("rec.download")}
          </a>
        </div>
      )}
    </div>
  );
}
