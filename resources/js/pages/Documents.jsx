import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiFileDocDuotone, PiFilePptDuotone, PiFileXlsDuotone, PiFolderOpenBold, PiInfoBold, PiMinusBold, PiPlusBold } from "react-icons/pi";
import useScrollShare from "../hooks/useScrollShare";
import useHandSize from "../hooks/useHandSize";
import useDragScroll from "../hooks/useDragScroll";
import FileAlert from "../components/FileAlert";
import Loading from "../components/Loading";
import { useI18n } from "../i18n";
import { fetchFile, publish, sendFile, usePair, useRoomFile, useShare } from "../pair";
import { cachedFile, keepFile, localName, painted, readBytes } from "../utils/files";
import { loadSaved, save } from "../utils/words";
import { boardWords } from "./boardWords";
import { remember } from "../history";

// PowerPoint, Word and Excel: a tool for each. The file on the board: The file stays on this device (and goes to
// the paired devices and into a lesson plan that uses it).

const MAX_BYTES = 20 * 1024 * 1024;
// `id` is the tool's: it names where its content is kept and shared.
const KINDS = {
  slides: { id: "slides", label: "PowerPoint", extension: "pptx", old: "ppt", say: "forSlides", Icon: PiFilePptDuotone },
  doc: { id: "word", label: "Word", extension: "docx", old: "doc", say: "forDoc", Icon: PiFileDocDuotone },
  sheets: { id: "excel", label: "Excel", extension: "xlsx", old: "xls", say: "forSheets", Icon: PiFileXlsDuotone },
};

const Runs = ({ paragraph }) => paragraph.runs.map((run, i) => (
  <span key={i} style={{ fontSize: run.size, fontWeight: run.bold ? 700 : 400, fontStyle: run.italic ? "italic" : undefined, textDecoration: run.underline ? "underline" : undefined, color: run.color }}>
    {run.text}
  </span>
));
Runs.propTypes = { paragraph: PropTypes.object.isRequired };

const SlideText = ({ paragraphs }) => paragraphs.map((p, i) => (
  <p key={i} style={{ textAlign: p.align, paddingInlineStart: p.level * 36, fontSize: p.size, color: p.color }}>
    {p.bullet && <span style={{ fontSize: p.runs[0]?.size ?? p.size, color: p.runs[0]?.color, marginInlineEnd: "0.4em" }}>{p.bullet}</span>}
    {p.runs.length ? <Runs paragraph={p} /> : " "}
  </p>
));
SlideText.propTypes = { paragraphs: PropTypes.array.isRequired };

