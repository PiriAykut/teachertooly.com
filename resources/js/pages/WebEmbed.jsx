import { useState } from "react";
import { PiArrowSquareOutBold, PiArrowsClockwiseBold, PiGlobeBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { hostOf, normalizeUrl } from "../utils/url";
import { useShare } from "../pair";
import { remember } from "../history";

export default function WebEmbed() {
  const { t } = useI18n();
  const [input, setInput] = useState("");
  const [url, setUrl] = useState(null);
  const [error, setError] = useState(false);
  useShare("tool:web", { input, url }, { input: setInput, url: setUrl });

  if (!url) {
    return (
      <form className="tool-stack" onSubmit={(event) => {
        event.preventDefault();
        const next = normalizeUrl(input);
        setError(!next);
        if (!next) return;
        setUrl(next);
        remember("webembed", "web", hostOf(next), { link: next });
      }}>
        <label className="tool-stack">
          <span className="field-label">{t("web.label")}</span>
          <input className="tool-input" type="text" inputMode="url" autoComplete="off" spellCheck={false} autoFocus
            placeholder="https://phet.colorado.edu" value={input} aria-invalid={error}
            onChange={(event) => { setInput(event.target.value); setError(false); }} />
        </label>
        {error
          ? <p className="tool-error" role="alert">{t("link.invalid")}</p>
          : <p className="text-sm text-slate-500">{t("web.help")}</p>}
        <button className="primary-button" disabled={!input.trim()}>
          <PiGlobeBold aria-hidden="true" />
          {t("web.show")}
        </button>
      </form>
    );
  }

  return (
    <div className="tool-stack">
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <PiGlobeBold className="shrink-0" aria-hidden="true" />
        <span className="truncate font-medium">{hostOf(url)}</span>
      </div>
      {/* Sandboxed: the page can run, but can't take over or navigate the board. */}
      <iframe
        className="web-frame"
        src={url}
        title={hostOf(url)}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation allow-modals"
        allow="fullscreen; autoplay; clipboard-write"
        referrerPolicy="no-referrer"
        loading="lazy"
      />
      <p className="text-sm text-slate-500">{t("web.blocked")}</p>
      <div className="tool-actions">
        <button type="button" className="primary-button" onClick={() => window.open(url, "_blank", "noopener,noreferrer")}>
          <PiArrowSquareOutBold aria-hidden="true" />
          {t("web.newTab")}
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("web.change")} title={t("web.change")}
          onClick={() => setUrl(null)}>
          <PiArrowsClockwiseBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
