import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiArrowsOutBold, PiFileDocDuotone, PiFilePptDuotone, PiFileXlsDuotone, PiFolderOpenBold, PiMinusBold, PiPlusBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { fetchFile, publish, sendFile, usePair, useShare } from "../pair";
import { keepFile, localName } from "../utils/files";
import { loadSaved, save } from "../utils/words";
import { boardWords } from "./boardWords";

// A PowerPoint, Word or Excel file on the board. The file stays on this device (and goes to
// the paired devices and into a lesson plan that uses it).

const storageKey = "ftt-slides";
const MAX_BYTES = 20 * 1024 * 1024;
const KINDS = [
  { kind: "slides", label: "PowerPoint", extension: "pptx", old: "ppt", say: "forSlides", Icon: PiFilePptDuotone },
  { kind: "doc", label: "Word", extension: "docx", old: "doc", say: "forDoc", Icon: PiFileDocDuotone },
  { kind: "sheets", label: "Excel", extension: "xlsx", old: "xls", say: "forSheets", Icon: PiFileXlsDuotone },
];
const ALL = KINDS.map((item) => `.${item.extension},.${item.old}`).join(",");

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
    const fit = () => setScale(Math.min(box.current.clientWidth / deck.width, document.fullscreenElement ? (window.innerHeight - 80) / deck.height : Infinity));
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

export default function Documents() {
  const { lang } = useI18n();
  const words = boardWords(lang);
  const { room } = usePair();
  const [saved] = useState(() => loadSaved(storageKey));
  const [file, setFile] = useState(saved.file ?? null);
  const [name, setName] = useState(saved.name ?? "");
  // The slide or sheet in view, and the size of a document's or sheet's letters.
  const [page, setPage] = useState(saved.page ?? 0);
  const [zoom, setZoom] = useState(saved.zoom ?? 1);
  useShare("tool:slides", { file, name, page, zoom }, { file: setFile, name: setName, page: setPage, zoom: setZoom });
  useEffect(() => save(storageKey, { file, name, page, zoom }), [file, name, page, zoom]);

  const [content, setContent] = useState(null);
  const [problem, setProblem] = useState(null);
  const view = useRef(null);
  const picker = useRef(null);

  useEffect(() => {
    if (!file) return undefined;
    let off = false;
    let found = null;
    setProblem(null);
    setContent(null);
    Promise.all([import("../utils/office"), fetchFile(file)]).then(([{ readOffice }, bytes]) => {
      if (off) return;
      found = readOffice(bytes);
      setContent(found);
    }).catch((error) => {
      if (!off) setProblem(["old", "locked", "bad"].includes(error.message) ? error.message : "missing");
    });
    return () => {
      off = true;
      found?.done();
    };
  }, [file]);

  const choose = async (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    setProblem(null);
    if (chosen.size > MAX_BYTES) return setProblem("big");
    if (/\.(ppt|doc|xls)$/i.test(chosen.name)) return setProblem("old");
    const extension = chosen.name.match(/\.(pptx|docx|xlsx)$/i)?.[1].toLowerCase();
    if (!extension) return setProblem("bad");
    let kept = null;
    // Paired devices ask the room for it; without a room (or a connection) it stays here.
    if (room) kept = await sendFile(chosen, `file.${extension}`).catch(() => null);
    if (!kept) {
      kept = localName(extension);
      await keepFile(kept, chosen);
    }
    setName(chosen.name.slice(0, 120));
    setPage(0);
    setZoom(1);
    setFile(kept);
    return undefined;
  };

  const count = content?.kind === "slides" ? content.slides.length : content?.kind === "sheets" ? content.sheets.length : 0;
  useEffect(() => {
    if (room && content) publish("meta:slides", { file, kind: content.kind, count, names: content.sheets?.map((sheet) => sheet.name) });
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
  const full = () => view.current.requestFullscreen?.().then(() => view.current.focus()).catch(() => {});

  const input = <input ref={picker} type="file" className="sr-only" accept={ALL} onChange={choose} />;
  const pick = (accept) => {
    picker.current.accept = accept;
    picker.current.click();
  };
  const type = KINDS.find((item) => item.kind === content?.kind);

  if (!file) {
    return (
      <div className="tool-stack">
        {input}
        <p className="doc-ask">{words("ask")}</p>
        <div className="doc-kinds">
          {KINDS.map(({ kind, label, extension, old, say, Icon }) => (
            <button key={kind} type="button" className="doc-kind" data-kind={kind} onClick={() => pick(`.${extension},.${old}`)}>
              <Icon aria-hidden="true" />
              <b>{label}</b>
              <span>{words(say)}</span>
              <small dir="ltr">.{extension}</small>
            </button>
          ))}
        </div>
        <p className="tool-hint">{words("note")}</p>
        {problem && <p className="tool-hint" role="alert">{words(problem)}</p>}
      </div>
    );
  }

  return (
    <div className="tool-stack">
      {input}
      <p className="doc-name" title={name}>
        {type && <span className="doc-badge" data-kind={type.kind}><type.Icon aria-hidden="true" />{type.label}</span>}
        <span dir="auto">{name}</span>
      </p>
      <div ref={view} className="doc-view" data-kind={content?.kind} tabIndex={0} onKeyDown={keys}>
        {problem ? <p className="tool-hint" role="alert">{words(problem)}</p> : !content ? <p className="tool-hint">{words("opening")}</p> : content.kind === "slides" ? (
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
        )}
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
        {content && <button type="button" className="secondary-button px-3" aria-label={words("full")} title={words("full")} onClick={full}><PiArrowsOutBold aria-hidden="true" /></button>}
        <button type="button" className="secondary-button px-3" title={words("another")} onClick={() => pick(ALL)}>
          <PiFolderOpenBold aria-hidden="true" />{words("another")}
        </button>
      </div>
    </div>
  );
}
