/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { Component, memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  PiArrowClockwiseBold, PiArrowCounterClockwiseBold, PiArrowsCounterClockwiseBold, PiCaretDownBold, PiCaretUpBold, PiCopyBold, PiDownloadSimpleBold, PiFileArrowDownBold, PiFileArrowUpBold,
  PiFilePdfBold, PiFloppyDiskBold, PiFolderOpenBold, PiImageBold, PiMinusBold, PiPencilSimpleBold, PiPlusBold, PiPrinterBold, PiPushPinBold, PiTrashBold, PiXBold,
} from "react-icons/pi";
import Modal from "../../components/Modal";
import SearchSelect from "../../components/SearchSelect";
import { kitWords } from "./words";
import useRoom from "../../hooks/useRoom";
import { offerSide, useSide } from "../side";
import useLook, { LookButtons, OwnLook } from "./look";
import { isFetchError } from "../fetchPart";
import usePull from "./pull";
import Strip from "./Strip";
import { useRemoteLook } from "./bus";
import useLookShare from "./lookShare";
import MathField from "./MathField";
import { useWords } from "./useTool";
import { eachFrame } from "./pace";
import { download, fileName, pdfSheets, pictureOf, printSheets } from "./output";
import { copyWork, dropWork, fileOf, freeName, listWorks, MAX_FILE, readWorkFile, removeWork, renameWork, restoreWork, saveWork } from "./works";

export const useKitWords = () => useWords(kitWords);

// --- Small parts --------------------------------------------------------

// A button that is only an icon always says what it does.
export function IconButton({ Icon, label, onClick, pressed, disabled, ...rest }) {
  return (
    <button type="button" className="icon-button" aria-label={label} title={label} aria-pressed={pressed} disabled={disabled} onClick={onClick} {...rest}>
      <Icon aria-hidden="true" />
    </button>
  );
}

export function Step({ label, value, min = 0, max = 100, step = 1, onChange, show }) {
  const k = useKitWords();
  // 0.1 + 0.2 stays 0.3.
  const to = (next) => onChange(Math.min(max, Math.max(min, Number(next.toFixed(6)))));
  return (
    <div className="kit-step tool-control" role="group" aria-label={label}>
      <span className="kit-label">{label}</span>
      <button type="button" aria-label={`${label}: ${k("less")}`} disabled={value <= min} onClick={() => to(value - step)}><PiMinusBold aria-hidden="true" /></button>
      <output>{show ? show(value) : value}</output>
      <button type="button" aria-label={`${label}: ${k("moreOf")}`} disabled={value >= max} onClick={() => to(value + step)}><PiPlusBold aria-hidden="true" /></button>
    </div>
  );
}
// A choice from a long list that is narrowed by typing (a country, a currency).
export function SearchChoice({ label, value, options, onChange, className = "kit-field tool-control" }) {
  const id = useId();
  return (
    <div className={className}>
      <label className="kit-label" htmlFor={id}>{label}</label>
      <SearchSelect id={id} className="kit-search" value={value ?? ""} options={options.map((one) => [one.id, one.label, one.find])} onChange={onChange} />
    </div>
  );
}
// `values`: several may be chosen at once; a press adds one or takes it away.
export function Choice({ label, value, values, options, onChange, search = false, hideLabel = false }) {
  if (search) return <SearchChoice label={label} value={value} options={options} onChange={onChange} />;
  // Up to a dozen are a row of buttons (dragged when it is too long); more are a list.
  if (options.length > 12 && !values) {
    return (
      <label className="kit-field tool-control">
        <span className={hideLabel ? "sr-only" : "kit-label"}>{label}</span>
        <select className="tool-input" value={value ?? ""} onChange={(event) => onChange(options.find((one) => String(one.id) === event.target.value)?.id)}>
          {options.map((one) => <option key={one.id} value={one.id}>{one.label}</option>)}
        </select>
      </label>
    );
  }
  return (
    <div className="kit-field kit-pick tool-control" role="group" aria-label={label}>
      <span className={hideLabel ? "sr-only" : "kit-label"} aria-hidden="true">{label}</span>
      <Strip current={value}>
        {options.map((one) => <button key={one.id} type="button" className="chip" aria-pressed={values ? values.includes(one.id) : value === one.id} onClick={() => onChange(one.id)}>{one.label}</button>)}
      </Strip>
    </div>
  );
}
export function Toggle({ label, value, onChange }) {
  return <button type="button" className="chip" role="switch" aria-checked={value} aria-pressed={value} onClick={() => onChange(!value)}>{label}</button>;
}
export function Field({ label, children }) {
  return <label className="kit-field"><span className="kit-label">{label}</span>{children}</label>;
}
export function TextField({ label, value, onChange, max = 400, area = false, rows = 3, ...rest }) {
  const Tag = area ? "textarea" : "input";
  return (
    <Field label={label}>
      <Tag className="tool-input" value={value} maxLength={max} {...(area ? { rows } : {})} onChange={(event) => onChange(event.target.value)} {...rest} />
    </Field>
  );
}

