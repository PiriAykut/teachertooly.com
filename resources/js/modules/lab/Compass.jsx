/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./visual.css";
import { useRef, useState } from "react";
import { PiCircleBold, PiCompassBold, PiDiceFiveBold, PiEraserBold, PiLineSegmentBold, PiTrashBold } from "react-icons/pi";
import { Canvas, Controls, Handle, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { guides, places, snap } from "./visual/compassWork";
import { COLORS, Palette, Pick, Swatches } from "./visual/parts";
import { angleAt, arcPath, far, heading, polar, turn } from "./visual/plane";
import { clamp, isColor, isInt, isList, isNum, round } from "./visual/sound";

const words = {
  mode: ["Araç", "Instrument"], compass: ["Pergel", "Compass"], line: ["Cetvel", "Straight Edge"], protractor: ["Açıölçer", "Protractor"],
  grip: ["Kalem Ucu", "Pencil Leg"], open: ["Aç / Kapat", "Open / Close"], draw: ["Çiz", "Draw"], radius: ["Yarıçap (cm)", "Radius (cm)"], circle: ["Tam Çember Çiz", "Draw Full Circle"],
  sizes: ["Ölçüler", "Sizes"], dropLast: ["Son Çizimi Sil", "Delete Last"], clear: ["Kâğıdı Temizle", "Clear Paper"], clearAsk: ["Bütün çizimler silinsin mi?", "Delete everything drawn?"],
  guide: ["Adım Adım Çizim", "Step By Step"], none: ["Seçin", "Choose"], next: ["Sonraki Adım", "Next Step"],
  midline: ["Orta Dikme", "Perpendicular Bisector"], triangle: ["Eşkenar Üçgen", "Equilateral Triangle"], hexagon: ["Düzgün Altıgen", "Regular Hexagon"], halve: ["Açıortay", "Angle Bisector"], drop: ["Noktadan Dikme", "Perpendicular From A Point"],
  midline0: ["Bir doğru parçası çizin.", "Draw a line segment."], midline1: ["Pergeli parçanın yarısından fazla açın; iğneyi bir uca koyup yay çizin.", "Open the compass more than half the segment; with the needle on one end, draw an arc."], midline2: ["Açıklığı bozmadan öteki uçtan da yay çizin.", "Keep the opening and draw an arc from the other end."], midline3: ["Yayların kesiştiği iki noktayı birleştirin: bu doğru parçayı ortadan ve dik keser.", "Join the two points where the arcs meet: this line cuts the segment in half at a right angle."],
  triangle0: ["Üçgenin bir kenarını çizin.", "Draw one side of the triangle."], triangle1: ["Pergeli kenar kadar açın; bir uçtan yay çizin.", "Open the compass to the length of the side and draw an arc from one end."], triangle2: ["Aynı açıklıkla öteki uçtan yay çizin.", "With the same opening draw an arc from the other end."], triangle3: ["Yayların kesiştiği nokta üçüncü köşedir; uçlarla birleştirin.", "The point where the arcs meet is the third corner; join it to both ends."],
  hexagon0: ["Bir çember çizin ve pergelin açıklığını bozmayın.", "Draw a circle and keep the opening."], hexagon1: ["İğneyi çemberin üzerine koyun, çemberi kesen bir yay çizin.", "Put the needle on the circle and mark an arc across it."], hexagon2: ["Kesişim noktasından devam ederek çemberi altı eşit parçaya bölün.", "Go on from each crossing: the circle is divided into six equal parts."], hexagon3: ["Noktaları sırayla birleştirin: altıgenin kenarı yarıçapa eşittir.", "Join the points in order: the side of the hexagon equals the radius."],
  halve0: ["Bir açı çizin.", "Draw an angle."], halve1: ["İğneyi köşeye koyup iki kolu da kesen bir yay çizin.", "With the needle on the corner draw an arc across both arms."], halve2: ["Kesişim noktalarından eşit açıklıkla iki yay çizin.", "From both crossings draw arcs with the same opening."], halve3: ["Köşeyi yayların kesişimiyle birleştirin: açı iki eş parçaya ayrılır.", "Join the corner to where the arcs meet: the angle is cut into two equal parts."],
  drop0: ["Bir doğru ve dışında bir nokta alın.", "Take a line and a point not on it."], drop1: ["İğneyi noktaya koyup doğruyu iki yerde kesen bir yay çizin.", "With the needle on the point draw an arc that crosses the line twice."], drop2: ["Bu iki noktadan eşit açıklıkla birer yay çizin.", "From those two points draw arcs with the same opening."], drop3: ["Noktayı yayların kesişimiyle birleştirin: doğruya diktir.", "Join the point to where the arcs meet: it is perpendicular to the line."],
  arms: ["Açı (°)", "Angle (°)"], reading: ["Ölçüyü Göster", "Show Measure"], fit: ["Açıölçeri Yerleştir", "Place Protractor"], newAngle: ["Yeni Açı", "New Angle"],
  acute: ["Dar Açı", "Acute Angle"], right: ["Dik Açı", "Right Angle"], obtuse: ["Geniş Açı", "Obtuse Angle"], straight: ["Doğru Açı", "Straight Angle"], zero: ["Sıfır Açı", "Zero Angle"],
  paper: ["Çizim kâğıdı", "Drawing paper"], needle: ["Pergelin iğnesi", "Needle of the compass"], pencil: ["Pergelin kalemi", "Pencil of the compass"], corner: ["Açının köşesi", "Corner of the angle"], arm: ["Açının kolu", "Arm of the angle"], body: ["Açıölçer", "Protractor"], spin: ["Açıölçeri döndür", "Turn the protractor"],
  compassHint: ["İğneyi sürükleyerek merkezi, kalemi sürükleyerek yayı belirleyin. İğne, kesişim noktalarına kendiliğinden oturur.", "Drag the needle to set the centre and the pencil to draw an arc. The needle settles on crossings by itself."],
  lineHint: ["Kâğıt üzerinde sürükleyerek doğru parçası çizin. Uçlar, noktalara ve kesişimlere oturur.", "Drag on the paper to draw a segment. Its ends settle on points and crossings."],
  protractorHint: ["Açıölçerin merkezini köşeye, sıfır çizgisini bir kola getirin; ölçüyü öteki kolda okuyun.", "Put the centre of the protractor on the corner and its zero line along one arm; read the measure at the other arm."],
  r: ["Yarıçap", "Radius"], d: ["Çap", "Diameter"], c: ["Çevre", "Circumference"], a: ["Alan", "Area"], arcLong: ["Yay Uzunluğu", "Arc Length"], central: ["Merkez Açı", "Central Angle"],
};
const CM = 36;
const WIDE = 19;
const TALL = 12;
const initial = () => ({ mode: "compass", grip: "draw", items: [{ k: "arc", x: 6.5, y: 6.2, r: 4, from: 0, sweep: 360, c: COLORS[0] }], needle: [6.5, 6.2], r: 4, a: -25 + 360, color: COLORS[1], sizes: true, angle: { p: [7, 9], a: 0, b: 310 }, body: { p: [13.5, 9.5], a: 0 }, reading: false, guide: null, step: 0 });
const inPaper = (p) => Array.isArray(p) && p.length === 2 && isNum(p[0], -1, WIDE + 1) && isNum(p[1], -1, TALL + 1);
const onPaper = ([x, y]) => [round(clamp(x, 0, WIDE), 3), round(clamp(y, 0, TALL), 3)];
const isTurn = (v) => isNum(v, 0, 360);
const anglesIn = (v) => turn(Math.round(v));
const MOST = 60;

export const def = {
  id: "compass",
  words,
  initial,
  check: (s) => (["compass", "line", "protractor"].includes(s.mode) && ["open", "draw"].includes(s.grip) && isNum(s.r, 0.5, 9) && isTurn(s.a) && inPaper(s.needle) && isColor(s.color) && typeof s.sizes === "boolean" && typeof s.reading === "boolean"
    && isList(s.items, MOST, (one) => isColor(one.c) && (one.k === "arc" ? isNum(one.x, -1, 21) && isNum(one.y, -1, 14) && isNum(one.r, 0.05, 9) && isTurn(one.from) && isNum(one.sweep, -360, 360) : one.k === "line" && inPaper(one.a) && inPaper(one.b)))
    && inPaper(s.angle.p) && isTurn(s.angle.a) && isTurn(s.angle.b) && inPaper(s.body.p) && isTurn(s.body.a) && (s.guide === null || (Object.hasOwn(guides, s.guide) && isInt(s.step, 0, 3))) ? s : null),
  reduce(s, action, value) {
    const add = (item) => (s.items.length >= MOST ? s : { ...s, items: [...s.items, { c: s.color, ...item }], guide: null });
    const guided = (id, step) => {
      const steps = guides[id]();
      // The compass stands where the last arc was drawn.
      const arc = steps.slice(0, step + 1).flat().filter((item) => item.k === "arc" && item.r > 0.5).pop();
      return { ...s, mode: "compass", guide: id, step, ...(arc ? { needle: onPaper([arc.x, arc.y]), r: round(arc.r, 2), a: turn(round(arc.from + arc.sweep, 2)) } : {}), items: steps.slice(0, step + 1).flatMap((list, n) => list.map((item) => ({ ...item, c: n === 3 ? COLORS[1] : n === 0 ? COLORS[7] : COLORS[0] }))) };
    };
    switch (action) {
      case "mode": return { ...s, mode: value };
      case "grip": return { ...s, grip: value };
      case "radius": return isNum(value) ? { ...s, r: clamp(round(value, 2), 0.5, 9) } : s;
      case "needle": return Array.isArray(value) ? { ...s, needle: onPaper(value) } : s;
      case "pencil": return isNum(value?.r) && isNum(value?.a) ? { ...s, r: clamp(round(value.r, 2), 0.5, 9), a: turn(round(value.a, 2)) } : s;
      case "arc": return isNum(value?.from) && isNum(value?.sweep, -360, 360) && Math.abs(value.sweep) > 1 ? { ...add({ k: "arc", x: s.needle[0], y: s.needle[1], r: s.r, from: turn(value.from), sweep: round(value.sweep, 2) }), a: turn(value.from + value.sweep) } : s;
      case "circle": return add({ k: "arc", x: s.needle[0], y: s.needle[1], r: s.r, from: 0, sweep: 360 });
      case "line": return Array.isArray(value?.a) && Array.isArray(value?.b) && far(value.a, value.b) > 0.2 ? add({ k: "line", a: onPaper(value.a), b: onPaper(value.b) }) : s;
      case "color": return isColor(value) ? { ...s, color: value } : s;
      case "sizes": return { ...s, sizes: value };
      case "dropLast": return s.items.length ? { ...s, items: s.items.slice(0, -1), guide: null } : s;
      case "clear": return s.items.length ? { ...s, items: [], guide: null } : s;
      case "guide": return guides[value] ? guided(value, 0) : s;
      case "next": return s.guide && s.step < 3 ? guided(s.guide, s.step + 1) : s;
      case "corner": return Array.isArray(value) ? { ...s, angle: { ...s.angle, p: onPaper(value) } } : s;
      case "armA": return isNum(value) ? { ...s, angle: { ...s.angle, a: anglesIn(value) } } : s;
      case "armB": return isNum(value) ? { ...s, angle: { ...s.angle, b: anglesIn(value) } } : s;
      case "arms": return isNum(value) ? { ...s, angle: { ...s.angle, b: anglesIn(s.angle.a - clamp(value, 0, 180)) } } : s;
      case "body": return Array.isArray(value) ? { ...s, body: { ...s.body, p: onPaper(value) } } : s;
      case "spin": return isNum(value) ? { ...s, body: { ...s.body, a: anglesIn(value) } } : s;
      case "fit": {
        // The zero line goes along the arm from which the other lies above the protractor.
        const first = turn(s.angle.a - s.angle.b) <= 180 ? s.angle.a : s.angle.b;
        return { ...s, body: { p: s.angle.p, a: first } };
      }
      case "newAngle": {
        const a = anglesIn(Math.random() * 40 - 20);
        const size = 15 + Math.floor(Math.random() * 151);
        return { ...s, angle: { p: [9.5, 9], a, b: anglesIn(a - size) }, body: { p: [4, 11], a: 0 }, reading: false };
      }
      case "reading": return { ...s, reading: value };
      default: return s;
    }
  },
  controls: (s, w) => {
    const all = [{ id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["compass", "line", "protractor"].map((id) => ({ id, label: w(id) })) }];
    if (s.mode === "protractor") {
      return [...all,
        { id: "arms", type: "step", label: w("arms"), value: Math.round(angleOf(s.angle)), min: 0, max: 180 },
        { id: "fit", type: "button", label: w("fit") },
        { id: "newAngle", type: "button", label: w("newAngle"), icon: PiDiceFiveBold },
        { id: "reading", type: "toggle", label: w("reading"), value: s.reading },
      ];
    }
    return [...all,
      s.mode === "compass" && { id: "grip", type: "choice", label: w("grip"), value: s.grip, options: ["draw", "open"].map((id) => ({ id, label: w(id) })) },
      s.mode === "compass" && { id: "radius", type: "step", label: w("radius"), value: s.r, min: 0.5, max: 9, step: 0.5 },
      s.mode === "compass" && { id: "circle", type: "button", label: w("circle"), icon: PiCircleBold, disabled: s.items.length >= MOST },
      { id: "guide", type: "choice", label: w("guide"), value: s.guide ?? "none", options: [{ id: "none", label: w("none") }, ...Object.keys(guides).map((id) => ({ id, label: w(id) }))] },
      s.guide && { id: "next", type: "button", label: w("next"), main: true, disabled: s.step > 2 },
      { id: "sizes", type: "toggle", label: w("sizes"), value: s.sizes },
      { id: "dropLast", type: "button", label: w("dropLast"), icon: PiTrashBold, disabled: !s.items.length },
      { id: "clear", type: "button", label: w("clear"), icon: PiEraserBold, confirm: w("clearAsk"), disabled: !s.items.length },
    ];
  },
};
const angleOf = ({ p, a, b }) => angleAt(polar(p, 1, a), p, polar(p, 1, b));

const px = ([x, y]) => [x * CM, y * CM];

function Protractor({ p, a }) {
  const r = 5 * CM;
  const [x, y] = px(p);
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <path d={`M${-r - 8},16V0A${r + 8},${r + 8} 0 0 1 ${r + 8},0V16Z`} fill="rgb(var(--brand-100))" fillOpacity="0.55" stroke="rgb(var(--brand-700))" strokeWidth="2" />
      <path d={`M${-r * 0.5},0A${r * 0.5},${r * 0.5} 0 0 1 ${r * 0.5},0`} fill="none" stroke="rgb(var(--brand-700))" strokeOpacity="0.4" />
      <line x1={-r - 8} x2={r + 8} y1="0" y2="0" stroke="rgb(var(--brand-700))" strokeWidth="1.5" />
      <path d="M0,-9V9" stroke="rgb(var(--brand-900))" strokeWidth="2" />
      {Array.from({ length: 181 }, (_, n) => {
        const [c, s] = [Math.cos((n * Math.PI) / 180), -Math.sin((n * Math.PI) / 180)];
        const inner = r - (n % 10 === 0 ? 15 : n % 5 === 0 ? 11 : 6);
        return <line key={n} x1={c * r + c * 6} y1={s * r + s * 6} x2={c * inner} y2={s * inner} stroke="rgb(30 41 59)" strokeWidth={n % 10 === 0 ? 1.6 : 0.8} />;
      })}
      {Array.from({ length: 19 }, (_, n) => {
        const t = n * 10;
        const [c, s] = [Math.cos((t * Math.PI) / 180), -Math.sin((t * Math.PI) / 180)];
        return (
          <g key={n}>
            <text x={c * (r - 27)} y={s * (r - 27)} transform={`rotate(${90 - t} ${c * (r - 27)} ${s * (r - 27)})`} textAnchor="middle" fontSize="13.5" dy="4">{t}</text>
            <text x={c * (r - 47)} y={s * (r - 47)} transform={`rotate(${90 - t} ${c * (r - 47)} ${s * (r - 47)})`} textAnchor="middle" fontSize="11" dy="4" data-soft="">{180 - t}</text>
          </g>
        );
      })}
    </g>
  );
}

