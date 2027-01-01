import { useCallback, useEffect, useRef, useState } from "react";
import {
  PiFileAudioDuotone, PiFileVideoDuotone, PiPauseBold, PiPlayBold, PiPlusBold, PiRepeatBold, PiSkipBackBold,
  PiSkipForwardBold, PiSpeakerHighBold, PiSpeakerXBold, PiUploadSimpleBold, PiXBold,
} from "react-icons/pi";
import { useI18n } from "../i18n";
import { useRemoteTool } from "../modules/kit/bus";
import { useWords } from "../modules/kit/useTool";
import { remember } from "../history";
import { OwnSoundNote } from "../components/space/SoundOutput";

// Plays video and audio files from this computer: no internet needed, nothing uploaded.
// Several files make a playlist. Big controls for a touch board: play, a seek bar, speed,
// repeat and volume; audio gets a moving picture of its sound so the class sees it playing.

// What only the phone's remote says.
const words = {
  files: ["Dosyalar", "Files"], none: ["Önce tahtada bir video ya da ses dosyası seçin", "First choose a video or audio file on the board"], back: ["10 Saniye Geri", "Back 10 Seconds"], on: ["10 Saniye İleri", "On 10 Seconds"], mute: ["Sesi Kapat", "Mute"],
  failed: ["Uyarı", "Note"],
  touch: ["Tarayıcı sesi açmadı. Tahtaya bir kez dokunup yeniden deneyin", "The browser did not allow the sound. Touch the board once and try again"],
};

