/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useRef, useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiCheckCircleFill, PiEraserBold, PiHandPointingDuotone, PiPlayBold, PiPrinterBold, PiStarFill } from "react-icons/pi";
import "./language.css";
import { serverNow } from "../../pair";
import { Canvas, NameLines, Paper, Stage, stillness, TextField, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { alphabets, glyphOf, isGlyph, judge, pathOf } from "./handwriting.data";
import { isWhole } from "./language";

const words = {
  text: ["Yazılacak Harfler", "Letters To Write"], set: ["Harf Seç", "Choose A Letter"], small: ["Küçük Harfler", "Small Letters"], big: ["Büyük Harfler", "Capitals"], digits: ["Rakamlar", "Digits"], own: ["Kendi Kelimem", "My Own Word"],
  next: ["Sonraki Harf", "Next Letter"], prev: ["Önceki Harf", "Previous Letter"], play: ["Yazılışını İzle", "Watch It Written"], clear: ["Yazdıklarımı Sil", "Clear My Writing"], ghost: ["Gölge Harf", "Faint Letter"], paper: ["Çalışma Kâğıdı", "Practice Sheet"],
  how: ["Nasıl Yazılır?", "How It Is Written"], you: ["Sen Yaz", "Your Turn"], model: ["{c} harfinin yazılışı, {n} çizgi", "How {c} is written, {n} strokes"], area: ["{c} yazma alanı", "Place to write {c}"], letter: ["Harf", "Letter"],
  good: ["Çok Güzel Oldu!", "Beautifully Done!"], start: ["Şekil doğru. Başlangıç noktalarına da dikkat et.", "The shape is right. Look at where each line starts, too."], close: ["Çok yaklaştın. Çizgiyi biraz daha yakından izle.", "Very close. Follow the line a little more closely."], again: ["Yazılışını bir kez izle, sonra yeniden dene.", "Watch it written once, then try again."],
  hint: ["Yeşil noktadan başla, okları izle. Yazım sırası okullara göre küçük farklar gösterebilir.", "Start at the green dot and follow the arrows. Schools may teach a slightly different order."],
};
const sets = (lang) => ({ small: alphabets[lang].small.join(""), big: alphabets[lang].big.join(""), digits: alphabets.digits.join("") });
const MOST = 30;
const LIMIT = 14;
const clean = (value) => [...(typeof value === "string" ? value.normalize("NFC") : "")].filter(isGlyph).slice(0, MOST).join("");
const at = (s, n) => ({ ...s, at: n, ink: [], result: null, play: null });
const goodStroke = (points) => Array.isArray(points) && points.length > 0 && points.length <= 260 && points.every((point) => Array.isArray(point) && point.length === 2 && point.every((n) => isWhole(n, -100, 250)));

export const def = {
  id: "handwriting",
  words,
  initial: (lang) => ({ lang: lang === "tr" ? "tr" : "en", text: sets(lang === "tr" ? "tr" : "en").small, at: 0, ghost: true, ink: [], result: null, play: null }),
  check: (s) => (["tr", "en"].includes(s.lang) && typeof s.text === "string" && s.text.length > 0 && clean(s.text) === s.text && isWhole(s.at, 0, [...s.text].length - 1) && typeof s.ghost === "boolean" && Array.isArray(s.ink) && s.ink.length <= LIMIT && s.ink.every(goodStroke)
    && [null, "good", "start", "close", "again"].includes(s.result) && (s.play === null || Number.isFinite(s.play)) ? s : null),
  quiet: ["play"],
  reduce(s, action, value) {
    const size = [...s.text].length;
    switch (action) {
      case "next": return at(s, (s.at + 1) % size);
      case "prev": return at(s, (s.at - 1 + size) % size);
      case "letter": return isWhole(value, 0, size - 1) && value !== s.at ? at(s, value) : s;
      case "set": return sets(s.lang)[value] && sets(s.lang)[value] !== s.text ? at({ ...s, text: sets(s.lang)[value] }, 0) : s;
      case "text": {
        const text = clean(value);
        return text && text !== s.text ? at({ ...s, text }, 0) : s;
      }
      case "ghost": return { ...s, ghost: Boolean(value) };
      case "play": return { ...s, play: serverNow() };
      case "clear": return s.ink.length ? { ...s, ink: [], result: null } : s;
      case "ink": {
        if (!goodStroke(value)) return s;
        // After a finished letter, the next line begins a new try.
        const ink = s.result === "good" || s.ink.length >= LIMIT ? [value] : [...s.ink, value];
        const char = [...s.text][s.at];
        const result = judge(char, ink);
        // With fewer lines than the letter has, it may just not be finished yet.
        return { ...s, ink, result: result === "good" || ink.length >= glyphOf(char).strokes.length ? result : null };
      }
      default: return s;
    }
  },
  controls: (s, w) => {
    const size = [...s.text].length;
    const all = sets(s.lang);
    return [
      { id: "play", type: "button", label: w("play"), icon: PiPlayBold, main: true },
      { id: "prev", type: "button", label: w("prev"), icon: PiArrowLeftBold, disabled: size < 2 },
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, disabled: size < 2 },
      { id: "clear", type: "button", label: w("clear"), icon: PiEraserBold, disabled: !s.ink.length },
      { id: "ghost", type: "toggle", label: w("ghost"), value: s.ghost },
      { id: "set", type: "choice", label: w("set"), value: Object.keys(all).find((id) => all[id] === s.text) ?? null, options: Object.keys(all).map((id) => ({ id, label: w(id) })) },
      { id: "letter", type: "choice", label: w("letter"), value: s.at, options: [...s.text].map((char, id) => ({ id, label: char })) },
      { id: "text", type: "text", label: w("own"), value: Object.values(all).includes(s.text) ? "" : s.text, max: MOST },
    ];
  },
};

