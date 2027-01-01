/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./math.css";
import { useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiArrowsClockwiseBold, PiBroomBold, PiMinusBold, PiPlusBold, PiSkipForwardBold } from "react-icons/pi";
import { Canvas, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { add, groupOne, inNumber, joined, MOST, next, splitOne, toDigits } from "./basten.logic";
import { int, isInt, put, roll } from "./mathCore";
import { useBox, useDeck } from "./mathParts";

const words = {
  mode: ["Çalışma", "Activity"], free: ["Sayı Kur", "Build A Number"], add: ["Topla", "Add"], subtract: ["Çıkar", "Subtract"],
  p0: ["Birlik", "Ones"], p1: ["Onluk", "Tens"], p2: ["Yüzlük", "Hundreds"], p3: ["Binlik", "Thousands"],
  places: ["Basamak Sayısı", "Places"], showNumber: ["Sayıyı Göster", "Show Number"], next: ["Sonraki Adım", "Next Step"], new: ["Yeni Sayı", "New Number"], newTask: ["Yeni İşlem", "New Problem"], clear: ["Temizle", "Clear"],
  a: ["1. Sayı", "1st Number"], b: ["2. Sayı", "2nd Number"],
  more: ["{p} Ekle", "Add {p}"], less: ["{p} Çıkar", "Remove {p}"], group: ["Grupla", "Group"], split: ["Boz", "Break"], take: ["{n} Al", "Take {n}"],
  groupLabel: ["10 {p} → 1 {q}", "10 {p} → 1 {q}"], splitLabel: ["1 {p} → 10 {q}", "1 {p} → 10 {q}"],
  drawing: ["{a} binlik, {b} yüzlük, {c} onluk, {d} birlik", "{a} thousands, {b} hundreds, {c} tens, {d} ones"],
  hint: ["Bir bloğu sağdaki sütuna sürükleyince bozulur; 10 blok soldaki sütuna sürüklenince gruplanır. Tabloya dokunmak blok ekler.", "Drag a block to the column on its right to break it, or ten of them to the left to group them. Tap a column to add a block."],
  tenOf: ["10 tane oldu: gruplanabilir.", "There are 10: they can be grouped."],
  doJoin: ["Önce iki sayının bloklarını birleştirin.", "First put the blocks of both numbers together."],
  doGroup: ["{p} sütununda 10 ya da daha çok blok var: 10 tanesini 1 {q} yapın.", "There are ten or more in the {p} column: turn ten of them into 1 of the {q}."],
  doTake: ["{p} sütunundan {n} blok alın.", "Take {n} from the {p} column."],
  doSplit: ["{p} sütununda {n} blok almaya yetmiyor: soldaki sütundan bir blok bozun.", "There are not enough in the {p} column to take {n}: break one block from the left."],
  done: ["İşlem tamamlandı.", "All done."],
};
const MODES = ["free", "add", "subtract"];
const limit = (s) => 10 ** s.places - 1;
// add: `parts` are the blocks of the two numbers still apart · subtract: `left` is still to be taken
const begin = (s) => {
  const a = toDigits(s.a);
  if (s.mode === "add") return { ...s, counts: [0, 0, 0, 0], parts: [a, toDigits(s.b)], left: [0, 0, 0, 0] };
  if (s.mode === "subtract") return { ...s, counts: a, parts: null, left: toDigits(s.b) };
  return { ...s, counts: a, parts: null, left: [0, 0, 0, 0] };
};
const initial = () => begin({ mode: "free", places: 3, a: 236, b: 0, showNumber: true });
const fit = (s) => {
  const top = limit(s);
  const a = Math.min(s.a, s.mode === "add" ? top - 1 : top);
  return begin({ ...s, a, b: s.mode === "free" ? 0 : Math.max(1, Math.min(s.b, s.mode === "add" ? top - a : Math.max(1, a))) });
};
function fresh(s) {
  const top = limit(s);
  if (s.mode === "free") return fit({ ...s, a: roll(Math.ceil(top / 10), top) });
  for (let tries = 0; tries < 200; tries += 1) {
    const [a, b] = [roll(Math.ceil(top / 10), top), roll(Math.ceil(top / 12), Math.floor(top * 0.7))];
    const units = [a % 10, b % 10];
    if (s.mode === "add" ? a + b <= top && units[0] + units[1] > 9 : a > b && units[0] < units[1]) return fit({ ...s, a, b });
  }
  return fit({ ...s, a: s.mode === "add" ? 27 : 52, b: 15 });
}
const four = (list, max) => Array.isArray(list) && list.length === 4 && list.every((n) => isInt(n, 0, max));

export const def = {
  id: "basten",
  words,
  initial,
  check: (s) => (MODES.includes(s.mode) && isInt(s.places, 2, 4) && isInt(s.a, 0, 9999) && isInt(s.b, 0, 9999) && four(s.counts, MOST) && four(s.left, 9) && (s.parts === null || (Array.isArray(s.parts) && s.parts.length === 2 && s.parts.every((p) => four(p, 9))))
    && s.counts.every((n, p) => !n || p < s.places) ? { ...s, showNumber: Boolean(s.showNumber) } : null),
  reduce(s, action, value) {
    const into = (counts) => (counts && counts !== s.counts ? { ...s, counts } : s);
    switch (action) {
      case "mode": return MODES.includes(value) && value !== s.mode ? fresh({ ...s, mode: value }) : s;
      case "places": {
        const places = int(value, 2, 4, s.places);
        return places === s.places ? s : fresh({ ...s, places });
      }
      case "new": return fresh(s);
      case "a": case "b": {
        const n = Number(String(value).replace(/\D/g, "").slice(0, 4) || 0);
        return s[action] === n ? s : fit({ ...s, [action]: n });
      }
      case "clear": return s.mode === "free" ? (s.counts.some(Boolean) ? { ...s, counts: [0, 0, 0, 0] } : s) : begin(s);
      case "showNumber": return put(s, { showNumber: Boolean(value) });
      case "more": return s.mode === "free" && isInt(value, 0, s.places - 1) ? into(add(s.counts, value, 1)) : s;
      case "less": return s.mode === "free" && isInt(value, 0, s.places - 1) ? into(add(s.counts, value, -1)) : s;
      case "group": return !s.parts && isInt(value, 0, s.places - 2) ? into(groupOne(s.counts, value)) : s;
      case "split": return !s.parts && isInt(value, 1, s.places - 1) ? into(splitOne(s.counts, value)) : s;
      case "take": return s.mode === "subtract" && isInt(value, 0, 3) && s.left[value] && s.counts[value] >= s.left[value] ? { ...s, counts: s.counts.map((n, p) => (p === value ? n - s.left[p] : n)), left: s.left.map((n, p) => (p === value ? 0 : n)) } : s;
      case "join": return s.parts ? { ...s, counts: joined(s.parts), parts: null } : s;
      case "next": {
        const todo = next(s);
        return todo ? def.reduce(s, todo.act, todo.p) : s;
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "next", type: "button", label: w("next"), icon: PiSkipForwardBold, main: s.mode !== "free", disabled: !next(s) },
    { id: "new", type: "button", label: w(s.mode === "free" ? "new" : "newTask"), icon: PiArrowsClockwiseBold, main: s.mode === "free" },
    { id: "clear", type: "button", label: w("clear"), icon: PiBroomBold },
    { id: "showNumber", type: "toggle", label: w("showNumber"), value: s.showNumber },
    { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: MODES.map((id) => ({ id, label: w(id) })) },
    ...(s.mode === "free" ? [3, 2, 1, 0].filter((p) => p < s.places).flatMap((p) => [
      { id: `more${p}`, type: "button", label: w("more", { p: w(`p${p}`) }), disabled: s.counts[p] >= MOST }, { id: `less${p}`, type: "button", label: w("less", { p: w(`p${p}`) }), disabled: !s.counts[p] },
    ]) : []),
    { id: "places", type: "step", label: w("places"), value: s.places, min: 2, max: 4 },
    s.mode !== "free" && { id: "a", type: "text", label: w("a"), value: String(s.a), max: 4 },
    s.mode !== "free" && { id: "b", type: "text", label: w("b"), value: String(s.b), max: 4 },
  ].filter(Boolean),
};
const plain = def.reduce;
// "more2" from the phone is "more" of the hundreds.
def.reduce = (s, action, value) => (/^(more|less)[0-3]$/.test(action) ? plain(s, action.slice(0, 4), Number(action[4])) : plain(s, action, value));

const COLORS = [["#f59e0b", "#b45309"], ["#22a05a", "#14693a"], ["#3b7ddd", "#1d4f9c"], ["#c2557f", "#7f2b4d"]];

// One block with its top left corner at 0, 0; u is the side of a one.
function Block({ p, u, pale }) {
  const [fill, dark] = COLORS[p];
  const lines = (w, h) => <path d={[...Array.from({ length: w - 1 }, (_, n) => `M${(n + 1) * u},0v${h * u}`), ...Array.from({ length: h - 1 }, (_, n) => `M0,${(n + 1) * u}h${w * u}`)].join("")} stroke={dark} strokeOpacity="0.5" strokeWidth="0.8" fill="none" />;
  if (p === 0) return <rect width={u} height={u} rx="1" fill={fill} stroke={dark} strokeWidth="1.2" opacity={pale ? 0.6 : 1} />;
  if (p === 1) return <g opacity={pale ? 0.6 : 1}><rect width={u} height={10 * u} rx="1" fill={fill} stroke={dark} strokeWidth="1.3" />{lines(1, 10)}</g>;
  if (p === 2) return <g opacity={pale ? 0.6 : 1}><rect width={10 * u} height={10 * u} rx="1.5" fill={fill} stroke={dark} strokeWidth="1.5" />{lines(10, 10)}</g>;
  const d = DEEP * u;
  const s = 10 * u;
  return (
    <g opacity={pale ? 0.6 : 1}>
      <path d={`M0,${d}l${d},${-d}h${s}l${-d},${d}z`} fill={fill} stroke={dark} strokeWidth="1.3" />
      <path d={`M${s},${d}l${d},${-d}v${s}l${-d},${d}z`} fill={dark} stroke={dark} strokeWidth="1.3" />
      <g transform={`translate(0 ${d})`}><rect width={s} height={s} fill={fill} stroke={dark} strokeWidth="1.5" />{lines(10, 10)}</g>
    </g>
  );
}
const DEEP = 3.2;
const sizeOf = (p) => [[1, 1], [1, 10], [10, 10], [10 + DEEP, 10 + DEEP]][p];

// Where n blocks of a column go in a box: rows of as many as fit, lying over each other when high.
function places(p, n, u, w, h) {
  const [bw, bh] = sizeOf(p).map((side) => side * u);
  const gap = p === 0 ? Math.max(3, u * 0.7) : p === 1 ? Math.max(2.5, u * 0.5) : 6;
  const across = Math.max(1, Math.min(p === 0 ? 5 : p === 1 ? 10 : 9, Math.floor((w + gap) / (bw + gap))));
  const rows = Math.ceil(n / across);
  const down = rows > 1 ? Math.min(bh + gap, (h - bh) / (rows - 1)) : 0;
  const wide = Math.min(n, across) * (bw + gap) - gap;
  return Array.from({ length: n }, (_, i) => ({ x: (w - wide) / 2 + (i % across) * (bw + gap), y: Math.floor(i / across) * down }));
}

export default function Basten() {
  const tool = useTool(def);
  const { state: s, act, w, locale, watching } = tool;
  const [box, width] = useBox(728);
  const deck = useDeck(tool, ["next", "new", "clear", "showNumber", "mode"], [0, 1, 2, 3].flatMap((p) => [`more${p}`, `less${p}`]));
  const [held, setHeld] = useState(null);
  const format = new Intl.NumberFormat(locale);
  const columns = Array.from({ length: s.places }, (_, n) => s.places - 1 - n);
  const cw = width / s.places;
  const height = width < 500 ? 250 : 262;
  const u = Math.min(s.places === 4 ? 9 : 11, (cw - 14) / (s.places === 4 ? 10 + DEEP : 10));
  const at = (point) => columns[Math.min(s.places - 1, Math.max(0, Math.floor(point.x / cw)))];
  const left = (p) => (s.places - 1 - p) * cw;
  const total = inNumber(s.counts);
  const todo = next(s);

  const onPoint = (kind, point) => {
    if (kind === "down") { setHeld({ p: at(point), from: point, x: point.x, y: point.y, far: false }); return true; }
    if (!held) return undefined;
    const now = { ...held, x: point.x, y: point.y, far: held.far || Math.hypot(point.x - held.from.x, point.y - held.from.y) > 8 };
    if (kind === "move") { setHeld(now); return undefined; }
    setHeld(null);
    const to = at(point);
    if (!now.far) act("more", now.p);
    else if (point.y < 0 || point.y > height) act("less", now.p);
    else if (to < now.p) act("split", now.p);
    else if (to > now.p) act("group", now.p);
    return undefined;
  };
  const say = todo && s.mode !== "free" ? w({ join: "doJoin", group: "doGroup", take: "doTake", split: "doSplit" }[todo.act], { p: w(`p${todo.act === "split" ? todo.need : todo.p ?? 0}`), q: w(`p${Math.min(3, (todo.p ?? 0) + 1)}`), n: s.left[todo.act === "split" ? todo.need : todo.p ?? 0] }) : s.mode !== "free" ? w("done") : "";
  const blocks = (p, n, h, pale) => places(p, n, u, cw - 12, h).map(({ x, y }, i) => <g key={i} transform={`translate(${x} ${y})`}><Block p={p} u={u} pale={pale} /></g>);
  const moving = held?.far && s.counts[held.p] ? held : null;
  const bundle = moving && at(moving) > moving.p && s.counts[moving.p] >= 10;
  return (
    <Stage tool={tool} {...deck}>
      <div className="lab-sum" dir="ltr">
        {s.mode === "free" ? <b className="lab-number">{s.showNumber ? format.format(total) : "?"}</b> : (
          <><span>{format.format(s.a)}</span><span>{s.mode === "add" ? "+" : "−"}</span><span>{format.format(s.b)}</span><span>=</span><b className="lab-number">{!todo && s.showNumber ? format.format(total) : "?"}</b></>
        )}
      </div>
      {s.mode === "free" && s.showNumber && <p className="kit-note" dir="ltr">{columns.filter((p) => s.counts[p]).map((p) => `${s.counts[p]} × ${format.format(10 ** p)}`).join("  +  ") || "0"}</p>}
      {say && <p className="kit-note" role="status">{say}</p>}
      <div ref={box}>
        <Canvas width={width} height={height + 34} label={w("drawing", { a: s.counts[3], b: s.counts[2], c: s.counts[1], d: s.counts[0] })} onPoint={watching || s.parts ? undefined : onPoint} style={{ borderEndStartRadius: 0, borderEndEndRadius: 0 }}>
          {columns.map((p) => (
            <g key={p} transform={`translate(${left(p)} 0)`}>
              <rect width={cw} height="34" fill={COLORS[p][0]} opacity="0.16" />
              <text x={cw / 2} y="23" fontSize={cw < 90 ? 13 : 17} textAnchor="middle" style={{ fill: COLORS[p][1], fontWeight: 700 }}>{w(`p${p}`)}{s.showNumber && !s.parts ? `: ${s.counts[p]}` : ""}</text>
              {p !== s.places - 1 && <line x1="0" x2="0" y1="0" y2={height + 34} stroke="#cbd5e1" strokeWidth="1.5" />}
              {s.parts ? (
                <>
                  <g transform="translate(6 42)">{blocks(p, s.parts[0][p], height / 2 - 18)}</g>
                  <line x1="8" x2={cw - 8} y1={height / 2 + 34} y2={height / 2 + 34} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="6 5" />
                  <g transform={`translate(6 ${height / 2 + 42})`}>{blocks(p, s.parts[1][p], height / 2 - 18, true)}</g>
                </>
              ) : <g transform="translate(6 42)">{blocks(p, Math.max(0, s.counts[p] - (moving?.p === p ? (bundle ? 10 : 1) : 0)), height - 18)}</g>}
            </g>
          ))}
          {moving && <g transform={`translate(${moving.x - (sizeOf(moving.p)[0] * u) / 2} ${moving.y - (sizeOf(moving.p)[1] * u) / 2})`} opacity="0.9">{Array.from({ length: bundle ? 10 : 1 }, (_, i) => <g key={i} transform={`translate(${i * 3} ${i * 2})`}><Block p={moving.p} u={u} /></g>)}</g>}
        </Canvas>
        {!watching && !s.parts && (
          <div className="lab-columns" dir="ltr" style={{ gridTemplateColumns: `repeat(${s.places}, minmax(0, 1fr))` }}>
            {columns.map((p) => (
              <div key={p} className="tool-control">
                {s.mode === "free" && <><button type="button" aria-label={w("less", { p: w(`p${p}`) })} disabled={!s.counts[p]} onClick={() => act("less", p)}><PiMinusBold aria-hidden="true" /></button><button type="button" aria-label={w("more", { p: w(`p${p}`) })} disabled={s.counts[p] >= MOST} onClick={() => act("more", p)}><PiPlusBold aria-hidden="true" /></button></>}
                {s.mode === "subtract" && s.left[p] > 0 && <button type="button" data-wide data-hot={s.counts[p] >= s.left[p] || undefined} disabled={s.counts[p] < s.left[p]} onClick={() => act("take", p)}>{w("take", { n: s.left[p] })}</button>}
                {p < s.places - 1 && s.counts[p] >= 10 && s.counts[p + 1] < MOST && <button type="button" data-wide data-hot title={w("groupLabel", { p: w(`p${p}`), q: w(`p${p + 1}`) })} onClick={() => act("group", p)}><PiArrowLeftBold aria-hidden="true" />{w("group")}</button>}
                {p > 0 && s.counts[p] > 0 && s.counts[p - 1] + 10 <= MOST && (s.mode === "free" || s.counts[p - 1] < s.left[p - 1] || (p > 1 && !s.counts[p - 1])) && s.mode !== "add" && <button type="button" data-wide title={w("splitLabel", { p: w(`p${p}`), q: w(`p${p - 1}`) })} onClick={() => act("split", p)}>{w("split")}<PiArrowRightBold aria-hidden="true" /></button>}
              </div>
            ))}
          </div>
        )}
      </div>
      {s.mode === "free" && <p className="tool-hint">{w("hint")}</p>}
    </Stage>
  );
}