// The compass from the side: two legs to the hinge above them.
function Instrument({ needle, pencil, color }) {
  const [a, b] = [px(needle), px(pencil)];
  const d = far(a, b);
  const leg = Math.max(178, d * 0.62);
  const up = Math.sqrt(leg * leg - (d * d) / 4);
  let n = d ? [(b[1] - a[1]) / d, -(b[0] - a[0]) / d] : [0, -1];
  if (n[1] > 0) n = [-n[0], -n[1]];
  // Near the top of the paper the hinge hangs below.
  const h = [(a[0] + b[0]) / 2 + n[0] * up * 0.9, (a[1] + b[1]) / 2 + n[1] * up * 0.9];
  const part = (p, t) => [h[0] + (p[0] - h[0]) * t, h[1] + (p[1] - h[1]) * t];
  return (
    <g style={{ pointerEvents: "none" }} opacity="0.92">
      <line x1={h[0]} y1={h[1]} x2={h[0] + n[0] * 26} y2={h[1] + n[1] * 26} stroke="#334155" strokeWidth="9" strokeLinecap="round" />
      <line x1={h[0]} y1={h[1]} x2={part(a, 0.9)[0]} y2={part(a, 0.9)[1]} stroke="#94a3b8" strokeWidth="9" strokeLinecap="round" />
      <line x1={part(a, 0.88)[0]} y1={part(a, 0.88)[1]} x2={a[0]} y2={a[1]} stroke="#334155" strokeWidth="2.5" />
      <line x1={h[0]} y1={h[1]} x2={part(b, 0.72)[0]} y2={part(b, 0.72)[1]} stroke="#94a3b8" strokeWidth="9" strokeLinecap="round" />
      <line x1={part(b, 0.7)[0]} y1={part(b, 0.7)[1]} x2={part(b, 0.94)[0]} y2={part(b, 0.94)[1]} stroke={color} strokeWidth="8" />
      <line x1={part(b, 0.93)[0]} y1={part(b, 0.93)[1]} x2={b[0]} y2={b[1]} stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
      <circle cx={h[0]} cy={h[1]} r="11" fill="#cbd5e1" stroke="#334155" strokeWidth="3" />
    </g>
  );
}