// The four lines of a writing book, `width` units long.
function Lines({ from, to, strong = 1 }) {
  return (
    <g strokeWidth={1.2 * strong}>
      <rect x={from} y="40" width={to - from} height="60" fill="#eff6ff" />
      <line x1={from} x2={to} y1="0" y2="0" stroke="#bfdbfe" />
      <line x1={from} x2={to} y1="40" y2="40" stroke="#93c5fd" strokeDasharray="5 4" />
      <line x1={from} x2={to} y1="100" y2="100" stroke="#f87171" strokeWidth={1.8 * strong} />
      <line x1={from} x2={to} y1="140" y2="140" stroke="#bfdbfe" />
    </g>
  );
}
// Where each line starts, its number and which way it goes.
function Guide({ strokes }) {
  // Two lines from one place: the later number steps aside.
  const places = [];
  return strokes.map((points, n) => {
    let [x, y] = points[0];
    while (places.some(([a, b]) => Math.hypot(a - x, b - y) < 15)) {
      const next = points[Math.min(points.length - 1, 6)];
      const length = Math.hypot(next[0] - points[0][0], next[1] - points[0][1]) || 1;
      x += ((next[0] - points[0][0]) / length) * 15 || 15;
      y += ((next[1] - points[0][1]) / length) * 15;
    }
    places.push([x, y]);
    // Arrows along longer lines only.
    const spots = points.length > 13 ? [0.35, ...(points.length > 45 ? [0.9] : [])].map((part) => Math.round(points.length * part)).filter((spot) => strokes.every(([[a, b]]) => Math.hypot(a - points[spot][0], b - points[spot][1]) > 14)) : [];
    return (
      <g key={n}>
        {spots.map((spot) => {
          const [a, b] = [points[spot - 1], points[Math.min(points.length - 1, spot + 1)]];
          return <path key={spot} d="M-4 -4.5L4 0L-4 4.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" transform={`translate(${points[spot][0]} ${points[spot][1]}) rotate(${(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI})`} />;
        })}
        <circle cx={x} cy={y} r="7" fill="#15803d" stroke="#fff" strokeWidth="1.5" />
        <text x={x} y={y + 3.6} textAnchor="middle" fontSize="10" style={{ fill: "#fff", fontWeight: 700 }}>{n + 1}</text>
      </g>
    );
  });
}
const pen = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
// Three points are three units of length: a steady hand.
const PACE = 34;
const PAUSE = 14;

function Model({ char, play, label }) {
  const { width, strokes } = glyphOf(char);
  const total = strokes.reduce((sum, points) => sum + points.length + PAUSE, 0);
  const done = () => (play === null || stillness() ? total : ((serverNow() - play) / 1000) * PACE);
  const [, draw] = useState(0);
  const running = play !== null && done() < total;
  useFrame(running, () => draw((n) => n + 1));
  let left = done();
  return (
    <Canvas width={230} height={190} label={label} className="ln-hand">
      <g transform={`translate(${115 - width / 2} 38)`}>
        <Lines from={width / 2 - 115} to={width / 2 + 115} />
        {strokes.map((points, n) => <path key={n} d={pathOf(points)} {...pen} stroke="#cbd5e1" strokeWidth="12" />)}
        {strokes.map((points, n) => {
          const count = Math.min(points.length, Math.floor(left));
          left -= points.length + PAUSE;
          if (count < 2) return null;
          const [x, y] = points[count - 1];
          return <g key={n}><path d={pathOf(points.slice(0, count))} {...pen} stroke="rgb(var(--brand-600))" strokeWidth="12" />{running && count < points.length && <circle cx={x} cy={y} r="8" fill="#f59e0b" stroke="#fff" strokeWidth="2" />}</g>;
        })}
        {!running && <Guide strokes={strokes} />}
      </g>
    </Canvas>
  );
}

