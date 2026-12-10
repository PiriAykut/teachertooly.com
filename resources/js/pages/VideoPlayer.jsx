import { useState } from "react";
import { PiArrowsClockwiseBold, PiPlayFill } from "react-icons/pi";
import { useI18n } from "../i18n";
import { useShare } from "../pair";
import { remember, rename, youTubeLink } from "../history";
import YouTubeFrame from "../components/space/YouTubeFrame";

// Accepts the link forms people actually paste: watch?v=, youtu.be/, shorts/, live/, embed/,
// optionally with a start time (t=90, t=1m30s, start=90). A bare 11-character id works too.
const parseYouTube = (input) => {
  const text = input.trim();
  if (/^[\w-]{11}$/.test(text)) return { id: text, start: 0 };
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  let id = null;
  if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:shorts|live|embed|v)\/([\w-]{11})/)?.[1];
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  const time = url.searchParams.get("t") ?? url.searchParams.get("start") ?? "0";
  const [, h = 0, m = 0, s = 0] = time.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/) ?? [];
  return { id, start: Number(h) * 3600 + Number(m) * 60 + Number(s) };
};

export default function VideoPlayer() {
  const { t } = useI18n();
  const [link, setLink] = useState("");
  const [video, setVideo] = useState(null);
  const [error, setError] = useState(false);
  useShare("tool:video", { link, video }, { link: setLink, video: setVideo });

  if (!video) {
    return (
      <form className="tool-stack" onSubmit={(event) => {
        event.preventDefault();
        const parsed = parseYouTube(link);
        setError(!parsed);
        if (!parsed) return;
        setVideo(parsed);
        remember("videoplayer", "youtube", `YouTube · ${parsed.id}`, { link: youTubeLink(parsed.id, parsed.start) });
      }}>
        <label className="tool-stack">
          <span className="field-label">{t("video.label")}</span>
          <input className="tool-input w-full" type="text" inputMode="url" autoComplete="off" spellCheck={false} autoFocus
            placeholder="https://www.youtube.com/watch?v=…" value={link}
            aria-invalid={error} aria-describedby={error ? "video-error" : undefined}
            onChange={(event) => { setLink(event.target.value); setError(false); }} />
        </label>
        {error && <p id="video-error" className="tool-error" role="alert">{t("video.invalid")}</p>}
        <button className="primary-button" disabled={!link.trim()}>
          <PiPlayFill aria-hidden="true" />
          {t("video.show")}
        </button>
      </form>
    );
  }

  // youtube-nocookie avoids tracking cookies until the video is played.
  return (
    <div className="tool-stack">
      <YouTubeFrame key={video.id} videoId={video.id} start={video.start} shareKey="play:tool"
        onTitle={(title) => rename(youTubeLink(video.id, video.start), title)} title={t("tool.videoplayer")}
        className="aspect-video w-full overflow-hidden rounded-2xl border-0 bg-black" />
      <button className="secondary-button" onClick={() => setVideo(null)}>
        <PiArrowsClockwiseBold aria-hidden="true" />
        {t("video.change")}
      </button>
    </div>
  );
}
