import { useCallback, useEffect, useRef, useState } from "react";
import { PiCameraBold, PiCameraRotateBold, PiFlipHorizontalBold, PiPauseBold, PiPlayBold, PiWebcamBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { useRemoteTool } from "../modules/kit/bus";
import { useWords } from "../modules/kit/useTool";

// What only the phone's remote says.
const words = {
  ask: ["Tahtanın kamerası açılsın mı?", "Turn on the board's camera?"], note: ["Kamera", "Camera"],
};

// The board listens for this to drop a camera snapshot onto the board as a picture.
export const ADD_IMAGE_EVENT = "ftt:add-image";

export default function CameraTool() {
  const { t } = useI18n();
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [cameras, setCameras] = useState([]);
  const [cameraId, setCameraId] = useState("");
  const [mirror, setMirror] = useState(true);
  const [frozen, setFrozen] = useState(false);
  const [flash, setFlash] = useState(false);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const start = async (deviceId = cameraId) => {
    setError("");
    setStatus("pending");
    stop();
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error(t("camera.unavailable"));
      const stream = await navigator.mediaDevices.getUserMedia({
        video: deviceId ? { deviceId: { exact: deviceId } } : { width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play().catch(() => {});
      // Labels are only readable once permission is granted.
      const devices = (await navigator.mediaDevices.enumerateDevices()).filter((device) => device.kind === "videoinput");
      setCameras(devices);
      const active = stream.getVideoTracks()[0]?.getSettings().deviceId ?? "";
      setCameraId(active);
      // Front cameras are easier to use mirrored; a document or rear camera should read the right way round.
      const facing = stream.getVideoTracks()[0]?.getSettings().facingMode;
      setMirror(facing ? facing === "user" : devices.length <= 1);
      setFrozen(false);
      setStatus("live");
    } catch (cause) {
      stop();
      setStatus("idle");
      setError(cause.name === "NotAllowedError" ? t("camera.denied") : cause.name === "NotFoundError" ? t("camera.none") : cause.message || t("camera.failed"));
    }
  };

  const toggleFreeze = () => {
    const video = videoRef.current;
    if (frozen) video.play().catch(() => {});
    else video.pause();
    setFrozen(!frozen);
  };

  const snapshot = () => {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (mirror) {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      window.dispatchEvent(new CustomEvent(ADD_IMAGE_EVENT, { detail: new File([blob], "camera.jpg", { type: "image/jpeg" }) }));
      setFlash(true);
      setTimeout(() => setFlash(false), 250);
    }, "image/jpeg", 0.9);
  };

  const live = status === "live";
  const w = useWords(words);
  const close = () => { stop(); setStatus("idle"); setFrozen(false); };
  // A paired phone presses the same buttons; the camera is the board's own, chosen by its place in the list.
  useRemoteTool("camera", (action, value) => {
    if (action === "start") start();
    if (action === "snapshot") snapshot();
    if (action === "freeze" && value !== frozen) toggleFreeze();
    if (action === "mirror") setMirror(value);
    if (action === "choose") start(cameras[value].deviceId);
    if (action === "stop") close();
  }, () => [
    error && { id: "error", type: "info", label: w("note"), value: error },
    !live && { id: "start", type: "button", main: true, label: status === "pending" ? t("camera.waiting") : t("camera.start"), confirm: w("ask"), disabled: status === "pending" },
    ...(live ? [
      { id: "snapshot", type: "button", main: true, label: t("camera.snapshot") },
      { id: "freeze", type: "toggle", label: t("camera.freeze"), value: frozen },
      { id: "mirror", type: "toggle", label: t("camera.mirror"), value: mirror },
      cameras.length > 1 && { id: "choose", type: "choice", label: t("camera.choose"), value: cameras.findIndex((one) => one.deviceId === cameraId), options: cameras.map((one, id) => ({ id, label: one.label || t("camera.nth", { n: id + 1 }) })) },
      { id: "stop", type: "button", label: t("camera.stop") },
    ] : []),
  ].filter(Boolean));

  return (
    <div className="tool-stack">
      <div className="camera-frame" data-flash={flash}>
        <video ref={videoRef} className="camera-video" style={{ transform: mirror ? "scaleX(-1)" : "none" }}
          playsInline muted aria-label={t("tool.camera")} hidden={!live} />
        {!live && (
          <div className="grid h-full place-items-center p-6 text-center text-slate-400">
            <PiWebcamBold className="text-6xl" aria-hidden="true" />
          </div>
        )}
        {live && frozen && <span className="camera-badge">{t("camera.frozen")}</span>}
      </div>

      {error && <p className="tool-error" role="alert">{error}</p>}

      {!live ? (
        <button type="button" className="primary-button" disabled={status === "pending"} onClick={() => start()}>
          <PiWebcamBold aria-hidden="true" />
          {status === "pending" ? t("camera.waiting") : t("camera.start")}
        </button>
      ) : (
        <>
          <div className="tool-actions">
            <button type="button" className="primary-button" onClick={snapshot}>
              <PiCameraBold aria-hidden="true" />
              {t("camera.snapshot")}
            </button>
            <button type="button" className="secondary-button px-3" aria-pressed={frozen}
              aria-label={frozen ? t("camera.unfreeze") : t("camera.freeze")} title={frozen ? t("camera.unfreeze") : t("camera.freeze")}
              onClick={toggleFreeze}>
              {frozen ? <PiPlayBold aria-hidden="true" /> : <PiPauseBold aria-hidden="true" />}
            </button>
            <button type="button" className="secondary-button px-3" aria-pressed={mirror}
              aria-label={t("camera.mirror")} title={t("camera.mirror")} onClick={() => setMirror((on) => !on)}>
              <PiFlipHorizontalBold aria-hidden="true" />
            </button>
          </div>
          {cameras.length > 1 && (
            <label className="flex items-center gap-2">
              <PiCameraRotateBold className="shrink-0 text-xl text-slate-500" aria-hidden="true" />
              <span className="sr-only">{t("camera.choose")}</span>
              <select className="tool-input min-w-0 flex-1" value={cameraId} onChange={(event) => start(event.target.value)}>
                {cameras.map((camera, index) => (
                  <option key={camera.deviceId} value={camera.deviceId}>{camera.label || t("camera.nth", { n: index + 1 })}</option>
                ))}
              </select>
            </label>
          )}
          <button type="button" className="secondary-button" onClick={close}>
            {t("camera.stop")}
          </button>
        </>
      )}
    </div>
  );
}