function Writing({ char, ghost, ink, onStroke, label, done }) {
  const { width, strokes } = glyphOf(char);
  const shift = [115 - width / 2, 38];
  const [line, setLine] = useState(null);
  const held = useRef(null);
  const onPoint = (kind, { x, y }) => {
    const point = [Math.round(Math.max(-99, Math.min(249, x - shift[0]))), Math.round(Math.max(-99, Math.min(249, y - shift[1])))];
    if (kind === "down") held.current = [point];
    else if (kind === "move") {
      const last = held.current[held.current.length - 1];
      if (held.current.length < 259 && Math.hypot(point[0] - last[0], point[1] - last[1]) >= 2) held.current = [...held.current, point];
    } else {
      onStroke(held.current);
      held.current = null;
    }
    setLine(held.current);
  };
  const drawn = (points) => (points.length === 1 ? `${pathOf(points)}l.1 0` : pathOf(points));
  return (
    <Canvas width={230} height={190} label={label} className="ln-hand" data-good={done || undefined} onPoint={onStroke ? onPoint : undefined}>
      <g transform={`translate(${shift.join(" ")})`}>
        <Lines from={width / 2 - 115} to={width / 2 + 115} />
        {ghost && strokes.map((points, n) => <path key={n} d={pathOf(points)} {...pen} stroke="#cbd5e1" strokeWidth="13" />)}
        {ghost && !ink.length && !line && <circle cx={strokes[0][0][0]} cy={strokes[0][0][1]} r="6" fill="#15803d" stroke="#fff" strokeWidth="1.5" />}
        {ink.map((points, n) => <path key={n} d={drawn(points)} {...pen} stroke={done ? "#15803d" : "#1e293b"} strokeWidth="7" />)}
        {line && <path d={drawn(line)} {...pen} stroke="#1e293b" strokeWidth="7" />}
      </g>
    </Canvas>
  );
}

// A row of a practice sheet: the letter, faint ones to go over, then room to write alone.
function Row({ chars, faint }) {
  const gap = 18;
  const wide = [...chars].reduce((sum, char) => sum + glyphOf(char).width + 6, 0);
  const copies = Math.max(1, Math.min(1 + faint, Math.floor(980 / (wide + gap))));
  return (
    <svg viewBox="0 -32 990 178" width="100%" style={{ display: "block" }}>
      <Lines from={0} to={990} />
      {Array.from({ length: copies }, (_, n) => {
        let x = 10 + n * (wide + gap);
        return [...chars].map((char, c) => {
          const { width, strokes } = glyphOf(char);
          const left = x;
          x += width + 6;
          return <g key={`${n}-${c}`} transform={`translate(${left} 0)`}>{strokes.map((points, m) => <path key={m} d={pathOf(points)} {...pen} stroke={n ? "#94a3b8" : "#111827"} strokeWidth={n ? 3 : 7} strokeDasharray={n ? "1 7" : undefined} />)}</g>;
        });
      })}
    </svg>
  );
}

export default function Handwriting() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const [paper, setPaper] = useState(false);
  const [draft, setDraft] = useState(null);
  const chars = [...s.text];
  const char = chars[s.at];
  const list = useRef(null);
  useEffect(() => {
    // The chosen letter stays in sight, without moving the page.
    const box = list.current;
    const one = box?.children[s.at];
    if (one) box.scrollLeft = one.offsetLeft - box.clientWidth / 2 + one.offsetWidth / 2;
  }, [s.at, s.text]);
  const word = chars.length <= 12 && !Object.values(sets(s.lang)).includes(s.text);
  const rows = [...new Set(chars)].map((one) => ({ key: one, node: <Row chars={one} faint={4} /> }));
  if (word && chars.length > 1) rows.push({ key: `word-${s.text}`, node: <Row chars={s.text} faint={1} /> });
  rows.push({ key: "empty", node: <Row chars="" faint={0} /> });
  const own = draft ?? (word ? s.text : "");
  return (
    <Stage tool={tool} title={s.text.length <= 12 ? s.text : w("text")} sheets={paper} controls={["letter", "text"]}
      aside={<div className="kit-controls"><TextField label={w("own")} value={own} max={MOST} placeholder={s.lang === "tr" ? "Ayşe" : "Amy"} onChange={(next) => { setDraft(next); act("text", next); }} onBlur={() => setDraft(null)} /></div>}
      extra={<button type="button" className="chip" aria-pressed={paper} onClick={() => setPaper(!paper)}><PiPrinterBold aria-hidden="true" />{w("paper")}</button>}>
      {paper && !watching ? <Paper head={<NameLines />} blocks={rows} gap={10} /> : (
        <>
          <div ref={list} className="ln-strip" role="group" aria-label={w("letter")}>
            {chars.map((one, n) => <button key={n} type="button" aria-pressed={n === s.at} disabled={watching} onClick={() => act("letter", n)}>{one}</button>)}
          </div>
          <div className="ln-hands">
            <figure><figcaption>{w("how")}</figcaption><Model key={char} char={char} play={s.play} label={w("model", { c: char, n: glyphOf(char).strokes.length })} /></figure>
            <figure><figcaption>{w("you")}</figcaption><Writing key={`${s.at}${char}`} char={char} ghost={s.ghost} ink={s.ink} done={s.result === "good"} label={w("area", { c: char })} onStroke={watching ? null : (points) => act("ink", points)} /></figure>
          </div>
          <p className="ln-told" data-good={s.result === "good" || undefined} role="status">
            {s.result === "good" ? <PiCheckCircleFill aria-hidden="true" /> : s.result ? <PiStarFill aria-hidden="true" /> : <PiHandPointingDuotone aria-hidden="true" />}{w(s.result ?? "hint")}
          </p>
        </>
      )}
    </Stage>
  );
}
