import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { playEffect } from "../utils/sounds";
import { serverNow, useShared } from "../pair";
import SoundOutput from "../components/space/SoundOutput";

// One-tap sounds for the moments a class shares: well done, time's up, eyes on me.
const sounds = [
  { id: "applause", emoji: "👏" },
  { id: "bell", emoji: "🔔" },
  { id: "drumroll", emoji: "🥁" },
  { id: "fanfare", emoji: "🎉" },
  { id: "correct", emoji: "✅" },
  { id: "wrong", emoji: "❌" },
  { id: "attention", emoji: "📣" },
  { id: "timeup", emoji: "⏰" },
];

export default function SoundBoard() {
  const { t } = useI18n();
  // The button that is sounding stays lit until its effect is over.
  const [playing, setPlaying] = useState(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const sound = (id) => {
    const seconds = playEffect(id);
    clearTimeout(timer.current);
    setPlaying(id);
    timer.current = setTimeout(() => setPlaying(null), Math.max(300, seconds * 1000));
  };

  // A tap sounds on every paired device; an old one is not replayed.
  const share = useShared("tool:sound", ({ id, at }) => {
    if (serverNow() - at < 5000) sound(id);
  });
  const play = (id) => {
    sound(id);
    share({ id, at: serverNow() });
  };

  return (
    <>
      <div className="sound-grid">
        {sounds.map(({ id, emoji }) => (
          <button key={id} type="button" className="sound-button" data-playing={playing === id} onClick={() => play(id)}>
            <span className="sound-emoji" aria-hidden="true">{emoji}</span>
            <span>{t(`sound.${id}`)}</span>
          </button>
        ))}
      </div>
      <div className="video-remote"><SoundOutput /></div>
    </>
  );
}
