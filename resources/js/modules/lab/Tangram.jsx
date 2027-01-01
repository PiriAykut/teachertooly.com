/* eslint-disable react-refresh/only-export-components */
import "./visual.css";
import { useRef } from "react";
import { PiArrowClockwiseBold, PiArrowsClockwiseBold, PiCheckCircleBold, PiFlipHorizontalBold, PiTrashBold } from "react-icons/pi";
import { Canvas, Controls, Handle, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { Pick } from "./visual/parts";
import { inside } from "./visual/plane";
import { BLOCKS, cornersOf, forms, isSolved, puzzles, SET, settle, solution, stepOf } from "./visual/tangram";
import { clamp, isId, isList, isNum, makeId, round, shuffled, uniqueIds } from "./visual/sound";

const words = {
  kit: ["Takım", "Set"], tangram: ["Tangram", "Tangram"], blocks: ["Örüntü Blokları", "Pattern Blocks"],
  puzzle: ["Şekil", "Shape"], free: ["Serbest", "Free Play"], next: ["Sonraki Şekil", "Next Shape"], help: ["Çizgileri Göster", "Show Lines"], solve: ["Çözümü Göster", "Show Solution"], scatter: ["Parçaları Dağıt", "Scatter Pieces"],
  turn: ["Döndür", "Turn"], flip: ["Çevir", "Flip"], drop: ["Parçayı Sil", "Delete Piece"], clear: ["Tümünü Kaldır", "Remove All"], clearAsk: ["Bütün bloklar kaldırılsın mı?", "Take all blocks away?"],
  square: ["Kare", "Square"], triangle: ["Üçgen", "Triangle"], parallelogram: ["Paralelkenar", "Parallelogram"], rectangle: ["Dikdörtgen", "Rectangle"], trapezoid: ["Yamuk", "Trapezoid"], hexagon: ["Altıgen", "Hexagon"], house: ["Ev", "House"], boat: ["Tekne", "Boat"], fish: ["Balık", "Fish"], cat: ["Kedi", "Cat"], rocket: ["Roket", "Rocket"], bird: ["Kuş", "Bird"], heart: ["Kalp", "Heart"], cup: ["Kupa", "Trophy"], arrow: ["Ok", "Arrow"],
  star: ["Yıldız", "Star"], tree: ["Ağaç", "Tree"], rosette: ["Rozet", "Rosette"], pinwheel: ["Rüzgârgülü", "Pinwheel"],
  L: ["Büyük üçgen", "Large triangle"], M: ["Orta üçgen", "Medium triangle"], S: ["Küçük üçgen", "Small triangle"], Q: ["Kare", "Square"], P: ["Paralelkenar", "Parallelogram"],
  hex: ["Altıgen", "Hexagon"], trap: ["Yamuk", "Trapezoid"], rhomb: ["Eşkenar Dörtgen", "Rhombus"], tri: ["Üçgen", "Triangle"], sq: ["Kare", "Square"], thin: ["İnce Eşkenar Dörtgen", "Thin Rhombus"],
  addBlock: ["Blok Ekle", "Add Block"], choose: ["Seçin", "Choose"], area: ["Çalışma alanı", "Work area"], piece: ["{name}. Ok tuşlarıyla taşıyın, Enter ile döndürün.", "{name}. Move with the arrow keys, turn with Enter."],
  done: ["Şekil tamamlandı!", "The shape is complete!"], hint: ["Parçayı sürükleyin; seçili parçaya yeniden dokununca döner. Köşeler birbirine kendiliğinden oturur.", "Drag a piece; tap the selected one again to turn it. Corners settle on each other."],
};
const WIDE = 760;
const TALL = 400;
const UNIT = { tangram: 36, blocks: 54 };
const AIM = { tangram: [235, 200], blocks: [250, 200] };
const COLOR = { L0: "#2563eb", L1: "#0e7490", M0: "#dc2626", P0: "#7c3aed", Q0: "#059669", S0: "#d97706", S1: "#be185d", hex: "#eab308", trap: "#dc2626", rhomb: "#2563eb", tri: "#16a34a", sq: "#ea580c", thin: "#b08d57" };
const MOST = 60;

// The seven pieces beside the shape, where they are easy to take.
const beside = () => [["L", 530, 75, 0], ["L", 670, 90, 180], ["M", 520, 180, 45], ["P", 645, 195, 0], ["Q", 530, 280, 0], ["S", 620, 290, 45], ["S", 700, 310, 135]].map(([t, x, y, r], n) => ({ id: `p${n}`, t, c: `${t}${SET.slice(0, n).filter((one) => one === t).length}`, x, y, r, f: false }));
const places = (kit, id, loose) => solution(kit, id).map((one, n) => ({ id: loose ? makeId() : `p${n}`, t: one.t, c: loose ? one.t : `${one.t}${solution(kit, id).slice(0, n).filter((other) => other.t === one.t).length}`, x: round(AIM[kit][0] + one.x * UNIT[kit], 2), y: round(AIM[kit][1] + one.y * UNIT[kit], 2), r: one.r, f: one.f }));
const initial = () => ({ kit: "tangram", puzzle: "cat", pieces: beside(), on: null, help: false });
const real = (s, one) => ({ ...one, x: (one.x - AIM[s.kit][0]) / UNIT[s.kit], y: (one.y - AIM[s.kit][1]) / UNIT[s.kit] });
export const done = (s) => s.puzzle !== "free" && isSolved(solution(s.kit, s.puzzle), s.pieces.map((one) => real(s, one)));

export const def = {
  id: "tangram",
  words,
  initial,
  check: (s) => (["tangram", "blocks"].includes(s.kit) && (s.puzzle === "free" || puzzles[s.kit].includes(s.puzzle)) && typeof s.help === "boolean"
    && isList(s.pieces, MOST, (one) => isId(one.id) && Object.hasOwn(forms, one.t) && Object.hasOwn(COLOR, one.c) && isNum(one.x, 0, WIDE) && isNum(one.y, 0, TALL) && isNum(one.r, 0, 360) && typeof one.f === "boolean")
    && uniqueIds(s.pieces) && (s.kit === "blocks" ? s.pieces.every((one) => BLOCKS.includes(one.t)) : s.pieces.map((one) => one.t).sort().join() === [...SET].sort().join()) && (s.on === null || s.pieces.some((one) => one.id === s.on)) ? s : null),
  reduce(s, action, value) {
    const change = (id, edit) => (s.pieces.some((one) => one.id === id) ? { ...s, on: id, pieces: s.pieces.map((one) => (one.id === id ? edit(one) : one)) } : s);
    const fresh = (puzzle) => ({ ...s, puzzle, help: false, on: null, pieces: s.kit === "tangram" ? beside() : [] });
    switch (action) {
      case "kit": return value === s.kit ? s : { kit: value, puzzle: value === "tangram" ? "cat" : "rosette", help: false, on: null, pieces: value === "tangram" ? beside() : [] };
      case "puzzle": return value === "free" || puzzles[s.kit].includes(value) ? fresh(value) : s;
      case "next": return fresh(puzzles[s.kit][(puzzles[s.kit].indexOf(s.puzzle) + 1) % puzzles[s.kit].length]);
      case "help": return { ...s, help: value };
      case "solve": return s.puzzle === "free" ? s : { ...s, on: null, pieces: places(s.kit, s.puzzle, s.kit === "blocks") };
      case "scatter": return { ...s, on: null, pieces: s.kit === "tangram" ? (() => { const spots = shuffled([[535, 75], [670, 90], [520, 190], [650, 200], [530, 300], [625, 300], [705, 315]]); return beside().map((one, n) => ({ ...one, x: spots[n][0], y: spots[n][1], r: Math.floor(Math.random() * 8) * 45 })); })() : s.pieces };
      case "pick": return value !== s.on && s.pieces.some((one) => one.id === value) ? { ...s, on: value, pieces: [...s.pieces.filter((one) => one.id !== value), s.pieces.find((one) => one.id === value)] } : value === null && s.on ? { ...s, on: null } : s;
      case "move": return isNum(value?.x) && isNum(value?.y) ? change(value.id, (one) => ({ ...one, x: clamp(round(value.x, 2), 0, WIDE), y: clamp(round(value.y, 2), 0, TALL) })) : s;
      case "drop": {
        // Let go: it settles on the corners of the others and of the shape.
        const one = s.pieces.find((item) => item.id === value);
        if (!one) return s;
        const near = settle(real(s, one), [...(s.puzzle === "free" ? [] : solution(s.kit, s.puzzle)), ...s.pieces.filter((item) => item !== one).map((item) => real(s, item))], s.kit === "tangram" ? 0.42 : 0.28);
        const x = clamp(round(near.x * UNIT[s.kit] + AIM[s.kit][0], 2), 0, WIDE);
        const y = clamp(round(near.y * UNIT[s.kit] + AIM[s.kit][1], 2), 0, TALL);
        return x === one.x && y === one.y ? s : change(value, (old) => ({ ...old, x, y }));
      }
      case "turn": return s.on ? change(s.on, (one) => ({ ...one, r: (one.r + stepOf(s.kit)) % 360 })) : s;
      case "flip": return s.on ? change(s.on, (one) => ({ ...one, f: !one.f, r: (360 - one.r) % 360 })) : s;
      case "addBlock": {
        if (s.kit !== "blocks" || !BLOCKS.includes(value) || s.pieces.length >= MOST) return s;
        const spot = s.pieces.filter((one) => one.x > 500).length;
        const one = { id: makeId(), t: value, c: value, x: 560 + (spot % 3) * 70, y: 70 + (Math.floor(spot / 3) % 4) * 85, r: 0, f: false };
        return { ...s, on: one.id, pieces: [...s.pieces, one] };
      }
      case "remove": return s.kit === "blocks" && s.on ? { ...s, on: null, pieces: s.pieces.filter((one) => one.id !== s.on) } : s;
      case "clear": return s.kit === "blocks" && s.pieces.length ? { ...s, on: null, pieces: [] } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "kit", type: "choice", label: w("kit"), value: s.kit, options: ["tangram", "blocks"].map((id) => ({ id, label: w(id) })) },
    { id: "puzzle", type: "choice", label: w("puzzle"), value: s.puzzle, options: ["free", ...puzzles[s.kit]].map((id) => ({ id, label: w(id) })) },
    { id: "next", type: "button", label: w("next") },
    { id: "turn", type: "button", label: w("turn"), icon: PiArrowClockwiseBold, disabled: !s.on },
    { id: "flip", type: "button", label: w("flip"), icon: PiFlipHorizontalBold, disabled: !s.on },
    s.kit === "blocks" && { id: "addBlock", type: "choice", label: w("addBlock"), value: "none", options: [{ id: "none", label: w("choose") }, ...BLOCKS.map((id) => ({ id, label: w(id) }))] },
    s.kit === "blocks" && { id: "remove", type: "button", label: w("drop"), icon: PiTrashBold, disabled: !s.on },
    { id: "help", type: "toggle", label: w("help"), value: s.help, disabled: s.puzzle === "free" },
    { id: "solve", type: "button", label: w("solve"), disabled: s.puzzle === "free" },
    s.kit === "tangram" ? { id: "scatter", type: "button", label: w("scatter"), icon: PiArrowsClockwiseBold } : { id: "clear", type: "button", label: w("clear"), icon: PiTrashBold, confirm: w("clearAsk"), disabled: !s.pieces.length },
  ],
};

const drawn = (points, unit, x = 0, y = 0) => points.map(([a, b]) => `${round(a * unit + x, 2)},${round(b * unit + y, 2)}`).join(" ");

export default function Tangram() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const held = useRef(null);
  const unit = UNIT[s.kit];
  const spots = s.pieces.map((one) => cornersOf({ ...one, x: one.x / unit, y: one.y / unit }).map((p) => p.map((v) => v * unit)));
  const target = s.puzzle === "free" ? [] : solution(s.kit, s.puzzle).map((one) => drawn(cornersOf(one), unit, ...AIM[s.kit]));
  const good = done(s);
  const point = (kind, at) => {
    if (kind === "down") {
      const n = spots.findLastIndex((points) => inside([at.x, at.y], points));
      if (n < 0) { act("pick", null); return false; }
      const one = s.pieces[n];
      held.current = { id: one.id, again: s.on === one.id, from: at, dx: one.x - at.x, dy: one.y - at.y, far: false };
      act("pick", one.id);
      return undefined;
    }
    const now = held.current;
    if (!now) return undefined;
    if (!now.far && Math.hypot(at.x - now.from.x, at.y - now.from.y) > 6) now.far = true;
    if (kind === "move") { if (now.far) act("move", { id: now.id, x: at.x + now.dx, y: at.y + now.dy }); return undefined; }
    held.current = null;
    if (now.far) act("drop", now.id);
    else if (now.again) act("turn");
    return undefined;
  };
  return (
    <Stage tool={tool} controls={["puzzle", "next", "turn", "flip", "addBlock", "remove", "kit"]}>
      {!tool.watching && <div className="lab-row"><Controls tool={tool} only={["kit"]} /><Pick tool={tool} id="puzzle" /><Controls tool={tool} only={["next"]} /></div>}
      <Canvas width={WIDE} height={TALL} label={w("area")} onPoint={tool.watching ? undefined : point}>
        <g fill={good ? "#bbf7d0" : "#cbd5e1"} stroke={good ? "#bbf7d0" : "#cbd5e1"} strokeWidth="1.2" strokeLinejoin="round">{target.map((points, n) => <polygon key={n} points={points} />)}</g>
        {s.help && <g fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round">{target.map((points, n) => <polygon key={n} points={points} />)}</g>}
        {s.pieces.map((one) => (
          <Handle key={one.id} x={one.x} y={one.y} label={w("piece", { name: w(one.t) })} onPress={() => (s.on === one.id ? act("turn") : act("pick", one.id))} onKey={tool.watching ? undefined : (dx, dy) => { act("move", { id: one.id, x: one.x + dx * 9, y: one.y + dy * 9 }); }}>
            <polygon points={drawn(cornersOf({ ...one, x: 0, y: 0 }), unit)} fill={COLOR[one.c]} fillOpacity="0.94" stroke={s.on === one.id ? "#0f172a" : "#fff"} strokeWidth={s.on === one.id ? 3.5 : 1.8} strokeLinejoin="round" />
          </Handle>
        ))}
      </Canvas>
      {good && <p className="lab-verdict" data-good="" role="status"><PiCheckCircleBold aria-hidden="true" />{w("done")}</p>}
      {!tool.watching && s.kit === "blocks" && (
        <div className="lab-palette" role="group" aria-label={w("addBlock")}>
          {BLOCKS.map((id) => <button key={id} type="button" disabled={s.pieces.length >= MOST} onClick={() => act("addBlock", id)}><svg viewBox="-1.05 -1 2.1 2" width="38" height="36" aria-hidden="true"><polygon points={drawn(forms[id], 1)} fill={COLOR[id]} /></svg><span>{w(id)}</span></button>)}
        </div>
      )}
      {!tool.watching && <div className="lab-row"><Controls tool={tool} only={["turn", "flip", "remove"]} /><p className="tool-hint lab-grow">{w("hint")}</p></div>}
    </Stage>
  );
}
