/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./math.css";
import { PiArrowsClockwiseBold, PiBroomBold, PiGridFourBold, PiLinkBreakBold, PiRectangleBold } from "react-icons/pi";
import { Canvas, Stage, Step } from "../kit/ui";
import useTool from "../kit/useTool";
import { int, isInt, put, roll } from "./mathCore";
import { Table, useBox, useDeck } from "./mathParts";
import { arranged, laid, moved, soundPieces, withPiece } from "./matPieces";
import { collect, factor, multiply, readTerms, write } from "./polynomial";

const words = {
  mode: ["Çalışma", "Activity"], mat: ["Modelle", "Model"], rect: ["Çarpanlara Ayır", "Factor"],
  text: ["İfade", "Expression"], zero: ["Sıfır Çiftlerini Kaldır", "Remove Zero Pairs"], arrange: ["Düzenle", "Tidy Up"], clear: ["Masayı Temizle", "Clear Table"], new: ["Yeni Soru", "New Question"], answer: ["Sonucu Göster", "Show Result"], toRect: ["Dikdörtgen Yap", "Make A Rectangle"],
  add: ["Karo Ekle", "Add Tile"], P: ["x² karosu", "x² tile"], p: ["x karosu", "x tile"], u: ["1 karosu", "1 tile"], N: ["−x² karosu", "−x² tile"], n: ["−x karosu", "−x tile"], m: ["−1 karosu", "−1 tile"],
  f0: ["Üstte x", "x's On Top"], f1: ["Üstte Sayı", "Number On Top"], f2: ["Solda x", "x's On The Left"], f3: ["Solda Sayı", "Number On The Left"],
  table: ["Üzerinde cebir karoları olan masa: {t}", "A table with algebra tiles: {t}"], area: ["{a} ifadesinin dikdörtgen modeli", "Rectangle model of {a}"],
  hint: ["Karoya dokununca işareti değişir. Eklemek için alttan sürükleyin ya da dokunun; kaldırmak için aşağı sürükleyin.", "Tap a tile to change its sign. Drag or tap below to add one; drag down to take it away."],
  hintRect: ["Kenarlar çarpanları, içerideki karolar çarpımı gösterir. Kırmızı karolar negatiftir.", "The sides are the factors and the tiles inside are the product. Red tiles are negative."],
  bad: ["x² ile sınırlı bir ifade yazın, örneğin 2x^2 - 3x + 1.", "Type an expression up to x², such as 2x^2 - 3x + 1."], many: ["Bu ifade için çok fazla karo gerekiyor.", "This needs too many tiles."],
  noFactor: ["{t} tam sayılarla iki çarpana ayrılamaz, bu yüzden dikdörtgen kurulamaz.", "{t} has no factors with whole numbers, so no rectangle can be made."], noSquare: ["Dikdörtgen kurmak için ifadede x² bulunmalı.", "The expression needs an x² to make a rectangle."], large: ["Bu çarpanlar karolarla göstermek için çok büyük.", "These factors are too large to show with tiles."],
  pairs: ["{n} sıfır çifti var: bir karo ile aynı büyüklükteki kırmızı karo birbirini yok eder.", "{n} zero pair(s): a tile and the red tile of the same size cancel out."], simple: ["Sadeleşmiş hali", "Simplified"],
  askFactor: ["Bu ifade hangi iki çarpanın çarpımıdır?", "Which two factors make this expression?"],
};
const TILES = { P: { p: 2, s: 1 }, p: { p: 1, s: 1 }, u: { p: 0, s: 1 }, N: { p: 2, s: -1 }, n: { p: 1, s: -1 }, m: { p: 0, s: -1 } };
const ORDER = ["P", "N", "p", "n", "u", "m"];
const other = { P: "N", N: "P", p: "n", n: "p", u: "m", m: "u" };
const SIZES = [[30, 30], [84, 30], [84, 84]];
const sizeOf = (t) => SIZES[TILES[t].p];
const MOST = 60;
const sums = (pieces) => pieces.reduce((c, { t }) => c.map((v, p) => (p === TILES[t].p ? v + TILES[t].s : v)), [0, 0, 0]);
const counts = (pieces) => Object.fromEntries(ORDER.map((t) => [t, pieces.filter((p) => p.t === t).length]));
const pairsIn = (pieces) => { const c = counts(pieces); return Math.min(c.P, c.N) + Math.min(c.p, c.n) + Math.min(c.u, c.m); };
const tilesOf = (terms) => terms.flatMap(({ n, p }) => Array.from({ length: Math.abs(n) }, () => ORDER.find((t) => TILES[t].p === p && TILES[t].s === Math.sign(n))));
// "2x² + x − 3x + 1": equal tiles together, nothing worked out yet.
const spelled = (pieces) => { const c = counts(pieces); return ORDER.filter((t) => c[t]).map((t, n) => { const one = write([0, 0, 0].map((_, p) => (p === TILES[t].p ? c[t] * TILES[t].s : 0))); return n ? (one[0] === "−" ? `− ${one.slice(1)}` : `+ ${one}`) : one; }).join(" ") || "0"; };
const fits = ([[p, q], [r, s]]) => [p, r].every((v) => Math.abs(v) <= 4) && [q, s].every((v) => Math.abs(v) <= 10) && (p || q) && (r || s);

