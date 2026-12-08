import { useEffect, useRef, useState } from "react";
import {
  PiArrowsClockwiseBold,
  PiCaretLeftBold,
  PiCaretRightBold,
  PiFilePdfBold,
  PiMagnifyingGlassMinusBold,
  PiMagnifyingGlassPlusBold,
} from "react-icons/pi";
import Loading from "../components/Loading";
import { useI18n } from "../i18n";
import { painted, readBytes } from "../utils/files";
import { ZOOMS, loadPdfjs, usePdfPage } from "../utils/pdf";

export default function PdfViewer() {
  const { t } = useI18n();
  const [doc, setDoc] = useState(null);
  const [name, setName] = useState("");
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(0);
  const [status, setStatus] = useState("idle");
  const [part, setPart] = useState(null);
  const inputRef = useRef(null);
  const frameRef = useRef(null);
  const canvasRef = useRef(null);

  const open = async (file) => {
    if (!file) return;
    setStatus("loading");
    setPart(0);
    try {
      const [lib, data] = await Promise.all([loadPdfjs(), readBytes(file, setPart)]);
      setPart(null);
      await painted();
      const loaded = await lib.getDocument({ data }).promise;
      doc?.destroy();
      setDoc(loaded);
      setName(file.name);
      setPage(1);
      setZoom(0);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  };

  useEffect(() => () => { doc?.destroy(); }, [doc]);

  usePdfPage(doc, page, zoom, frameRef, canvasRef);

  const picker = (
    <input ref={inputRef} type="file" accept="application/pdf,.pdf" hidden
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        open(file);
      }} />
  );

  if (!doc) {
    return (
      <div className="tool-stack">
        {picker}
        {status === "loading" ? <Loading label={t("pdf.loading")} part={part} /> : <button type="button" className="pdf-drop"
          onClick={() => inputRef.current.click()}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            open(event.dataTransfer.files?.[0]);
          }}>
          <PiFilePdfBold aria-hidden="true" />
          <span>{t("pdf.choose")}</span>
          <span className="text-sm font-normal text-slate-500">{t("pdf.dropHint")}</span>
        </button>}
        {status === "error" && <p className="tool-error" role="alert">{t("pdf.error")}</p>}
      </div>
    );
  }

  const pages = doc.numPages;

  return (
    <div className="tool-stack">
      {picker}
      {status === "loading" && <Loading label={t("pdf.loading")} part={part} />}
      <div ref={frameRef} className="pdf-frame" tabIndex={0} aria-label={name}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "PageDown") setPage((p) => Math.min(pages, p + 1));
          if (event.key === "ArrowLeft" || event.key === "PageUp") setPage((p) => Math.max(1, p - 1));
        }}>
        <canvas ref={canvasRef} className="block" />
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" className="secondary-button px-3" aria-label={t("pdf.previous")} disabled={page <= 1}
          onClick={() => setPage((p) => p - 1)}>
          <PiCaretLeftBold className="rtl-flip" aria-hidden="true" />
        </button>
        <span className="flex-1 text-center text-base font-semibold tabular-nums" aria-live="polite">
          {t("pdf.pageOf", { page, pages })}
        </span>
        <button type="button" className="secondary-button px-3" aria-label={t("pdf.next")} disabled={page >= pages}
          onClick={() => setPage((p) => p + 1)}>
          <PiCaretRightBold className="rtl-flip" aria-hidden="true" />
        </button>
      </div>
      <div className="tool-actions">
        <button type="button" className="secondary-button px-3" aria-label={t("pdf.zoomOut")} disabled={zoom === 0}
          onClick={() => setZoom((z) => z - 1)}>
          <PiMagnifyingGlassMinusBold aria-hidden="true" />
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("pdf.zoomIn")} disabled={zoom === ZOOMS.length - 1}
          onClick={() => setZoom((z) => z + 1)}>
          <PiMagnifyingGlassPlusBold aria-hidden="true" />
        </button>
        <button type="button" className="secondary-button flex-1" onClick={() => inputRef.current.click()}>
          <PiArrowsClockwiseBold aria-hidden="true" />
          {t("pdf.change")}
        </button>
      </div>
    </div>
  );
}
