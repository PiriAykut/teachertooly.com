/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newhumanities.css";
import { useRef } from "react";
import { PiArrowLeftBold, PiArrowRightBold } from "react-icons/pi";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { boxOf, camera, HEIGHT, limits, pathOf, spread, WIDTH } from "./perspective.logic";
import { clamp, flag, oneOf, settings, within } from "./science.logic";
import { Lab, T } from "./scienceParts";
import { pick } from "../../words";

const words = {
  mode: ["Perspektif", "Perspective"], 1: ["Tek Kaçışlı", "One-Point"], 2: ["İki Kaçışlı", "Two-Point"], 3: ["Üç Kaçışlı", "Three-Point"], scene: ["Çizim", "Scene"], street: ["Sokak", "Street"], boxes: ["Kutular", "Boxes"],
  lines: ["Kaçış Çizgileri", "Guide Lines"], clear: ["İçi Görünsün", "See Through"], view: ["Bakış", "View"], above: ["Yukarıdan", "From Above"], below: ["Aşağıdan", "From Below"], step: ["Çizim Adımı", "Drawing Step"], nextStep: ["Sonraki Adım", "Next Step"], prevStep: ["Önceki Adım", "Previous Step"],
  horizon: ["Ufuk Çizgisi", "Horizon Line"], vp: ["Kaçış Noktası", "Vanishing Point"], vpShort: ["KN", "VP"], drawing: ["Perspektif çizimi: {n}", "Perspective drawing: {n}"], moveHorizon: ["Ufuk çizgisini taşı", "Move the horizon line"], moveVp: ["{n}. kaçış noktasını taşı", "Move vanishing point {n}"], moveBox: ["Çizimi taşı", "Move the drawing"],
  s1: ["1. Ufuk çizgisini çizin. Bu çizgi göz hizasıdır.", "1. Draw the horizon line. It is at the height of the eye."], s2: ["2. Kaçış noktasını ufuk çizgisine koyun. Üçüncü nokta ufkun dışındadır.", "2. Put the vanishing point on the horizon line. A third one lies off it."],
  s3: ["3. Ön yüzü ya da en yakın kenarı çizin.", "3. Draw the front side, or the nearest edge."], s4: ["4. Köşelerden kaçış noktasına ince çizgiler çekin.", "4. Draw thin lines from the corners to the vanishing point."], s5: ["5. Derinliği belirleyip kenarları kalınlaştırın.", "5. Choose the depth and make the edges bold."], s6: ["6. Işık ve gölge ekleyin: çizim hacim kazanır.", "6. Add light and shade: the drawing gets its volume."],
  t1: ["Ön yüzler bize dönüktür; derinliğe giden bütün çizgiler tek noktada birleşir.", "Front sides face us; every line going into the depth meets in one point."], t2: ["Köşeden bakarız: iki yüzün yatay çizgileri iki ayrı noktada birleşir, düşeyler düşey kalır.", "We look at a corner: the level lines of the two sides meet in two points; uprights stay upright."], t3: ["Çok yüksekten ya da çok alçaktan bakarız: düşey çizgiler de üçüncü bir noktada birleşir.", "We look from very high or very low: the uprights meet too, in a third point."],
  high: ["Göz hizası yüksek (kuş bakışı)", "High eye level (bird's view)"], middle: ["Göz hizası ortada", "Eye level in the middle"], low: ["Göz hizası alçak (karınca bakışı)", "Low eye level (ant's view)"],
  hint: ["Ufuk çizgisini, kaçış noktalarını ve yapının yakın köşesini sürükleyin.", "Drag the horizon line, the vanishing points and the near corner of the building."], note: ["Çizim gerçek bir göz konumuna göre hesaplanır; kaçış noktaları birbirine çok yaklaştırılırsa yapılar geniş açılı objektifteki gibi çarpık görünür. Kâğıtta bunu önlemek için noktalar sayfanın kenarına, hatta dışına konur.", "The drawing is worked out for a real position of the eye; with vanishing points close together buildings look stretched, as through a wide-angle lens. On paper the points are put at the edge of the sheet or even outside it to avoid this."],
};
const fields = settings({ mode: oneOf(1, 2, 3), scene: oneOf("street", "boxes"), lines: flag, clear: flag, view: oneOf("above", "below") });
// Where everything stands when a kind of perspective is opened.
const layout = (mode, view = "above", scene = "street") => ({
  1: { horizon: 205, left: 400, right: 720, third: [380, 440], corner: scene === "street" ? [380, 440] : [150, 400] },
  2: { horizon: 220, left: 64, right: 724, third: [380, 440], corner: [360, scene === "street" ? 410 : 390] },
  3: view === "above" ? { horizon: 62, left: 64, right: 720, third: [390, 448], corner: [390, 318] } : { horizon: 405, left: 64, right: 720, third: [390, 24], corner: [390, 432] },
}[mode]);
const inside = ([x, y]) => [Math.round(clamp(x, 40, WIDTH - 40)), Math.round(clamp(y, 40, HEIGHT - 20))];
const point = (p, [a, b]) => Array.isArray(p) && p.length === 2 && within(p[0], ...a) && within(p[1], ...b);
// The third point stays on its side of the horizon, well away from it.
const settle = (s) => {
  const gap = 150;
  const y = s.view === "above" ? clamp(s.third[1], Math.min(limits.third[1], s.horizon + gap), limits.third[1]) : clamp(s.third[1], limits.third[0], Math.max(limits.third[0], s.horizon - gap));
  return { ...s, third: [s.third[0], y] };
};
export const def = {
  id: "perspective",
  words,
  initial: () => ({ mode: 2, scene: "street", view: "above", lines: true, clear: false, step: 6, ...layout(2) }),
  check: (s) => (fields.check(s) && Number.isInteger(s.step) && within(s.step, 1, 6) && within(s.horizon, ...limits.horizon) && within(s.left, ...limits.x) && within(s.right, ...limits.x) && (s.mode === 1 || s.right - s.left >= 120)
    && point(s.third, [limits.x, limits.third]) && point(s.corner, [[40, WIDTH - 40], [40, HEIGHT - 20]]) ? s : null),
  reduce(s, action, value) {
    const number = Number.isFinite(value);
    switch (action) {
      case "mode": case "scene": case "view": { const next = fields.put(s, action, value); return next === s ? s : { ...next, ...layout(next.mode, next.view, next.scene) }; }
      case "horizon": return number ? settle({ ...s, horizon: Math.round(clamp(value, s.mode === 3 && s.view === "below" ? 200 : limits.horizon[0], s.mode === 3 && s.view === "above" ? 270 : limits.horizon[1])) }) : s;
      case "left": return number ? { ...s, left: Math.round(clamp(value, limits.x[0], s.mode === 1 ? limits.x[1] : s.right - 120)) } : s;
      case "right": return number ? { ...s, right: Math.round(clamp(value, s.left + 120, limits.x[1])) } : s;
      case "third": return Array.isArray(value) && value.length === 2 && value.every(Number.isFinite) ? settle({ ...s, third: [Math.round(clamp(value[0], ...limits.x)), Math.round(value[1])] }) : s;
      case "corner": return Array.isArray(value) && value.length === 2 && value.every(Number.isFinite) ? { ...s, corner: inside(value) } : s;
      case "step": return number ? { ...s, step: Math.round(clamp(value, 1, 6)) } : s;
      case "nextStep": return s.step === 6 ? { ...s, step: 1, scene: "boxes", ...(s.scene === "boxes" ? {} : layout(s.mode, s.view, "boxes")) } : { ...s, step: s.step + 1 };
      case "prevStep": return s.step > 1 ? { ...s, step: s.step - 1 } : s;
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["mode", "scene", s.mode === 3 && "view"]),
    { id: "prevStep", type: "button", label: w("prevStep"), icon: PiArrowLeftBold, disabled: s.step === 1 }, { id: "nextStep", type: "button", label: s.step === 6 ? pick(["Adım Adım Çiz", "Draw It Step By Step"], w.site ?? w.lang) : w("nextStep"), icon: PiArrowRightBold, main: true },
    ...fields.controls(s, w, ["lines", s.scene === "boxes" && "clear"]),
    { id: "horizon", type: "step", label: w("horizon"), value: s.horizon, min: limits.horizon[0], max: limits.horizon[1], step: 5 },
  ],
};

