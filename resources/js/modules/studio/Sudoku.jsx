/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useRef, useState } from "react";
import { PiArrowsClockwiseBold, PiBroomBold, PiEraserBold, PiEyeBold, PiLightbulbBold } from "react-icons/pi";
import { Paper, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { common, Pages, Tabs } from "./parts";
import { goodSeed, MAX_SEED, newSeed, pick } from "./seeded";
import { clashes, LEVELS, makeSudoku, SIZES } from "./sudokuMaker";

const words = {
  ...common,
  play: ["Tahtada Çöz", "Solve On Board"], size: ["Boyut", "Size"], symbols: ["Semboller", "Symbols"], digits: ["Rakam", "Digits"], shapes: ["Şekil", "Shapes"], mistakes: ["Yanlışları Göster", "Show Mistakes"], hint: ["Bir Kutu Aç", "Fill One Cell"],
  solution: ["Çözümü Göster", "Show Solution"], hide: ["Çözümü Gizle", "Hide Solution"], clear: ["Temizle", "Clear"], clearAsk: ["Yazılanların hepsi silinsin mi?", "Remove everything that was filled in?"], renew: ["Yeni Sudoku", "New Sudoku"], erase: ["Sil", "Erase"],
  rules: ["Her satırda, sütunda ve kalın çerçeveli bölgede her sembol bir kez bulunur.", "Every row, column and thick-edged box has each symbol once."], solved: ["Tebrikler, sudoku tamamlandı!", "Well done, the sudoku is complete!"],
  cell: ["{row}. satır, {column}. sütun: {value}", "Row {row}, column {column}: {value}"], empty: ["boş", "empty"], board: ["Sudoku tahtası", "Sudoku board"], each: ["Sayfada", "On A Page"], many: ["Sudoku Sayısı", "Sudokus"],
  title: ["Sudoku", "Sudoku"], answers: ["Çözümler", "Solutions"], number: ["No. {n}", "No. {n}"], "shape1": ["Daire", "Circle"], "shape2": ["Kare", "Square"], "shape3": ["Üçgen", "Triangle"], "shape4": ["Yıldız", "Star"], "shape5": ["Kalp", "Heart"], "shape6": ["Eşkenar Dörtgen", "Diamond"],
};
const fresh = (size, level, seed) => {
  const { puzzle, solution } = makeSudoku(size, level, seed);
  return { size, level, seed, puzzle, solution, cells: puzzle, shown: false };
};
const mistakesOf = (s) => s.cells.flatMap((value, n) => (value && value !== s.solution[n] ? [n] : []));

export const def = {
  id: "sudoku",
  words,
  initial: () => ({ mode: "play", ...fresh(9, "easy", newSeed()), symbols: "digits", mistakes: false, each: 2, many: 4, key: true }),
  check(s) {
    const grid = (list) => Array.isArray(list) && list.length === s.size * s.size && list.every((n) => Number.isInteger(n) && n >= 0 && n <= s.size);
    if (!SIZES[s.size] || !LEVELS.includes(s.level) || !goodSeed(s.seed) || !grid(s.puzzle) || !grid(s.solution) || !grid(s.cells) || ![1, 2, 4, 6].includes(s.each) || !Number.isInteger(s.many) || s.many < 1 || s.many > 24) return null;
    const { size, level, seed, puzzle, solution, cells, each, many } = s;
    const out = { mode: s.mode === "paper" ? "paper" : "play", size, level, seed, puzzle, solution, cells, shown: s.shown === true, symbols: s.symbols === "shapes" ? "shapes" : "digits", mistakes: s.mistakes === true, each, many, key: s.key === true };
    return Array.isArray(s.bad) ? { ...out, bad: s.bad.filter(Number.isInteger).slice(0, 81), done: s.done === true } : out;
  },
  reduce(s, action, value) {
    const put = (good) => (good && value !== s[action] ? { ...s, [action]: value } : s);
    switch (action) {
      case "mode": return put(["play", "paper"].includes(value));
      case "size": return SIZES[value] && value !== s.size ? { ...s, ...fresh(value, s.level, s.seed), symbols: value > 6 ? "digits" : s.symbols } : s;
      case "level": return LEVELS.includes(value) && value !== s.level ? { ...s, ...fresh(s.size, value, s.seed) } : s;
      case "renew": return { ...s, ...fresh(s.size, s.level, newSeed()) };
      case "put": {
        const good = Number.isInteger(value?.at) && s.puzzle[value.at] === 0 && Number.isInteger(value.value) && value.value >= 0 && value.value <= s.size;
        return good && !s.shown && s.cells[value.at] !== value.value ? { ...s, cells: s.cells.map((old, n) => (n === value.at ? value.value : old)) } : s;
      }
      case "hint": {
        const open = s.cells.flatMap((old, n) => (old !== s.solution[n] ? [n] : []));
        const at = open.length ? pick(Math.random, open) : null;
        return at === null ? s : { ...s, cells: s.cells.map((old, n) => (n === at ? s.solution[n] : old)) };
      }
      case "solution": return { ...s, shown: !s.shown };
      case "clear": return s.cells === s.puzzle && !s.shown ? s : { ...s, cells: s.puzzle, shown: false };
      case "symbols": return put(value === "digits" || (value === "shapes" && s.size <= 6));
      case "mistakes": case "key": return put(typeof value === "boolean");
      case "each": return put([1, 2, 4, 6].includes(value));
      case "many": return put(Number.isInteger(value) && value >= 1 && value <= 24);
      default: return s;
    }
  },
  controls(s, w) {
    const pickOne = (id, options) => ({ id, type: "choice", label: w(id), value: s[id], options });
    const shared = [
      pickOne("size", [4, 6, 9].map((id) => ({ id, label: `${id} × ${id}` }))), pickOne("level", LEVELS.map((id) => ({ id, label: w(id) }))),
      s.size <= 6 && pickOne("symbols", ["digits", "shapes"].map((id) => ({ id, label: w(id) }))),
    ];
    const mode = pickOne("mode", ["play", "paper"].map((id) => ({ id, label: w(id) })));
    const renew = { id: "renew", type: "button", label: w("renew"), icon: PiArrowsClockwiseBold, main: true };
    if (s.mode === "paper") return [mode, renew, { id: "many", type: "step", label: w("many"), value: s.many, min: 1, max: 24 }, pickOne("each", [1, 2, 4, 6].map((id) => ({ id, label: String(id) }))), ...shared, { id: "key", type: "toggle", label: w("answers"), value: s.key }];
    return [
      mode, renew, { id: "hint", type: "button", label: w("hint"), icon: PiLightbulbBold, disabled: s.shown || s.cells.every((n, at) => n === s.solution[at]) }, { id: "solution", type: "button", label: w(s.shown ? "hide" : "solution"), icon: PiEyeBold },
      { id: "mistakes", type: "toggle", label: w("mistakes"), value: s.mistakes }, { id: "clear", type: "button", label: w("clear"), icon: PiBroomBold, confirm: w("clearAsk") }, ...shared,
    ];
  },
  quiet: ["mode"],
  secret: true,
  view: (s) => ({ ...s, mode: "play", seed: 1, key: false, solution: s.shown ? s.solution : s.puzzle, bad: s.mistakes ? mistakesOf(s) : [], done: s.cells.every((n, at) => n === s.solution[at]) }),
};

const tones = ["", "#2563eb", "#dc2626", "#0f8a5f", "#c27803", "#db2777", "#7c3aed"];
const paths = [null, <circle key="1" cx="12" cy="12" r="8.5" />, <rect key="2" x="4" y="4" width="16" height="16" rx="1.5" />, <path key="3" d="M12 3.2 21.2 20H2.8Z" />, <path key="4" d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9Z" />, <path key="5" d="M12 20.7C5.5 15.9 2.8 12.4 2.8 8.7a4.7 4.7 0 0 1 9.2-1.3 4.7 4.7 0 0 1 9.2 1.3c0 3.7-2.7 7.2-9.2 12Z" />, <path key="6" d="M12 2.2 20.2 12 12 21.8 3.8 12Z" />];
export const Shape = ({ n, ...rest }) => <svg viewBox="0 0 24 24" aria-hidden="true" fill={tones[n]} {...rest}>{paths[n]}</svg>;

function Board({ tool, cells }) {
  const { state: s, act, w } = tool;
  const [at, setAt] = useState(null);
  const grid = useRef(null);
  const [tall, wide] = SIZES[s.size];
  const clash = clashes(cells, s.size);
  const bad = s.shown ? [] : tool.watching ? s.bad ?? [] : s.mistakes ? mistakesOf(s) : [];
  const done = tool.watching ? s.done : !s.shown && s.cells.every((n, k) => n === s.solution[k]);
  const live = !tool.watching && !s.shown;
  const same = at !== null ? cells[at] : 0;
  const show = (n) => (s.symbols === "shapes" ? <Shape n={n} /> : n);
  const say = (n) => (n === 0 ? w("empty") : s.symbols === "shapes" ? w(`shape${n}`) : n);
  const put = (value) => at !== null && act("put", { at, value });
  const press = (event) => {
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -s.size, ArrowDown: s.size }[event.key];
    if (move) {
      const next = (at ?? 0) + move;
      const sideways = Math.abs(move) === 1 && Math.floor(next / s.size) !== Math.floor((at ?? 0) / s.size);
      event.preventDefault();
      event.stopPropagation();
      if (next >= 0 && next < cells.length && !sideways) { setAt(next); grid.current.children[next].focus(); }
    } else if (/^[1-9]$/.test(event.key) && Number(event.key) <= s.size) put(Number(event.key));
    else if (["0", "Backspace", "Delete"].includes(event.key)) put(0);
  };
  return (
    <div className="su-sudoku" dir="ltr">
      <div ref={grid} className="su-grid" data-size={s.size} role="grid" aria-label={w("board")} style={{ "--n": s.size }} onKeyDown={live ? press : undefined}>
        {cells.map((value, n) => {
          const [row, column] = [Math.floor(n / s.size), n % s.size];
          return (
            <button key={n} type="button" tabIndex={live && n === (at ?? 0) ? 0 : -1} aria-label={w("cell", { row: row + 1, column: column + 1, value: say(value) })} disabled={!live}
              data-given={s.puzzle[n] > 0 || undefined} data-right={(column + 1) % wide === 0 && column + 1 < s.size ? "" : undefined} data-below={(row + 1) % tall === 0 && row + 1 < s.size ? "" : undefined}
              data-on={at === n && live ? "" : undefined} data-same={live && same > 0 && value === same ? "" : undefined} data-near={live && at !== null && (Math.floor(at / s.size) === row || at % s.size === column) ? "" : undefined} data-bad={clash.has(n) || bad.includes(n) || undefined}
              onClick={() => setAt(n)}>{value ? show(value) : ""}</button>
          );
        })}
      </div>
      <div className="su-sudoku-side">
        {done ? <p className="su-verdict" data-kind="correct" role="status">{w("solved")}</p> : <p className="kit-note">{w("rules")}</p>}
        {live && <div className="su-pad" data-noprint>{Array.from({ length: s.size }, (_, n) => <button key={n} type="button" aria-label={String(say(n + 1))} disabled={at === null || s.puzzle[at] > 0} onClick={() => put(n + 1)}>{show(n + 1)}</button>)}<button type="button" aria-label={w("erase")} title={w("erase")} disabled={at === null || s.puzzle[at] > 0} onClick={() => put(0)}><PiEraserBold aria-hidden="true" /></button></div>}
      </div>
    </div>
  );
}

// On paper: thick boxes, clear numbers.
function Drawn({ cells, size, shapes }) {
  const [tall, wide] = SIZES[size];
  const unit = 360 / size;
  return (
    <svg viewBox="-3 -3 366 366" className="su-drawn">
      {cells.map((value, n) => value > 0 && (shapes ? <Shape key={n} n={value} x={(n % size) * unit + unit * 0.18} y={Math.floor(n / size) * unit + unit * 0.18} width={unit * 0.64} height={unit * 0.64} />
        : <text key={n} x={(n % size + 0.5) * unit} y={(Math.floor(n / size) + 0.5) * unit} dy=".36em" textAnchor="middle" fontSize={unit * 0.58} fontWeight="600" fill="#111827">{value}</text>))}
      {Array.from({ length: size + 1 }, (_, n) => <g key={n} stroke="#111827"><path d={`M${n * unit} 0V360`} strokeWidth={n % wide ? 1 : 3.5} strokeLinecap="square" /><path d={`M0 ${n * unit}H360`} strokeWidth={n % tall ? 1 : 3.5} strokeLinecap="square" /></g>)}
    </svg>
  );
}
function Sheets({ s, w }) {
  const list = Array.from({ length: s.many }, (_, n) => makeSudoku(s.size, s.level, ((s.seed + n * 101 - 1) % MAX_SEED) + 1));
  const pages = (each, cells, head) => Array.from({ length: Math.ceil(list.length / each) }, (_, p) => (
    <div key={p} className="su-sudoku-page">
      <div className="su-head-row"><h1>{head}</h1><p>{s.size} × {s.size} · {w(s.level)}</p></div>
      <div className="su-sudoku-set" data-each={each}>{list.slice(p * each, p * each + each).map((one, n) => <figure key={n}><Drawn cells={one[cells]} size={s.size} shapes={s.symbols === "shapes"} /><figcaption>{w("number", { n: p * each + n + 1 })}</figcaption></figure>)}</div>
      {cells === "puzzle" && <p className="su-paper-sub">{w("rules")}</p>}
    </div>
  ));
  return <Pages><Paper pages={[...pages(s.each, "puzzle", w("title")), ...(s.key ? pages(6, "solution", w("answers")) : [])]} /></Pages>;
}

export default function Sudoku() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const paper = s.mode === "paper" && !tool.watching;
  return (
    <Stage tool={tool} controls={["mode"]} sheets={paper} title={`Sudoku ${s.size}x${s.size}`}>
      <Tabs tool={tool} />
      {paper ? <Sheets s={s} w={w} /> : <Board key={`${s.size}-${s.seed}`} tool={tool} cells={s.shown ? s.solution : s.cells} />}
    </Stage>
  );
}