const initial = () => ({ mode: "mat", text: "x² + 5x − x + 5 − 2", pieces: laid(tilesOf(readTerms("x² + 5x − x + 5 − 2")), ORDER, sizeOf), f: [[1, 2], [1, 3]], answer: false });
export const def = {
  id: "algebratiles",
  words,
  initial,
  check: (s) => (["mat", "rect"].includes(s.mode) && typeof s.text === "string" && s.text.length <= 60 && soundPieces(s.pieces, (t) => Object.hasOwn(TILES, t), MOST) && Array.isArray(s.f) && s.f.length === 2 && s.f.every((v) => v.length === 2 && v.every((n) => isInt(n, -10, 10))) && fits(s.f) ? { ...s, answer: Boolean(s.answer) } : null),
  reduce(s, action, value) {
    const on = (pieces) => (pieces === s.pieces ? s : { ...s, pieces, text: pieces.length ? spelled(pieces) : "" });
    const side = /^f([0-3])$/.exec(action);
    if (side) {
      const n = Number(side[1]);
      const most = n % 2 ? 10 : 4;
      const to = int(value, -most, most, s.f[n >> 1][n % 2]);
      const f = s.f.map((pair, a) => pair.map((v, b) => (a * 2 + b === n ? to : v)));
      return to === s.f[n >> 1][n % 2] || !fits(f) ? s : { ...s, f, text: write(multiply(...f)) };
    }
    switch (action) {
      case "mode": return ["mat", "rect"].includes(value) && value !== s.mode ? { ...s, mode: value, answer: value === "rect", text: value === "rect" ? write(multiply(...s.f)) : spelled(s.pieces) } : s;
      case "text": {
        if (typeof value !== "string" || value === s.text) return s;
        const text = value.slice(0, 60);
        const terms = readTerms(text);
        if (!terms) return { ...s, text };
        if (s.mode === "rect") { const found = factor(collect(terms)); return found && fits(found) ? { ...s, text, f: found } : { ...s, text }; }
        const tiles = tilesOf(terms);
        return tiles.length > MOST ? { ...s, text } : { ...s, text, pieces: laid(tiles, ORDER, sizeOf) };
      }
      case "add": case "put": {
        const t = action === "add" ? value : value?.t;
        return !Object.hasOwn(TILES, String(t)) || s.pieces.length >= MOST ? s : on(withPiece(s.pieces, t, action === "put" ? value.place : null, sizeOf));
      }
      case "move": return s.pieces.some((p) => p.id === value?.id) ? { ...s, pieces: moved(s.pieces, value) } : s;
      case "flip": return s.pieces.some((p) => p.id === value) ? on(s.pieces.map((p) => (p.id === value ? { ...p, t: other[p.t] } : p))) : s;
      case "take": return s.pieces.some((p) => p.id === value) ? on(s.pieces.filter((p) => p.id !== value)) : s;
      case "clear": return s.pieces.length ? on([]) : s;
      case "arrange": return s.pieces.length ? { ...s, pieces: arranged(s.pieces, ORDER, sizeOf) } : s;
      case "zero": {
        if (!pairsIn(s.pieces)) return s;
        const c = counts(s.pieces);
        const gone = Object.fromEntries(ORDER.map((t) => [t, Math.min(c[t], c[other[t]])]));
        return on(arranged(s.pieces.filter((p) => { if (!gone[p.t]) return true; gone[p.t] -= 1; return false; }), ORDER, sizeOf));
      }
      case "answer": return put(s, { answer: Boolean(value) });
      case "toRect": { const found = factor(sums(s.pieces)); return found && fits(found) ? { ...s, mode: "rect", f: found, text: write(sums(s.pieces)), answer: true } : s; }
      case "new": {
        if (s.mode === "rect") {
          const some = () => (roll(1, 6) * (roll(0, 2) ? 1 : -1));
          let f = s.f;
          while (String(f) === String(s.f)) f = [[roll(0, 3) ? 1 : 2, some()], [1, some()]];
          return { ...s, f, text: write(multiply(...f)), answer: false };
        }
        const terms = [{ n: roll(1, 2), p: 2 }, { n: roll(2, 5), p: 1 }, { n: roll(1, 6), p: 0 }, { n: -roll(1, 4), p: 1 }, { n: -roll(1, 4), p: 0 }];
        return { ...on(laid(tilesOf(terms), ORDER, sizeOf)), answer: false };
      }
      default: return s;
    }
  },
  controls(s, w) {
    const rect = s.mode === "rect";
    const found = rect ? null : factor(sums(s.pieces));
    return [
      !rect && { id: "zero", type: "button", label: w("zero"), icon: PiLinkBreakBold, main: true, disabled: !pairsIn(s.pieces) },
      { id: "new", type: "button", label: w("new"), icon: PiArrowsClockwiseBold, main: rect },
      { id: "answer", type: "toggle", label: w("answer"), value: s.answer },
      !rect && { id: "arrange", type: "button", label: w("arrange"), icon: PiGridFourBold, disabled: !s.pieces.length },
      !rect && { id: "clear", type: "button", label: w("clear"), icon: PiBroomBold, disabled: !s.pieces.length },
      !rect && { id: "toRect", type: "button", label: w("toRect"), icon: PiRectangleBold, disabled: !found || !fits(found) },
      { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["mat", "rect"].map((id) => ({ id, label: w(id) })) },
      { id: "text", type: "text", label: w("text"), value: s.text, max: 60 },
      ...(rect && s.answer ? [0, 1, 2, 3].map((n) => ({ id: `f${n}`, type: "step", label: w(`f${n}`), value: s.f[n >> 1][n % 2], min: n % 2 ? -10 : -4, max: n % 2 ? 10 : 4 })) : []),
      !rect && { id: "add", type: "choice", label: w("add"), options: ORDER.map((id) => ({ id, label: w(id) })) },
    ].filter(Boolean);
  },
};

