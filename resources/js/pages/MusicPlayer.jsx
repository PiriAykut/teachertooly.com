import { useState } from "react";
import { PiArrowsClockwiseBold, PiPlayFill } from "react-icons/pi";
import { useI18n } from "../i18n";
import { useShare } from "../pair";
import { remember } from "../history";
import SpotifyFrame from "../components/space/SpotifyFrame";

// Spotify links come as open.spotify.com/(intl-xx/)<type>/<id> or spotify:<type>:<id>.
const kinds = ["track", "album", "playlist", "episode", "show", "artist"];

const parseSpotify = (input) => {
  const text = input.trim();
  const uri = text.match(/^spotify:(\w+):([A-Za-z0-9]{22})$/);
  if (uri && kinds.includes(uri[1])) return { kind: uri[1], id: uri[2] };
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (url.hostname !== "open.spotify.com") return null;
  const [, kind, id] = url.pathname.match(/^\/(?:intl-[\w-]+\/)?(?:embed\/)?(\w+)\/([A-Za-z0-9]{22})/) ?? [];
  return kinds.includes(kind) ? { kind, id } : null;
};

export default function MusicPlayer() {
  const { t } = useI18n();
  const [link, setLink] = useState("");
  const [item, setItem] = useState(null);
  const [error, setError] = useState(false);
  useShare("tool:music", { link, item }, { link: setLink, item: setItem });

  if (!item) {
    return (
      <form className="tool-stack" onSubmit={(event) => {
        event.preventDefault();
        const parsed = parseSpotify(link);
        setError(!parsed);
        if (!parsed) return;
        setItem(parsed);
        remember("musicplayer", "spotify", `Spotify · ${parsed.kind} · ${parsed.id.slice(0, 8)}`, { link: `https://open.spotify.com/${parsed.kind}/${parsed.id}` });
      }}>
        <label className="tool-stack">
          <span className="field-label">{t("music.label")}</span>
          <input className="tool-input w-full" type="text" inputMode="url" autoComplete="off" spellCheck={false} autoFocus
            placeholder="https://open.spotify.com/playlist/…" value={link}
            aria-invalid={error} aria-describedby={error ? "music-error" : "music-help"}
            onChange={(event) => { setLink(event.target.value); setError(false); }} />
        </label>
        {error
          ? <p id="music-error" className="tool-error" role="alert">{t("music.invalid")}</p>
          : <p id="music-help" className="text-sm text-slate-500">{t("music.help")}</p>}
        <button className="primary-button" disabled={!link.trim()}>
          <PiPlayFill aria-hidden="true" />
          {t("music.show")}
        </button>
      </form>
    );
  }

  // A single song gets the compact player; lists get room for their track list.
  const compact = item.kind === "track" || item.kind === "episode";

  return (
    <div className="tool-stack">
      <SpotifyFrame key={`${item.kind}:${item.id}`} kind={item.kind} id={item.id} shareKey="play:music"
        title={t("tool.musicplayer")} className="w-full rounded-2xl border-0" style={{ height: compact ? 152 : 380 }} />
      <p className="text-sm text-slate-500">{t("music.preview")}</p>
      <button className="secondary-button" onClick={() => setItem(null)}>
        <PiArrowsClockwiseBold aria-hidden="true" />
        {t("music.change")}
      </button>
    </div>
  );
}
