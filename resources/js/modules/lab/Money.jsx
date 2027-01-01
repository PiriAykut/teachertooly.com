/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./math.css";
import { PiArrowsClockwiseBold, PiBroomBold, PiCheckBold, PiGridFourBold } from "react-icons/pi";
import { Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { among, int, isInt, one, put, roll } from "./mathCore";
import { Table, useDeck } from "./mathParts";
import { laid, moved, soundPieces, withPiece, arranged } from "./matPieces";
import { countUp, CURRENCIES, fewest, isPiece, piecesOf, pieceValue } from "./moneyData";

const words = {
  cur: ["Para Birimi", "Currency"], TRY: ["Türk Lirası", "Turkish Lira"], EUR: ["Euro", "Euro"], USD: ["ABD Doları", "US Dollar"], GBP: ["Sterlin", "Pound"],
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
  comma: [",", "."],
  note2: ["Paralar öğretim için sade çizilmiştir.", "The money is drawn simply for teaching."],
};
const MODES = ["free", "make", "sum", "change"];
const LEVELS = ["whole", "half", "all"];
const MOST = 60;
const LIMIT = 50000;
const COINS = { 1: 21, 2: 23, 5: 24, 10: 25, 20: 27, 25: 27, 50: 29, 100: 30, 200: 32, 500: 33 };
const sizeOf = (t) => (t[0] === "n" ? [104, 54] : [COINS[pieceValue(t)] * 2, COINS[pieceValue(t)] * 2]);
const total = (s) => s.pieces.reduce((sum, p) => sum + pieceValue(p.t), 0);
const needed = (s) => ({ free: 0, make: s.p1, sum: s.p1 + s.p2, change: s.p2 - s.p1 })[s.mode];
// The smallest step of an amount at a level; a lira has no single kuruş in use.
const grain = (s, level = s.level) => ({ whole: 100, half: 50, all: s.cur === "TRY" ? 5 : 1 })[level];

function ask(s) {
  const unit = grain(s);
  const some = (from, to) => roll(Math.ceil(from / unit), Math.floor(to / unit)) * unit;
  const clean = { ...s, pieces: [], checked: "", answer: false };
  if (s.mode === "make") return { ...clean, p1: some(150, 12000), p2: 0 };
  if (s.mode === "sum") return { ...clean, p1: some(200, 6000), p2: some(200, 4000) };
  if (s.mode === "change") {
    const paid = one([500, 1000, 2000, 5000, 10000]);
    return { ...clean, p1: some(Math.max(100, paid * 0.2), paid - unit), p2: paid };
  }
  return clean;
}
const order = piecesOf;
const initial = (lang) => {
  const cur = lang === "tr" ? "TRY" : "USD";
  const list = lang === "tr" ? ["n10000", "n2000", "n2000", "n500", "c100", "c100", "c50", "c25"] : ["n2000", "n1000", "n500", "n100", "n100", "c25", "c25", "c10", "c5"];
  return { cur, mode: "make", level: "half", p1: lang === "tr" ? 14750 : 3750, p2: 0, pieces: laid(list, order(cur), sizeOf), showTotal: true, answer: false, checked: "" };
};
const touch = (s, pieces) => (pieces === s.pieces ? s : { ...s, pieces, checked: "" });

export const def = {
  id: "money",
  words,
  initial,
  check: (s) => (CURRENCIES[s.cur] && MODES.includes(s.mode) && LEVELS.includes(s.level) && isInt(s.p1, 0, LIMIT) && isInt(s.p2, 0, LIMIT) && (s.mode !== "change" || s.p2 > s.p1) && ["", "yes", "less", "more"].includes(s.checked)
    && soundPieces(s.pieces, (t) => isPiece(s.cur, t), MOST) ? { ...s, showTotal: Boolean(s.showTotal), answer: Boolean(s.answer) } : null),
  reduce(s, action, value) {
    switch (action) {
      case "cur": return value === s.cur || !CURRENCIES[value] ? s : ask({ ...s, cur: value });
      case "mode": return value === s.mode || !MODES.includes(value) ? s : ask({ ...s, mode: value });
      case "level": return value === s.level || !LEVELS.includes(value) ? s : ask({ ...s, level: value });
      case "new": return ask(s);
      case "p1": {
        const to = int(value, grain(s), s.mode === "change" ? s.p2 - grain(s) : LIMIT / 2, s.p1);
        return to === s.p1 ? s : { ...s, p1: to, checked: "", answer: false };
      }
      case "p2": {
        const to = int(value, s.mode === "change" ? s.p1 + grain(s) : grain(s), LIMIT / 2, s.p2);
        return to === s.p2 ? s : { ...s, p2: to, checked: "", answer: false };
      }
      case "add": case "put": {
        const t = action === "add" ? value : value?.t;
        return !isPiece(s.cur, t) || s.pieces.length >= MOST ? s : touch(s, withPiece(s.pieces, t, action === "put" ? value.place : null, sizeOf));
      }
      case "move": return s.pieces.some((p) => p.id === value?.id) ? { ...s, pieces: moved(s.pieces, value) } : s;
      case "take": return s.pieces.some((p) => p.id === value) ? touch(s, s.pieces.filter((p) => p.id !== value)) : s;
      case "arrange": return s.pieces.length ? { ...s, pieces: arranged(s.pieces, order(s.cur), sizeOf) } : s;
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
    const step = Math.max(unit, s.level === "all" ? 5 : unit);
    const show = (v) => (v / 100).toFixed(unit === 100 ? 0 : 2).replace(".", w("comma"));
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
      !free && { id: "level", type: "choice", label: w("level"), value: s.level, options: LEVELS.map((id) => ({ id, label: w(id) })) },
      !free && { id: "p1", type: "step", label: w({ make: "amount", sum: "first", change: "price" }[s.mode]), ...sound(s.p1, step, change ? s.p2 - unit : LIMIT / 2) },
      s.mode === "sum" && { id: "p2", type: "step", label: w("second"), ...sound(s.p2, step, LIMIT / 2) },
      { id: "cur", type: "choice", label: w("cur"), value: s.cur, options: Object.keys(CURRENCIES).map((id) => ({ id, label: w(id) })) },
      { id: "add", type: "choice", label: w("add"), options: piecesOf(s.cur).map((id) => ({ id, label: w(id[0] === "c" ? "coin" : "note", { v: (pieceValue(id) / 100).toFixed(pieceValue(id) % 100 ? 2 : 0).replace(".", w("comma")) }) })) },
    ].filter(Boolean);
  },
};

const NOTES = { 100: "#64748b", 500: "#8b6a4f", 1000: "#c2414b", 2000: "#15803d", 5000: "#c2620c", 10000: "#1d4ed8", 20000: "#a21caf" };
const METAL = { copper: ["#d08b5b", "#9a5a2e"], gold: ["#f0c04a", "#a87813"], silver: ["#dbe1e8", "#7b8794"] };
const metal = (v) => (v <= 5 ? "copper" : v < 100 && v >= 10 && v !== 25 ? "gold" : "silver");

function Piece({ cur, t }) {
  const v = pieceValue(t);
  const { small, sign } = CURRENCIES[cur];
  if (t[0] === "n") {
    const color = NOTES[v];
    return (
      <g>
        <rect x="-52" y="-27" width="104" height="54" rx="5" fill="#fff" stroke={color} strokeWidth="2" />
        <rect x="-48" y="-23" width="96" height="46" rx="3" fill={color} opacity="0.2" />
        <circle cx="30" cy="0" r="14" fill={color} opacity="0.85" />
        <text x="30" y="5.5" fontSize="16" textAnchor="middle" style={{ fill: "#fff" }}>{sign}</text>
        <text x="-14" y="10" fontSize="28" textAnchor="middle" style={{ fill: color, fontWeight: 800 }}>{v / 100}</text>
      </g>
    );
  }
  const r = COINS[v];
  const big = v >= 100;
  const [light, dark] = METAL[metal(v)];
  return (
    <g>
      <circle r={r - 1} fill={big ? METAL.gold[0] : light} stroke={big ? METAL.gold[1] : dark} strokeWidth="2" />
      <circle r={r * 0.76} fill={big ? METAL.silver[0] : light} stroke={big ? METAL.silver[1] : dark} strokeWidth="1" />
      <text y={r * 0.16} fontSize={r * 0.82} textAnchor="middle" style={{ fontWeight: 800 }}>{big ? v / 100 : v}</text>
      <text y={r * 0.56} fontSize={r * 0.36} textAnchor="middle">{big ? sign : small}</text>
    </g>
  );
}
const Row = ({ cur, list }) => (
  <span className="lab-pieces">
    {list.map((t, n) => { const [w, h] = sizeOf(t); return <svg key={n} viewBox={`${-w / 2 - 1} ${-h / 2 - 1} ${w + 2} ${h + 2}`} style={{ height: t[0] === "n" ? "2.1rem" : "2rem" }} className="lab-piece" aria-hidden="true"><Piece cur={cur} t={t} /></svg>; })}
  </span>
);

export default function Money() {
  const tool = useTool(def);
  const { state: s, act, w, locale } = tool;
  const format = new Intl.NumberFormat(locale, { style: "currency", currency: s.cur, minimumFractionDigits: 2 });
  const money = (v) => format.format(v / 100);
  const short = (v) => new Intl.NumberFormat(locale, { style: "currency", currency: s.cur, minimumFractionDigits: v % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(v / 100);
  const want = needed(s);
  const deck = useDeck(tool, ["check", "new", "showTotal", "answer", "mode"], ["add"]);
  const best = s.answer && s.mode !== "free" ? fewest(s.cur, want) : null;
  const name = (t) => w(t[0] === "c" ? "coin" : "note", { v: short(pieceValue(t)) });
  return (
    <Stage tool={tool} {...deck}>
      <div className="lab-tags">
        {s.mode === "make" && <p className="lab-tag" data-main><span>{w("amount")}</span><b>{money(s.p1)}</b></p>}
        {s.mode === "sum" && <><p className="lab-tag"><span>{w("first")}</span><b>{money(s.p1)}</b></p><i>+</i><p className="lab-tag"><span>{w("second")}</span><b>{money(s.p2)}</b></p>{s.answer && <><i>=</i><p className="lab-tag" data-main><span>{w("amount")}</span><b>{money(want)}</b></p></>}</>}
        {s.mode === "change" && <><p className="lab-tag"><span>{w("paid")}</span><b>{money(s.p2)}</b></p><i>−</i><p className="lab-tag"><span>{w("price")}</span><b>{money(s.p1)}</b></p>{s.answer && <><i>=</i><p className="lab-tag" data-main><span>{w("change")}</span><b>{money(want)}</b></p></>}</>}
        {(s.showTotal || s.mode === "free") && <p className="lab-tag" data-end><span>{w("onTable")}</span><b>{s.showTotal ? money(total(s)) : "?"}</b></p>}
      </div>
      {s.mode !== "free" && <p className="kit-note">{w({ make: "doMake", sum: "doSum", change: "doChange" }[s.mode])}</p>}
      <Table pieces={s.pieces} tray={piecesOf(s.cur)} sizeOf={sizeOf} draw={(t) => <Piece cur={s.cur} t={t} />} nameOf={name} label={w("table", { v: s.showTotal ? money(total(s)) : "?" })} trayLabel={w("add")} watching={tool.watching} height={230}
        onAdd={(t, place) => act(place ? "put" : "add", place ? { t, place } : t)} onMove={(place) => act("move", place)} onRemove={(id) => act("take", id)} onTap={(id) => act("take", id)} />
      {s.checked && s.mode !== "free" && <p className={`kit-note ${s.checked === "yes" ? "kit-good" : "kit-bad"}`} role="status">{w(s.checked, { v: money(want) })}</p>}
      {s.mode === "change" && s.answer && (
        <div className="lab-explain"><p>{w("upTo")}</p><p className="lab-hops"><b>{money(s.p1)}</b>{countUp(s.p1, s.p2).map(([add, at]) => <span key={at}><i>+{short(add)}</i><b>{money(at)}</b></span>)}</p></div>
      )}
      {best && <div className="lab-explain"><p>{w("fewest", { n: best.length })}</p><Row cur={s.cur} list={best} /></div>}
      <p className="tool-hint">{w("hint")} {w("note2")}</p>
    </Stage>
  );
}
