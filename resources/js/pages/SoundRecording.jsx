import { useEffect, useRef, useState } from "react";
import { PiDownloadSimpleBold, PiMicrophoneBold, PiPauseFill, PiPlayFill, PiStopFill } from "react-icons/pi";
import useStopwatch from "../hooks/useStopwatch";
import { useI18n } from "../i18n";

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

  const active = status === "recording" || status === "paused";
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
          <button className="primary-button" onClick={() => {
            const recorder = session.current?.recorder;
            if (!recorder || recorder.state === "inactive") return;
            recorder.stop();
            setStatus("saving");
          }}>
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
          {status === "pending" ? t("common.waitingMic") : status === "saving" ? t("rec.preparing") : recording ? t("rec.again") : t("rec.start")}
        </button>
      )}
      {recording && (
        <div className="tool-stack border-t border-slate-200 pt-3">
          <audio className="w-full" controls src={recording.url} aria-label={t("rec.preview")} />
          <label className="tool-stack">
            <span className="field-label">{t("rec.fileName")}</span>
            <input className="tool-input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t("rec.defaultName")} />
          </label>
          <a className="secondary-button" href={recording.url} download={`${title.trim() || t("rec.defaultName")}.${recording.extension}`}>
            <PiDownloadSimpleBold aria-hidden="true" />
            {t("rec.download")}
          </a>
        </div>
      )}
    </div>
  );
}
