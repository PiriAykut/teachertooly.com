import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import {
  PiArrowSquareOutBold, PiCaretLeftBold, PiCaretRightBold, PiFilePdfBold, PiGlobeBold,
  PiMagnifyingGlassMinusBold, PiMagnifyingGlassPlusBold, PiSpotifyLogoBold, PiYoutubeLogoBold,
} from "react-icons/pi";
import useBoardWidget, { useReport } from "../../hooks/useBoardWidget";
import WidgetHandles from "./WidgetHandles";
import YouTubeFrame from "./YouTubeFrame";
import SpotifyFrame from "./SpotifyFrame";
import { useI18n } from "../../i18n";
import { fetchFile } from "../../pair";
import Loading from "../Loading";
import { ZOOMS, loadPdfjs, usePdfPage } from "../../utils/pdf";
import { hostOf, normalizeUrl } from "../../utils/url";

// Videos, music, pages and PDFs placed on the board, any number at once, mostly from a
// paired phone. The bar drags the window; what is inside keeps its own clicks.

const kinds = {
  youtube: { Icon: PiYoutubeLogoBold, tool: "videoplayer" },
  spotify: { Icon: PiSpotifyLogoBold, tool: "musicplayer" },
  web: { Icon: PiGlobeBold, tool: "webembed" },
  pdf: { Icon: PiFilePdfBold, tool: "pdfviewer" },
};

// What arrives from another device is checked before it becomes an address.
const frameOf = (item, lang) => {
  if (item.type === "youtube" && /^[\w-]{11}$/.test(item.video?.id)) {
    const start = Number(item.video.start) || 0;
    return `https://www.youtube-nocookie.com/embed/${item.video.id}?rel=0&modestbranding=1&playsinline=1&hl=${lang}${start ? `&start=${start}` : ""}`;
  }
  if (item.type === "spotify" && /^[a-z]+$/.test(item.item?.kind) && /^[A-Za-z0-9]{22}$/.test(item.item.id)) {
    return `https://open.spotify.com/embed/${item.item.kind}/${item.item.id}?utm_source=generator`;
  }
  return item.type === "web" ? normalizeUrl(String(item.url ?? "")) : null;
};

function Pdf({ item, page, zoom, onPage, onZoom }) {
  const { t } = useI18n();
  const [doc, setDoc] = useState(null);
  const [failed, setFailed] = useState(false);
  const [part, setPart] = useState(null);
  const frameRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let loaded = null;
    setFailed(false);
    setPart(null);
    Promise.all([loadPdfjs(), fetchFile(item.file, (done) => !cancelled && setPart(done))])
      .then(([lib, data]) => lib.getDocument({ data }).promise)
      .then((found) => {
        if (cancelled) found.destroy();
        else setDoc((loaded = found));
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      loaded?.destroy();
      setDoc(null);
    };
  }, [item.file]);

  const pages = doc?.numPages ?? 0;
  const current = Math.min(Math.max(1, page), pages || 1);
  usePdfPage(doc, current, zoom, frameRef, canvasRef, /^[\w-]{1,60}$/.test(item.id) ? `scroll:${item.id}` : null, onZoom);

  // A phone does not know how long the file is.
  useEffect(() => {
    if (pages && page > pages) onPage(pages);
  }, [page, pages, onPage]);

  if (!doc) return failed ? <p className="tool-error">{t("pdf.error")}</p> : <Loading label={t("pdf.loading")} part={part} />;

  return (
    <>
      <div ref={frameRef} className="pdf-frame"><canvas ref={canvasRef} className="block" /></div>
      <div className="flex items-center gap-1.5">
        <button type="button" className="secondary-button px-3" aria-label={t("pdf.previous")} disabled={current <= 1} onClick={() => onPage(current - 1)}>
          <PiCaretLeftBold className="rtl-flip" aria-hidden="true" />
        </button>
        <span className="flex-1 text-center text-sm font-semibold tabular-nums" aria-live="polite">{t("pdf.pageOf", { page: current, pages })}</span>
        <button type="button" className="secondary-button px-3" aria-label={t("pdf.next")} disabled={current >= pages} onClick={() => onPage(current + 1)}>
          <PiCaretRightBold className="rtl-flip" aria-hidden="true" />
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("pdf.zoomOut")} disabled={zoom <= 0} onClick={() => onZoom(zoom - 1)}>
          <PiMagnifyingGlassMinusBold aria-hidden="true" />
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("pdf.zoomIn")} disabled={zoom >= ZOOMS.length - 1} onClick={() => onZoom(zoom + 1)}>
          <PiMagnifyingGlassPlusBold aria-hidden="true" />
        </button>
      </div>
    </>
  );
}