const speeds = [0.5, 0.75, 1, 1.25, 1.5];
const time = (seconds) => {
  if (!Number.isFinite(seconds)) return "0:00";
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${rest}` : `${m}:${rest}`;
};

export default function LocalMedia() {
  const { t } = useI18n();
  const [list, setList] = useState([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [length, setLength] = useState(0);
  const [rate, setRate] = useState(1);
  const [loop, setLoop] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [failed, setFailed] = useState(false);
  const media = useRef(null);
  const input = useRef(null);
  const canvas = useRef(null);
  const audio = useRef(null); // { context, analyser, element }

  const item = list[index];
  const isVideo = item?.file.type.startsWith("video/");

  const add = (files) => {
    const usable = [...files].filter((file) => /^(audio|video)\//.test(file.type) || /\.(mp3|m4a|wav|ogg|oga|flac|aac|mp4|m4v|webm|mov|mkv)$/i.test(file.name));
    if (!usable.length) return;
    usable.forEach((file) => remember("localmedia", "media", file.name));
    setList((old) => {
      if (!old.length) setIndex(0);
      return [...old, ...usable.map((file) => ({ file, url: URL.createObjectURL(file), id: `${file.name}-${file.size}-${Math.random()}` }))];
    });
  };
  // Files are only kept while the panel is open; their URLs go when it closes.
  const listRef = useRef(list);
  listRef.current = list;
  useEffect(() => () => listRef.current.forEach((entry) => URL.revokeObjectURL(entry.url)), []);

  const remove = (id) => {
    const at = list.findIndex((entry) => entry.id === id);
    if (at < 0) return;
    URL.revokeObjectURL(list[at].url);
    const next = list.filter((entry) => entry.id !== id);
    setList(next);
    if (at < index) setIndex(index - 1);
    else if (at === index) {
      setIndex(Math.min(index, Math.max(0, next.length - 1)));
      setPlaying(false);
    }
  };

  // A new file: start from the top with the chosen speed and volume.
  useEffect(() => {
    const element = media.current;
    if (!element) return;
    setFailed(false);
    setNow(0);
    element.playbackRate = rate;
    element.volume = volume;
    element.muted = muted;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id]);
  useEffect(() => { if (media.current) media.current.playbackRate = rate; }, [rate]);
  useEffect(() => { if (media.current) { media.current.volume = volume; media.current.muted = muted; } }, [volume, muted]);

  // The sound picture for audio: bars that follow the music.
  const draw = useCallback(() => {
    const target = canvas.current;
    const graph = audio.current;
    if (!target || !graph) return;
    const context2d = target.getContext("2d");
    const data = new Uint8Array(graph.analyser.frequencyBinCount);
    let frame;
    const paint = () => {
      graph.analyser.getByteFrequencyData(data);
      const { width, height } = target;
      context2d.clearRect(0, 0, width, height);
      const bars = 48;
      const gap = 4;
      const barWidth = (width - gap * (bars - 1)) / bars;
      const color = getComputedStyle(target).color;
      context2d.fillStyle = color;
      for (let i = 0; i < bars; i += 1) {
        const value = data[Math.floor((i / bars) * data.length * 0.7)] / 255;
        const barHeight = Math.max(6, value * height);
        const x = i * (barWidth + gap);
        context2d.globalAlpha = 0.35 + value * 0.65;
        context2d.beginPath();
        context2d.roundRect(x, (height - barHeight) / 2, barWidth, barHeight, barWidth / 2);
        context2d.fill();
      }
      frame = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    if (!item || isVideo || !playing) return undefined;
    const element = media.current;
    try {
      if (!audio.current || audio.current.element !== element) {
        const Context = window.AudioContext || window.webkitAudioContext;
        const context = audio.current?.context ?? new Context();
        const analyser = context.createAnalyser();
        analyser.fftSize = 256;
        context.createMediaElementSource(element).connect(analyser);
        analyser.connect(context.destination);
        audio.current = { context, analyser, element };
      }
      if (audio.current.context.state === "suspended") audio.current.context.resume();
    } catch {
      return undefined; // No sound picture; the audio still plays.
    }
    return draw();
  }, [item, isVideo, playing, draw]);

  const toggle = () => {
    const element = media.current;
    if (!element) return;
    if (element.paused) element.play().then(() => setFailed(false), (cause) => { if (cause.name !== "AbortError") setFailed(cause.name === "NotAllowedError" ? "touch" : true); });
    else element.pause();
  };
  const go = (step) => {
    if (!list.length) return;
    setIndex((at) => (at + step + list.length) % list.length);
    setPlaying(false);
  };
  const ended = () => {
    if (index + 1 < list.length) {
      setIndex(index + 1);
      // The next file starts by itself once it has loaded.
      setTimeout(() => media.current?.play().catch(() => {}), 50);
    }
  };

  const w = useWords(words);
  const jump = (by) => {
    const element = media.current;
    if (element) element.currentTime = Math.max(0, Math.min(element.duration || 0, element.currentTime + by));
  };
  // A paired phone plays what was opened on the board; the files themselves stay there.
  useRemoteTool("localmedia", (action, value) => {
    if (action === "play") toggle();
    if (action === "prev") go(-1);
    if (action === "next") go(1);
    if (action === "back") jump(-10);
    if (action === "on") jump(10);
    if (action === "file" && value !== index) { setIndex(value); setPlaying(false); }
    if (action === "volume") { setVolume(value / 100); setMuted(false); }
    if (action === "mute") setMuted(value);
    if (action === "loop") setLoop(value);
    if (action === "speed") setRate(value);
  }, () => (item ? [
    failed && { id: "failed", type: "info", label: w("failed"), value: failed === "touch" ? w("touch") : t("lm.unsupported") },
    { id: "play", type: "button", main: true, label: playing ? t("lm.pause") : t("lm.play") },
    { id: "back", type: "button", label: w("back") },
    { id: "on", type: "button", label: w("on") },
    list.length > 1 && { id: "file", type: "choice", label: w("files"), value: index, options: list.map((entry, id) => ({ id, label: entry.file.name })) },
    list.length > 1 && { id: "prev", type: "button", label: t("lm.prev") },
    list.length > 1 && { id: "next", type: "button", label: t("lm.next") },
    { id: "volume", type: "step", label: `${t("lm.volume")} (%)`, value: Math.round(volume * 100), min: 0, max: 100, step: 10 },
    { id: "mute", type: "toggle", label: w("mute"), value: muted },
    { id: "loop", type: "toggle", label: t("lm.loop"), value: loop },
    { id: "speed", type: "choice", label: t("lm.speed"), value: rate, options: speeds.map((id) => ({ id, label: `${id}×` })) },
  ].filter(Boolean) : [{ id: "none", type: "info", label: w("files"), value: w("none") }]));

  const picker = (
    <input ref={input} type="file" accept="audio/*,video/*" multiple hidden onChange={(event) => { add(event.target.files); event.target.value = ""; }} />
  );

  if (!item) {
    return (
      <div className="tool-stack">
        {picker}
        <button type="button" className="lm-drop" data-dragging={dragging} onClick={() => input.current.click()}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
          onDrop={(event) => { event.preventDefault(); setDragging(false); add(event.dataTransfer.files); }}>
          <PiUploadSimpleBold aria-hidden="true" />
          <b>{t("lm.pick")}</b>
          <span>{t("lm.drop")}</span>
        </button>
        <p className="tool-hint">{t("lm.hint")}</p>
      </div>
    );
  }

  return (
    <div className="tool-stack" onKeyDown={(event) => {
      if (event.target.closest("input, textarea")) return;
      if (event.key === " ") { event.preventDefault(); toggle(); }
      if (event.key === "ArrowRight" && media.current) media.current.currentTime += 5;
      if (event.key === "ArrowLeft" && media.current) media.current.currentTime -= 5;
    }}>
      {picker}
      <div className="lm-stage" data-video={isVideo}>
        {isVideo ? (
          <video key={item.id} ref={media} src={item.url} className="lm-video" playsInline loop={loop} onClick={toggle}
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={ended} onError={() => setFailed(true)}
            onTimeUpdate={(event) => setNow(event.currentTarget.currentTime)} onLoadedMetadata={(event) => setLength(event.currentTarget.duration)} />
        ) : (
          <>
            <audio key={item.id} ref={media} src={item.url} loop={loop}
              onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={ended} onError={() => setFailed(true)}
              onTimeUpdate={(event) => setNow(event.currentTarget.currentTime)} onLoadedMetadata={(event) => setLength(event.currentTarget.duration)} />
            <div className="lm-audio">
              <PiFileAudioDuotone aria-hidden="true" />
              <canvas ref={canvas} width="640" height="120" className="lm-bars" data-playing={playing} aria-hidden="true" />
            </div>
          </>
        )}
        {failed && <p className="lm-failed" role="alert">{failed === "touch" ? w("touch") : t("lm.unsupported")}</p>}
      </div>

      <p className="lm-title" title={item.file.name}>{item.file.name}</p>
      <OwnSoundNote />

      <div className="lm-seek">
        <span>{time(now)}</span>
        <input type="range" min={0} max={length || 0} step={0.1} value={Math.min(now, length || 0)} aria-label={t("lm.position")}
          onChange={(event) => { if (media.current) media.current.currentTime = Number(event.target.value); setNow(Number(event.target.value)); }} />
        <span>{time(length)}</span>
      </div>

      <div className="lm-controls">
        <button type="button" className="secondary-button lm-icon" disabled={list.length < 2} aria-label={t("lm.prev")} title={t("lm.prev")} onClick={() => go(-1)}>
          <PiSkipBackBold aria-hidden="true" />
        </button>
        <button type="button" className="primary-button lm-play" aria-label={playing ? t("lm.pause") : t("lm.play")} onClick={toggle}>
          {playing ? <PiPauseBold aria-hidden="true" /> : <PiPlayBold aria-hidden="true" />}
        </button>
        <button type="button" className="secondary-button lm-icon" disabled={list.length < 2} aria-label={t("lm.next")} title={t("lm.next")} onClick={() => go(1)}>
          <PiSkipForwardBold aria-hidden="true" />
        </button>
        <span className="lm-gap" />
        <button type="button" className="secondary-button lm-icon" aria-pressed={loop} aria-label={t("lm.loop")} title={t("lm.loop")} onClick={() => setLoop((on) => !on)}>
          <PiRepeatBold aria-hidden="true" />
        </button>
        <span className="lm-volume">
          <button type="button" className="icon-button" aria-label={t("lm.volume")} title={t("lm.volume")} onClick={() => setMuted((on) => !on)}>
            {muted || volume === 0 ? <PiSpeakerXBold aria-hidden="true" /> : <PiSpeakerHighBold aria-hidden="true" />}
          </button>
          <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume} aria-label={t("lm.volume")}
            onChange={(event) => { setVolume(Number(event.target.value)); setMuted(false); }} />
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="field-label">{t("lm.speed")}</span>
        {speeds.map((speed) => (
          <button key={speed} type="button" className="chip" aria-pressed={rate === speed} onClick={() => setRate(speed)}>{speed}×</button>
        ))}
      </div>

      <div className="lm-list">
        <ol>
          {list.map((entry, at) => (
            <li key={entry.id} data-current={at === index}>
              <button type="button" className="lm-item" onClick={() => { setIndex(at); setPlaying(false); }}>
                {entry.file.type.startsWith("video/") ? <PiFileVideoDuotone aria-hidden="true" /> : <PiFileAudioDuotone aria-hidden="true" />}
                <span>{entry.file.name}</span>
              </button>
              <button type="button" className="icon-button lm-remove" aria-label={t("lm.remove")} title={t("lm.remove")} onClick={() => remove(entry.id)}>
                <PiXBold aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="secondary-button" onClick={() => input.current.click()}>
          <PiPlusBold aria-hidden="true" />
          {t("lm.add")}
        </button>
      </div>
    </div>
  );
}