const FILL = ["#eab308", "#1f9254", "#2563c9"];
function Tile({ power, sign, w: wide, h }) {
  const text = `${sign < 0 ? "−" : ""}${["1", "x", "x²"][power]}`;
  return (
    <g>
      <rect x={-wide / 2} y={-h / 2} width={wide} height={h} rx="4" fill={sign < 0 ? "#dc2626" : FILL[power]} stroke="#fff" strokeWidth="1.5" />
      <text y={power === 2 ? 9 : 6} fontSize={power === 2 ? 28 : 18} textAnchor="middle" style={{ fill: power || sign < 0 ? "#fff" : "#422006", fontWeight: 700 }}>{text}</text>
    </g>
  );
}

// Factors along the top and the left side, their product as tiles in between.
function Rectangle({ f, hide, label }) {
  const [box, width] = useBox(728);
  const X = 74;
  const sides = f.map(([much, more]) => {
    let at = 0;
    return [...Array.from({ length: Math.abs(much) }, () => [1, Math.sign(much), X]), ...Array.from({ length: Math.abs(more) }, () => [0, Math.sign(more), 26])].map(([power, sign, size]) => { at += size; return { power, sign, size, at: at - size / 2 }; });
  });
  const [wide, high] = sides.map((side) => side.reduce((sum, t) => sum + t.size, 0));
  const edge = 38;
  const scale = Math.min(1.25, (width - 24) / (wide + edge), 290 / (high + edge));
  return (
    <div ref={box}>
      <Canvas width={width} height={Math.max(150, (high + edge) * scale + 20)} label={label}>
        <g transform={`translate(${(width - (wide + edge) * scale) / 2} 10) scale(${scale})`}>
          <path d={`M${edge - 5},0V${high + edge}M0,${edge - 5}H${wide + edge}`} stroke="#334155" strokeWidth="3" strokeLinecap="round" />
          {hide ? <><text x={edge + wide / 2} y="24" fontSize="28" textAnchor="middle" style={{ fontWeight: 800 }}>?</text><text x="15" y={edge + high / 2 + 9} fontSize="28" textAnchor="middle" style={{ fontWeight: 800 }}>?</text></> : (
            <>
              {sides[0].map((t, n) => <g key={n} transform={`translate(${edge + t.at} 15)`}><Tile {...t} w={t.size - 2} h={24} /></g>)}
              {sides[1].map((t, n) => <g key={n} transform={`translate(15 ${edge + t.at})`}><Tile {...t} w={24} h={t.size - 2} /></g>)}
            </>
          )}
          {sides[1].map((row, r) => sides[0].map((col, c) => <g key={`${r}:${c}`} transform={`translate(${edge + col.at} ${edge + row.at})`}><Tile power={row.power + col.power} sign={row.sign * col.sign} w={col.size - 1} h={row.size - 1} /></g>))}
        </g>
      </Canvas>
    </div>
  );
}
const bracket = ([p, q]) => { const text = write([q, p, 0]); return /\s/.test(text) || text.startsWith("−") ? `(${text})` : text; };

