/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useReducer } from "react";
import { PiTextAaBold } from "react-icons/pi";
import { NameLines, Paper, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { ClassButton, common, Pages, Side } from "./parts";
import { pick } from "../../words";

const words = {
  ...common,
  text: ["Yazılacaklar (Her Satıra Bir Tane)", "What To Write (One On Each Line)"], ready: ["Hazır Metinler", "Ready Texts"], smallAbc: ["Küçük Harfler", "Small Letters"], bigAbc: ["Büyük Harfler", "Capital Letters"], pairs: ["Büyük Ve Küçük", "Capital And Small"], numbers: ["Rakamlar", "Numbers"],
  font: ["Yazı Tipi", "Font"], Andika: ["Okul Yazısı", "School"], Caveat: ["El Yazısı", "Handwritten"], Lexend: ["Düz Yazı", "Plain"], Fredoka: ["Yuvarlak", "Rounded"],
  guide: ["Kılavuz Çizgi", "Guide Lines"], four: ["Dört Çizgi", "Four Lines"], three: ["Üç Çizgi", "Three Lines"], one: ["Tek Çizgi", "One Line"], squares: ["Kareli", "Squares"],
  trace: ["Üstünden Gidilecek Yazı", "Letters To Trace"], dots: ["Noktalı", "Dotted"], grey: ["Silik", "Faint"], outline: ["İçi Boş", "Outlined"], size: ["Satır Yüksekliği", "Line Height"],
  repeat: ["Satırdaki Tekrar", "Times In A Row"], full: ["Dolu", "Full"], rows: ["Satır Sayısı", "Rows For Each"], empty: ["Boş Satır", "Empty Rows"], model: ["İlki Koyu Örnek", "First One Solid"],
  sheetTitle: ["Yazı Çalışması", "Handwriting Practice"],
};
const ABC = { tr: "abcçdefgğhıijklmnoöprsştuüvyz", en: "abcdefghijklmnopqrstuvwxyz" };
const upper = (text, lang) => text.toLocaleUpperCase(lang);
const ready = {
  smallAbc: (abc) => [...abc].join("\n"),
  bigAbc: (abc, lang) => [...abc].map((one) => upper(one, lang)).join("\n"),
  pairs: (abc, lang) => [...abc].map((one) => `${upper(one, lang)}${one}`).join("\n"),
  numbers: () => [..."1234567890"].join("\n"),
};
// Of each font, in parts of its size: small letters, tall ones, and what hangs below the line.
export const FONTS = { Andika: [0.5, 0.78, 0.235], Caveat: [0.36, 0.7, 0.25], Lexend: [0.53, 0.75, 0.235], Fredoka: [0.485, 0.705, 0.22] };
const HEIGHTS = { small: 30, medium: 42, large: 62 };

export const def = {
  id: "writingsheet",
  words,
  initial: (lang) => ({ title: pick(words.sheetTitle, lang), lang: lang === "tr" ? "tr" : "en", text: lang === "tr" ? "Aa\nEe\nLl\nAli ata bak.\nElma" : "Aa\nEe\nLl\nThe cat sat.\nApple", font: "Andika", guide: "four", trace: "dots", size: "medium", repeat: 0, rows: 1, empty: 1, model: true, landscape: false }),
  check(s) {
    const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
    if (typeof s.text !== "string" || typeof s.title !== "string" || !FONTS[s.font] || !["four", "three", "one", "squares"].includes(s.guide) || !["dots", "grey", "outline"].includes(s.trace) || !HEIGHTS[s.size] || !whole(s.repeat, 0, 12) || !whole(s.rows, 1, 6) || !whole(s.empty, 0, 6)) return null;
    const { font, guide, trace, size, repeat, rows, empty } = s;
    return { title: s.title.slice(0, 120), lang: s.lang === "tr" ? "tr" : "en", text: s.text.slice(0, 3000), font, guide, trace, size, repeat, rows, empty, model: s.model === true, landscape: s.landscape === true };
  },
  reduce(s, action, value) {
    const put = (good) => (good && value !== s[action] ? { ...s, [action]: value } : s);
    const whole = (low, high) => Number.isInteger(value) && value >= low && value <= high;
    switch (action) {
      case "title": return put(typeof value === "string" && value.length <= 120);
      case "text": return put(typeof value === "string" && value.length <= 3000);
      case "smallAbc": case "bigAbc": case "pairs": case "numbers": return { ...s, text: ready[action](ABC[s.lang], s.lang) };
      case "font": return put(Boolean(FONTS[value]));
      case "guide": return put(["four", "three", "one", "squares"].includes(value));
      case "trace": return put(["dots", "grey", "outline"].includes(value));
      case "size": return put(Boolean(HEIGHTS[value]));
      case "repeat": return put(whole(0, 12));
      case "rows": return put(whole(1, 6));
      case "empty": return put(whole(0, 6));
      case "model": case "landscape": return put(typeof value === "boolean");
      default: return s;
    }
  },
  controls: (s, w) => {
    const pick = (id, list) => ({ id, type: "choice", label: w(id), value: s[id], options: list.map((one) => ({ id: one, label: w(one) })) });
    return [
      ...Object.keys(ready).map((id) => ({ id, type: "button", label: w(id), icon: PiTextAaBold })),
      pick("font", Object.keys(FONTS)), pick("trace", ["dots", "grey", "outline"]), pick("guide", ["four", "three", "one", "squares"]), pick("size", ["small", "medium", "large"]),
      { id: "repeat", type: "step", label: w("repeat"), value: s.repeat, min: 0, max: 12, show: (n) => n || w("full") }, { id: "rows", type: "step", label: w("rows"), value: s.rows, min: 1, max: 6 }, { id: "empty", type: "step", label: w("empty"), value: s.empty, min: 0, max: 6 },
      { id: "model", type: "toggle", label: w("model"), value: s.model }, { id: "landscape", type: "toggle", label: w("landscape"), value: s.landscape },
    ];
  },
};

// How wide a text is, in parts of the font's size. Without a canvas: about right.
let ruler = null;
function widthOf(text, font) {
  ruler ??= document.createElement("canvas").getContext?.("2d") ?? { measureText: null };
  if (!ruler.measureText) return [...text].length * 0.56;
  ruler.font = `100px ${font}`;
  return ruler.measureText(text).width / 100;
}
// A text too long for one line goes on in the next, between words.
export function wrapped(text, room, measure) {
  const out = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const longer = line ? `${line} ${word}` : word;
    if (line && measure(longer) > room) { out.push(line); line = word; } else line = longer;
  }
  return line ? [...out, line] : out;
}

