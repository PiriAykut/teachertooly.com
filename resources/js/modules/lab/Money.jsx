/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./math.css";
import { PiArrowsClockwiseBold, PiBroomBold, PiCheckBold, PiGridFourBold } from "react-icons/pi";
import { Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { among, int, isInt, one, put, roll } from "./mathCore";
import { Table, useDeck } from "./mathParts";
import { laid, moved, soundPieces, withPiece, arranged } from "./matPieces";
import { currencyChoice, moneyFormat, signOf, userCurrency } from "../../utils/currencies";
import { countUp, CURRENCIES, fewest, grainOf, isPiece, levelsOf, limitOf, piecesOf, pieceValue, scaleOf, topOf } from "./moneyData";

const words = {
  cur: ["Para Birimi", "Currency"],
  mode: ["Çalışma", "Activity"], free: ["Serbest", "Free"], make: ["Tutar Oluştur", "Make An Amount"], sum: ["Alışveriş", "Shopping"], change: ["Para Üstü", "Change"],
  level: ["Seviye", "Level"], whole: ["Tam", "Whole"], half: ["Buçuklu", "Halves"], all: ["Küsuratlı", "With Coins"],
  new: ["Yeni Soru", "New Question"], check: ["Kontrol Et", "Check"], showTotal: ["Toplamı Göster", "Show Total"], answer: ["Çözümü Göster", "Show Solution"],
  arrange: ["Düzenle", "Tidy Up"], clear: ["Masayı Temizle", "Clear Table"], add: ["Para Ekle", "Add Money"],
  amount: ["Tutar", "Amount"], price: ["Fiyat", "Price"], paid: ["Verilen Para", "Money Given"], first: ["1. Fiyat", "1st Price"], second: ["2. Fiyat", "2nd Price"], onTable: ["Masadaki Para", "On The Table"],
  coin: ["{v} madeni para", "{v} coin"], note: ["{v} kâğıt para", "{v} note"], table: ["Üzerinde para olan masa. Toplam: {v}", "A table with money on it. Total: {v}"],
  doMake: ["Bu tutarı masada oluşturun.", "Make this amount on the table."], doSum: ["İkisini almak için gereken parayı masaya koyun.", "Put the money for both on the table."], doChange: ["Para üstünü masaya koyun.", "Put the change on the table."],
  hint: ["Alttaki paraya dokunun ya da masaya sürükleyin; kaldırmak için masadakine dokunun.", "Tap money below or drag it to the table. Tap money on the table to take it away."],
  yes: ["Doğru! Masada tam {v} var.", "Right! There is exactly {v} on the table."], less: ["Eksik: biraz daha para gerekiyor.", "Not enough: a little more is needed."], more: ["Fazla: masada gerekenden çok para var.", "Too much: there is more than needed on the table."],
  fewest: ["En az parayla ({n} adet):", "With the fewest pieces ({n}):"], upTo: ["Fiyattan verilen paraya kadar sayın:", "Count up from the price to the money given:"],
  note2: ["Paralar öğretim için sade çizilmiştir.", "The money is drawn simply for teaching."],
};
const MODES = ["free", "make", "sum", "change"];
const MOST = 60;
// The larger the value, the larger the coin.
const radiusOf = (cur, t) => { const { coins } = CURRENCIES[cur]; return 21 + (12 * coins.indexOf(pieceValue(t))) / Math.max(1, coins.length - 1); };
const sizeOf = (cur) => (t) => (t[0] === "n" ? [104, 54] : [radiusOf(cur, t) * 2, radiusOf(cur, t) * 2]);
const total = (s) => s.pieces.reduce((sum, p) => sum + pieceValue(p.t), 0);
const needed = (s) => ({ free: 0, make: s.p1, sum: s.p1 + s.p2, change: s.p2 - s.p1 })[s.mode];
const grain = (s) => grainOf(s.cur, s.level);

function ask(s) {
  const unit = grain(s);
  const scale = scaleOf(s.cur);
  const top = topOf(s.cur);
  const some = (from, to) => roll(Math.ceil(from / unit), Math.max(Math.ceil(from / unit), Math.floor(to / unit))) * unit;
  const clean = { ...s, pieces: [], checked: "", answer: false };
  if (s.mode === "make") return { ...clean, p1: some(1.5 * scale, top), p2: 0 };
  if (s.mode === "sum") return { ...clean, p1: some(Math.min(2 * scale, top / 4), top / 2), p2: some(Math.min(2 * scale, top / 4), top / 3) };
  if (s.mode === "change") {
    // Paid with one note where there is a fitting one.
    const round = [5, 10, 20, 50, 100].map((n) => n * scale);
    const notes = round.filter((v) => v >= 2 * unit && CURRENCIES[s.cur].notes.includes(v));
    const paid = one(notes.length ? notes : round.slice(0, 1));
    return { ...clean, p1: some(Math.max(scale, paid * 0.2), paid - unit), p2: paid };
  }
  return clean;
}
const order = piecesOf;
// The same start everywhere: an amount to make, and some money on the table.
function opening(cur) {
  const scale = scaleOf(cur);
  const level = levelsOf(cur).includes("half") ? "half" : "whole";
  const near = (v, unit) => Math.round((v * Math.min(1, topOf(cur) / (120 * scale)) * scale) / unit) * unit;
  const list = fewest(cur, near(88.9, grainOf(cur, levelsOf(cur).at(-1)))) ?? [];
  return { cur, mode: "make", level, p1: near(47.5, grainOf(cur, level)), p2: 0, pieces: laid(list, order(cur), sizeOf(cur)), showTotal: true, answer: false, checked: "" };
}
const initial = (lang) => opening(userCurrency(lang));
const touch = (s, pieces) => (pieces === s.pieces ? s : { ...s, pieces, checked: "" });

export const def = {
  id: "money",
  words,
  initial,
  check: (s) => (Object.hasOwn(CURRENCIES, s.cur) && MODES.includes(s.mode) && levelsOf(s.cur).includes(s.level) && isInt(s.p1, 0, limitOf(s.cur)) && isInt(s.p2, 0, limitOf(s.cur)) && (s.mode !== "change" || s.p2 > s.p1) && ["", "yes", "less", "more"].includes(s.checked)
    && soundPieces(s.pieces, (t) => isPiece(s.cur, t), MOST) ? { ...s, showTotal: Boolean(s.showTotal), answer: Boolean(s.answer) } : null),
  reduce(s, action, value) {
    switch (action) {
      case "cur": return value === s.cur || !Object.hasOwn(CURRENCIES, value) ? s : ask({ ...s, cur: value, level: levelsOf(value).includes(s.level) ? s.level : "whole" });
      case "mode": return value === s.mode || !MODES.includes(value) ? s : ask({ ...s, mode: value });
      case "level": return value === s.level || !levelsOf(s.cur).includes(value) ? s : ask({ ...s, level: value });
      case "new": return ask(s);
      case "p1": {
        const to = int(value, grain(s), s.mode === "change" ? s.p2 - grain(s) : limitOf(s.cur) / 2, s.p1);
        return to === s.p1 ? s : { ...s, p1: to, checked: "", answer: false };
      }
      case "p2": {
        const to = int(value, s.mode === "change" ? s.p1 + grain(s) : grain(s), limitOf(s.cur) / 2, s.p2);
        return to === s.p2 ? s : { ...s, p2: to, checked: "", answer: false };
      }
      case "add": case "put": {
        const t = action === "add" ? value : value?.t;
        return !isPiece(s.cur, t) || s.pieces.length >= MOST ? s : touch(s, withPiece(s.pieces, t, action === "put" ? value.place : null, sizeOf(s.cur)));
      }
      case "move": return s.pieces.some((p) => p.id === value?.id) ? { ...s, pieces: moved(s.pieces, value) } : s;
      case "take": return s.pieces.some((p) => p.id === value) ? touch(s, s.pieces.filter((p) => p.id !== value)) : s;
      case "arrange": return s.pieces.length ? { ...s, pieces: arranged(s.pieces, order(s.cur), sizeOf(s.cur)) } : s;
      case "clear": return s.pieces.length ? touch(s, []) : s;
      case "showTotal": return put(s, { showTotal: Boolean(value) });
      case "answer": return put(s, { answer: Boolean(value) });
      case "check": {
        if (s.mode === "free") return s;
        const [have, want] = [total(s), needed(s)];
        return put(s, { checked: among(have === want ? "yes" : have < want ? "less" : "more", ["yes", "less", "more"]) });
      }
      default: return s;
    }
  },
  controls(s, w) {
    const free = s.mode === "free";
    const unit = grain(s);
    const scale = scaleOf(s.cur);
    const { digits, one: major } = CURRENCIES[s.cur];
    const step = s.level === "all" ? Math.max(unit, Math.round(scale / 20 / unit) * unit) : unit;
    const plain = (v) => new Intl.NumberFormat(w.site ?? w.lang, { minimumFractionDigits: v % major ? digits : 0, maximumFractionDigits: digits }).format(v / major);
    const show = (v) => new Intl.NumberFormat(w.site ?? w.lang, { minimumFractionDigits: unit % major ? digits : 0, maximumFractionDigits: digits }).format(v / major);
    // Where the numbers are large, a level is named by its step ("1.000 ₺") rather than "Whole".
    const levels = levelsOf(s.cur);
    const levelName = (id) => (scale === major ? w(id) : moneyFormat(w.site ?? w.lang, s.cur, 0).format(grainOf(s.cur, id) / major));
    const change = s.mode === "change";
    const sound = (v, min, max) => ({ value: v, min: Math.min(v, min), max: Math.max(v, max), step, show });
    return [
      !free && { id: "check", type: "button", label: w("check"), icon: PiCheckBold, main: true },
      !free && { id: "new", type: "button", label: w("new"), icon: PiArrowsClockwiseBold },
      { id: "arrange", type: "button", label: w("arrange"), icon: PiGridFourBold, disabled: !s.pieces.length },
      { id: "clear", type: "button", label: w("clear"), icon: PiBroomBold, disabled: !s.pieces.length },
      { id: "showTotal", type: "toggle", label: w("showTotal"), value: s.showTotal },
      !free && { id: "answer", type: "toggle", label: w("answer"), value: s.answer },
      { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: MODES.map((id) => ({ id, label: w(id) })) },
      !free && levels.length > 1 && { id: "level", type: "choice", label: w("level"), value: s.level, options: levels.map((id) => ({ id, label: levelName(id) })) },
      !free && { id: "p1", type: "step", label: w({ make: "amount", sum: "first", change: "price" }[s.mode]), ...sound(s.p1, step, change ? s.p2 - unit : limitOf(s.cur) / 2) },
      s.mode === "sum" && { id: "p2", type: "step", label: w("second"), ...sound(s.p2, step, limitOf(s.cur) / 2) },
      currencyChoice("cur", w("cur"), s.cur, w.site ?? w.lang),
      { id: "add", type: "choice", label: w("add"), options: piecesOf(s.cur).map((id) => ({ id, label: w(id[0] === "c" ? "coin" : "note", { v: plain(pieceValue(id)) }) })) },
    ].filter(Boolean);
  },
};

const NOTES = ["#8b6a4f", "#c2414b", "#15803d", "#c2620c", "#1d4ed8", "#a21caf", "#0f766e", "#64748b", "#9f1239", "#4d7c0f"];
const METAL = { copper: ["#d08b5b", "#9a5a2e"], gold: ["#f0c04a", "#a87813"], silver: ["#dbe1e8", "#7b8794"] };
const metal = (part) => (part <= 0.05 ? "copper" : part >= 0.1 && part !== 0.25 ? "gold" : "silver");
const PARTS = { 0.1: "1/10", 0.25: "¼", 0.5: "½" };
// Letters as large as their place allows.
const fit = (text, size, wide) => Math.min(size, wide / (String(text).length * 0.66));

function Piece({ cur, t }) {
  const v = pieceValue(t);
  const { small, one: major, notes, coins, digits } = CURRENCIES[cur];
  const sign = signOf(cur);
  const text = PARTS[v / major] ?? v / major;
  if (t[0] === "n") {
    const color = NOTES[notes.indexOf(v) % NOTES.length];
    const [big, mark] = [fit(text, 28, 60), fit(sign, 16, 21)];
    return (
      <g>
        <rect x="-52" y="-27" width="104" height="54" rx="5" fill="#fff" stroke={color} strokeWidth="2" />
        <rect x="-48" y="-23" width="96" height="46" rx="3" fill={color} opacity="0.2" />
        <circle cx="31" cy="0" r="14" fill={color} opacity="0.85" />
        <text x="31" y={mark * 0.35} fontSize={mark} textAnchor="middle" style={{ fill: "#fff" }}>{sign}</text>
        <text x="-15" y={big * 0.36} fontSize={big} textAnchor="middle" style={{ fill: color, fontWeight: 800 }}>{text}</text>
      </g>
    );
  }
  const r = radiusOf(cur, t);
  // Coins of 1 and more have two metals; where there is nothing smaller, only the largest two.
  const big = v >= major && (digits > 0 || coins.length < 3 || coins.indexOf(v) >= coins.length - 2);
  const whole = v >= major;
  const [light, dark] = METAL[metal(digits ? v / major : (coins.indexOf(v) + 1) / 10)];
  const [number, unit] = whole ? [v / major, sign] : [v, small];
  return (
    <g>
      <circle r={r - 1} fill={big ? METAL.gold[0] : light} stroke={big ? METAL.gold[1] : dark} strokeWidth="2" />
      <circle r={r * 0.76} fill={big ? METAL.silver[0] : light} stroke={big ? METAL.silver[1] : dark} strokeWidth="1" />
      <text y={r * 0.16} fontSize={fit(number, r * 0.82, r * 1.45)} textAnchor="middle" style={{ fontWeight: 800 }}>{number}</text>
      <text y={r * 0.56} fontSize={fit(unit, r * 0.36, r * 1.05)} textAnchor="middle">{unit}</text>
    </g>
  );
}
const Row = ({ cur, list }) => (
  <span className="lab-pieces">
    {list.map((t, n) => { const [w, h] = sizeOf(cur)(t); return <svg key={n} viewBox={`${-w / 2 - 1} ${-h / 2 - 1} ${w + 2} ${h + 2}`} style={{ height: t[0] === "n" ? "2.1rem" : "2rem" }} className="lab-piece" aria-hidden="true"><Piece cur={cur} t={t} /></svg>; })}
  </span>
);

export default function Money() {
  const tool = useTool(def);
  const { state: s, act, w, locale } = tool;
  const { one: major, digits } = CURRENCIES[s.cur];
  const money = (v) => moneyFormat(locale, s.cur).format(v / major);
  const short = (v) => moneyFormat(locale, s.cur, v % major ? digits : 0).format(v / major);
  const want = needed(s);
  const deck = useDeck(tool, ["check", "new", "showTotal", "answer", "mode"], ["add"]);
  const best = s.answer && s.mode !== "free" ? fewest(s.cur, want) : null;
  const name = (t) => w(t[0] === "c" ? "coin" : "note", { v: short(pieceValue(t)) });
  return (
    <Stage tool={tool} {...deck} look={false}>
      <div className="lab-tags">
        {s.mode === "make" && <p className="lab-tag" data-main><span>{w("amount")}</span><b>{money(s.p1)}</b></p>}
        {s.mode === "sum" && <><p className="lab-tag"><span>{w("first")}</span><b>{money(s.p1)}</b></p><i>+</i><p className="lab-tag"><span>{w("second")}</span><b>{money(s.p2)}</b></p>{s.answer && <><i>=</i><p className="lab-tag" data-main><span>{w("amount")}</span><b>{money(want)}</b></p></>}</>}
        {s.mode === "change" && <><p className="lab-tag"><span>{w("paid")}</span><b>{money(s.p2)}</b></p><i>−</i><p className="lab-tag"><span>{w("price")}</span><b>{money(s.p1)}</b></p>{s.answer && <><i>=</i><p className="lab-tag" data-main><span>{w("change")}</span><b>{money(want)}</b></p></>}</>}
        {(s.showTotal || s.mode === "free") && <p className="lab-tag" data-end><span>{w("onTable")}</span><b>{s.showTotal ? money(total(s)) : "?"}</b></p>}
      </div>
      {s.mode !== "free" && <p className="kit-note">{w({ make: "doMake", sum: "doSum", change: "doChange" }[s.mode])}</p>}
      <Table pieces={s.pieces} tray={piecesOf(s.cur)} sizeOf={sizeOf(s.cur)} draw={(t) => <Piece cur={s.cur} t={t} />} nameOf={name} label={w("table", { v: s.showTotal ? money(total(s)) : "?" })} trayLabel={w("add")} watching={tool.watching} height={230}
        onAdd={(t, place) => act(place ? "put" : "add", place ? { t, place } : t)} onMove={(place) => act("move", place)} onRemove={(id) => act("take", id)} onTap={(id) => act("take", id)} />
      {s.checked && s.mode !== "free" && <p className={`kit-note ${s.checked === "yes" ? "kit-good" : "kit-bad"}`} role="status">{w(s.checked, { v: money(want) })}</p>}
      {s.mode === "change" && s.answer && (
        <div className="lab-explain"><p>{w("upTo")}</p><p className="lab-hops"><b>{money(s.p1)}</b>{countUp(s.p1, s.p2, scaleOf(s.cur)).map(([add, at]) => <span key={at}><i>+{short(add)}</i><b>{money(at)}</b></span>)}</p></div>
      )}
      {best && <div className="lab-explain"><p>{w("fewest", { n: best.length })}</p><Row cur={s.cur} list={best} /></div>}
      <p className="tool-hint">{w("hint")} {w("note2")}</p>
    </Stage>
  );
}
