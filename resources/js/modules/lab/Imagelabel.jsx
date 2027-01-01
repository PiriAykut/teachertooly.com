/* eslint-disable react-refresh/only-export-components */
import "./visual.css";
import { useRef, useState } from "react";
import { PiCheckCircleBold, PiCheckFatBold, PiEyeBold, PiEyeSlashBold, PiImageBold, PiTrashBold, PiArrowUUpLeftBold, PiXCircleBold } from "react-icons/pi";
import { AskButton, Canvas, Controls, pickPicture, Stage, TextField, useKitWords } from "../kit/ui";
import useTool from "../kit/useTool";
import { isMarks, lines, Pick, Result, useCarry } from "./visual/parts";
import { DIAGRAMS } from "./visual/scenes";
import { isId, isList, isNum, isPic, isText, makeId, shuffled, uniqueIds } from "./visual/sound";
import { pick } from "../../words";

const words = {
  mode: ["Çalışma", "Mode"], show: ["Tanıt", "Present"], place: ["Yerleştir", "Match"], edit: ["Hazırla", "Prepare"],
  openAll: ["Hepsini Aç", "Reveal All"], closeAll: ["Hepsini Gizle", "Hide All"], check: ["Kontrol Et", "Check"], solve: ["Yanıtı Göster", "Show The Answer"], again: ["Kartları Topla", "Gather The Cards"],
  example: ["Hazır Resim", "Ready Picture"], choose: ["Seçin", "Choose"], plant: ["Bitkinin Bölümleri", "Parts Of A Plant"], volcano: ["Yanardağın Yapısı", "Inside A Volcano"], insect: ["Böceğin Bölümleri", "Parts Of An Insect"],
  title: ["Başlık", "Title"], own: ["Kendi Resmim", "My Own Picture"], point: ["{n}. Nokta", "Point {n}"], remove: ["Noktayı Sil", "Delete Point"], clear: ["Noktaları Sil", "Delete All Points"], clearAsk: ["Bütün noktalar silinsin mi?", "Delete all the points?"],
  editHint: ["Resme dokunarak nokta koyun, noktayı sürükleyerek taşıyın, adını listeye yazın.", "Tap the picture to put a point, drag a point to move it, write its name in the list."], showHint: ["Adını görmek için bir noktaya dokunun.", "Tap a point to see its name."], placeHint: ["Kartı numarasının yanına sürükleyin ya da karta, sonra numaraya dokunun.", "Drag a card to its number, or tap the card and then the number."],
  good: ["Hepsi doğru!", "All correct!"], more: ["ad doğru yerde.", "names are in the right place."], picture: ["Etiketli resim", "Labelled picture"], bank: ["Kartlar", "Cards"], none: ["Henüz nokta yok. “Hazırla”ya geçin.", "No points yet. Go to “Prepare”."], hidden: ["Gizli", "Hidden"],
};
const MOST = 24;
const mark = (x, y, text = "") => ({ id: makeId(), x, y, text, open: false, k: makeId(), put: null });
const mixBank = (marks) => shuffled(marks.map((one) => one.k));
function load(id, lang) {
  const marks = DIAGRAMS[id].points.map(([x, y, ...text]) => mark(x / 800, y / 560, pick(text, lang)));
  return { title: pick(words[id], lang), drawn: id, pic: null, ratio: 0.7, marks, bank: mixBank(marks), names: null, on: null, checked: null };
}
const open = (s, one) => s.mode === "edit" || one.open;