// --- Drawing --------------------------------------------------------------
const mix = (hex, k) => `#${[1, 3, 5].map((n) => { const v = parseInt(hex.slice(n, n + 2), 16); return Math.round(clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255)).toString(16).padStart(2, "0"); }).join("")}`;
const light = { front: 0, left: 0.16, right: -0.18, top: 0.42, bottom: -0.35, back: -0.1 };
const Poly = ({ points, fill, stroke = "none", width = 1, ...rest }) => <path d={pathOf(points)} fill={fill} stroke={stroke} strokeWidth={width} strokeLinejoin="round" {...rest} />;

// A house: floors of windows on the sides that are seen, a shop or a door below, an edge on top.
function House({ box, color, floors = 3, across = { front: 3, left: 3, right: 3 }, edge = 1.2, shop = null }) {
  if (!box) return null;
  const { seen, spot } = box;
  return (
    <g>
      {seen.map(({ side, points }) => {
        const wall = mix(color, light[side]);
        const on = spot(side);
        const rect = (u, v) => [on(u[0], v[0]), on(u[1], v[0]), on(u[1], v[1]), on(u[0], v[1])];
        if (side === "top" || side === "bottom") return <g key={side}><Poly points={points} fill={mix(color, side === "top" ? 0.5 : -0.4)} stroke={mix(color, -0.45)} width={edge} />{side === "top" && <Poly points={rect([0.1, 0.9], [0.1, 0.9])} fill={mix(color, 0.3)} />}</g>;
        const columns = across[side] ?? 3;
        return (
          <g key={side}>
            <Poly points={points} fill={wall} stroke={mix(color, -0.45)} width={edge} />
            <Poly points={rect([0, 1], [0.955, 1])} fill={mix(color, light[side] - 0.25)} />
            {spread(floors, 0.5).slice(1).flatMap(([v0, v1]) => spread(columns, 0.5).map(([u0, u1]) => <g key={`${u0}-${v0}`}><Poly points={rect([u0, u1], [v0, v1])} fill={side === "right" ? "#8fb9d8" : "#c3e4f7"} stroke={mix(color, 0.55)} width={edge} /><Poly points={rect([u0, u1], [v0 - 0.012, v0])} fill={mix(color, 0.6)} /></g>))}
            {shop ? <><Poly points={rect([0.08, 0.92], [0.02, (0.72 / floors)])} fill={side === "right" ? "#7fa9c6" : "#d3ecf9"} stroke={mix(color, -0.4)} width={edge} /><Poly points={rect([0.44, 0.56], [0, 0.72 / floors])} fill={mix(shop, -0.25)} />{spread(6, 0).map(([u0, u1], n) => <Poly key={u0} points={rect([0.05 + u0 * 0.9, 0.05 + u1 * 0.9], [0.72 / floors, 0.9 / floors])} fill={n % 2 ? "#fff" : mix(shop, light[side])} />)}</>
              : <><Poly points={rect([0.42, 0.58], [0, 0.66 / floors])} fill={mix(color, -0.55)} /><Poly points={rect([0.1, 0.3], [0.25 / floors, 0.7 / floors])} fill="#c3e4f7" stroke={mix(color, 0.55)} width={edge} /><Poly points={rect([0.7, 0.9], [0.25 / floors, 0.7 / floors])} fill="#c3e4f7" stroke={mix(color, 0.55)} width={edge} /></>}
          </g>
        );
      })}
    </g>
  );
}
const Tree = ({ put, at: [x, y, z], h = 1.5 }) => {
  const [low, high] = [put([x, y, z]), put([x, y + h, z])];
  if (low.near < 0.15 || high.near < 0.15) return null;
  const size = Math.hypot(high.x - low.x, high.y - low.y);
  const r = size * 0.33;
  return <g><ellipse cx={low.x + r * 0.3} cy={low.y} rx={r} ry={r * 0.22} fill="#0f172a" opacity=".16" /><path d={`M${low.x} ${low.y}L${high.x} ${high.y}`} stroke="#8a6036" strokeWidth={Math.max(0.8, size * 0.07)} /><circle cx={high.x} cy={high.y} r={r} fill="#4f9a54" /><circle cx={high.x - r * 0.45} cy={high.y + r * 0.4} r={r * 0.7} fill="#5cab60" /><circle cx={high.x - r * 0.25} cy={high.y - r * 0.3} r={r * 0.45} fill="#8fcf8b" opacity=".7" /></g>;
};

