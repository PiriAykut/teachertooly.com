/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./visual.css";
import { useRef } from "react";
import { PiEraserBold, PiTrashBold } from "react-icons/pi";
import { Canvas, Controls, Handle, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { isPoint, measures, moved, POINTS, ready, rootsOf, solve, sound, tap, under, without } from "./visual/construct";
import { COLORS, Palette, Pick, Swatches } from "./visual/parts";
import { far, polar, turn } from "./visual/plane";
import { isColor, isList, isText } from "./visual/sound";

const words = {
  tool: ["Araç", "Instrument"], move: ["Taşı / Seç", "Move / Select"], point: ["Nokta", "Point"], segment: ["Doğru Parçası", "Segment"], ray: ["Işın", "Ray"], line: ["Doğru", "Line"], circle: ["Çember", "Circle"], polygon: ["Çokgen", "Polygon"],
  mid: ["Orta Nokta", "Midpoint"], meet: ["Kesişim", "Intersection"], perp: ["Dik Doğru", "Perpendicular"], parallel: ["Paralel Doğru", "Parallel"], halve: ["Açıortay", "Bisector"], mirror: ["Yansıma", "Reflection"], angle: ["Açı Ölç", "Angle"], erase: ["Sil", "Erase"],
  ready: ["Hazır Çizim", "Ready Figure"], none: ["Seçin", "Choose"], circum: ["Çevrel Çember", "Circumscribed Circle"], centroid: ["Kenarortaylar Ve Ağırlık Merkezi", "Medians And Centroid"], incircle: ["İç Teğet Çember", "Inscribed Circle"], thales: ["Çapı Gören Çevre Açı", "Angle In A Semicircle"], varignon: ["Kenar Ortalarından Paralelkenar", "Parallelogram Of Midpoints"], parallels: ["Paralel Doğrular Ve Açılar", "Parallel Lines And Angles"],
  sizes: ["Ölçüler", "Measures"], grid: ["Izgara", "Grid"], names: ["Harfler", "Letters"], drop: ["Seçileni Sil", "Delete Selected"], clear: ["Tümünü Sil", "Delete All"], clearAsk: ["Bütün çizim silinsin mi?", "Delete the whole drawing?"],
  paper: ["Çizim alanı", "Drawing area"], pointAt: ["{name} noktası", "Point {name}"], fixed: ["{name} noktası (bağlı)", "Point {name} (dependent)"], newPoint: ["Nokta Ekle", "Add Point"],
  unit: ["br", "u"], length: ["Uzunluk", "Length"], perimeter: ["Çevre", "Perimeter"], area: ["Alan", "Area"], angles: ["Açı", "Angle"], radius: ["Yarıçap", "Radius"],
  more: ["Fazla nesne var: yeni nesne eklenemez.", "There are too many objects to add another."],
  hintmove: ["Dolu noktaları sürükleyin: onlardan kurulan her şey birlikte değişir. Seçmek için dokunun.", "Drag the filled points: everything built on them follows. Tap to select."],
  hintpoint: ["Nokta koymak için dokunun; bir doğruya dokunursanız nokta onun üzerinde kalır.", "Tap to put a point; on a line or circle it will stay on it."],
  hintsegment: ["İki uç noktaya sırayla dokunun.", "Tap the two end points."], hintray: ["Önce başlangıca, sonra geçeceği noktaya dokunun.", "Tap the start, then a point it passes through."], hintline: ["Doğrunun geçeceği iki noktaya dokunun.", "Tap two points on the line."],
  hintcircle: ["Önce merkeze, sonra çemberin geçeceği noktaya dokunun.", "Tap the centre, then a point on the circle."], hintpolygon: ["Köşelere sırayla dokunun, bitirmek için ilk köşeye dönün.", "Tap the corners in order; go back to the first one to finish."],
  hintmid: ["İki noktaya dokunun: tam ortaları işaretlenir.", "Tap two points to mark their midpoint."], hintmeet: ["Kesişen iki çizgiye dokunun.", "Tap two lines or circles that cross."], hintperp: ["Önce doğruya, sonra dikmenin geçeceği noktaya dokunun.", "Tap a line, then the point the perpendicular goes through."],
  hintparallel: ["Önce doğruya, sonra paralelin geçeceği noktaya dokunun.", "Tap a line, then the point the parallel goes through."], hinthalve: ["Açının kolundaki bir noktaya, köşeye ve öteki koldaki noktaya dokunun.", "Tap a point on one arm, the corner, and a point on the other arm."],
  hintmirror: ["Önce noktaya, sonra yansıma doğrusuna dokunun.", "Tap a point, then the mirror line."], hintangle: ["Açıyı ölçmek için koldaki noktaya, köşeye ve öteki koldaki noktaya dokunun.", "To measure an angle tap a point on one arm, the corner, and a point on the other arm."], hinterase: ["Sileceğiniz nesneye dokunun; ona bağlı olanlar da silinir.", "Tap what you want to erase; what was made from it goes too."],
};
const U = 42;
const WIDE = 18;
const TALL = 10.4;
const MOST = 120;
const TOOLS = ["move", "point", "segment", "ray", "line", "circle", "polygon", "mid", "meet", "perp", "parallel", "halve", "mirror", "angle", "erase"];
const initial = () => ({ objects: ready.circum(), tool: "move", picked: [], sizes: true, grid: true, names: true, color: COLORS[0] });

export const def = {
  id: "construction",
  words,
  initial,
  quiet: ["tool"],
  check: (s) => (TOOLS.includes(s.tool) && isList(s.objects, MOST + 30, (one) => isText(one.id, 8) && /^o\d+$/.test(one.id) && (isPoint(one) ? isText(one.name, 6) : isColor(one.c))) && sound(s.objects) && isList(s.picked, 20, (id) => s.objects.some((one) => one.id === id)) && [s.sizes, s.grid, s.names].every((v) => typeof v === "boolean") && isColor(s.color) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "tool": return value === s.tool ? s : { ...s, tool: value, picked: [] };
      case "sizes": case "grid": case "names": return { ...s, [action]: value };
      case "tap": {
        if (!Array.isArray(value) || !value.every(Number.isFinite) || (s.objects.length >= MOST && s.tool !== "move" && s.tool !== "erase")) return s;
        const next = tap(s, value);
        return next ? { ...s, ...next } : s;
      }
      // A point for who works with the keyboard: near the middle, wherever there is room.
      case "newPoint": {
        if (s.objects.length >= MOST) return s;
        for (let n = 0; n < 60; n += 1) {
          const p = [9 + ((n * 5) % 13) - 6, 5 + ((n * 3) % 9) - 4];
          const found = under(s.objects, solve(s.objects), p, 0.7);
          if (!found.points.length && !found.curves.length) return { ...s, objects: tap({ ...s, tool: "point", picked: [] }, p).objects };
        }
        return s;
      }
      case "pick": {
        // The same as a tap, by name: Enter on a point.
        const at = solve(s.objects).get(value);
        const next = at?.p ? tap(s, at.p) : null;
        return next ? { ...s, ...next } : s;
      }
      case "drag": {
        const objects = value && typeof value === "object" ? moved(s.objects, value.id, value, s.grid) : s.objects;
        return objects === s.objects ? s : { ...s, objects };
      }
      case "color": return !isColor(value) ? s : { ...s, color: value, objects: s.tool === "move" && s.picked.length ? s.objects.map((one) => (s.picked.includes(one.id) && !isPoint(one) ? { ...one, c: value } : one)) : s.objects };
      case "drop": return s.picked.length ? { ...s, objects: without(s.objects, s.picked[0]), picked: [] } : s;
      case "clear": return s.objects.length ? { ...s, objects: [], picked: [] } : s;
      case "ready": return ready[value] ? { ...s, objects: ready[value](), tool: "move", picked: [] } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "tool", type: "choice", label: w("tool"), value: s.tool, options: TOOLS.map((id) => ({ id, label: w(id) })) },
    { id: "ready", type: "choice", label: w("ready"), value: "none", options: [{ id: "none", label: w("none") }, ...Object.keys(ready).map((id) => ({ id, label: w(id) }))] },
    { id: "sizes", type: "toggle", label: w("sizes"), value: s.sizes },
    { id: "names", type: "toggle", label: w("names"), value: s.names },
    { id: "grid", type: "toggle", label: w("grid"), value: s.grid },
    { id: "newPoint", type: "button", label: w("newPoint"), disabled: s.objects.length >= MOST },
    { id: "drop", type: "button", label: w("drop"), icon: PiTrashBold, disabled: s.tool !== "move" || !s.picked.length },
    { id: "clear", type: "button", label: w("clear"), icon: PiEraserBold, confirm: w("clearAsk"), disabled: !s.objects.length },
  ],
};

