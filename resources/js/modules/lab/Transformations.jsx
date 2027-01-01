/* eslint-disable react-refresh/only-export-components */
import "./studioarts.css";
import { useRef } from "react";
import { PiArrowBendDownRightBold, PiEyeSlashBold, PiPlayBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { ease, goodTravel, partOf, stay, travel, travelling } from "./artsTime";
import { clamp, oneOf, range, settings, within } from "./science.logic";
import { Arrow, Facts, Lab, T, useNumber, useRedraw } from "./scienceParts";
import { areaOf, flipped, mapPoint, ruleOf, shapes } from "./transformations.logic";

const words = {
  kind: ["Dönüşüm", "Transformation"], slide: ["Öteleme", "Translation"], reflect: ["Yansıma", "Reflection"], turn: ["Dönme", "Rotation"], grow: ["Ölçekleme", "Enlargement"],
  shape: ["Şekil", "Shape"], triangle: ["Dik Üçgen", "Right Triangle"], ell: ["L Şekli", "L Shape"], flag: ["Bayrak", "Flag"], arrow: ["Ok", "Arrow"], trapezoid: ["Yamuk", "Trapezium"],
  dx: ["Yatay Öteleme", "Move Across"], dy: ["Dikey Öteleme", "Move Up"], axis: ["Yansıma Doğrusu", "Mirror Line"], x: ["x Ekseni", "x Axis"], y: ["y Ekseni", "y Axis"], xy: ["y = x Doğrusu", "Line y = x"], angle: ["Dönme Açısı (°)", "Angle Of Turn (°)"], factor: ["Ölçek Katsayısı", "Scale Factor"], cx: ["Merkez x", "Centre x"], cy: ["Merkez y", "Centre y"],
  play: ["Canlandır", "Animate"], hide: ["Görüntüyü Gizle", "Hide The Image"], carryOn: ["Görüntüden Devam Et", "Go On From The Image"],
  rule: ["Kural", "Rule"], center: ["Merkez: ({x}, {y})", "Centre: ({x}, {y})"], sides: ["Kenar Uzunlukları", "Side Lengths"], area: ["Alan", "Area"], sense: ["Köşelerin Yönü", "Order Of Corners"], same: ["Değişmez", "Unchanged"], times: ["{n} Katı", "{n} Times"], turns: ["Tersine Döner", "Reversed"],
  slideText: ["Şekil dönmeden ve boyutu değişmeden kayar; her köşe aynı yönde, aynı miktarda ilerler.", "The shape slides without turning; every corner moves by the same amount in the same direction."], reflectText: ["Her köşe, yansıma doğrusuna aynı uzaklıkta karşı tarafa geçer.", "Every corner goes to the other side, as far from the mirror line as before."], turnText: ["Her köşe, merkeze uzaklığını koruyarak aynı açıyla döner.", "Every corner turns by the same angle and keeps its distance from the centre."], growText: ["Her köşenin merkeze uzaklığı ölçek katsayısı ile çarpılır. Şekil benzer kalır.", "The distance of every corner from the centre is multiplied by the scale factor. The shape stays similar."],
  guess: ["Görüntü nerede olacak?", "Where will the image be?"], guessText: ["Önce tahmin edin, sonra canlandırın.", "Guess first, then animate."], scene: ["Koordinat düzleminde {name}", "{name} on the coordinate plane"], tip: ["Ötelemenin ucu", "End of the move"], centre: ["Dönüşüm merkezi", "Centre"], whole: ["Şekil", "Shape"],
  hint: ["Mavi şekli, öteleme okunun ucunu ve kırmızı merkezi sürükleyebilirsiniz.", "You can drag the blue shape, the tip of the arrow and the red centre."], note: ["Pozitif dönme açısı saat yönünün tersinedir. Kesirli koordinatlar bir ondalık basamağa yuvarlanır. Görüntü, çizilen bölgenin dışına taşabilir. Ölçek katsayısı 1'den küçükse şekil küçülür.", "A positive angle turns anticlockwise. Coordinates are rounded to one decimal. The image may leave the part of the plane that is drawn. A scale factor below 1 makes the shape smaller."],
};
const TIME = 2;
const [NX, NY, U] = [11, 6, 32];
const fields = settings({ kind: oneOf("slide", "reflect", "turn", "grow"), shape: oneOf(...Object.keys(shapes)), dx: range(-12, 12), dy: range(-8, 8), axis: oneOf("x", "y", "xy"), turn: range(-270, 270, 15), factor: range(0.5, 3, 0.5), cx: range(-NX, NX), cy: range(-NY, NY) });
const good = (points) => Array.isArray(points) && points.length >= 3 && points.length <= 8 && points.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => within(v, -40, 40)));
const shift = (points, dx, dy) => points.map(([x, y]) => [x + dx, y + dy]);
const inside = (points) => points.every(([x, y]) => Math.abs(x) <= NX && Math.abs(y) <= NY);
const imageOf = (s, t = 1) => s.points.map((p) => mapPoint(s, p, t));
export const def = {
  id: "transformations",
  words,
  initial: () => ({ kind: "turn", shape: "flag", points: shapes.flag, dx: -8, dy: -5, axis: "y", turn: 90, factor: 2, cx: 0, cy: 0, ...stay({ way: 1 }, 1) }),
  check: (s) => (fields.check(s) && good(s.points) && goodTravel(s) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "play": return travel(s, 1, serverNow(), TIME, 0);
      case "hide": return stay(s, 0);
      case "carryOn": { const points = imageOf(s); return inside(points) ? stay({ ...s, points }, 0) : s; }
      case "place": {
        const [by, up] = [Math.round(value?.dx), Math.round(value?.dy)];
        const points = Number.isFinite(by) && Number.isFinite(up) && (by || up) ? shift(s.points, by, up) : s.points;
        return points !== s.points && inside(points) ? { ...s, points } : s;
      }
      case "shape": return Object.hasOwn(shapes, value) ? { ...s, shape: value, points: shapes[value] } : s;
      case "angle": return fields.put(s, "turn", value);
      case "turn": return s;
      case "kind": { const next = fields.put(s, action, value); return next === s ? s : stay(next, 1); }
      default: { const next = fields.put(s, action, typeof value === "number" && action !== "factor" ? Math.round(value) : value); return next === s || s.clock.at === 1 ? next : stay(next, 1); }
    }
  },
  controls(s, w) {
    const center = s.kind === "turn" || s.kind === "grow";
    return [
      { id: "play", type: "button", label: w("play"), icon: PiPlayBold, main: true },
      { id: "hide", type: "button", label: w("hide"), icon: PiEyeSlashBold, disabled: s.clock.at === 0 && s.clock.since === null },
      { id: "carryOn", type: "button", label: w("carryOn"), icon: PiArrowBendDownRightBold, disabled: !inside(imageOf(s)) },
      ...fields.controls(s, w, ["kind", "shape", s.kind === "reflect" && "axis", s.kind === "slide" && "dx", s.kind === "slide" && "dy"]),
      s.kind === "turn" && { id: "angle", type: "step", label: w("angle"), value: s.turn, min: -270, max: 270, step: 15 },
      ...fields.controls(s, w, [s.kind === "grow" && "factor", center && "cx", center && "cy"]),
    ];
  },
};
const X = (x) => 360 + x * U;
const Y = (y) => 202 - y * U;
const line = (points) => points.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ");
const letters = "ABCDEFGH";

