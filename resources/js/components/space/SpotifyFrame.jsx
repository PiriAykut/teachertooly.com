import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { PiPauseFill, PiPlayFill } from "react-icons/pi";
import { useI18n } from "../../i18n";
import { serverNow, usePair, useShared } from "../../pair";
import { soundHere, useSoundHere } from "../../sound";
import words from "./remoteWords";
import SoundOutput from "./SoundOutput";

// A Spotify player that paired devices can start and stop for each other. It is driven by
// messages to the embedded player, so no script from Spotify is loaded on the page.
const ORIGIN = "https://open.spotify.com";

export default function SpotifyFrame({ kind, id, shareKey, title, className, style }) {
  const { lang } = useI18n();
  const w = words[lang] ?? words.en;
  const { room, paused } = usePair();
  const uri = `${kind}:${id}`;
  const frame = useRef(null);
  const position = useRef(0);
  const state = useRef({ ready: false, started: false, playing: false });
  const wanted = useRef(null);
  const check = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const here = useSoundHere();
  // When this player was last told something: what it reports right after is not a hand's doing.
  const told = useRef(0);

  const post = (message) => frame.current?.contentWindow?.postMessage(message, ORIGIN);

  const apply = (next) => {
    if (next?.uri !== uri) return;
    wanted.current = next;
    setPlaying(next.playing);
    setBlocked(false);
    clearTimeout(check.current);
    // The player is not up yet: this is done when it says it is.
    if (!state.current.ready) return;
    told.current = Date.now();
    // Spotify's player cannot be made silent: it plays only on the device that is heard.
    if (!soundHere()) {
      post({ command: "pause" });
      return;
    }
    // The phone remote does not know where the music is: without a time it stays there.
    const timed = typeof next.time === "number";
    const at = timed && next.playing ? next.time + Math.max(0, serverNow() - next.at) / 1000 : next.time;
    if (!next.playing) {
      post({ command: "pause" });
      if (timed && state.current.started) post({ command: "seek", timestamp: at });
      return;
    }
    post({ command: state.current.started ? "resume" : "play" });
    if (at > 1) post({ command: "seek", timestamp: at });
    // A browser may refuse to start sound on a screen nobody has touched.
    check.current = setTimeout(() => setBlocked(!state.current.playing), 4000);
  };
  const share = useShared(shareKey, apply);

  // The sound went to another device or came here while the music plays: it goes on there.
  const turn = () => {
    if (!room || paused || !wanted.current?.playing) return;
    if (!soundHere() && state.current.playing) {
      const next = { uri, playing: true, time: position.current, at: serverNow() };
      share(next);
      apply(next);
    } else apply(wanted.current);
  };
  const turned = useRef(turn);
  turned.current = turn;
  const before = useRef(here);
  useEffect(() => {
    if (before.current === here) return;
    before.current = here;
    turned.current();
  }, [here]);

  // Started or stopped with the player's own buttons: the other devices follow.
  const follow = (on) => {
    if (!room || paused || Date.now() - told.current < 1500 || on === Boolean(wanted.current?.playing)) return;
    const next = { uri, playing: on, time: position.current, at: serverNow() };
    share(next);
    if (soundHere()) wanted.current = next;
    else apply(next);
  };
  const followed = useRef(follow);
  followed.current = follow;

  const latest = useRef(apply);
  latest.current = apply;
  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== ORIGIN || event.source !== frame.current?.contentWindow) return;
      const { type, payload } = event.data ?? {};
      if (type === "ready") {
        state.current.ready = true;
        if (wanted.current) latest.current(wanted.current);
      }
      if (type !== "playback_update" || !payload) return;
      const before = state.current.playing;
      position.current = payload.position / 1000;
      state.current.playing = !payload.isPaused && !payload.isBuffering;
      if (state.current.playing) {
        state.current.started = true;
        setBlocked(false);
      }
      // Where it is not heard the button tells what the other device does.
      if (soundHere()) setPlaying(!payload.isPaused);
      if (before !== state.current.playing && (state.current.playing || (payload.isPaused && soundHere()))) followed.current(state.current.playing);
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(check.current);
    };
  }, []);

  const toggle = () => {
    const next = { uri, playing: !playing, time: soundHere() ? position.current : null, at: serverNow() };
    apply(next);
    share(next);
  };

  return (
    <>
      <iframe
        ref={frame}
        className={className}
        style={style}
        src={`${ORIGIN}/embed/${kind}/${id}?utm_source=generator`}
        title={title}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      />
      {room && !paused && (
        <div className="video-remote">
          <button type="button" className="primary-button" onClick={toggle}>
            {playing ? <PiPauseFill aria-hidden="true" /> : <PiPlayFill aria-hidden="true" />}
            {playing ? w.pause : w.play}
          </button>
          <SoundOutput />
        </div>
      )}
      {blocked && <p className="text-sm text-slate-500" role="status">{w.blocked}</p>}
    </>
  );
}

SpotifyFrame.propTypes = {
  kind: PropTypes.string.isRequired,
  id: PropTypes.string.isRequired,
  shareKey: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  className: PropTypes.string,
  style: PropTypes.object,
};