// A button that asks first. The question is a small window, not the browser's own.
export function AskButton({ label, ask, onYes, children, className = "chip", disabled, ...rest }) {
  const k = useKitWords();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} disabled={disabled} aria-label={label} title={label} onClick={() => setOpen(true)} {...rest}>{children ?? label}</button>
      {open && (
        <Modal title={label} onClose={() => setOpen(false)}>
          <p className="kit-ask">{ask}</p>
          <div className="adm-dialog-foot">
            <button type="button" className="secondary-button" onClick={() => setOpen(false)}>{k("no")}</button>
            <button type="button" className="primary-button" autoFocus onClick={() => { setOpen(false); onYes(); }}>{k("yes")}</button>
          </div>
        </Modal>
      )}
    </>
  );
}

// The list a tool offers (./commands.js), drawn. `only` / `without`: ids to draw or to leave out.
// Drawn again only when the tool changes, not on every frame of a movement.
const sameList = (a, b) => a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((one, n) => one === b[n]));
export const Controls = memo(function Controls({ tool, only = null, without = [] }) {
  const list = tool.controls.filter((item) => (only ? only.includes(item.id) : !without.includes(item.id)));
  if (!list.length) return null;
  return (
    <div className="kit-controls">
      {list.map((item) => {
        const run = (value) => tool.act(item.id, value);
        if (item.type === "info") return <p key={item.id} className="kit-info"><span>{item.label}</span><b>{item.value}</b></p>;
        if (item.type === "step") return <Step key={item.id} label={item.label} value={item.value} min={item.min} max={item.max} step={item.step} show={item.show} onChange={run} />;
        if (item.type === "choice") return <Choice key={item.id} label={item.label} value={item.value} values={item.values} options={item.options} search={item.search} onChange={run} />;
        if (item.type === "toggle") return <Toggle key={item.id} label={item.label} value={item.value} onChange={run} />;
        if (item.type === "text" && item.math) return <MathField key={item.id} label={item.label} lead={`${item.label} =`} value={item.value} max={item.max} onChange={run} />;
        if (item.type === "text") return <TextField key={item.id} label={item.label} value={item.value} max={item.max} onChange={run} />;
        const Icon = item.icon;
        const content = <>{Icon && <Icon aria-hidden="true" />}{item.label}</>;
        if (item.confirm) return <AskButton key={item.id} label={item.label} ask={item.confirm} disabled={item.disabled} className={item.main ? "primary-button" : "chip"} onYes={() => run()}>{content}</AskButton>;
        return <button key={item.id} type="button" className={item.main ? "primary-button" : "chip"} disabled={item.disabled} onClick={() => run()}>{content}</button>;
      })}
    </div>
  );
}, (a, b) => a.tool === b.tool && sameList(a.only, b.only) && sameList(a.without, b.without));

// --- Saved works --------------------------------------------------------

// The work a tool was last saved as or opened from: saving again offers the same name.
const lastWork = new Map();