const dot = (x, y) => <circle cx={x} cy={y} r="2.1" fill="currentColor" stroke="none" />;
const drawings = {
  move: <path d="M6,3l12,9.5-5.6,1L9.6,19z" />, point: <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />, segment: <>{dot(5, 18)}{dot(19, 6)}<path d="M5,18L19,6" /></>, ray: <>{dot(5, 18)}<path d="M5,18L20,5M14.5,5H20V10.5" /></>,
  line: <><path d="M3,20L21,4" />{dot(8, 15.6)}{dot(16, 8.4)}</>, circle: <><circle cx="12" cy="12" r="8.5" />{dot(12, 12)}</>, polygon: <path d="M12,3.5L20.5,10L17,20H7L3.5,10Z" />, mid: <><path d="M4,18L20,6" />{dot(12, 12)}</>, meet: <><path d="M4,5L20,19M4,19L20,5" />{dot(12, 12)}</>,
  perp: <path d="M3,19H21M12,19V4M12,14.5H16.5V19" />, parallel: <path d="M3,16L17,4M7,20L21,8" />, halve: <path d="M21,19H4L15,4M4,19L20,10.5" />, mirror: <><path d="M12,3V21" strokeDasharray="3 3" />{dot(5, 12)}<circle cx="19" cy="12" r="2.2" /></>, angle: <path d="M21,19H4L15,4M11,19A7,7 0 0 0 8.2,13.3" />, erase: <path d="M8,20H20M4.5,14.5L13,5.5L19.5,12L11.5,20H9Z" />,
};
const icons = Object.fromEntries(TOOLS.map((id) => [id, function Icon(props) { return <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>{drawings[id]}</svg>; }]));

