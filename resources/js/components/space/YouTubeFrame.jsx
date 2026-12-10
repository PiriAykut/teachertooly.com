import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { PiPauseFill, PiPlayFill, PiSpeakerHighFill } from "react-icons/pi";
import { useI18n } from "../../i18n";
import { serverNow, usePair, useShared } from "../../pair";
import words from "./remoteWords";

// A YouTube player that paired devices can start and stop for each other. It is driven by
// messages to the embedded player, so no script from YouTube is loaded on the page.
const ORIGIN = "https://www.youtube-nocookie.com";

export default function YouTubeFrame({ videoId, start = 0, shareKey, title, className, style, onTitle }) {
  const { lang } = useI18n();
  const w = words[lang] ?? words.en;
  const { room, paused } = usePair();
  const frame = useRef(null);
  const time = useRef(start);
  const state = useRef(-1);
  const wanted = useRef(null);
  const check = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);

  const post = (message) => frame.current?.contentWindow?.postMessage(JSON.stringify(message), ORIGIN);
  const command = (func, ...args) => post({ event: "command", func, args });

  const apply = (next) => {
    if (next?.video !== videoId) return;
    wanted.current = next;
    setPlaying(next.playing);
    // The phone remote does not know where the video is: without a time it stays there.
    if (typeof next.time === "number") command("seekTo", next.playing ? next.time + Math.max(0, serverNow() - next.at) / 1000 : next.time, true);
    command(next.playing ? "playVideo" : "pauseVideo");
    clearTimeout(check.current);
    // A browser may refuse to start sound on a screen nobody has touched: start it muted.
    if (next.playing) {
      check.current = setTimeout(() => {
        if (state.current === 1 || state.current === 3) return;
        command("mute");
        command("playVideo");
        setMuted(true);
      }, 2500);
    }
  };
  const share = useShared(shareKey, apply);

  const latest = useRef(apply);
  latest.current = apply;
  // The video's own name, as the player reports it.
  const named = useRef(onTitle);
  named.current = onTitle;
  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== ORIGIN || event.source !== frame.current?.contentWindow) return;
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      // The player is up: what another device asked for before that is done now.
      if (data.event === "onReady" && wanted.current) latest.current(wanted.current);
      const info = data.info;
      if (!info || typeof info !== "object") return;
      if (info.videoData?.title) named.current?.(info.videoData.title);
      if (typeof info.currentTime === "number") time.current = info.currentTime;
      if (typeof info.playerState === "number") {
        state.current = info.playerState;
        setPlaying(info.playerState === 1 || info.playerState === 3);
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(check.current);
    };
  }, []);

  const toggle = () => {
    const next = { video: videoId, playing: !playing, time: time.current, at: serverNow() };
    apply(next);
    share(next);
  };

  const src = `${ORIGIN}/embed/${videoId}?rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}&hl=${lang}${start ? `&start=${start}` : ""}`;

  return (
    <>
      <iframe
        ref={frame}
        className={className}
        style={style}
        src={src}
        title={title}
        // Asks the player to report its state from now on.
        onLoad={() => post({ event: "listening" })}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
      {room && !paused && (
        <div className="video-remote">
          <button type="button" className="primary-button" onClick={toggle}>
            {playing ? <PiPauseFill aria-hidden="true" /> : <PiPlayFill aria-hidden="true" />}
            {playing ? w.pause : w.play}
          </button>
          {muted && (
            <button type="button" className="secondary-button" onClick={() => { command("unMute"); setMuted(false); }}>
              <PiSpeakerHighFill aria-hidden="true" />
              {w.sound}
            </button>
          )}
        </div>
      )}
    </>
  );
}

YouTubeFrame.propTypes = {
  videoId: PropTypes.string.isRequired,
  start: PropTypes.number,
  shareKey: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  className: PropTypes.string,
  style: PropTypes.object,
  onTitle: PropTypes.func,
};