function Works({ tool, title, onClose }) {
  const k = useKitWords();
  const [list, setList] = useState(null);
  const [name, setName] = useState(() => lastWork.get(tool.id) ?? "");
  const [trash, setTrash] = useState(false);
  const [editing, setEditing] = useState(null);
  const load = useCallback(() => listWorks(tool.id).then(setList), [tool.id]);
  useEffect(() => { load(); }, [load]);
  const date = new Intl.DateTimeFormat(tool.locale, { dateStyle: "medium", timeStyle: "short" });
  const told = async (work, good) => {
    const result = await work;
    if (result?.error || result === 0) toast.error(k(result.error === "full" ? "full" : "failed"));
    else if (good) toast.success(k(good));
    load();
  };
  const shown = list?.filter((item) => Boolean(item.deleted) === trash) ?? [];
  // A work with this name is there already: it can be brought up to date, or another made beside it.
  const old = list?.find((item) => !item.deleted && item.name === name.trim()) ?? null;
  const save = (id) => {
    const called = id ? old.name : freeName(name || title || date.format(new Date()), list ?? []);
    told(saveWork({ ...(id ? { id } : {}), tool: tool.id, name: called, state: tool.state }), "saved");
    lastWork.set(tool.id, called);
    setName(called);
  };
  return (
    <Modal title={k("works")} onClose={onClose}>
      <p className="tool-hint">{k("worksHint")}</p>
      {!trash && (
        <form className="kit-row" onSubmit={(event) => { event.preventDefault(); if (list) save(old?.id); }}>
          <input className="tool-input" value={name} maxLength={120} placeholder={title || k("name")} aria-label={k("name")} onChange={(event) => setName(event.target.value)} />
          <button type="submit" className="primary-button"><PiFloppyDiskBold aria-hidden="true" />{k(old ? "over" : "save")}</button>
          {old && <button type="button" className="secondary-button" onClick={() => save()}>{k("saveAs")}</button>}
        </form>
      )}
      {list && !shown.length && <p className="kit-empty">{k("none")}</p>}
      <ul className="kit-works">
        {shown.map((item) => (
          <li key={item.id}>
            {editing === item.id ? (
              <form onSubmit={(event) => { event.preventDefault(); told(renameWork(item.id, new FormData(event.target).get("name") || item.name)); setEditing(null); }}>
                <input className="tool-input" name="name" defaultValue={item.name} maxLength={120} aria-label={k("name")} autoFocus />
                <IconButton Icon={PiFloppyDiskBold} label={k("save")} type="submit" />
              </form>
            ) : <button type="button" className="kit-work-name" disabled={trash} onClick={() => { if (tool.replace(item.state)) { lastWork.set(tool.id, item.name); onClose(); } else toast.error(k("failed")); }}><b>{item.name}</b><small>{date.format(item.at)}</small></button>}
            {trash ? (
              <>
                <IconButton Icon={PiArrowCounterClockwiseBold} label={k("restore")} onClick={() => told(restoreWork(item.id))} />
                <AskButton className="icon-button" label={k("dropNow")} ask={k("dropAsk")} onYes={() => told(dropWork(item.id))}><PiTrashBold aria-hidden="true" /></AskButton>
              </>
            ) : editing !== item.id && (
              <>
                <IconButton Icon={PiPencilSimpleBold} label={k("rename")} onClick={() => setEditing(item.id)} />
                <IconButton Icon={PiCopyBold} label={k("copy")} onClick={() => told(copyWork(item.id, k("copyOf", { name: item.name })))} />
                <IconButton Icon={PiFileArrowDownBold} label={k("file")} onClick={() => download(fileName(item.name, "json"), fileOf(item), "application/json")} />
                <IconButton Icon={PiTrashBold} label={k("remove")} onClick={() => told(removeWork(item.id))} />
              </>
            )}
          </li>
        ))}
      </ul>
      {(trash || list?.some((item) => item.deleted)) && (
        <p className="kit-row"><button type="button" className="chip" aria-pressed={trash} onClick={() => setTrash(!trash)}><PiTrashBold aria-hidden="true" />{k("trash")}</button><span className="tool-hint">{k("trashHint")}</span></p>
      )}
    </Modal>
  );
}

function pickFile(accept, done) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = accept;
  input.onchange = () => input.files[0] && done(input.files[0]);
  input.click();
}
export const sendToBoard = (detail) => window.dispatchEvent(new CustomEvent("tt-send", { detail }));

// A picture for a tool, made small enough to be kept and shared: a JPEG/PNG data address.
export function pickPicture(k, done, side = 1000) {
  pickFile("image/*", async (file) => {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const seen = /png|svg|webp|gif/.test(file.type);
      let url = canvas.toDataURL(seen ? "image/png" : "image/jpeg", 0.85);
      if (url.length > 500000) url = canvas.toDataURL("image/jpeg", 0.75);
      if (url.length > 700000) toast.error(k("imageBig"));
      else done(url, { width: canvas.width, height: canvas.height });
    } catch {
      toast.error(k("failed"));
    }
  });
}

// --- The tool's frame ---------------------------------------------------