export default function Algebratiles() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const rect = s.mode === "rect";
  const deck = useDeck(tool, ["zero", "new", "answer", "arrange", "clear", "toRect", "mode"], ["text", "add", "f0", "f1", "f2", "f3"]);
  const terms = readTerms(s.text);
  const c = rect ? multiply(...s.f) : sums(s.pieces);
  const pairs = rect ? 0 : pairsIn(s.pieces);
  const wanted = terms && collect(terms);
  const found = rect && wanted ? factor(wanted) : null;
  const trouble = !terms ? (s.text || rect ? w("bad") : "") : !rect ? (tilesOf(terms).length > MOST ? w("many") : "") : !wanted[2] ? w("noSquare") : !found ? w("noFactor", { t: write(wanted) }) : !fits(found) ? w("large") : "";
  const control = (id) => tool.controls.find((item) => item.id === id);
  return (
    <Stage tool={tool} {...deck}>
      <label className="lab-expression" dir="ltr">
        <span>{w("text")}</span>
        <input className="tool-input" value={s.text} maxLength={60} readOnly={watching} spellCheck={false} autoCapitalize="off" aria-invalid={Boolean(trouble)} onChange={(event) => act("text", event.target.value)} />
      </label>
      {trouble ? <p className="tool-error" role="alert">{trouble}</p> : (
        <p className="lab-line-say" dir="ltr">
          {rect ? <>{write(c)} <i>=</i> {s.answer ? <b>{bracket(s.f[0])}{/^\(/.test(bracket(s.f[1])) || /^\(/.test(bracket(s.f[0])) ? "" : " · "}{bracket(s.f[1])}</b> : <b>( ? )( ? )</b>}</>
            : <><small>{w("simple")}</small> {s.answer || !pairs ? <b data-answer>{write(c)}</b> : <b>?</b>}</>}
        </p>
      )}
      {rect ? <Rectangle f={s.f} hide={!s.answer} label={w("area", { a: write(c) })} /> : (
        <Table pieces={s.pieces} tray={ORDER} sizeOf={sizeOf} height={216} watching={watching} label={w("table", { t: spelled(s.pieces) })} trayLabel={w("add")} nameOf={(t) => w(t)}
          draw={(t) => <Tile power={TILES[t].p} sign={TILES[t].s} w={sizeOf(t)[0]} h={sizeOf(t)[1]} />}
          onAdd={(t, place) => act(place ? "put" : "add", place ? { t, place } : t)} onMove={(to) => act("move", to)} onRemove={(id) => act("take", id)} onTap={(id) => act("flip", id)} />
      )}
      {rect && !s.answer && <p className="kit-note">{w("askFactor")}</p>}
      {pairs > 0 && <p className="kit-note" role="status">{w("pairs", { n: pairs })}</p>}
      {rect && s.answer && !watching && <div className="kit-controls">{["f0", "f1", "f2", "f3"].map(control).filter(Boolean).map((item) => <Step key={item.id} label={item.label} value={item.value} min={item.min} max={item.max} show={(n) => String(n).replace("-", "−")} onChange={(n) => act(item.id, n)} />)}</div>}
      <p className="tool-hint">{w(rect ? "hintRect" : "hint")}</p>
    </Stage>
  );
}