// A line as far as the paper goes.
function Straight({ value, ...rest }) {
  const d = far(value.a, value.b);
  const u = [(value.b[0] - value.a[0]) / d, (value.b[1] - value.a[1]) / d];
  const back = value.k === "segment" || value.k === "ray" || value.k === "halve" ? 0 : 60;
  const on = value.k === "segment" ? d : 60;
  return <line x1={(value.a[0] - u[0] * back) * U} y1={(value.a[1] - u[1] * back) * U} x2={(value.a[0] + u[0] * on) * U} y2={(value.a[1] + u[1] * on) * U} {...rest} />;
}
function Corner({ value, color, text }) {
  const p = value.at;
  let sweep = turn(value.to - value.from);
  if (sweep > 180) sweep -= 360;
  const spot = polar(p, 1.25, value.from + sweep / 2);
  const q = (r, a) => polar(p, r, a).map((v) => v * U).join(",");
  const right = Math.abs(value.size - 90) < 0.05;
  return (
    <g>
      <path d={right ? `M${q(0.5, value.from)}L${q(0.5 * Math.SQRT2, value.from + sweep / 2)}L${q(0.5, value.to)}` : `M${p.map((v) => v * U).join(",")}L${q(0.72, value.from)}A${0.72 * U},${0.72 * U} 0 0 ${sweep > 0 ? 1 : 0} ${q(0.72, value.to)}Z`} fill={right ? "none" : color} fillOpacity="0.2" stroke={color} strokeWidth="2.5" />
      {text && <text x={spot[0] * U} y={spot[1] * U + 6} textAnchor="middle" fontSize="17" stroke="#fff" strokeWidth="5" paintOrder="stroke" style={{ fill: color }}>{text}</text>}
    </g>
  );
}