function Row({ s, text, width, unit, first }) {
  const [low, tall, below] = FONTS[s.font];
  const size = unit / low;
  const top = Math.max(tall * size, unit * 1.5) + 5;
  const height = top + below * size + 9;
  const wide = text ? widthOf(text, s.font) * size : 0;
  const gap = size * 0.34;
  const fits = Math.max(1, Math.floor((width - 8 + gap) / (wide + gap)));
  const many = text ? (s.repeat ? Math.min(s.repeat, fits) : fits) : 0;
  const slot = s.repeat && many ? (width - 8) / Math.max(many, 1) : wide + gap;
  const line = (y, more) => <path d={`M0 ${y}H${width}`} stroke="#60a5fa" strokeWidth="1" {...more} />;
  const shade = { dots: { fill: "url(#su-dots)" }, grey: { fill: "#c6ccd5" }, outline: { fill: "none", stroke: "#8b95a5", strokeWidth: Math.max(0.8, size / 70) } }[s.trace];
  const cell = unit / 2;
  // The font is named on the frame as well: a PDF takes along only the fonts of plain elements.
  return (
    <div style={{ fontFamily: `${s.font}, sans-serif` }}><svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="su-writing">
      <defs><pattern id="su-dots" width={size / 19} height={size / 19} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx={size / 38} cy={size / 38} r={size / 62} fill="#64748b" /></pattern></defs>
      {s.guide === "squares" ? <path d={`${Array.from({ length: Math.floor(width / cell) + 1 }, (_, n) => `M${n * cell} ${top - unit * 2}V${top + unit}`).join("")}${Array.from({ length: 7 }, (_, n) => `M0 ${top + unit - n * cell}H${Math.floor(width / cell) * cell}`).join("")}`} stroke="#bfdbfe" strokeWidth=".8" /> : (
        <>
          {s.guide !== "one" && line(top - tall * size)}
          {s.guide !== "one" && line(top - unit, { strokeDasharray: s.guide === "three" ? "7 6" : undefined })}
          {line(top, { stroke: "#ef4444", strokeWidth: 1.3 })}
          {s.guide === "four" && line(top + below * size)}
        </>
      )}
      {Array.from({ length: many }, (_, n) => <text key={n} x={4 + n * slot} y={top} fontSize={size} fontFamily={`${s.font}, sans-serif`} {...(n === 0 && first && s.model ? { fill: "#111827" } : shade)}>{text}</text>)}
    </svg></div>
  );
}

export default function Writingsheet() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  // The widths are right once the font is there.
  const [, again] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    let gone = false;
    document.fonts?.load(`40px ${s.font}`).then(() => { if (!gone) again(); }).catch(() => {});
    return () => { gone = true; };
  }, [s.font]);
  const width = (s.landscape ? 1123 : 794) - 112;
  const unit = HEIGHTS[s.size] * (s.font === "Caveat" ? 0.8 : 1);
  const size = unit / FONTS[s.font][0];
  const texts = s.text.split("\n").map((text) => text.trim()).filter(Boolean).slice(0, 120);
  const blocks = (texts.length ? texts : [""]).flatMap((text, n) => {
    const lines = text ? wrapped(text, width - 8, (one) => widthOf(one, s.font) * size) : [""];
    // A long line has no room for a copy beside its model: it goes under it.
    const alone = text && s.model && widthOf(text, s.font) * size * 2.2 > width;
    return [
      ...Array.from({ length: text ? s.rows + (alone ? 1 : 0) : 1 }, (_, r) => lines.map((line, at) => [line, r, at])).flat().map(([line, r, at]) => ({ key: `${n}-${r}-${at}-${s.size}${s.font}`, node: <Row s={s} text={line} width={width} unit={unit} first={r === 0} /> })),
      ...Array.from({ length: s.empty }, (_, e) => ({ key: `${n}-e${e}-${s.size}${s.font}`, node: <Row s={s} text="" width={width} unit={unit} /> })),
    ];
  });
  return (
    <Stage tool={tool} keep sheets landscape={s.landscape} className="su-split" controls={false} title={s.title} aside={(
      <Side tool={tool} without={Object.keys(ready)} after={<TextField label={w("title")} max={120} value={s.title} onChange={(value) => act("title", value)} />}>
        <TextField label={w("text")} area rows={5} max={3000} value={s.text} onChange={(value) => act("text", value)} />
        <div className="su-chips">{Object.keys(ready).map((id) => <button key={id} type="button" className="chip" onClick={() => act(id)}>{w(id)}</button>)}<ClassButton onNames={(names) => act("text", names.join("\n").slice(0, 3000))} /></div>
      </Side>
    )}>
      <Pages><Paper landscape={s.landscape} gap={10} blocks={blocks} head={<><NameLines />{s.title && <h1>{s.title}</h1>}</>} /></Pages>
    </Stage>
  );
}
