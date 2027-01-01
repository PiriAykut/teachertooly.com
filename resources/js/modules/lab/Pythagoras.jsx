/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./studioarts.css";
import { useRef } from "react";
import { PiArrowCounterClockwiseBold, PiArrowsOutCardinalBold, PiDropBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { ease, goodTravel, partOf, stay, travel, travelling } from "./artsTime";
import { clamp, oneOf, range, settings } from "./science.logic";
import { Facts, Lab, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  view: ["Çalışma", "Activity"], squares: ["Kareleri Aktar", "Pour The Squares"], proof: ["Kanıt", "Proof"], a: ["a Dik Kenarı", "Leg a"], b: ["b Dik Kenarı", "Leg b"], part: ["Aktarma (%)", "Moved (%)"], triple: ["Tam Sayılı Üçgen", "Whole-Number Triangle"],
  go: ["Alanları Aktar", "Move The Areas"], back: ["Geri Al", "Move Back"], turn: ["Üçgenleri Taşı", "Move The Triangles"],
  hyp: ["Hipotenüs (c)", "Hypotenuse (c)"],
  s0: ["Küçük karelerin alanı, büyük kareyi doldurur mu?", "Will the small squares fill the big one?"], s0Text: ["Aktarın ve görün.", "Move them and see."], s1: ["a² + b² = c²", "a² + b² = c²"], s1Text: ["Dik kenarların üzerindeki karelerin alanları toplamı, hipotenüsün üzerindeki karenin alanına eşittir.", "The squares on the two legs together have exactly the area of the square on the hypotenuse."],
  p0: ["Boş kalan alan c²", "The free area is c²"], p0Text: ["Büyük karenin içine dört eş dik üçgen yerleştirildi. Ortadaki sarı karenin kenarı hipotenüstür.", "Four equal right triangles lie in the big square. The side of the yellow square in the middle is the hypotenuse."],
  p1: ["Boş kalan alan a² + b²", "The free area is a² + b²"], p1Text: ["Üçgenler yalnızca kaydı; boş alan değişmedi. Öyleyse a² + b² = c².", "The triangles only slid, so the free area did not change. Therefore a² + b² = c²."],
  moving: ["Üçgenler kayıyor", "The triangles are sliding"], movingText: ["Büyük kare ve üçgenler aynı; sarı alanın toplamı değişmiyor.", "The big square and the triangles stay the same, so the yellow area stays the same."],
  hint: ["Turuncu köşeleri sürükleyerek üçgeni değiştirin.", "Drag the orange corners to change the triangle."], hintProof: ["Kaydırıcıyla üçgenleri elle de taşıyabilirsiniz.", "You can also move the triangles by hand with the slider."], grip: ["{n} kenarının ucu", "End of side {n}"], scene: ["Kenarları {a}, {b} ve {c} olan dik üçgen ve kareleri", "Right triangle with sides {a}, {b} and {c} and its squares"],
  note: ["Teorem yalnızca dik üçgenlerde geçerlidir. Uzunluklar birim cinsindendir; c çoğu zaman tam sayı çıkmaz ve yuvarlanarak yazılır. Kanıttaki büyük karenin kenarı a + b'dir.", "The theorem holds for right triangles only. Lengths are in units; c is seldom a whole number and is written rounded. The big square of the proof has the side a + b."],
};
const TIME = 4.5;
const triples = { "3-4-5": [3, 4], "6-8-10": [6, 8], "5-12-13": [5, 12], "8-15-17": [8, 15] };
const fields = settings({ view: oneOf("squares", "proof"), a: range(1, 15, 0.5), b: range(1, 15, 0.5) });
export const def = {
  id: "pythagoras",
  words,
  initial: () => ({ view: "squares", a: 3, b: 4, ...stay({ way: 1 }, 0.35) }),
  check: (s) => (fields.check(s) && goodTravel(s) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    switch (action) {
      case "go": return travel(s, 1, now, TIME, partOf(s, now, TIME) >= 1 ? 0 : undefined);
      case "back": return travel(s, -1, now, TIME);
      case "part": return Number.isFinite(value) ? stay(s, value / 100) : s;
      case "triple": return Object.hasOwn(triples, value) ? { ...s, a: triples[value][0], b: triples[value][1] } : s;
      case "view": { const next = fields.put(s, action, value); return next === s ? s : stay(next, 0); }
      default: return fields.put(s, action, Number.isFinite(value) ? Math.round(value * 2) / 2 : value);
    }
  },
  controls(s, w) {
    const at = partOf(s, serverNow(), TIME);
    const now = Object.keys(triples).find((id) => triples[id][0] === s.a && triples[id][1] === s.b) ?? "";
    return [
      { id: "go", type: "button", label: w(s.view === "proof" ? "turn" : "go"), icon: s.view === "proof" ? PiArrowsOutCardinalBold : PiDropBold, main: true },
      { id: "back", type: "button", label: w("back"), icon: PiArrowCounterClockwiseBold, disabled: at <= 0 },
      ...fields.controls(s, w, ["view"]),
      { id: "triple", type: "choice", label: w("triple"), value: now, options: Object.keys(triples).map((id) => ({ id, label: id })) },
      ...fields.controls(s, w, ["a", "b"]),
      { id: "part", type: "step", label: w("part"), value: Math.round(at * 100), min: 0, max: 100, step: 1 },
    ];
  },
};
const [W, H] = [720, 378];
const tint = { a: ["#60a5fa", "#1d4ed8", "#eff6ff"], b: ["#4ade80", "#15803d", "#f0fdf4"], c: ["#fbbf24", "#b45309", "#fffbeb"] };
const grid = (size, u) => Array.from({ length: Math.ceil(size) - 1 }, (_, n) => `M${(n + 1) * u} 0V${size * u}M0 ${(n + 1) * u}H${size * u}`).join("");

// A square with its corner at 0,0 that is filled from y = size up to a part of it.
function Tank({ name, size, u, full, children }) {
  const long = size * u;
  const [fill, line, pale] = tint[name];
  return (
    <>
      <rect width={long} height={long} fill={pale} />
      <rect y={long * (1 - full)} width={long} height={long * full} fill={fill} />
      <path d={grid(size, u)} stroke={line} strokeWidth="1" opacity=".3" />
      <rect width={long} height={long} fill="none" stroke={line} strokeWidth="3.5" strokeLinejoin="round" />
      {children}
    </>
  );
}

export default function Pythagoras() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const now = serverNow();
  useRedraw(travelling(s, now, TIME));
  const t = partOf(s, now, TIME);
  const held = useRef(null);
  const { a, b } = s;
  const c = Math.hypot(a, b);
  // While a corner is dragged the drawing keeps its scale.
  const fit = held.current ?? { u: Math.min(354 / (a + 2 * b), 640 / (2 * a + b)), x: 0, y: 0 };
  const { u } = fit;
  const ox = held.current?.x ?? (W - (2 * a + b) * u) / 2 + a * u;
  const oy = held.current?.y ?? (H - (a + 2 * b) * u) / 2 + (a + b) * u;
  const drag = (kind, p) => {
    if (kind === "down") {
      const side = Math.hypot(p.x - ox - b * u, p.y - oy) < 34 ? "b" : Math.hypot(p.x - ox, p.y - oy + a * u) < 34 ? "a" : null;
      if (!side) return false;
      held.current = { u, x: ox, y: oy, side };
    } else if (kind === "move") act(held.current.side, clamp(held.current.side === "b" ? (p.x - ox) / u : (oy - p.y) / u, 1, 15));
    else { held.current = null; act("part", t * 100); }
    return undefined;
  };
  const whole = (v) => `${Number.isInteger(Number(v.toFixed(6))) ? "" : "≈ "}${number(v, 2)}`;
  const label = (x, y, text, name) => <T x={x} y={y + 8} size="l" color={tint[name][1]} halo>{text}</T>;
  const S = a + b;
  const v = 338 / S;
  const phase = (n) => ease(clamp(t * 3 - n, 0, 1));
  const triangles = [
    [[0, 0], [b, 0], [0, a], 0, 0], [[S, S], [a, S], [S, b], -a * phase(0), -b * phase(0)],
    [[S, 0], [b, 0], [S, b], 0, a * phase(1)], [[0, S], [a, S], [0, a], b * phase(2), 0],
  ];
  const say = s.view === "proof" ? (t <= 0 ? "p0" : t >= 1 ? "p1" : "moving") : t >= 1 ? "s1" : "s0";
  return (
    <Lab tool={tool} drag={{ x: "a", y: "b" }} more={["part"].filter(() => s.view !== "proof")} hint={w(s.view === "proof" ? "hintProof" : "hint")} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{w(say)}</b><span>{w(`${say}Text`)}</span></p>
      <Canvas width={W} height={H} label={w("scene", { a: number(a), b: number(b), c: number(c, 2) })} onPoint={tool.watching || s.view === "proof" ? undefined : drag}>
        {s.view === "proof" ? (
          <g transform={`translate(${(W - 338) / 2} 26)`}>
            <rect width="338" height="338" fill="#fde68a" />
            {t >= 1 && <g className="lab-ar-in"><rect x={b * v} width={a * v} height={a * v} fill="#93c5fd" /><rect y={a * v} width={b * v} height={b * v} fill="#86efac" /></g>}
            {triangles.map(([p, q, r, dx, dy], n) => <path key={n} d={`M${p.map((k) => k * v)}L${q.map((k) => k * v)}L${r.map((k) => k * v)}Z`} transform={`translate(${dx * v} ${dy * v})`} fill={n % 2 ? "#a78bfa" : "#8b5cf6"} stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />)}
            <rect width="338" height="338" fill="none" stroke="#475569" strokeWidth="4" />
            {t <= 0 && label(169, 169, "c²", "c")}
            {t >= 1 && <>{label((b + a / 2) * v, (a / 2) * v, "a²", "a")}{label((b / 2) * v, (a + b / 2) * v, "b²", "b")}</>}
            {/* The sides of the big square */}
            {[["b", (b / 2) * v], ["a", (b + a / 2) * v]].map(([name, x]) => <T key={name} x={x} y="-8" color={tint[name][1]}>{name}</T>)}
            {[["a", (a / 2) * v], ["b", (a + b / 2) * v]].map(([name, y]) => <T key={name} x="-18" y={y + 5} color={tint[name][1]}>{name}</T>)}
          </g>
        ) : (
          <g transform={`translate(${ox} ${oy})`}>
            <g transform={`translate(${-a * u} ${-a * u})`}><Tank name="a" size={a} u={u} full={1 - t} /></g>
            <Tank name="b" size={b} u={u} full={1 - t} />
            {/* The square on the hypotenuse stands on it, filled from there outwards. */}
            <g transform={`translate(0 ${-a * u}) rotate(${(Math.atan2(a, b) * 180) / Math.PI}) translate(0 ${-c * u})`}><Tank name="c" size={c} u={u} full={t} /></g>
            <path d={`M0 0H${b * u}L0 ${-a * u}Z`} fill="#fff" stroke="#334155" strokeWidth="5" strokeLinejoin="round" />
            <path d={`M0 ${-Math.min(a, b) * u * 0.17}H${Math.min(a, b) * u * 0.17}V0`} fill="none" stroke="#334155" strokeWidth="2.5" />
            {travelling(s, now, TIME) && [0, 1, 2, 3, 4].map((n) => { const k = ((t * 9 + n / 5) % 1); const [tx, ty] = [(b / 2) * u * 1.05, (-a / 2) * u * 1.05]; return <g key={n}><circle cx={k * tx - (1 - k) * 8} cy={(1 - k) * (-a / 2) * u + k * ty} r="6" fill={tint.a[0]} stroke="#fff" strokeWidth="1.5" /><circle cx={(1 - k) * (b / 2) * u + k * tx} cy={k * ty + (1 - k) * 8} r="6" fill={tint.b[0]} stroke="#fff" strokeWidth="1.5" /></g>; })}
            {label((-a / 2) * u, (-a / 2) * u, `a² = ${number(a * a, 2)}`, "a")}{label((b / 2) * u, (b / 2) * u, `b² = ${number(b * b, 2)}`, "b")}{label(((a + b) / 2) * u, (-(a + b) / 2) * u, `c² = ${number(c * c, 2)}`, "c")}
            {!tool.watching && <><Handle x={b * u} y={0} r={11} fill="#f97316" label={w("grip", { n: "b" })} onKey={(dx) => act("b", b + dx * 0.5)} /><Handle x={0} y={-a * u} r={11} fill="#f97316" label={w("grip", { n: "a" })} onKey={(_, dy) => act("a", a - dy * 0.5)} /></>}
          </g>
        )}
      </Canvas>
      <Facts items={[{ label: "a²", value: `${number(a)}² = ${number(a * a, 2)}`, color: tint.a[0] }, { label: "b²", value: `${number(b)}² = ${number(b * b, 2)}`, color: tint.b[0] }, { label: "a² + b²", value: number(a * a + b * b, 2), color: tint.c[0] }, { label: w("hyp"), value: `√${number(a * a + b * b, 2)} ${whole(c).startsWith("≈") ? whole(c) : `= ${whole(c)}`}` }]} />
    </Lab>
  );
}
