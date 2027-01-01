/* eslint-disable react-refresh/only-export-components */
import "./visual.css";
import { useRef, useState } from "react";
import { PiCheckCircleBold, PiEraserBold, PiTargetBold, PiTrashBold } from "react-icons/pi";
import { Canvas, Handle, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { measure, place } from "./visual/geoboard";
import { COLORS } from "./visual/parts";
import { isInt, isList } from "./visual/sound";

const words = {
  grid: ["Çiviler", "Pegs"], square: ["Kare", "Square"], triangle: ["Üçgen", "Triangle"], size: ["Çivi Sayısı", "Pegs Per Side"],
  measures: ["Ölçüler", "Measures"], drop: ["Lastiği Sil", "Delete Band"], clear: ["Tahtayı Temizle", "Clear Board"], clearAsk: ["Bütün lastikler kaldırılsın mı?", "Take all bands off?"],
  example: ["Örnek Şekil", "Example Shape"], pick: ["Seçin", "Choose"], task: ["Yeni Görev", "New Task"], noTask: ["Görevi Kapat", "Close Task"],
  board: ["Geometri tahtası", "Geoboard"], cursor: ["Çivi {x}, {y}. Ok tuşlarıyla gezin, Enter ile lastiği takın.", "Peg {x}, {y}. Move with the arrow keys, hook the band with Enter."],
  hint: ["Çivilere sırayla dokunun, ilk çiviye dönünce şekil kapanır. Köşeyi ya da kenarı sürükleyerek şekli değiştirin.", "Tap pegs one by one; back at the first peg the shape closes. Drag a corner or a side to change it."],
  area: ["Alan", "Area"], perimeter: ["Çevre", "Perimeter"], corner: ["Köşe", "Corners"], pegs: ["İçteki / Kenardaki Çivi", "Pegs Inside / On Edge"],
  unit: ["birim", "units"], unit2: ["birimkare", "square units"], unit3: ["birim üçgen", "unit triangles"],
  open: ["Şekil henüz kapanmadı.", "The shape is not closed yet."], crossed: ["Lastik kendini kesiyor: alan hesaplanamaz.", "The band crosses itself, so it has no single area."], none: ["Başlamak için bir çiviye dokunun.", "Tap a peg to begin."],
  goal: ["Alanı {a} {u} olan bir {s} kurun.", "Make a {s} with an area of {a} {u}."], done: ["Görev tamam!", "Task done!"],
  s3: ["üçgen", "triangle"], s4: ["dörtgen", "quadrilateral"], s5: ["beşgen", "pentagon"],
  rightTriangle: ["Dik Üçgen", "Right Triangle"], rightIsosceles: ["İkizkenar Dik Üçgen", "Right Isosceles Triangle"], isosceles: ["İkizkenar Üçgen", "Isosceles Triangle"], equilateral: ["Eşkenar Üçgen", "Equilateral Triangle"], scalene: ["Çeşitkenar Üçgen", "Scalene Triangle"],
  rectangle: ["Dikdörtgen", "Rectangle"], rhombus: ["Eşkenar Dörtgen", "Rhombus"], parallelogram: ["Paralelkenar", "Parallelogram"], trapezoid: ["Yamuk", "Trapezoid"], kite: ["Deltoid", "Kite"], quadrilateral: ["Dörtgen", "Quadrilateral"],
  pentagon: ["Beşgen", "Pentagon"], hexagon: ["Altıgen", "Hexagon"], heptagon: ["Yedigen", "Heptagon"], octagon: ["Sekizgen", "Octagon"], polygon: ["Çokgen", "Polygon"], squareShape: ["Kare", "Square"],
};
const nameKey = (name) => (name === "square" ? "squareShape" : name);

const MOST = 6;
const examples = {
  square: { squareShape: [[1, 1], [3, 1], [3, 3], [1, 3]], rectangle: [[0, 1], [4, 1], [4, 3], [0, 3]], rightTriangle: [[0, 4], [0, 1], [4, 4]], isosceles: [[2, 0], [4, 4], [0, 4]], parallelogram: [[1, 1], [4, 1], [3, 3], [0, 3]], trapezoid: [[1, 1], [3, 1], [4, 3], [0, 3]], rhombus: [[2, 0], [3, 2], [2, 4], [1, 2]], kite: [[2, 0], [3, 1], [2, 4], [1, 1]], hexagon: [[1, 0], [3, 0], [4, 2], [3, 4], [1, 4], [0, 2]] },
  triangle: { equilateral: [[2, 0], [4, 4], [0, 4]], rhombus: [[1, 0], [3, 0], [4, 2], [2, 2]], trapezoid: [[1, 0], [3, 0], [4, 2], [0, 2]], parallelogram: [[0, 0], [3, 0], [4, 2], [1, 2]], hexagon: [[1, 0], [3, 0], [4, 2], [3, 4], [1, 4], [0, 2]], rectangle: [[1, 0], [3, 0], [3, 4], [1, 4]] },
};
const initial = () => ({ grid: "square", size: 5, bands: [{ c: 0, pts: examples.square.trapezoid, open: false }], on: 0, measures: true, task: null });
const fits = (s, peg) => Array.isArray(peg) && peg.length === 2 && isInt(peg[0], 0, s.size - 1) && isInt(peg[1], 0, s.size - 1);
const freeColor = (bands) => [0, 1, 2, 3, 4, 5, 6].find((c) => !bands.some((band) => band.c === c)) ?? 0;

export const def = {
  id: "geoboard",
  words,
  initial,
  check: (s) => (["square", "triangle"].includes(s.grid) && isInt(s.size, 5, 11) && isList(s.bands, MOST, (b) => isInt(b.c, 0, COLORS.length - 1) && typeof b.open === "boolean" && b.pts.length >= (b.open ? 1 : 3) && isList(b.pts, 30, (peg) => fits(s, peg)))
    && isInt(s.on, 0, Math.max(0, s.bands.length - 1)) && typeof s.measures === "boolean" && (s.task === null || (isInt(s.task.corners, 3, 5) && isInt(s.task.area, 1, 20))) ? s : null),
  reduce(s, action, value) {
    const band = s.bands[s.on];
    const put = (pts, open = band.open) => ({ ...s, bands: s.bands.map((one, n) => (n === s.on ? { ...one, pts, open } : one)) });
    switch (action) {
      case "grid": return value === s.grid ? s : { ...s, grid: value, bands: [], on: 0, task: null };
      case "size": return { ...s, size: value, bands: s.bands.filter((one) => one.pts.every((peg) => peg[0] < value && peg[1] < value)), on: 0 };
      case "measures": return { ...s, measures: value };
      case "peg": {
        if (!fits(s, value)) return s;
        if (band?.open) {
          const [first] = band.pts;
          if (first[0] === value[0] && first[1] === value[1]) {
            if (band.pts.length > 2) return put(band.pts, false);
            return band.pts.length === 1 ? { ...s, bands: s.bands.filter((one) => one !== band), on: 0 } : s;
          }
          const last = band.pts[band.pts.length - 1];
          return band.pts.length >= 30 || (last[0] === value[0] && last[1] === value[1]) ? s : put([...band.pts, value]);
        }
        if (s.bands.length >= MOST) return s;
        return { ...s, bands: [...s.bands, { c: freeColor(s.bands), pts: [value], open: true }], on: s.bands.length };
      }
      case "pick": return isInt(value, 0, s.bands.length - 1) && value !== s.on && !band?.open ? { ...s, on: value } : s;
      // A corner taken to another peg, or a new one pulled out of a side.
      case "move": case "bend": {
        const { band: n, at, peg } = value ?? {};
        const one = s.bands[n];
        if (!one || one.open || !fits(s, peg) || !isInt(at, 0, one.pts.length - 1) || (action === "bend" && one.pts.length >= 30)) return s;
        let pts = action === "move" ? one.pts.map((p, k) => (k === at ? peg : p)) : [...one.pts.slice(0, at + 1), peg, ...one.pts.slice(at + 1)];
        const slim = pts.filter((p, k) => p[0] !== pts[(k + 1) % pts.length][0] || p[1] !== pts[(k + 1) % pts.length][1]);
        if (slim.length >= 3) pts = slim;
        else return s;
        return { ...s, on: n, bands: s.bands.map((old, k) => (k === n ? { ...old, pts } : old)) };
      }
      case "drop": return band ? { ...s, bands: s.bands.filter((one) => one !== band), on: Math.max(0, s.bands.length - 2) } : s;
      case "clear": return s.bands.length ? { ...s, bands: [], on: 0 } : s;
      case "example": {
        const pts = examples[s.grid][value];
        if (!pts) return s;
        const shift = Math.floor((s.size - 5) / 4) * 2;
        return { ...s, bands: [{ c: band?.c ?? 0, pts: pts.map(([i, j]) => [i + shift, j + shift]), open: false }], on: 0 };
      }
      case "task": {
        const corners = 3 + Math.floor(Math.random() * 3);
        const area = 2 + Math.floor(Math.random() * (corners === 3 ? 6 : 8));
        return { ...s, task: s.task?.corners === corners && s.task.area === area ? { corners, area: area + 1 } : { corners, area } , bands: [], on: 0 };
      }
      case "noTask": return s.task ? { ...s, task: null } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "grid", type: "choice", label: w("grid"), value: s.grid, options: ["square", "triangle"].map((id) => ({ id, label: w(id) })) },
    { id: "size", type: "step", label: w("size"), value: s.size, min: 5, max: 11 },
    { id: "measures", type: "toggle", label: w("measures"), value: s.measures },
    { id: "example", type: "choice", label: w("example"), value: "none", options: [{ id: "none", label: w("pick") }, ...Object.keys(examples[s.grid]).map((id) => ({ id, label: w(nameKey(id)) }))] },
    { id: "task", type: "button", label: w("task"), icon: PiTargetBold },
    s.task && { id: "noTask", type: "button", label: w("noTask") },
    { id: "drop", type: "button", label: w("drop"), icon: PiTrashBold, disabled: !s.bands.length },
    { id: "clear", type: "button", label: w("clear"), icon: PiEraserBold, confirm: w("clearAsk"), disabled: !s.bands.length },
  ],
};

export function taskDone(s) {
  const band = s.bands[s.on];
  if (!s.task || !band || band.open) return false;
  const found = measure(s.grid, band.pts);
  return Boolean(found && !found.crossed && found.corners.length === s.task.corners && found.pieces === s.task.area);
}

export default function Geoboard() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const [drag, setDrag] = useState(null);
  const [cursor, setCursor] = useState([0, 0]);
  const [lifted, setLifted] = useState(null);
  const live = useRef(null);
  const number = new Intl.NumberFormat(tool.locale, { maximumFractionDigits: 2 });
  const spanX = s.size - 1 + (s.grid === "triangle" ? 0.5 : 0);
  const spanY = (s.size - 1) * (s.grid === "triangle" ? Math.sqrt(3) / 2 : 1);
  const gap = 380 / Math.max(spanX, spanY);
  const width = 440;
  const height = spanY * gap + 60;
  const at = (peg) => place(s.grid, peg).map((v) => v * gap + 30);
  const all = Array.from({ length: s.size * s.size }, (_, n) => [n % s.size, Math.floor(n / s.size)]);
  const nearest = ({ x, y }, reach = 99) => {
    let best = null;
    let least = gap * reach;
    for (const peg of all) {
      const [px, py] = at(peg);
      const far = Math.hypot(px - x, py - y);
      if (far < least) { least = far; best = peg; }
    }
    return best;
  };
  const shown = drag ? def.reduce(s, drag.kind, { band: drag.band, at: drag.at, peg: drag.peg }) : s;
  const bands = drag ? shown.bands : s.bands;
  const order = s.bands.map((_, n) => n).sort((a, b) => (a === s.on) - (b === s.on));

  const point = (kind, spot) => {
    if (kind === "down") {
      const near = nearest(spot, 0.45);
      const open = s.bands[s.on]?.open;
      let hold = null;
      if (!open) {
        for (const n of [...order].reverse()) {
          const band = s.bands[n];
          const corner = near ? band.pts.findIndex((peg) => peg[0] === near[0] && peg[1] === near[1]) : -1;
          if (corner >= 0) { hold = { kind: "move", band: n, at: corner, peg: near }; break; }
          const spots = band.pts.map(at);
          const side = spots.findIndex(([ax, ay], k) => {
            const [bx, by] = spots[(k + 1) % spots.length];
            const part = Math.max(0, Math.min(1, ((spot.x - ax) * (bx - ax) + (spot.y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
            return Math.hypot(ax + part * (bx - ax) - spot.x, ay + part * (by - ay) - spot.y) < 11;
          });
          if (side >= 0) { hold = { kind: "bend", band: n, at: side, peg: near, side: true }; break; }
        }
      }
      live.current = { hold, near, from: spot, moved: false };
      return undefined;
    }
    const now = live.current;
    if (!now) return undefined;
    if (kind === "move") {
      if (Math.hypot(spot.x - now.from.x, spot.y - now.from.y) > 8) now.moved = true;
      if (now.hold && now.moved) {
        const peg = nearest(spot);
        setDrag({ ...now.hold, peg });
        now.peg = peg;
      }
      return undefined;
    }
    live.current = null;
    setDrag(null);
    if (now.hold && now.moved && now.peg) act(now.hold.kind, { band: now.hold.band, at: now.hold.at, peg: now.peg });
    else if (!now.moved) {
      if (now.hold) act("pick", now.hold.band);
      else if (now.near) act("peg", now.near);
    }
    return undefined;
  };
  const press = () => {
    if (lifted) {
      act("move", { ...lifted, peg: cursor });
      setLifted(null);
      return;
    }
    const band = s.bands[s.on];
    const corner = band && !band.open ? band.pts.findIndex((peg) => peg[0] === cursor[0] && peg[1] === cursor[1]) : -1;
    if (corner >= 0) setLifted({ band: s.on, at: corner });
    else act("peg", cursor);
  };

  const band = bands[shown.on];
  const found = band && !band.open ? measure(s.grid, band.pts) : null;
  const good = taskDone(s);
  const unit = s.grid === "triangle" ? w("unit3") : w("unit2");
  const [cx, cy] = at(cursor[0] < s.size && cursor[1] < s.size ? cursor : [0, 0]);
  const side = (list, n) => {
    const a = at(list[n]);
    const b = at(list[(n + 1) % list.length]);
    const middle = list.map(at).reduce((sum, p) => [sum[0] + p[0] / list.length, sum[1] + p[1] / list.length], [0, 0]);
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let out = [b[1] - a[1], a[0] - b[0]];
    const long = Math.hypot(...out) || 1;
    if (out[0] * (m[0] - middle[0]) + out[1] * (m[1] - middle[1]) < 0) out = [-out[0], -out[1]];
    return [m[0] + (out[0] / long) * 22, m[1] + (out[1] / long) * 15];
  };
  return (
    <Stage tool={tool} className="lab-geoboard">
      {s.task && <p className="lab-verdict" data-good={good || undefined} role="status">{good ? <PiCheckCircleBold aria-hidden="true" /> : <PiTargetBold aria-hidden="true" />}{good ? w("done") : w("goal", { a: number.format(s.task.area), u: unit, s: w(`s${s.task.corners}`) })}</p>}
      <div className="lab-split">
        <Canvas width={width} height={height} label={w("board")} onPoint={tool.watching ? undefined : point}>
          {[...order.filter((n) => bands[n])].map((n) => {
            const one = bands[n];
            const color = COLORS[one.c];
            const spots = one.pts.map(at);
            return one.open
              ? <polyline key={n} points={spots.map((p) => p.join(",")).join(" ")} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              : <polygon key={n} points={spots.map((p) => p.join(",")).join(" ")} fill={color} fillOpacity={n === shown.on ? 0.24 : 0.12} fillRule="evenodd" stroke={color} strokeWidth={n === shown.on ? 6 : 4} strokeLinejoin="round" />;
          })}
          {all.map((peg) => { const [x, y] = at(peg); return <circle key={peg.join()} cx={x} cy={y} r={s.size > 8 ? 4 : 5.5} fill="#7c5a2b" stroke="#fff" strokeWidth="1.5" />; })}
          {band?.pts.map((peg, n) => { const [x, y] = at(peg); return <circle key={n} cx={x} cy={y} r={band.open && n === 0 ? 12 : 9} fill="#fff" stroke={COLORS[band.c]} strokeWidth="4" />; })}
          {s.measures && found && found.corners.map((_, n) => {
            const [x, y] = side(found.corners, n);
            return <text key={n} x={x} y={y + 5} fontSize="15" textAnchor="middle" stroke="#fdf6e9" strokeWidth="5" paintOrder="stroke">{number.format(found.sides[n])}</text>;
          })}
          {!tool.watching && (
            <Handle x={cx} y={cy} label={w("cursor", { x: cursor[0] + 1, y: cursor[1] + 1 })} onPress={press} onKey={(dx, dy) => setCursor(([i, j]) => [Math.min(s.size - 1, Math.max(0, i + dx)), Math.min(s.size - 1, Math.max(0, j + dy))])} style={{ pointerEvents: "none" }}>
              <circle r="15" fill="none" className="lab-cursor" data-lifted={lifted ? "" : undefined} />
            </Handle>
          )}
        </Canvas>
        <div className="lab-side" aria-live="polite">
          {!band ? <p className="lab-soft">{w("none")}</p> : band.open ? <p className="lab-soft">{w("open")}</p> : found?.crossed ? <p className="lab-soft">{w("crossed")}</p> : found && (
            <>
              <p className="lab-name" style={{ color: COLORS[band.c] }}>{w(nameKey(found.name))}</p>
              {s.measures && (
                <dl className="lab-facts">
                  <div><dt>{w("area")}</dt><dd>{number.format(found.pieces)} <small>{unit}</small></dd></div>
                  <div><dt>{w("perimeter")}</dt><dd>{number.format(found.perimeter)} <small>{w("unit")}</small></dd></div>
                  <div><dt>{w("corner")}</dt><dd>{found.corners.length}</dd></div>
                  <div data-wide><dt>{w("pegs")}</dt><dd>{found.inside} / {found.border}</dd></div>
                </dl>
              )}
            </>
          )}
        </div>
      </div>
      {!tool.watching && <p className="tool-hint">{w("hint")}</p>}
    </Stage>
  );
}