export const lookWords = (k) => Object.fromEntries(["look", "bigger", "smaller", "whole", "hand", "turn"].map((id) => [id, k(id)]));

// The settings: one after another under the tool, or together in a column beside it (../side.js).
const Manage = ({ side, children }) => (side ? <div className="kit-manage">{children}</div> : <>{children}</>);

// Everything a tool needs around its own drawing: what it offers to press, undo, reset, saved
// works and what can be taken out of it. `children` is what the class looks at; it is also
// what a picture of the tool shows.
//   controls: false (the tool draws them itself) or ids to leave out
//   extra:    more buttons under the tool (the teacher's only)
//   aside:    shown under the picture but not part of it (an editor, a list)
//   sheets:   the tool's pages are <Paper>: print and PDF are offered
//   look:     false when the tool enlarges and moves its picture itself (./look.jsx)
//   keep:     the buttons stay although nobody is pointing at the tool (editors)
export function Stage({ tool, children, controls = [], extra = null, aside = null, sheets = false, landscape = false, keep = false, title = "", picture = true, look: closer = true, drag = null, className = "" }) {
  const k = useKitWords();
  const root = useRef(null);
  const [own, setOwn] = useState(0);
  const claim = useCallback(() => { setOwn((n) => n + 1); return () => setOwn((n) => n - 1); }, []);
  const ownLook = useMemo(() => ({ claim, id: tool.id, watching: tool.watching }), [claim, tool.id, tool.watching]);
  // Editors and pages for the printer are not pictures to look into.
  const near = closer && !own && !sheets && !className.includes("su-split");
  const told = useLookShare(near ? `look:${tool.id}` : null, (view) => look.apply(view));
  const look = useLook(near && !tool.watching, told);
  useRemoteLook(tool.id, near && !tool.watching ? { level: look.near, turns: false, words: lookWords(k), from: look.from, move: look.move, home: look.home } : null);
  const { stage } = look;
  const pull = usePull(look.frame, tool, drag);
  const [panel, setPanel] = useState(null);
  const [busy, setBusy] = useState(false);
  const name = title || tool.state.title || tool.id;
  // Editors (su-split) have their settings at the side already; a screen that watches has none.
  const sideable = !tool.watching && !className.includes("su-split");
  const side = useSide(tool.id) && sideable;
  useRoom(look.frame, stage, side);
  // With hardly anything to set, a column for it would only stand empty.
  const [full] = useState(() => Boolean(aside) || (controls !== false && tool.controls.some((item) => !controls.includes(item.id))));
  useLayoutEffect(() => (sideable ? offerSide(tool.id, full) : undefined), [sideable, tool.id, full]);
  const work = async (job) => {
    setPanel(null);
    setBusy(true);
    // A picture shows the whole tool.
    look.home();
    try {
      await job();
    } catch {
      toast.error(k("failed"));
    } finally {
      setBusy(false);
    }
  };
  const pages = () => root.current.querySelectorAll(".sheet:not([data-measure])");
  const onPaper = (job) => { setPanel(null); if (pages().length) job(); else toast.error(k("noPages")); };
  const print = () => onPaper(() => printSheets(pages(), landscape));
  const pdf = () => onPaper(() => work(async () => download(fileName(name, "pdf"), await pdfSheets(pages(), landscape))));
  const fromFile = () => pickFile(".json,application/json", async (file) => {
    setPanel(null);
    const found = file.size > MAX_FILE ? null : readWorkFile(await file.text(), tool.id);
    if (!found || !tool.replace(found.state)) toast.error(k("badFile"));
  });
  // While something moves in the picture the buttons under it stay as they are.
  const bar = useMemo(() => (
          <div className="tool-actions kit-bar" data-noprint>
            {sheets && <button type="button" className="primary-button" onClick={print}><PiPrinterBold aria-hidden="true" />{k("print")}</button>}
            {sheets && <button type="button" className="chip" disabled={busy} onClick={pdf}><PiFilePdfBold aria-hidden="true" />{k("pdf")}</button>}
            {extra}
            <span className="kit-bar-end">
              {near && !tool.watching && <LookButtons look={look} words={k} />}
              <IconButton Icon={PiArrowCounterClockwiseBold} label={k("undo")} disabled={!tool.canUndo} onClick={tool.undo} />
              <IconButton Icon={PiArrowClockwiseBold} label={k("redo")} disabled={!tool.canRedo} onClick={tool.redo} />
              <AskButton className="icon-button" label={k("reset")} ask={k("resetAsk")} onYes={() => { lastWork.delete(tool.id); tool.reset(); }}><PiArrowsCounterClockwiseBold aria-hidden="true" /></AskButton>
              <IconButton Icon={PiFolderOpenBold} label={k("works")} onClick={() => setPanel("works")} />
              <IconButton Icon={PiDownloadSimpleBold} label={k("more")} disabled={busy} onClick={() => setPanel("more")} />
            </span>
          </div>
    // What `print`, `pdf` and `look` do follows from these.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [tool, k, sheets, landscape, extra, near, busy, name, look.near, look.hand]);
  return (
    <div ref={root} className={`tool-stack kit ${className}`} data-keep={keep || undefined} data-side={side || undefined} dir={tool.dir}>
      <div ref={look.frame} className="kit-look" data-drag={pull?.way} data-dragall={pull?.whole || undefined}><div ref={stage} className="kit-stage"><OwnLook.Provider value={ownLook}>{children}</OwnLook.Provider></div></div>
      {!tool.watching && (
        <Manage side={side}>
          {controls !== false && <Controls tool={tool} without={controls} />}
          {aside}
          {pull?.way && <p className="tool-hint" data-noprint>{k("pull")} {[["pullX", pull.across], ["pullY", pull.up]].filter(([, list]) => list.length).map(([way, list]) => `${k(way)} ${list.join(", ")}`).join(" · ")}.</p>}
          {bar}
          {busy && <p className="tool-hint" role="status">{k("preparing")}</p>}
          {tool.full && <p className="tool-error" role="alert">{k("notKept")}</p>}
        </Manage>
      )}
      {panel === "works" && <Works tool={tool} title={title || tool.state.title || ""} onClose={() => setPanel(null)} />}
      {panel === "more" && (
        <Modal title={k("more")} onClose={() => setPanel(null)}>
          <div className="kit-menu">
            {sheets && <button type="button" onClick={print}><PiPrinterBold aria-hidden="true" />{k("print")}</button>}
            {sheets && <button type="button" onClick={pdf}><PiFilePdfBold aria-hidden="true" />{k("pdf")}</button>}
            {picture && <button type="button" onClick={() => work(async () => download(fileName(name, "png"), await pictureOf(stage.current)))}><PiImageBold aria-hidden="true" />{k("png")}</button>}
            {picture && <button type="button" onClick={() => work(async () => { sendToBoard({ picture: await pictureOf(stage.current), name }); toast.success(k("sent")); })}><PiPushPinBold aria-hidden="true" />{k("toBoard")}</button>}
            <button type="button" onClick={() => { setPanel(null); download(fileName(name, "json"), fileOf({ tool: tool.id, name, state: tool.state }), "application/json"); }}><PiFileArrowDownBold aria-hidden="true" />{k("file")}</button>
            <button type="button" onClick={fromFile}><PiFileArrowUpBold aria-hidden="true" />{k("openFile")}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// --- Drawing ------------------------------------------------------------

// A drawing in its own units. `onPoint(kind, point, event)` is told of "down", "move" and "up"
// with the place in those units, whatever size the drawing has on screen.
export function Canvas({ width, height, label, onPoint, children, className = "", ...rest }) {
  const ref = useRef(null);
  const held = useRef(false);
  const at = (event) => {
    const matrix = ref.current.getScreenCTM();
    if (!matrix) return { x: 0, y: 0 };
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x, y };
  };
  const tell = (kind) => (event) => {
    if (kind === "down") {
      if (event.button > 0 || !event.isPrimary) return;
      if (onPoint("down", at(event), event) === false) return;
      held.current = true;
      // Something in the drawing is held: the whole is not dragged with it (./pull.js).
      ref.current.setAttribute("data-held", "");
      ref.current.setPointerCapture(event.pointerId);
      return;
    }
    if (!held.current || !event.isPrimary) return;
    if (kind === "up") { held.current = false; ref.current.removeAttribute("data-held"); }
    onPoint(kind, at(event), event);
  };
  return (
    <svg ref={ref} viewBox={`0 0 ${width} ${height}`} className={`kit-canvas ${className}`} role="img" aria-label={label} data-live={onPoint ? "" : undefined}
      {...(onPoint ? { onPointerDown: tell("down"), onPointerMove: tell("move"), onPointerUp: tell("up"), onPointerCancel: tell("up") } : {})} {...rest}>
      {children}
    </svg>
  );
}

// Something in a drawing that is moved: by finger or mouse through the Canvas around it, and
// with the arrow keys once it has focus. `onKey(dx, dy)` is given -1, 0 or 1 each way.
export function Handle({ x, y, r = 14, label, onKey, onPress, fill = "rgb(var(--brand-600))", children, ...rest }) {
  const press = (event) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (way && onKey) {
      event.preventDefault();
      event.stopPropagation();
      onKey(...way);
    } else if ((event.key === "Enter" || event.key === " ") && onPress) {
      event.preventDefault();
      onPress();
    }
  };
  return (
    <g className="kit-handle" transform={`translate(${x} ${y})`} tabIndex={0} role="button" aria-label={label} onKeyDown={press} {...rest}>
      {children ?? <circle r={r} fill={fill} stroke="#fff" strokeWidth="3" />}
    </g>
  );
}

// Calls `tick(seconds since the last call)` on every frame while `running`.
export function useFrame(running, tick) {
  const latest = useRef(tick);
  latest.current = tick;
  useEffect(() => {
    if (!running) return undefined;
    let last = performance.now();
    return eachFrame((now) => {
      latest.current(Math.min(0.1, Math.max(0, now - last) / 1000));
      last = now;
    });
  }, [running]);
}
export const stillness = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// --- Paper --------------------------------------------------------------

const A4 = [794, 1123];
// Pages as they will print, shown small. `pages`: one node for each page; or `blocks`: pieces
// that are never cut in two and run on to as many pages as they need, in `columns`.
export function Paper({ pages = null, blocks = [], head = null, foot = null, landscape = false, columns = 1, gap = 14, className = "" }) {
  const k = useKitWords();
  const frame = useRef(null);
  const ruler = useRef(null);
  const [scale, setScale] = useState(0.6);
  const [split, setSplit] = useState(null);
  const [width, height] = landscape ? [A4[1], A4[0]] : A4;

  useLayoutEffect(() => {
    const box = frame.current;
    if (!box || typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(() => setScale(Math.min(1, box.clientWidth / width) || 0.6));
    watch.observe(box);
    return () => watch.disconnect();
  }, [width]);

  const key = pages ? "" : JSON.stringify([blocks.map((block) => block.key), columns, landscape, gap]);
  const [measured, setMeasured] = useState(0);
  useLayoutEffect(() => {
    const box = ruler.current;
    if (pages || !box) return undefined;
    const measure = () => {
      const body = box.querySelector(".sheet-body");
      const room = height - 2 * 56 - (foot ? 30 : 0);
      const first = room - box.querySelector(".sheet-head").offsetHeight;
      const heights = [...body.children].map((child) => child.offsetHeight);
      const out = [[[]]];
      let left = first;
      heights.forEach((tall, n) => {
        let page = out[out.length - 1];
        let column = page[page.length - 1];
        if (column.length && tall + gap > left) {
          if (page.length < columns) page.push([]);
          else out.push([[]]);
          left = out.length === 1 ? first : room;
          page = out[out.length - 1];
          column = page[page.length - 1];
        }
        column.push(n);
        left -= tall + gap;
      });
      setSplit((old) => (JSON.stringify(old) === JSON.stringify(out) ? old : out));
    };
    measure();
    // Pictures and fonts arrive later and change how tall a piece is.
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(() => { measure(); setMeasured((n) => n + 1); });
    watch.observe(box.querySelector(".sheet-body"));
    return () => watch.disconnect();
  }, [pages, key, columns, height, gap, foot, head]);

  const layout = split && split.flat(2).length === blocks.length ? split : [[blocks.map((_, n) => n)]];
  const sheets = pages ?? layout.map((page, n) => (
    <>
      {n === 0 && <div className="sheet-head">{head}</div>}
      <div className="sheet-columns" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {page.map((column, c) => <div key={c} className="sheet-body" style={{ gap }}>{column.map((b) => <div key={blocks[b].key}>{blocks[b].node}</div>)}</div>)}
      </div>
      {foot && <div className="sheet-foot"><span>{foot}</span><span>{layout.length > 1 ? `${n + 1} / ${layout.length}` : ""}</span></div>}
    </>
  ));
  return (
    <div ref={frame} className={`kit-paper ${className}`} data-measured={measured}>
      {sheets.map((page, n) => (
        <div key={n} className="sheet-hold" style={{ width: width * scale, height: height * scale }} role="group" aria-label={k("page", { n: n + 1 })}>
          <div className="sheet" style={{ width, height, transform: `scale(${scale})` }}>{page}</div>
        </div>
      ))}
      {!pages && (
        <div ref={ruler} className="sheet" data-measure aria-hidden="true" data-noprint style={{ width, height: "auto" }}>
          <div className="sheet-head">{head}</div>
          <div className="sheet-body" style={{ width: (width - 112 - (columns - 1) * 28) / columns, gap }}>{blocks.map((block) => <div key={block.key}>{block.node}</div>)}</div>
        </div>
      )}
    </div>
  );
}
// "Name ____ Date ____" at the top of what children write on.
export function NameLines({ fields = ["nameLine", "classLine", "dateLine"] }) {
  const k = useKitWords();
  return <div className="sheet-lines">{fields.map((id) => <span key={id} data-wide={id === "nameLine" || undefined}>{k(id)}<i /></span>)}</div>;
}

// Rows a teacher writes, with their order and removal. `render(item, change, n)` draws one.
// `clear`: a long list can be emptied at once, to begin with one's own.
export function Rows({ items, onChange, make, render, max = 60, min = 0, addLabel, clear = false }) {
  const k = useKitWords();
  const put = (n, item) => onChange(items.map((old, at) => (at === n ? item : old)));
  const swap = (a, b) => onChange(items.map((old, n) => (n === a ? items[b] : n === b ? items[a] : old)));
  return (
    <div className="kit-rows">
      {items.map((item, n) => (
        <div key={item.id ?? n} className="kit-item">
          <div className="kit-item-body">{render(item, (next) => put(n, next), n)}</div>
          <span className="kit-item-tools">
            <IconButton Icon={PiCaretUpBold} label={k("up")} disabled={!n} onClick={() => swap(n, n - 1)} />
            <IconButton Icon={PiCaretDownBold} label={k("down")} disabled={n === items.length - 1} onClick={() => swap(n, n + 1)} />
            <IconButton Icon={PiXBold} label={k("remove")} disabled={items.length <= min} onClick={() => onChange(items.filter((_, at) => at !== n))} />
          </span>
        </div>
      ))}
      {make && items.length < max && <button type="button" className="chip kit-add" onClick={() => onChange([...items, make()])}><PiPlusBold aria-hidden="true" />{addLabel ?? k("add")}</button>}
      {clear && items.length > 2 && <ClearAll onYes={() => onChange([])} />}
    </div>
  );
}
export function ClearAll({ onYes }) {
  const k = useKitWords();
  return <AskButton className="chip kit-add" label={k("clearAll")} ask={k("clearAllAsk")} onYes={onYes}><PiTrashBold aria-hidden="true" />{k("clearAll")}</AskButton>;
}
export const newId = () => Math.random().toString(36).slice(2, 9);

// A tool on its way; one that takes too long says what can be done.
export function Opening({ text, slow, button }) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), 12000);
    return () => clearTimeout(timer);
  }, []);
  return late ? <Renew text={slow} button={button} /> : <div className="tool-stack"><p className="kit-empty" role="status">{text}</p></div>;
}
function Renew({ text, button, alert = false }) {
  return <div className="tool-stack"><p className={alert ? "tool-error" : "kit-empty"} role={alert ? "alert" : "status"}>{text}</p><button type="button" className="secondary-button" onClick={() => window.location.reload()}>{button}</button></div>;
}

// One broken tool must not take the board with it.
export class Guard extends Component {
  constructor(props) {
    super(props);
    this.state = { broken: false, missing: false };
  }

  static getDerivedStateFromError(error) {
    return { broken: true, missing: isFetchError(error) };
  }

  render() {
    if (!this.state.broken) return this.props.children;
    // Nothing is wrong with the tool or its contents: its file did not arrive.
    if (this.state.missing) return <Renew text={this.props.missing} button={this.props.renew} alert />;
    return <div className="tool-stack"><p className="tool-error" role="alert">{this.props.text}</p><button type="button" className="secondary-button" onClick={() => { this.props.onReset?.(); this.setState({ broken: false }); }}>{this.props.button}</button></div>;
  }
}