export const def = {
  id: "imagelabel",
  words,
  initial: (lang) => ({ ...load("plant", lang), mode: "show" }),
  secret: true,
  quiet: ["on"],
  // Watching screens get only the names that are open; the cards come by themselves, without
  // the points they belong to.
  view(s) {
    const mode = s.mode === "edit" ? "show" : s.mode;
    return {
      ...s, mode, on: null,
      marks: s.marks.map((one) => ({ ...one, k: "", text: mode === "show" && one.open ? one.text : "" })),
      names: mode === "place" ? Object.fromEntries(s.bank.map((k) => [k, s.marks.find((one) => one.k === k).text])) : {},
      bank: mode === "place" ? s.bank : [],
    };
  },
  check: (s) => (["show", "place", "edit"].includes(s.mode) && isText(s.title, 120) && (s.drawn === null || Boolean(DIAGRAMS[s.drawn])) && isPic(s.pic) && (s.drawn !== null || s.pic !== null) && isNum(s.ratio, 0.2, 4) && isMarks(s.checked)
    && isList(s.marks, MOST, (one) => isId(one.id) && isNum(one.x, 0, 1) && isNum(one.y, 0, 1) && isText(one.text, 60) && typeof one.open === "boolean" && (one.k === "" || isId(one.k)) && (one.put === null || isId(one.put))) && uniqueIds(s.marks) && (s.on === null || s.marks.some((one) => one.id === s.on))
    && isList(s.bank, MOST, isId) && (s.names === null ? s.bank.length === s.marks.length && s.bank.every((k) => s.marks.some((one) => one.k === k)) : typeof s.names === "object" && s.bank.every((k) => isText(s.names[k], 60))) ? s : null),
  reduce(s, action, value) {
    const change = (id, more) => ({ ...s, marks: s.marks.map((one) => (one.id === id ? { ...one, ...more } : one)) });
    const has = (id) => s.marks.some((one) => one.id === id);
    switch (action) {
      case "mode": return value === s.mode ? s : { ...s, mode: value, on: null, checked: null, marks: s.marks.map((one) => ({ ...one, open: false })) };
      case "on": return value === s.on || (value !== null && !has(value)) ? s : { ...s, on: value };
      case "flip": return has(value) ? change(value, { open: !s.marks.find((one) => one.id === value).open }) : s;
      case "openAll": return { ...s, marks: s.marks.map((one) => ({ ...one, open: true })) };
      case "closeAll": return { ...s, marks: s.marks.map((one) => ({ ...one, open: false })) };
      case "title": return isText(value, 120) ? { ...s, title: value } : s;
      case "load": return DIAGRAMS[value?.id] ? { ...s, ...load(value.id, value.lang) } : s;
      case "picture": return value?.url && isPic(value.url) && isNum(value.ratio, 0.2, 4) ? { ...s, title: "", drawn: null, pic: value.url, ratio: value.ratio, marks: [], bank: [], on: null, checked: null, mode: "edit" } : s;
      case "add": {
        if (s.marks.length >= MOST || !isNum(value?.x, 0, 1) || !isNum(value?.y, 0, 1)) return s;
        const one = mark(value.x, value.y);
        const marks = [...s.marks, one];
        return { ...s, marks, bank: mixBank(marks), on: one.id, checked: null };
      }
      case "move": return has(value?.id) && isNum(value.x) && isNum(value.y) ? change(value.id, { x: Math.min(1, Math.max(0, value.x)), y: Math.min(1, Math.max(0, value.y)) }) : s;
      case "text": return has(value?.id) && isText(value.text, 60) ? change(value.id, { text: value.text }) : s;
      case "remove": { if (!has(value)) return s; const marks = s.marks.filter((one) => one.id !== value).map((one) => ({ ...one, put: null })); return { ...s, marks, bank: mixBank(marks), on: null, checked: null }; }
      case "clear": return { ...s, marks: [], bank: [], on: null, checked: null };
      case "put": {
        // A card lies at one point only; back in the row when `to` is null.
        if (!s.bank.includes(value?.k) || (value.to !== null && !has(value.to))) return s;
        return { ...s, checked: null, marks: s.marks.map((one) => (one.id === value.to ? { ...one, put: value.k } : one.put === value.k ? { ...one, put: null } : one)) };
      }
      case "check": return s.marks.length ? { ...s, checked: Object.fromEntries(s.marks.map((one) => { const put = s.marks.find((other) => other.k === one.put); return [one.id, Boolean(put) && put.text.trim() === one.text.trim()]; })) } : s;
      case "solve": return { ...s, checked: null, marks: s.marks.map((one) => ({ ...one, put: one.k })) };
      case "again": return { ...s, checked: null, bank: mixBank(s.marks), marks: s.marks.map((one) => ({ ...one, put: null })) };
      default: {
        const at = String(action).match(/^p(\d+)$/);
        return at && s.marks[at[1] - 1] ? def.reduce(s, "flip", s.marks[at[1] - 1].id) : s;
      }
    }
  },
  controls: (s, w) => {
    const placed = s.marks.some((one) => one.put);
    return [
      { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["show", "place", "edit"].map((id) => ({ id, label: w(id) })) },
      ...(s.mode === "show" ? [
        { id: "openAll", type: "button", label: w("openAll"), icon: PiEyeBold, main: true, disabled: !s.marks.length || s.marks.every((one) => one.open) },
        { id: "closeAll", type: "button", label: w("closeAll"), icon: PiEyeSlashBold, disabled: !s.marks.some((one) => one.open) },
        // From a phone each point can be opened by its number.
        ...s.marks.map((one, n) => ({ id: `p${n + 1}`, type: "toggle", label: one.text || w("point", { n: n + 1 }), value: one.open })),
      ] : []),
      ...(s.mode === "place" ? [
        { id: "check", type: "button", label: w("check"), icon: PiCheckFatBold, main: true, disabled: !placed },
        { id: "solve", type: "button", label: w("solve"), icon: PiEyeBold, disabled: !s.marks.length },
        { id: "again", type: "button", label: w("again"), icon: PiArrowUUpLeftBold, disabled: !placed },
      ] : []),
    ];
  },
};