export default function Perspective() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const held = useRef(null);
  const { mode, horizon, left, right, third, corner } = s;
  const unit = mode === 3 ? (s.view === "above" ? 32 : 62) : mode === 2 && s.scene === "street" ? 82 : mode === 1 ? 66 : 86;
  // The street with one point: we stand in the middle of the road, which runs to the point.
  const put = camera({ mode, horizon, left, right, third, corner, unit });
  const points = [{ id: "left", at: [left, horizon] }, ...(mode > 1 ? [{ id: "right", at: [right, horizon] }] : []), ...(mode === 3 ? [{ id: "third", at: third }] : [])];
  const full = s.step === 6;
  const street = s.scene === "street" && full;

  const aim = (type, { x, y }) => {
    if (type === "down") {
      const near = points.find(({ at }) => Math.hypot(x - at[0], y - at[1]) < 30);
      held.current = near ? { id: near.id } : Math.hypot(x - corner[0], y - corner[1]) < 30 ? { id: "corner" } : Math.abs(y - horizon) < 20 ? { id: "horizon" } : null;
      return held.current ? undefined : false;
    }
    if (type === "up") held.current = null;
    else if (held.current?.id === "third" || held.current?.id === "corner") act(held.current.id, [x, y]);
    else if (held.current) act(held.current.id, held.current.id === "horizon" ? y : x);
    return undefined;
  };

  // --- what stands in the picture
  const size = mode === 1 ? [2.3, 1.7, 2.6] : mode === 2 ? [2.5, 2.2, 2.2] : [2, 3, 2];
  const main = boxOf(put, [0, 0, 0], size);
  let scene = null;
  let guides = []; // corners whose lines are drawn on to the vanishing points
  if (street) {
    if (mode === 1) {
      const row = [["#e7a77c", 2.6, 3], ["#9db8d6", 3.4, 4], ["#ecd08f", 2.3, 3], ["#c98f86", 3.1, 4], ["#a8c69b", 2.6, 3], ["#b9a5cf", 3.3, 4], ["#e3b98c", 2.5, 3]];
      const houses = row.flatMap(([color, h, floors], n) => [-1, 1].map((way) => { const pick = row[(n + (way > 0 ? 3 : 0)) % row.length]; return { way, z: n * 2.5, color: pick[0], h: way > 0 ? pick[1] : h, floors: way > 0 ? pick[2] : floors, shop: n % 2 === (way > 0 ? 0 : 1) ? ["#dc5050", "#2f8f83"][n % 2] : null, real: color }; }));
      const strip = (a, b, fill, y = 0) => { const near = [put([a, y, -1]), put([b, y, -1])]; const end = [put([b, y, 400]), put([a, y, 400])]; return <Poly points={[...near, ...end]} fill={fill} />; };
      guides = [[-3, 0, 0], [3, 0, 0], [-3, 2.6, 0], [3, row[3][1], 0]].map(put);
      scene = (
        <>
          {strip(-30, 30, "#bcd7a2")}{strip(-3.05, 3.05, "#dcd6cb")}{strip(-2, 2, "#7b8490")}{strip(-2.07, -1.96, "#f8fafc")}{strip(1.96, 2.07, "#f8fafc")}
          {Array.from({ length: 16 }, (_, n) => { const z = n * 1.5; return <Poly key={n} points={[put([-0.07, 0, z]), put([0.07, 0, z]), put([0.07, 0, z + 0.8]), put([-0.07, 0, z + 0.8])]} fill="#fff" />; })}
          {[...houses].reverse().map(({ way, z, color, h, floors, shop }) => <House key={`${way}-${z}`} box={boxOf(put, [way < 0 ? -5.6 : 3.1, 0, z + 0.1], [2.5, h, 2.2])} color={color} floors={floors} shop={shop} />)}
          {[6, 5, 4, 3, 2, 1, 0].flatMap((n) => [-2.55, 2.55].map((x) => <Tree key={`${x}-${n}`} put={put} at={[x, 0, n * 2.5 + 1.2]} h={1.15} />))}
        </>
      );
    } else if (mode === 2) {
      const end = 9;
      const quad = (x0, z0, x1, z1, fill) => <Poly points={[put([x0, 0, z0]), put([x1, 0, z0]), put([x1, 0, z1]), put([x0, 0, z1])]} fill={fill} />;
      const list = [[2.9, 0, "#9db8d6", 2.4, 2.6, 3, null], [5.9, 0, "#ecd08f", 2.6, 2.1, 3, "#2f8f83"], [8.8, 0, "#c98f86", 2.4, 2.8, 4, null], [0, 2.7, "#a8c69b", 2.6, 2.2, 3, "#8459b0"], [0, 5.7, "#b9a5cf", 2.6, 2.7, 4, null], [0, 8.7, "#e3b98c", 2.4, 2.2, 3, null]];
      guides = [[0, 0, 0], [0, 3, 0]].map(put);
      scene = (
        <>
          {quad(-0.55, -0.55, 40, end * 5, "#dcd6cb")}
          <Poly points={[put([-0.55, 0, -0.55]), put([40, 0, -0.55]), put([40, -0.1, -0.55]), put([-0.55, -0.1, -0.55])]} fill="#b9b3a7" /><Poly points={[put([-0.55, 0, -0.55]), put([-0.55, 0, 40]), put([-0.55, -0.1, 40]), put([-0.55, -0.1, -0.55])]} fill="#c9c3b7" />
          {list.map(([x, z, color, long, h, floors, shop], n) => ({ n, x, z, color, long, h, floors, shop, box: x ? boxOf(put, [x, 0, z], [long, h, 2.4]) : boxOf(put, [x, 0, z], [2.4, h, long]) })).sort((a, b) => (b.box?.depth ?? 0) - (a.box?.depth ?? 0)).map(({ n, box, color, floors, shop }) => <House key={n} box={box} color={color} floors={floors} shop={shop} />)}
          <House box={boxOf(put, [0, 0, 0], [2.5, 3, 2.3])} color="#e7a77c" floors={4} shop="#dc5050" />
          {[7.2, 4.4, 1.6].map((at) => <Tree key={`x${at}`} put={put} at={[at, 0, -0.35]} h={1.05} />)}{[7.2, 4.4, 1.6].map((at) => <Tree key={`z${at}`} put={put} at={[-0.35, 0, at]} h={1.05} />)}
        </>
      );
    } else {
      const up = s.view === "below";
      const list = [[3, 0, "#9db8d6", up ? 5 : 2.6, 5], [0, 3, "#ecd08f", up ? 4.4 : 2.1, 5], [3, 3, "#c98f86", up ? 5.6 : 2.9, 6]];
      guides = [[0, 0, 0], [0, up ? 5.4 : 3.2, 0], [2, up ? 5.4 : 3.2, 0], [0, up ? 5.4 : 3.2, 2]].map(put);
      const boxes = [[0, 0, "#e7a77c", up ? 5.4 : 3.2, 6], ...list].map(([x, z, color, h, floors]) => ({ x, z, color, floors, box: boxOf(put, [x, 0, z], [2, h, 2]) })).filter(({ box }) => box).sort((a, b) => b.box.depth - a.box.depth);
      const ground = (x0, z0, x1, z1, fill) => { const list4 = [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]].map(put); return list4.every(({ near }) => near > 0.1) && <Poly points={list4} fill={fill} />; };
      scene = (
        <>
          {!up && <>{ground(-0.5, -0.5, 30, 30, "#7b8490")}{[[0, 0], [3, 0], [0, 3], [3, 3], [6, 0], [0, 6], [6, 3], [3, 6]].map(([x, z]) => <g key={`${x}-${z}`}>{ground(x - 0.28, z - 0.28, x + 2.28, z + 2.28, x < 6 && z < 6 ? "#dcd6cb" : "#a9cf93")}</g>)}{[0.3, 1.1, 1.9].flatMap((n) => [[6, n], [n, 6], [6, n + 3], [n + 3, 6]]).map(([x, z]) => <Tree key={`${x}-${z}`} put={put} at={[x + 0.5, 0, z]} h={0.7} />)}</>}
          {boxes.map(({ x, z, color, floors, box }) => <House key={`${x}-${z}`} box={box} color={color} floors={floors} across={{ front: 3, left: 3, right: 3 }} />)}
        </>
      );
    }
  } else if (main) {
    // The step-by-step box, or the boxes at different heights.
    const ends = mode === 1 ? [[0, 0, 0], [size[0], 0, 0], [size[0], size[1], 0], [0, size[1], 0]] : mode === 2 ? [[0, 0, 0], [0, size[1], 0]] : [s.view === "above" ? [0, size[1], 0] : [0, 0, 0]];
    guides = s.step >= 4 ? [...ends, ...(s.step >= 5 && mode === 3 ? [[0, 0, 0], [size[0], size[1], 0], [0, size[1], size[2]]] : [])].map(put) : [];
    const ink = "#1e293b";
    const first = mode === 1 ? <Poly points={ends.map(put)} fill="#fff" fillOpacity=".65" stroke={ink} width={4} /> : mode === 2 ? <Poly points={ends.map(put)} fill="none" stroke={ink} width={5} /> : <circle cx={put(ends[0]).x} cy={put(ends[0]).y} r="8" fill={ink} />;
    const extra = full ? (mode === 1 ? [["#8fb7e8", [3.6, 0, 0.6], [1.3, 1.3, 1.6]], ["#8fcf9a", [3.8, 2.7, 0.8], [1.3, 1, 1.6]], ["#d9a5d6", [0.2, 2.9, 1], [1.4, 0.9, 1.6]]] : mode === 2 ? [["#8fb7e8", [3.4, 0, 0.4], [1.4, 1.2, 1.4]], ["#8fcf9a", [0.3, 0, 3.2], [1.4, 1.5, 1.4]], ["#d9a5d6", [0.5, 3, 0.5], [1.5, 0.8, 1.3]]] : [["#8fb7e8", [2.9, 0, 0.2], [1.3, 1.6, 1.3]], ["#8fcf9a", [0.2, 0, 2.9], [1.3, 1.2, 1.3]]]) : [];
    const boxes = [["#f2b04b", [0, 0, 0], size], ...extra].map(([color, at, dims]) => ({ color, box: boxOf(put, at, dims), at })).filter(({ box }) => box).sort((a, b) => b.box.depth - a.box.depth);
    scene = s.step < 3 ? null : s.step < 5 ? first : boxes.map(({ color, box, at }) => {
      const list = box.seen.map(({ side, points: four }) => <Poly key={side} points={four} fill={full ? mix(color, light[side]) : "#fff"} fillOpacity={s.clear ? 0.45 : full ? 1 : 0.55} stroke={full ? mix(color, -0.55) : ink} width={full ? 2.5 : 4} />);
      const hidden = s.clear && Object.entries(box.all).filter(([side]) => !box.seen.some((one) => one.side === side)).map(([side, four]) => <Poly key={`h${side}`} points={four.map(box.at)} fill="none" stroke={mix(color, -0.4)} width={1.5} strokeDasharray="6 5" />);
      return <g key={at.join()}>{hidden}{list}</g>;
    });
  }
  const shown = (s.lines || !full) && s.step >= 2;
  const level = mode === 3 ? null : horizon < 150 ? "high" : horizon > 320 ? "low" : "middle";
  const colors = { left: "#dc2626", right: "#2563eb", third: "#7c3aed" };
  return (
    <Lab tool={tool} drag={{ y: "horizon" }} without={["horizon"]} more={["clear"]} hint={w("hint")} note={w("note")} title={w(String(mode))}>
      <p className="lab-sc-say" role="status">{full ? <><b>{w(String(mode))}</b><span>{w(`t${mode}`)}</span></> : <b>{w(`s${s.step}`)}</b>}</p>
      <Canvas width={WIDTH} height={HEIGHT} label={w("drawing", { n: w(String(mode)) })} onPoint={watching ? undefined : aim}>
        <defs>
          <linearGradient id="lab-nh-sky" x2="0" y2="1"><stop offset="0" stopColor="#a9d8f5" /><stop offset="1" stopColor="#f3fafe" /></linearGradient>
          <linearGradient id="lab-nh-land" x2="0" y2="1"><stop offset="0" stopColor="#dbe8c8" /><stop offset="1" stopColor="#b5d096" /></linearGradient>
          <clipPath id="lab-nh-sheet"><rect width={WIDTH} height={HEIGHT} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#lab-nh-sheet)">
          {full ? <><rect width={WIDTH} height={horizon} fill="url(#lab-nh-sky)" /><rect y={horizon} width={WIDTH} height={HEIGHT - horizon} fill={street ? (mode === 2 ? "#87909b" : "url(#lab-nh-land)") : "#f4f1ea"} /></> : <rect width={WIDTH} height={HEIGHT} fill="#fffdf7" />}
          {scene}
          {shown && guides.filter(({ near }) => near > 0.1).map((p, n) => <g key={n}>{points.map(({ id, at }) => <line key={id} x1={p.x} y1={p.y} x2={at[0]} y2={at[1]} stroke={colors[id]} strokeWidth="1.800" strokeDasharray={full ? "7 6" : undefined} opacity=".8" />)}</g>)}
          {(s.lines || !full) && <line x1="0" x2={WIDTH} y1={horizon} y2={horizon} stroke="#0f172a" strokeWidth="2.500" strokeDasharray={full ? "12 7" : undefined} />}
        </g>
        {(s.lines || !full) && <T x={WIDTH - 12} y={horizon > HEIGHT - 60 ? horizon - 12 : horizon + (mode > 1 && right > 560 ? 40 : 22)} anchor="end" size="s" halo style={{ fontWeight: 700 }}>{w("horizon")}{level && full && <tspan className="lab-sc-wide" fontWeight="400">{` · ${w(level)}`}</tspan>}</T>}
        {!watching && <Handle x={18} y={horizon} label={w("moveHorizon")} onKey={(dx, dy) => act("horizon", horizon + dy * 5)}><rect x="-12" y="-16" width="24" height="32" rx="8" fill="#0f172a" stroke="#fff" strokeWidth="2.500" /><path d="M0 -10l5 6h-10zM0 10l5 -6h-10z" fill="#fff" /></Handle>}
        {s.step >= 2 && points.map(({ id, at }, n) => { const mark = <><circle r="13" fill={colors[id]} stroke="#fff" strokeWidth="3.500" /><path d="M-6 0H6M0 -6V6" stroke="#fff" strokeWidth="2.500" /><T y={id === "third" && at[1] > HEIGHT - 60 ? -20 : id === "third" ? 32 : -20} x={clamp(0, 34 - at[0], WIDTH - 34 - at[0])} halo size="s" color={colors[id]} style={{ fontWeight: 800 }}>{`${w("vpShort")}${points.length > 1 ? ` ${n + 1}` : ""}`}</T></>; return watching ? <g key={id} transform={`translate(${at[0]} ${at[1]})`}>{mark}</g> : <Handle key={id} x={at[0]} y={at[1]} label={w("moveVp", { n: n + 1 })} onKey={(dx, dy) => (id === "third" ? act(id, [at[0] + dx * 8, at[1] + dy * 8]) : act(id, at[0] + dx * 8))}>{mark}</Handle>; })}
        {!watching && s.step >= 3 && <Handle x={corner[0]} y={corner[1]} label={w("moveBox")} onKey={(dx, dy) => act("corner", [corner[0] + dx * 8, corner[1] + dy * 8])}><circle r="13" fill="#fff" stroke="#0f172a" strokeWidth="3" /><path d="M0 -8l3.500 4h-7zM0 8l3.500 -4h-7zM-8 0l4 -3.500v7zM8 0l-4 -3.500v7z" fill="#0f172a" /></Handle>}
      </Canvas>
    </Lab>
  );
}