// A slide drawn at its own size, then scaled to the width there is.
function Slide({ deck, slide, missing }) {
  const box = useRef(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    // Fitted to the width and the height there is: the screen, a panel resized by hand, or
    // (a panel that fits its content) a little over half the window.
    const fit = () => {
      // The observer can still fire as the slide is taken away.
      if (!box.current) return;
      const panel = box.current.closest(".classroom-panel");
      const fixed = document.fullscreenElement || panel?.dataset.sized === "true";
      const room = fixed ? box.current.clientHeight : window.innerHeight * 0.56;
      setScale(Math.min(box.current.clientWidth / deck.width, (room || Infinity) / deck.height));
    };
    const watch = new ResizeObserver(fit);
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [deck]);
  const { background } = slide;
  return (
    <div ref={box} className="doc-slide-box">
      <div style={{ width: deck.width * scale, height: deck.height * scale, overflow: "hidden", margin: "0 auto" }}>
        <div className="doc-slide" dir="ltr" style={{ width: deck.width, height: deck.height, transform: `scale(${scale})`, background: background?.image ? `url(${background.image}) center / cover` : background?.color ?? "#fff" }}>
          {slide.shapes.map((shape, i) => {
            const place = { left: shape.x, top: shape.y, width: shape.w, height: shape.table ? undefined : shape.h, transform: shape.turn ? `rotate(${shape.turn}deg)` : undefined };
            if (shape.unsupported) return <div key={i} className="doc-unsupported" style={place}>{missing}</div>;
            if (shape.table) {
              return (
                <table key={i} className="doc-slide-table" style={place}>
                  <colgroup>{shape.widths.map((width, c) => <col key={c} style={{ width }} />)}</colgroup>
                  <tbody>
                    {shape.table.map((row, r) => (
                      <tr key={r}>{row.map((cell, c) => <td key={c} colSpan={cell.span} rowSpan={cell.rows} style={{ background: cell.fill ?? undefined }}><SlideText paragraphs={cell.text} /></td>)}</tr>
                    ))}
                  </tbody>
                </table>
              );
            }
            return (
              <div key={i} className="doc-shape" style={{ ...place, background: shape.fill ?? undefined, border: shape.stroke ? `1.5px solid ${shape.stroke}` : undefined, borderRadius: shape.round, justifyContent: shape.anchor }}>
                {shape.image && <img src={shape.image} alt="" draggable="false" />}
                {shape.text && <div className="doc-shape-text"><SlideText paragraphs={shape.text} /></div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
Slide.propTypes = { deck: PropTypes.object.isRequired, slide: PropTypes.object.isRequired, missing: PropTypes.string.isRequired };

function Blocks({ blocks }) {
  return blocks.map((block, i) => {
    if (block.table) {
      return (
        <table key={i}>
          <tbody>
            {block.table.map((row, r) => (
              <tr key={r}>{row.map((cell, c) => <td key={c} colSpan={cell.span} style={{ background: cell.fill ?? undefined }}><Blocks blocks={cell.blocks} /></td>)}</tr>
            ))}
          </tbody>
        </table>
      );
    }
    const Tag = block.heading ? `h${block.heading + 1}` : "p";
    return (
      <Tag key={i} dir="auto" style={{ textAlign: block.align ?? undefined, paddingInlineStart: block.bullet ? `${block.level * 1.5 + 0.2}em` : undefined }}>
        {block.bullet && <span className="doc-bullet">{block.bullet}</span>}
        {block.runs.map((run, r) => (run.image
          ? <img key={r} src={run.image} alt="" style={{ width: run.width ?? undefined }} />
          : (
            <span key={r} style={{ fontWeight: run.bold ? 700 : undefined, fontStyle: run.italic ? "italic" : undefined, textDecoration: [run.underline && "underline", run.strike && "line-through"].filter(Boolean).join(" ") || undefined, fontSize: run.size ? `${run.size / 14.67}em` : undefined, color: run.color ?? undefined, background: run.mark ? "#fef08a" : undefined, verticalAlign: run.up === "superscript" ? "super" : run.up === "subscript" ? "sub" : undefined }}>
              {run.text}
            </span>
          )))}
        {!block.runs.length && " "}
      </Tag>
    );
  });
}
Blocks.propTypes = { blocks: PropTypes.array.isRequired };

function Sheet({ sheet }) {
  return (
    <table className="doc-sheet" dir="ltr">
      <colgroup>{Array.from({ length: sheet.width }, (_, c) => <col key={c} style={{ minWidth: `${(sheet.widths[c] ?? 9) * 0.55}em`, width: `${(sheet.widths[c] ?? 9) * 0.55}em` }} />)}</colgroup>
      <tbody>
        {sheet.rows.map((row, r) => (
          <tr key={r}>
            {Array.from({ length: sheet.width }, (_, c) => (sheet.hidden.has(`${r}:${c}`) ? null : (
              <td key={c} {...sheet.spans[`${r}:${c}`]} className={row[c]?.number ? "doc-number" : undefined} dir="auto">{row[c]?.text}</td>
            )))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
Sheet.propTypes = { sheet: PropTypes.object.isRequired };

function Documents({ kind }) {
  const own = KINDS[kind];
  const storageKey = `ftt-${own.id}`;
  const accept = `.${own.extension},.${own.old}`;
  const { lang } = useI18n();
  const words = boardWords(lang);
  const { room } = usePair();
  const [saved] = useState(() => loadSaved(storageKey));
  const [file, setFile] = useState(saved.file ?? null);
  const [name, setName] = useState(saved.name ?? "");
  // The slide or sheet in view, and the size of a document's or sheet's letters.
  const [page, setPage] = useState(saved.page ?? 0);
  const [zoom, setZoom] = useState(saved.zoom ?? 1);
  useShare(`tool:${own.id}`, { file, name, page, zoom }, { file: setFile, name: setName, page: setPage, zoom: setZoom });
  useEffect(() => save(storageKey, { file, name, page, zoom }), [storageKey, file, name, page, zoom]);

  const [content, setContent] = useState(null);
  const view = useRef(null);
  // At its own size the words can be selected; enlarged, the page is moved by hand.
  useDragScroll(view, zoom > 1 && Boolean(content));
  useScrollShare(`scroll:${own.id}`, view, Boolean(content) && content.kind !== "slides");
  useHandSize(view, content && content.kind !== "slides" ? setZoom : null, zoom, (wanted) => Math.round(Math.max(0.6, Math.min(2.4, wanted)) * 10) / 10);
  const [problem, setProblem] = useState(null);
  // What is going on while a file is on its way: { step, part } (part null: cannot be measured).
  const [busy, setBusy] = useState(null);
  const picker = useRef(null);
  const shared = useRoomFile(file, setFile);
  // Taken to the whole screen, the slides answer to the keyboard at once.
  useEffect(() => {
    const focus = () => document.fullscreenElement?.contains(view.current) && view.current.focus();
    document.addEventListener("fullscreenchange", focus);
    return () => document.removeEventListener("fullscreenchange", focus);
  }, []);
  // Asking again for a file that had not arrived.
  const [again, setAgain] = useState(0);

  useEffect(() => {
    if (!file) return undefined;
    let off = false;
    let found = null;
    setProblem(null);
    setContent(null);
    const step = (name, part = null) => !off && setBusy({ step: name, part });
    const load = async () => {
      const here = await cachedFile(file);
      step(here ? "opening" : "getting", here ? null : 0);
      const [{ readOffice }, bytes] = await Promise.all([import("../utils/office"), here ?? fetchFile(file, (part) => step("getting", part))]);
      step("opening");
      await painted();
      if (off) return;
      found = readOffice(bytes);
      setContent(found);
      setBusy(null);
    };
    load().catch((error) => {
      if (!off) setBusy(null);
      if (!off) setProblem(["old", "locked", "bad"].includes(error.message) ? error.message : "missing");
    });
    return () => {
      off = true;
      found?.done();
    };
  }, [file, again]);

  const choose = async (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    setProblem(null);
    if (chosen.size > MAX_BYTES) return setProblem("big");
    const extension = chosen.name.split(".").pop().toLowerCase();
    if (extension === own.old) return setProblem("old");
    if (extension !== own.extension) return setProblem("only");
    let kept = null;
    // Paired devices ask the room for it; without a room (or a connection) it stays here.
    if (room) {
      setBusy({ step: "sending", part: 0 });
      kept = await sendFile(chosen, `file.${extension}`, (part) => setBusy({ step: "sending", part })).catch(() => null);
    }
    if (!kept) {
      setBusy({ step: "reading", part: 0 });
      const bytes = await readBytes(chosen, (part) => setBusy({ step: "reading", part })).catch(() => null);
      if (!bytes) {
        setBusy(null);
        return setProblem("bad");
      }
      kept = localName(extension);
      await keepFile(kept, bytes);
    }
    setName(chosen.name.slice(0, 120));
    setPage(0);
    setZoom(1);
    setFile(kept);
    remember(own.id, own.id, chosen.name, { file: kept });
    return undefined;
  };

  const count = content?.kind === "slides" ? content.slides.length : content?.kind === "sheets" ? content.sheets.length : 0;
  useEffect(() => {
    if (room && content) publish(`meta:${own.id}`, { file, kind: content.kind, count, names: content.sheets?.map((sheet) => sheet.name) });
    // `file` changes before its content does; the content is what was read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.id, content]);
  const at = Math.max(0, Math.min(page, count - 1));
  const turn = (by) => setPage(Math.max(0, Math.min(count - 1, at + by)));
  // Presentation clickers send these keys.
  const keys = (event) => {
    if (content?.kind !== "slides") return;
    const by = ["ArrowRight", "ArrowDown", "PageDown", " "].includes(event.key) ? 1 : ["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key) ? -1 : 0;
    if (!by) return;
    event.preventDefault();
    turn(by);
  };
  const loading = busy && <Loading label={words(busy.step)} part={busy.part} />;

  const input = <input ref={picker} type="file" className="sr-only" accept={accept} onChange={choose} />;
  const pick = () => picker.current.click();
  const awaited = problem === "missing" && room;
  const alert = problem && (
    <FileAlert text={words(awaited ? "arriving" : problem, { ext: `.${own.extension}`, old: `.${own.old}` })}
      retry={awaited ? () => setAgain((n) => n + 1) : undefined} label={words("retry")} />
  );
  if (!file) {
    return (
      <div className="tool-stack">
        {input}
        {loading || <button type="button" className="doc-kind" data-kind={kind} onClick={pick}>
          <own.Icon aria-hidden="true" />
          <b>{words("pick")}</b>
          <span>{words(own.say)}</span>
          <small dir="ltr">.{own.extension}</small>
        </button>}
        {alert}
        <p className="doc-note"><PiInfoBold aria-hidden="true" /><span>{words("note")}</span></p>
      </div>
    );
  }

  return (
    <div className="tool-stack">
      {input}
      <p className="doc-name" title={name}>
        <span className="doc-badge" data-kind={kind}><own.Icon aria-hidden="true" />{own.label}</span>
        <span dir="auto">{name}</span>
      </p>
      {shared.failed && <FileAlert text={words("unsent")} retry={shared.retry} label={words("retry")} />}
      <div ref={view} className="doc-view" data-kind={content?.kind} tabIndex={0} onKeyDown={keys}>
        {loading || (alert ? alert : !content ? <Loading label={words("opening")} /> : content.kind === "slides" ? (
          <div onClick={() => turn(1)}>
            <Slide deck={content} slide={content.slides[at]} missing={words("unsupported")} />
          </div>
        ) : content.kind === "doc" ? (
          <div className="doc-page" style={{ fontSize: `${zoom}rem` }}><Blocks blocks={content.blocks} /></div>
        ) : (
          <div style={{ fontSize: `${zoom}rem` }}>
            <Sheet sheet={content.sheets[at]} />
            {content.sheets[at].cut && <p className="tool-hint">{words("cut", { n: content.max })}</p>}
          </div>
        ))}
      </div>
      {content?.kind === "sheets" && content.sheets.length > 1 && (
        <div className="doc-tabs" role="tablist" aria-label={words("sheet")}>
          {content.sheets.map((sheet, i) => (
            <button key={i} type="button" role="tab" aria-selected={i === at} onClick={() => setPage(i)}>{sheet.name}</button>
          ))}
        </div>
      )}
      <div className="tool-actions">
        {content?.kind === "slides" && (
          <>
            <button type="button" className="secondary-button px-3" aria-label={words("prev")} title={words("prev")} disabled={at <= 0} onClick={() => turn(-1)}>
              <PiArrowLeftBold className="rtl-flip" aria-hidden="true" />
            </button>
            <span className="doc-count" aria-label={words("slide", { n: at + 1, all: count })}>{words("slideWord")} {at + 1} / {count}</span>
            <button type="button" className="primary-button px-3" aria-label={words("next")} title={words("next")} disabled={at >= count - 1} onClick={() => turn(1)}>
              {words("next")}
              <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
            </button>
          </>
        )}
        {content && content.kind !== "slides" && (
          <>
            <button type="button" className="secondary-button px-3" aria-label={words("smaller")} disabled={zoom <= 0.6} onClick={() => setZoom(Math.max(0.6, zoom - 0.2))}><PiMinusBold aria-hidden="true" /></button>
            <button type="button" className="secondary-button px-3" aria-label={words("bigger")} disabled={zoom >= 2.4} onClick={() => setZoom(Math.min(2.4, zoom + 0.2))}><PiPlusBold aria-hidden="true" /></button>
          </>
        )}
        <button type="button" className="secondary-button px-3" title={words("another")} onClick={pick}>
          <PiFolderOpenBold aria-hidden="true" />{words("another")}
        </button>
      </div>
    </div>
  );
}
Documents.propTypes = { kind: PropTypes.oneOf(Object.keys(KINDS)).isRequired };

export const PowerPointFile = () => <Documents kind="slides" />;
export const WordFile = () => <Documents kind="doc" />;
export const ExcelFile = () => <Documents kind="sheets" />;