export default function Construction() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const held = useRef(null);
  const number = new Intl.NumberFormat(tool.locale, { maximumFractionDigits: 2 });
  const short = new Intl.NumberFormat(tool.locale, { maximumFractionDigits: 1 });
  const map = solve(s.objects);
  const point = (kind, at) => {
    const p = [at.x / U, at.y / U];
    if (kind === "down") {
      const found = under(s.objects, map, p);
      const one = s.tool === "move" ? found.points.find((item) => item.k === "free" || item.k === "on") ?? (found.points.length ? null : found.curves[0] ?? found.areas[0]) : null;
      held.current = { from: p, last: p, one, moving: false };
      return undefined;
    }
    const now = held.current;
    if (!now) return undefined;
    if (kind === "move") {
      if (!now.moving && far(p, now.from) > 0.18) now.moving = true;
      if (!now.moving || !now.one) return undefined;
      if (isPoint(now.one)) act("drag", { id: now.one.id, to: [Math.min(WIDE - 0.2, Math.max(0.2, p[0])), Math.min(TALL - 0.2, Math.max(0.2, p[1]))] });
      else if (rootsOf(s.objects, now.one.id)) act("drag", { id: now.one.id, by: [p[0] - now.last[0], p[1] - now.last[1]] });
      now.last = p;
      return undefined;
    }
    held.current = null;
    if (!now.moving) act("tap", now.from);
    return undefined;
  };
  const nameOf = (id) => s.objects.find((one) => one.id === id)?.name ?? "";
  const label = (one) => one.of.map(nameOf).join("");
  const seen = s.objects.filter((one) => map.get(one.id));
  const list = s.sizes ? seen.flatMap((one) => {
    const m = measures(map.get(one.id));
    if (one.k === "segment") return s.objects.some((area) => area.k === "polygon" && area.of.length > 4 && one.of.every((id) => area.of.includes(id))) ? [] : [[one.id, `|${label(one)}|`, `${number.format(m.length)}`, one.c]];
    if (one.k === "polygon") return [[`${one.id}a`, `${w("area")} (${label(one)})`, `${number.format(m.area)}`, one.c], [`${one.id}p`, `${w("perimeter")} (${label(one)})`, number.format(m.perimeter), one.c]];
    if (one.k === "circle") return [[one.id, `${w("radius")} (${nameOf(one.of[0])})`, number.format(m.radius), one.c]];
    if (one.k === "angle") return [[one.id, `∠${label(one)}`, `${short.format(m.angle)}°`, one.c]];
    return [];
  }) : [];
  const style = (one) => ({ stroke: one.c, strokeWidth: s.picked.includes(one.id) ? 6 : 3.2, fill: "none", strokeLinecap: "round" });
  return (
    <Stage tool={tool} controls={["tool", "ready", "sizes", "names", "grid", "newPoint", "drop", "clear"]}>
      {!tool.watching && <Palette label={w("tool")} value={s.tool} onChange={(id) => act("tool", id)} options={TOOLS.map((id) => ({ id, label: w(id), Icon: icons[id] }))} />}
      <Canvas width={WIDE * U} height={TALL * U} label={w("paper")} className="lab-zoomtext" onPoint={tool.watching ? undefined : point}>
        {s.grid && <><defs><pattern id="lab-units" width={U} height={U} patternUnits="userSpaceOnUse"><path d={`M${U},0H0V${U}`} fill="none" stroke="#e2e8f0" strokeWidth="1.2" /></pattern></defs><rect width={WIDE * U} height={TALL * U} fill="url(#lab-units)" /></>}
        {seen.filter((one) => one.k === "polygon").map((one) => <polygon key={one.id} points={map.get(one.id).points.map((p) => p.map((v) => v * U).join(",")).join(" ")} fill={one.c} fillOpacity={s.picked.includes(one.id) ? 0.28 : 0.12} />)}
        {seen.filter((one) => one.k === "angle").map((one) => <Corner key={one.id} value={map.get(one.id)} color={one.c} text={s.sizes ? `${short.format(map.get(one.id).size)}°` : ""} />)}
        {seen.filter((one) => !isPoint(one) && one.k !== "polygon" && one.k !== "angle").map((one) => {
          const value = map.get(one.id);
          return value.r !== undefined ? <circle key={one.id} cx={value.p[0] * U} cy={value.p[1] * U} r={value.r * U} {...style(one)} /> : <Straight key={one.id} value={value} {...style(one)} />;
        })}
        {seen.filter((one) => POINTS.includes(one.k)).map((one) => {
          const [x, y] = map.get(one.id).p.map((v) => v * U);
          const own = one.k === "free" || one.k === "on";
          const on = s.picked.includes(one.id);
          const body = (
            <>
              <circle r="20" fill="transparent" stroke="none" />
              {on && <circle r="14" fill="none" stroke="rgb(var(--brand-500))" strokeWidth="3" />}
              <circle r={own ? 8 : 6} fill={own ? "rgb(var(--brand-700))" : "#fff"} stroke={own ? "#fff" : "#334155"} strokeWidth={own ? 2.5 : 3} />
              {s.names && <text x="13" y="-11" fontSize="20" stroke="#fff" strokeWidth="5" paintOrder="stroke">{one.name}</text>}
            </>
          );
          if (tool.watching) return <g key={one.id} transform={`translate(${x} ${y})`}>{body}</g>;
          return <Handle key={one.id} x={x} y={y} label={w(own ? "pointAt" : "fixed", { name: one.name })} onPress={() => act("pick", one.id)} onKey={own ? (dx, dy) => act("drag", { id: one.id, to: [x / U + dx * (s.grid ? 1 : 0.1), y / U + dy * (s.grid ? 1 : 0.1)] }) : undefined}>{body}</Handle>;
        })}
      </Canvas>
      {list.length > 0 && <ul className="lab-sizes" aria-live="polite">{list.slice(0, 16).map(([id, name, value, color]) => <li key={id}><i style={{ background: color }} /><span>{name}</span> <b>{value}</b></li>)}</ul>}
      {!tool.watching && (
        <>
          <p className="tool-hint" role="status">{s.objects.length >= MOST ? w("more") : w(`hint${s.tool}`)}</p>
          <div className="lab-row">
            <Pick tool={tool} id="ready" />
            <Swatches value={s.color} onChange={(c) => act("color", c)} />
            <Controls tool={tool} only={["sizes", "names", "grid", "newPoint", "drop", "clear"]} />
          </div>
        </>
      )}
    </Stage>
  );
}
