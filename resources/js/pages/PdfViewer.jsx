import { useEffect, useRef, useState } from "react";
import {
  PiArrowsClockwiseBold,
  PiCaretLeftBold,
  PiCaretRightBold,
  PiFilePdfBold,
  PiMagnifyingGlassMinusBold,
  PiMagnifyingGlassPlusBold,
} from "react-icons/pi";
import FileAlert from "../components/FileAlert";
import Loading from "../components/Loading";
import { useI18n } from "../i18n";
import { fetchFile, publish, usePair, useRoomFile, useShare } from "../pair";
import { cachedFile, keepFile, localName, painted, readBytes } from "../utils/files";
import { ZOOMS, loadPdfjs, usePdfPage } from "../utils/pdf";
import { loadSaved, save } from "../utils/words";
import { boardWords } from "./boardWords";
import { remember } from "../history";

const storageKey = "ftt-pdfviewer";

export default function PdfViewer() {
  const { t, lang } = useI18n();
  const words = boardWords(lang);
  const { room } = usePair();
  const [saved] = useState(() => loadSaved(storageKey));
  const [file, setFile] = useState(saved.file ?? null);
  const [name, setName] = useState(saved.name ?? "");
  const [page, setPage] = useState(saved.page ?? 1);
  const [zoom, setZoom] = useState(saved.zoom ?? 0);
  useShare("tool:pdfviewer", { file, name, page, zoom }, { file: setFile, name: setName, page: setPage, zoom: setZoom });
  useEffect(() => save(storageKey, { file, name, page, zoom }), [file, name, page, zoom]);
  const shared = useRoomFile(file, setFile);
  const [doc, setDoc] = useState(null);
  const [status, setStatus] = useState("idle");
  const [again, setAgain] = useState(0);
  // The name of the file `doc` was made from.
  const opened = useRef(null);
  const [part, setPart] = useState(null);
  const inputRef = useRef(null);
  const frameRef = useRef(null);
  const canvasRef = useRef(null);

  // How long the document is, for the phone's remote.
  useEffect(() => {
    if (room && doc) publish("meta:pdfviewer", { file: opened.current, count: doc.numPages });
  }, [room?.id, doc]); // eslint-disable-line react-hooks/exhaustive-deps

  const show = async (bytes, from) => {
    const lib = await loadPdfjs();
    await painted();
    const loaded = await lib.getDocument({ data: bytes }).promise;
    opened.current = from;
    setDoc(loaded);
    setStatus("ready");
  };

  const open = async (chosen) => {
    if (!chosen) return;
    setStatus("loading");
    setPart(0);
    try {
      const bytes = await readBytes(chosen, setPart);
      setPart(null);
      const kept = localName("pdf");
      // Kept first: reading the document empties `bytes`.
      await keepFile(kept, bytes);
      await show(bytes, kept);
      setName(chosen.name.slice(0, 120));
      setPage(1);
      setZoom(0);
      setFile(kept);
      remember("pdfviewer", "pdf", chosen.name, { file: kept });
    } catch {
      setStatus("error");
    }
  };

  // A file from an earlier visit, or from a paired device.
  useEffect(() => {
    if (!file || file === opened.current) return;
    let off = false;
    setStatus("loading");
    setPart(null);
    const load = async () => {
      const bytes = (await cachedFile(file)) ?? (await fetchFile(file, (done) => !off && setPart(done)));
      if (!off) await show(bytes, file);
    };
    load().catch(() => {
      if (off) return;
      opened.current = null;
      setDoc(null);
      setStatus("missing");
    });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, again]);

  useEffect(() => () => { doc?.destroy(); }, [doc]);

  usePdfPage(doc, page, zoom, frameRef, canvasRef, "scroll:pdfviewer", setZoom);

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
        {status === "missing" && <FileAlert text={words(room ? "arriving" : "missing")} retry={room ? () => setAgain((n) => n + 1) : undefined} label={words("retry")} />}
      </div>
    );
  }

  const pages = doc.numPages;

  return (
    <div className="tool-stack">
      {picker}
      {status === "loading" && <Loading label={t("pdf.loading")} part={part} />}
      {shared.failed && <FileAlert text={words("unsent")} retry={shared.retry} label={words("retry")} />}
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