const W = 800;
export default function Imagelabel() {
  const tool = useTool(def);
  const k = useKitWords();
  const { state: s, act, w, lang, watching } = tool;
  const held = useRef(null);
  const list = useRef(null);
  const [size, setSize] = useState(null);
  const H = W * s.ratio;
  const nameOf = (key) => (s.names ? s.names[key] : s.marks.find((one) => one.k === key)?.text) || "…";
  const nearest = (x, y, far = 44) => s.marks.map((one) => ({ one, d: Math.hypot(one.x * W - x, one.y * H - y) })).filter(({ d }) => d < far).sort((a, b) => a.d - b.d)[0]?.one;
  const carry = useCarry((key, place, at) => {
    if (place === "bank") act("put", { k: key, to: null });
    else if (place === "pic") { const one = at && nearest(at.x * W, at.y * H, 90); if (one) act("put", { k: key, to: one.id }); } else act("put", { k: key, to: place });
  }, watching || s.mode !== "place");
  const write = (id) => setTimeout(() => list.current?.querySelector(`[data-mark="${id}"] input`)?.focus({ preventScroll: true }), 30);
  const onPoint = (kind, { x, y }) => {
    if (kind === "down") {
      const one = nearest(x, y);
      if (s.mode === "show") { if (one) act("flip", one.id); return false; }
      if (s.mode === "place") { if (one && carry.picked) { act("put", { k: carry.picked, to: one.id }); carry.setPicked(null); } return false; }
      if (!one) { act("add", { x: x / W, y: y / H }); held.current = null; return true; }
      held.current = { id: one.id, dx: one.x * W - x, dy: one.y * H - y };
      act("on", one.id);
      return true;
    }
    if (kind === "move" && held.current) act("move", { id: held.current.id, x: (x + held.current.dx) / W, y: (y + held.current.dy) / H });
    if (kind === "up") { const id = held.current?.id ?? s.on; held.current = null; if (id) write(id); }
    return true;
  };
  const key = (one) => (event) => {
    const step = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[event.key];
    if (step && s.mode === "edit") act("move", { id: one.id, x: one.x + step[0], y: one.y + step[1] });
    else if (event.key === "Enter" || event.key === " ") { if (s.mode === "show") act("flip", one.id); else if (s.mode === "edit") { act("on", one.id); write(one.id); } else if (carry.picked) { act("put", { k: carry.picked, to: one.id }); carry.setPicked(null); } } else return;
    event.preventDefault();
  };
  const used = new Set(s.marks.map((one) => one.put));
  const big = size ? Math.min(2, Math.max(1, 520 / size)) : 1;
  const n = new Intl.NumberFormat(tool.locale);
  const card = (one) => <button key={one} type="button" className="lab-card" data-card="" disabled={watching} {...carry.card(one)}>{nameOf(one)}</button>;
  return (
    <Stage tool={tool} keep={s.mode === "edit"} controls={tool.controls.map((one) => one.id)}
      aside={s.mode === "edit" && (
        <div className="lab-editor">
          <div className="lab-row"><Pick tool={{ act: (_, id) => act("load", { id, lang }), controls: [{ id: "example", label: w("example"), value: "none", options: [{ id: "none", label: w("choose") }, ...Object.keys(DIAGRAMS).map((id) => ({ id, label: w(id) }))] }] }} id="example" />
            <button type="button" className="primary-button" onClick={() => pickPicture(k, (url, { width, height }) => act("picture", { url, ratio: Math.min(4, Math.max(0.2, height / width)) }), 1200)}><PiImageBold aria-hidden="true" />{w("own")}</button>
            <AskButton label={w("clear")} ask={w("clearAsk")} disabled={!s.marks.length} onYes={() => act("clear")} /></div>
          <TextField label={w("title")} value={s.title} max={120} onChange={(text) => act("title", text)} />
        </div>
      )}>
      {s.title && <p className="lab-title">{s.title}</p>}
      <div className="lab-labels" data-side={s.mode !== "show" || undefined}>
        <div {...carry.drop("pic")} tabIndex={undefined} role={undefined} ref={(box) => { if (box && box.clientWidth && Math.abs(box.clientWidth - (size ?? 0)) > 8) setSize(box.clientWidth); }}>
          <Canvas width={W} height={H} label={w("picture")} role="group" className="lab-pins" onPoint={watching ? undefined : onPoint}>
            {s.pic ? <image href={s.pic} width={W} height={H} /> : <g transform={`scale(1 ${H / 560})`}>{DIAGRAMS[s.drawn].draw}</g>}
            {s.marks.map((one, at) => {
              const [x, y] = [one.x * W, one.y * H];
              const text = s.mode === "show" && one.open ? lines(one.text || "…", 18, 2) : null;
              const wide = text ? Math.max(...text.map((line) => line.length)) * 11 + 26 : 0;
              const high = text ? text.length * 23 + 14 : 0;
              // The name stands beside its point, on the side with more room.
              const left = Math.min(W - wide * big - 6, Math.max(6, x < W / 2 ? x + 22 * big : x - 22 * big - wide * big));
              const top = Math.min(H - high * big - 4, Math.max(4, y - (high * big) / 2));
              const good = s.checked?.[one.id];
              return (
                <g key={one.id}>
                  <g transform={`translate(${x} ${y}) scale(${big})`} className="lab-node" role="button" tabIndex={watching ? undefined : 0} aria-pressed={open(s, one)} aria-label={`${w("point", { n: at + 1 })}${text ? `: ${one.text}` : ""}`} onKeyDown={watching ? undefined : key(one)}>
                    <path d="M-17,0a17,17 0 1 0 34,0a17,17 0 1 0 -34,0" fill={good === undefined ? (s.on === one.id ? "#0f172a" : "#1d4ed8") : good ? "#047857" : "#b91c1c"} stroke="#fff" strokeWidth="3.5" /><text y="6" fontSize="17" textAnchor="middle" className="lab-onfill">{n.format(at + 1)}</text>
                  </g>
                  {text && <g transform={`translate(${left} ${top}) scale(${big})`}><rect width={wide} height={high} rx="10" fill="#fff" stroke="#1d4ed8" strokeWidth="2.5" />{text.map((line, row) => <text key={row} x={wide / 2} y={24 + row * 23} fontSize="19" textAnchor="middle">{line}</text>)}</g>}
                </g>
              );
            })}
          </Canvas>
        </div>
        {s.mode === "place" && <div className="lab-tray" {...carry.drop("bank")} aria-label={w("bank")}>{s.bank.filter((one) => !used.has(one)).map(card)}</div>}
        {(s.mode !== "show") && (
          <ol ref={list} className="lab-slots">
            {s.marks.map((one, at) => {
              const good = s.checked?.[one.id];
              return (
                <li key={one.id} data-mark={one.id} data-good={good === true ? "" : undefined} data-bad={good === false ? "" : undefined} {...(s.mode === "place" ? carry.drop(one.id) : {})}>
                  <span className="lab-number">{n.format(at + 1)}</span>
                  {s.mode === "edit" ? <><input className="tool-input" value={one.text} maxLength={60} aria-label={w("point", { n: at + 1 })} onFocus={() => act("on", one.id)} onChange={(event) => act("text", { id: one.id, text: event.target.value })} /><button type="button" className="icon-button" aria-label={w("remove")} title={w("remove")} onClick={() => act("remove", one.id)}><PiTrashBold aria-hidden="true" /></button></> : one.put ? card(one.put) : <span className="lab-gap" />}
                  {good !== undefined && (good ? <PiCheckCircleBold className="lab-sign" aria-hidden="true" /> : <PiXCircleBold className="lab-sign" aria-hidden="true" />)}
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {!s.marks.length && s.mode !== "edit" && <p className="kit-empty">{w("none")}</p>}
      {s.checked && <Result checked={s.checked} locale={tool.locale} good={w("good")} more={w("more")} />}
      {!watching && <><Controls tool={tool} only={["mode", "openAll", "closeAll", "check", "solve", "again"]} /><p className="tool-hint">{w(`${s.mode}Hint`)}</p></>}
    </Stage>
  );
}