export default function Compass() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const held = useRef(null);
  const [trace, setTrace] = useState(null);
  const [ruler, setRuler] = useState(null);
  const number = new Intl.NumberFormat(tool.locale, { maximumFractionDigits: 1 });
  const pencil = polar(s.needle, s.r, trace ? trace.from + trace.sweep : s.a);
  const arms = [polar(s.angle.p, 5.6, s.angle.a), polar(s.angle.p, 5.6, s.angle.b)];
  const size = angleOf(s.angle);
  const spinAt = polar(s.body.p, 5.75, s.body.a - 90);

  const point = (kind, at) => {
    const p = [at.x / CM, at.y / CM];
    if (kind === "down") {
      let part = null;
      if (s.mode === "compass") part = far(p, polar(s.needle, s.r, s.a)) < 0.8 ? "pencil" : far(p, s.needle) < 0.8 ? "needle" : null;
      else if (s.mode === "line") part = "line";
      else {
        const inBody = far(p, s.body.p) < 5.3 && turn(heading(s.body.p, p) - s.body.a) >= 176;
        part = far(p, arms[0]) < 0.8 ? "armA" : far(p, arms[1]) < 0.8 ? "armB" : far(p, spinAt) < 0.8 ? "spin" : far(p, s.angle.p) < 0.5 ? "corner" : inBody || far(p, s.body.p) < 0.8 ? "body" : null;
      }
      if (!part) return false;
      held.current = { part, from: p, last: heading(s.needle, p), sweep: 0, shift: part === "body" ? [s.body.p[0] - p[0], s.body.p[1] - p[1]] : [0, 0] };
      if (part === "line") setRuler({ a: snap(s.items, p), b: p });
      return undefined;
    }
    const now = held.current;
    if (!now) return undefined;
    if (kind === "move") {
      if (now.part === "needle") act("needle", snap(s.items, p, 0.3));
      else if (now.part === "line") setRuler((old) => old && { ...old, b: snap(s.items, p) });
      else if (now.part === "pencil") {
        if (s.grip === "open") act("pencil", { r: Math.abs(far(s.needle, p) - Math.round(far(s.needle, p) * 2) / 2) < 0.08 ? Math.round(far(s.needle, p) * 2) / 2 : far(s.needle, p), a: heading(s.needle, p) });
        else {
          const to = heading(s.needle, p);
          let step = turn(to - now.last);
          if (step > 180) step -= 360;
          now.last = to;
          now.sweep = clamp(now.sweep + step, -360, 360);
          setTrace({ from: s.a, sweep: now.sweep });
        }
      } else if (now.part === "corner") act("corner", p);
      else if (now.part === "body") act("body", far([p[0] + now.shift[0], p[1] + now.shift[1]], s.angle.p) < 0.35 ? s.angle.p : [p[0] + now.shift[0], p[1] + now.shift[1]]);
      else if (now.part === "spin") act("spin", heading(s.body.p, p) + 90);
      else act(now.part, heading(s.angle.p, p));
      return undefined;
    }
    held.current = null;
    if (now.part === "line" && ruler) act("line", ruler);
    if (now.part === "pencil" && trace) act("arc", trace);
    setRuler(null);
    setTrace(null);
    return undefined;
  };
  const last = [...s.items].reverse().find((one) => one.k === "arc" && one.r >= 0.5);
  const nudge = (p, dx, dy) => [p[0] + dx * 0.25, p[1] + dy * 0.25];
  const kindOf = size < 0.5 ? "zero" : Math.abs(size - 90) < 0.5 ? "right" : size < 90 ? "acute" : size > 179.5 ? "straight" : "obtuse";
  const marks = places(s.items);
  return (
    <Stage tool={tool} drag={{ x: "radius" }} controls={["mode", "guide", "next", "grip", "radius", "circle"]}>
      {!tool.watching && <Palette label={w("mode")} value={s.mode} onChange={(id) => act("mode", id)} options={[{ id: "compass", label: w("compass"), Icon: PiCompassBold }, { id: "line", label: w("line"), Icon: PiLineSegmentBold }, { id: "protractor", label: w("protractor"), Icon: HalfIcon }]} />}
      {s.guide && s.mode !== "protractor" && <p className="lab-verdict" role="status"><span>{s.step + 1}/4</span>{w(`${s.guide}${s.step}`)}</p>}
      <Canvas width={WIDE * CM} height={TALL * CM} label={w("paper")} className="lab-zoomtext" onPoint={tool.watching ? undefined : point}>
        <defs><pattern id="lab-cm" width={CM} height={CM} patternUnits="userSpaceOnUse"><path d={`M${CM},0H0V${CM}`} fill="none" stroke="#e8eef5" strokeWidth="1.2" /></pattern></defs>
        <rect width={WIDE * CM} height={TALL * CM} fill="url(#lab-cm)" />
        {s.mode !== "protractor" && (
          <>
            {s.items.map((one, n) => one.k === "arc"
              ? <path key={n} d={arcPath(px([one.x, one.y]), one.r * CM, one.from, one.sweep)} fill={one.r < 0.2 ? one.c : "none"} stroke={one.c} strokeWidth="3.2" strokeLinecap="round" />
              : <line key={n} x1={one.a[0] * CM} y1={one.a[1] * CM} x2={one.b[0] * CM} y2={one.b[1] * CM} stroke={one.c} strokeWidth="3.2" strokeLinecap="round" />)}
            {s.sizes && s.items.filter((one) => one.k === "line" && far(one.a, one.b) >= 1).slice(0, 14).map((one, n) => {
              const [[ax, ay], [bx, by]] = [px(one.a), px(one.b)];
              let angle = heading([ax, ay], [bx, by]);
              if (angle > 90 && angle <= 270) angle -= 180;
              return <text key={n} transform={`translate(${ax * 0.7 + bx * 0.3} ${ay * 0.7 + by * 0.3}) rotate(${angle})`} dy="-8" textAnchor="middle" fontSize="14" stroke="#fff" strokeWidth="4" paintOrder="stroke">{number.format(far(one.a, one.b))} cm</text>;
            })}
            {marks.map((p, n) => <circle key={n} cx={p[0] * CM} cy={p[1] * CM} r="3.6" fill="#0f172a" />)}
            {ruler && <line x1={ruler.a[0] * CM} y1={ruler.a[1] * CM} x2={ruler.b[0] * CM} y2={ruler.b[1] * CM} stroke={s.color} strokeWidth="3.2" strokeDasharray="8 6" />}
            {ruler && <text x={ruler.b[0] * CM + 14} y={ruler.b[1] * CM - 12} fontSize="16">{number.format(far(ruler.a, ruler.b))} cm</text>}
          </>
        )}
        {s.mode === "compass" && (
          <>
            {trace && <path d={arcPath(px(s.needle), s.r * CM, trace.from, trace.sweep)} fill="none" stroke={s.color} strokeWidth="3.5" strokeLinecap="round" />}
            {s.sizes && <line x1={s.needle[0] * CM} y1={s.needle[1] * CM} x2={pencil[0] * CM} y2={pencil[1] * CM} stroke="#64748b" strokeWidth="1.5" strokeDasharray="5 5" />}
            <Instrument needle={s.needle} pencil={pencil} color={s.color} />
            {s.sizes && <text x={((s.needle[0] + pencil[0]) / 2) * CM} y={((s.needle[1] + pencil[1]) / 2) * CM + 20} fontSize="16" textAnchor="middle" stroke="#fff" strokeWidth="5" paintOrder="stroke">r = {number.format(s.r)} cm</text>}
            <Handle x={s.needle[0] * CM} y={s.needle[1] * CM} label={w("needle")} onKey={(dx, dy) => act("needle", nudge(s.needle, dx, dy))}><circle r="24" fill="transparent" /><circle r="7" fill="#fff" stroke="#0f172a" strokeWidth="3" /></Handle>
            <Handle x={pencil[0] * CM} y={pencil[1] * CM} label={w("pencil")} onKey={(dx, dy) => (s.grip === "draw" ? dx && act("arc", { from: s.a, sweep: dx * 15 }) : dy ? act("radius", s.r - dy * 0.5) : act("pencil", { r: s.r, a: s.a + dx * 5 }))}><circle r="24" fill="transparent" /><circle r="11" fill={s.color} stroke="#fff" strokeWidth="3" /></Handle>
          </>
        )}
        {s.mode === "protractor" && (
          <>
            {arms.map((p, n) => <line key={n} x1={s.angle.p[0] * CM} y1={s.angle.p[1] * CM} x2={p[0] * CM} y2={p[1] * CM} stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />)}
            <AngleMark angle={s.angle} size={size} />
            <Protractor p={s.body.p} a={s.body.a} />
            {s.reading && <text {...(([x, y]) => ({ x: x * CM, y: y * CM + 8 }))(polar(s.angle.p, 1.9, middle(s.angle)))} fontSize="24" textAnchor="middle" stroke="#fff" strokeWidth="6" paintOrder="stroke">{Math.round(size)}°</text>}
            <Handle x={s.body.p[0] * CM} y={s.body.p[1] * CM} label={w("body")} onKey={(dx, dy) => act("body", nudge(s.body.p, dx, dy))}><circle r="8" fill="#fff" stroke="rgb(var(--brand-700))" strokeWidth="3" /></Handle>
            <Handle x={spinAt[0] * CM} y={spinAt[1] * CM} label={w("spin")} onKey={(dx) => act("spin", s.body.a + dx)}><circle r="14" fill="rgb(var(--brand-600))" stroke="#fff" strokeWidth="3" /><path d="M-6,1A6,6 0 1 1 0,6M-9,-2L-6,2L-2,-2" fill="none" stroke="#fff" strokeWidth="2" /></Handle>
            <Handle x={s.angle.p[0] * CM} y={s.angle.p[1] * CM} label={w("corner")} onKey={(dx, dy) => act("corner", nudge(s.angle.p, dx, dy))}><circle r="6" fill="#0f172a" stroke="#fff" strokeWidth="2" /></Handle>
            {arms.map((p, n) => <Handle key={n} x={p[0] * CM} y={p[1] * CM} label={w("arm")} onKey={(dx, dy) => act(n ? "armB" : "armA", s.angle[n ? "b" : "a"] + (dx || dy))}><circle r="24" fill="transparent" /><circle r="12" fill={COLORS[n ? 1 : 0]} stroke="#fff" strokeWidth="3" /></Handle>)}
          </>
        )}
      </Canvas>
      {s.mode === "protractor" ? s.reading && <p className="lab-title" role="status">{w(kindOf)}: {Math.round(size)}°</p> : s.sizes && last && (
        <dl className="lab-facts" data-slim="">
          <div><dt>{w("r")}</dt><dd>{number.format(last.r)} <small>cm</small></dd></div>
          {Math.abs(last.sweep) === 360 ? (
            <>
              <div><dt>{w("d")}</dt><dd>{number.format(last.r * 2)} <small>cm</small></dd></div>
              <div><dt>{w("c")} (2πr)</dt><dd>{number.format(2 * Math.PI * last.r)} <small>cm</small></dd></div>
              <div><dt>{w("a")} (πr²)</dt><dd>{number.format(Math.PI * last.r ** 2)} <small>cm²</small></dd></div>
            </>
          ) : (
            <>
              <div><dt>{w("central")}</dt><dd>{number.format(Math.abs(last.sweep))}°</dd></div>
              <div><dt>{w("arcLong")}</dt><dd>{number.format((Math.abs(last.sweep) / 180) * Math.PI * last.r)} <small>cm</small></dd></div>
            </>
          )}
        </dl>
      )}
      {!tool.watching && s.mode !== "protractor" && (
        <div className="lab-row">
          <Controls tool={tool} only={["grip", "radius", "circle"]} />
          <Swatches value={s.color} onChange={(c) => act("color", c)} />
          <Pick tool={tool} id="guide" />
          <Controls tool={tool} only={["next"]} />
        </div>
      )}
      {!tool.watching && <p className="tool-hint">{w(`${s.mode}Hint`)}</p>}
    </Stage>
  );
}
const middle = ({ a, b }) => { const d = turn(b - a); return d > 180 ? a - (360 - d) / 2 : a + d / 2; };
function AngleMark({ angle, size }) {
  const d = turn(angle.b - angle.a);
  const p = px(angle.p);
  if (Math.abs(size - 90) < 0.5) {
    const [q, r, t] = [polar(p, 24, angle.a), polar(p, 24 * Math.SQRT2, middle(angle)), polar(p, 24, angle.b)];
    return <path d={`M${q}L${r}L${t}`} fill="none" stroke={COLORS[4]} strokeWidth="3" />;
  }
  return <path d={arcPath(p, 34, angle.a, d > 180 ? d - 360 : d)} fill="none" stroke={COLORS[4]} strokeWidth="3" />;
}
function HalfIcon(props) {
  return <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" {...props}><path d="M2.5,18A9.5,9.5 0 0 1 21.5,18ZM12,18v-3M12,8.5v2M6,11.5l1.3,1.3M18,11.5l-1.3,1.3" /></svg>;
}