export default function Transformations() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const plain = useNumber(tool);
  const number = (...args) => plain(...args).replace("-", "−");
  const now = serverNow();
  useRedraw(travelling(s, now, TIME));
  const t = partOf(s, now, TIME);
  const image = imageOf(s, ease(t));
  const end = imageOf(s);
  const held = useRef(null);
  const middle = (points) => [points.reduce((sum, [x]) => sum + x, 0) / points.length, points.reduce((sum, [, y]) => sum + y, 0) / points.length];
  const [mx, my] = middle(s.points);
  const center = s.kind === "turn" || s.kind === "grow";
  const drag = (kind, p) => {
    const at = { x: (p.x - 360) / U, y: (202 - p.y) / U };
    if (kind === "down") {
      const near = (x, y) => Math.hypot(at.x - x, at.y - y) < 1;
      const box = s.points.map(([x]) => x).concat(s.points.map(([, y]) => y));
      const n = s.points.length;
      const over = at.x > Math.min(...box.slice(0, n)) - 0.4 && at.x < Math.max(...box.slice(0, n)) + 0.4 && at.y > Math.min(...box.slice(n)) - 0.4 && at.y < Math.max(...box.slice(n)) + 0.4;
      const what = center && near(s.cx, s.cy) ? "center" : s.kind === "slide" && near(mx + s.dx, my + s.dy) ? "tip" : over ? "shape" : null;
      if (!what) return false;
      held.current = { what, x: at.x, y: at.y };
      return undefined;
    }
    if (kind !== "move") return undefined;
    const h = held.current;
    if (h.what === "center") { act("cx", clamp(at.x, -NX, NX)); act("cy", clamp(at.y, -NY, NY)); return undefined; }
    if (h.what === "tip") { act("dx", at.x - mx); act("dy", at.y - my); return undefined; }
    const [dx, dy] = [Math.round(at.x - h.x), Math.round(at.y - h.y)];
    if ((dx || dy) && inside(shift(s.points, dx, dy))) { act("place", { dx, dy }); held.current = { ...h, x: h.x + dx, y: h.y + dy }; }
    return undefined;
  };
  const rule = ruleOf(s, number);
  const k = s.kind === "grow" ? s.factor : 1;
  const names = (points, dash, color) => points.map(([x, y], n) => { const [cx, cy] = middle(points); const far = Math.hypot(x - cx, y - cy) || 1; return <T key={n} x={X(x) + ((x - cx) / far) * 17} y={Y(y) - ((y - cy) / far) * 17 + 6} size="s" halo color={color} style={{ fontWeight: 800 }}>{letters[n]}{dash}</T>; });
  const mirror = { x: [-NX, 0, NX, 0], y: [0, -NY, 0, NY], xy: [-NY, -NY, NY, NY] }[s.axis];
  return (
    <Lab tool={tool} more={["shape", "cx", "cy"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{w(t === 0 ? "guess" : s.kind)}</b><span>{w(t === 0 ? "guessText" : `${s.kind}Text`)}</span></p>
      <Canvas width={720} height={404} label={w("scene", { name: w(s.shape) })} onPoint={tool.watching ? undefined : drag}>
        <defs><clipPath id="lab-ar-plane"><rect x="2" y="2" width="716" height="400" rx="14" /></clipPath></defs>
        <path d={`${Array.from({ length: NX * 2 + 1 }, (_, n) => `M${X(n - NX)} ${Y(NY)}V${Y(-NY)}`).join("")}${Array.from({ length: NY * 2 + 1 }, (_, n) => `M${X(-NX)} ${Y(n - NY)}H${X(NX)}`).join("")}`} stroke="#e2e8f0" strokeWidth="1.5" />
        <Arrow x1={4} x2={716} y1={Y(0)} y2={Y(0)} color="#64748b" width={2.5} /><Arrow x1={X(0)} x2={X(0)} y1={400} y2={4} color="#64748b" width={2.5} />
        {[-10, -5, 5, 10].map((n) => <T key={n} x={X(n)} y={Y(0) + 18} size="s" soft halo className="lab-sc-wide">{number(n)}</T>)}{[-5, 5].map((n) => <T key={n} x={X(0) - 8} y={Y(n) + 5} anchor="end" size="s" soft halo className="lab-sc-wide">{number(n)}</T>)}
        <T x="704" y={Y(0) - 12} size="s">x</T><T x={X(0) + 16} y="20" size="s">y</T>
        <g clipPath="url(#lab-ar-plane)">
          {s.kind === "reflect" && <line x1={X(mirror[0])} y1={Y(mirror[1])} x2={X(mirror[2])} y2={Y(mirror[3])} stroke="#dc2626" strokeWidth="5" strokeDasharray="14 8" />}
          {t > 0 && s.points.map((p, n) => {
            if (s.kind === "turn") { const far = Math.hypot(p[0] - s.cx, p[1] - s.cy); const sweep = s.turn * ease(t); return far > 0.1 && Math.abs(sweep) > 1 && n < 4 && <path key={n} d={`M${X(p[0])} ${Y(p[1])}A${far * U} ${far * U} 0 ${Math.abs(sweep) > 180 ? 1 : 0} ${sweep > 0 ? 0 : 1} ${X(image[n][0])} ${Y(image[n][1])}`} fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="6 5" />; }
            const from = s.kind === "grow" ? [s.cx, s.cy] : p;
            return <line key={n} x1={X(from[0])} y1={Y(from[1])} x2={X(image[n][0])} y2={Y(image[n][1])} stroke="#f59e0b" strokeWidth="2" strokeDasharray="6 5" />;
          })}
          <polygon points={line(s.points)} fill="#3b82f6" fillOpacity=".4" stroke="#1d4ed8" strokeWidth="4" strokeLinejoin="round" style={{ cursor: "grab" }} />
          {t > 0 && <polygon points={line(image)} fill="#ec4899" fillOpacity=".42" stroke="#be185d" strokeWidth="4" strokeLinejoin="round" />}
          {names(s.points, "", "#1e40af")}{t >= 1 && names(end, "′", "#9d174d")}
        </g>
        {s.kind === "slide" && <><Arrow x1={X(mx)} y1={Y(my)} x2={X(mx + s.dx)} y2={Y(my + s.dy)} color="#dc2626" width={5} head={16} />{!tool.watching && <Handle x={X(mx + s.dx)} y={Y(my + s.dy)} label={w("tip")} onKey={(dx, dy) => act(dx ? "dx" : "dy", dx ? s.dx + dx : s.dy - dy)}><circle r="16" fill="#dc2626" fillOpacity=".18" /></Handle>}</>}
        {center && (tool.watching ? <circle cx={X(s.cx)} cy={Y(s.cy)} r="9" fill="#dc2626" stroke="#fff" strokeWidth="3" /> : <Handle x={X(s.cx)} y={Y(s.cy)} r={10} fill="#dc2626" label={w("centre")} onKey={(dx, dy) => act(dx ? "cx" : "cy", dx ? s.cx + dx : s.cy - dy)} />)}
      </Canvas>
      <div className="lab-ar-points" dir="ltr">{s.points.map((p, n) => <span key={n}><b>{letters[n]}</b>({number(p[0])}; {number(p[1])}){t >= 1 && <> → <b data-image>{letters[n]}′</b>({number(end[n][0])}; {number(end[n][1])})</>}</span>)}</div>
      <Facts items={[{ label: w("rule"), value: rule ? `(x, y) → ${rule}` : w("center", { x: number(s.cx), y: number(s.cy) }) }, { label: w("sides"), value: k === 1 ? w("same") : w("times", { n: number(k) }) }, { label: w("area"), value: k === 1 ? `${number(areaOf(s.points))} · ${w("same")}` : `${number(areaOf(s.points))} → ${number(areaOf(end), 2)} (${w("times", { n: number(k * k, 2) })})` }, { label: w("sense"), value: w(flipped(s.points, end) ? "turns" : "same") }]} />
    </Lab>
  );
}