Pdf.propTypes = {
  item: PropTypes.object.isRequired,
  page: PropTypes.number.isRequired,
  zoom: PropTypes.number.isRequired,
  onPage: PropTypes.func.isRequired,
  onZoom: PropTypes.func.isRequired,
};

const number = (value, fallback) => (Number.isFinite(value) ? value : fallback);
const defaultWidth = (type) => (type === "pdf" ? 460 : 420);

export default function BoardMedia({ item, active, onChange, onDelete }) {
  const { t, lang } = useI18n();
  const [width, setWidth] = useState(number(item.w, defaultWidth(item.type)));
  const [page, setPage] = useState(number(item.page, 1));
  const [zoom, setZoom] = useState(number(item.zoom, 0));
  const { position, setPosition, selected, setSelected, widgetProps, startResize } = useBoardWidget(
    { x: number(item.x, 80), y: number(item.y, 120) },
    (next) => setWidth(Math.round(Math.max(280, next))),
  );

  // Another device's change is taken in place: drawing the window anew would restart a video.
  const received = useRef(item);
  useEffect(() => {
    if (received.current === item) return;
    received.current = item;
    setPosition({ x: number(item.x, 80), y: number(item.y, 120) });
    setWidth(number(item.w, defaultWidth(item.type)));
    setPage(number(item.page, 1));
    setZoom(number(item.zoom, 0));
  }, [item, setPosition]);

  useReport({ x: position.x, y: position.y, w: width, ...(item.type === "pdf" ? { page, zoom } : {}) }, onChange);

  const kind = kinds[item.type];
  if (!kind) return null;
  const { Icon } = kind;
  const name = item.title || item.name || (item.type === "web" ? hostOf(item.url) : t(`tool.${kind.tool}`));
  const src = frameOf(item, lang);
  const compact = item.item?.kind === "track" || item.item?.kind === "episode";

  return (
    <div
      {...widgetProps}
      onPointerDown={(event) => {
        if (event.target.closest(".board-media-bar")) widgetProps.onPointerDown(event);
        else setSelected(true);
      }}
      data-layer="media"
      className="board-widget board-media surface z-[4]"
      data-selected={selected}
      style={{ left: position.x, top: position.y, width }}
    >
      <div className="board-media-bar">
        <Icon className="shrink-0 text-xl text-brand-600" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800" dir="auto">{name}</span>
        {item.type === "web" && src && (
          <button type="button" className="icon-button" aria-label={t("web.newTab")} title={t("web.newTab")}
            onClick={() => window.open(src, "_blank", "noopener,noreferrer")}>
            <PiArrowSquareOutBold aria-hidden="true" />
          </button>
        )}
      </div>
      {item.type === "pdf"
        ? <Pdf item={item} page={page} zoom={zoom} onPage={setPage} onZoom={setZoom} />
        // Hidden pages of the site stop playing.
        : src && active && (item.type === "youtube" ? (
          <YouTubeFrame key={item.video.id} videoId={item.video.id} start={Number(item.video.start) || 0} shareKey={`play:${item.id}`}
            title={name} className="w-full rounded-xl border-0" style={{ aspectRatio: "16 / 9" }} />
        ) : item.type === "spotify" ? (
          <SpotifyFrame key={`${item.item.kind}:${item.item.id}`} kind={item.item.kind} id={item.item.id} shareKey={`play:${item.id}`}
            title={name} className="w-full rounded-xl border-0" style={{ height: compact ? 152 : 380 }} />
        ) : (
          <iframe className="web-frame" style={{ height: Math.round(width * 0.7) }} src={src} title={name}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation allow-modals"
            allow="fullscreen; autoplay; clipboard-write" referrerPolicy="no-referrer" />
        ))}
      {selected && <WidgetHandles label={name} onDelete={onDelete} startResize={startResize} />}
    </div>
  );
}

BoardMedia.propTypes = {
  item: PropTypes.object.isRequired,
  active: PropTypes.bool.isRequired,
  onChange: PropTypes.func,
  onDelete: PropTypes.func.isRequired,
};
