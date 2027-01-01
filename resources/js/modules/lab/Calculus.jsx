/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useMemo, useReducer, useRef } from "react";
import { PiArrowsInLineHorizontalBold, PiPauseBold, PiPlayBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { toMathML } from "../../utils/mathExpr";
import { Handle, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { bars, curve, fnOf, goodPlace, integral, inWindow, KINDS, LIBRARY, limit, LISTS, live, settled, slope, SMALL, sumOf, textOf, TOPICS, windowOf } from "./calculus.logic";
import { signed } from "./mathCore";
import { useBox } from "./mathParts";
import { Axes, Fit } from "./newmathParts";
import { clamp, goodClock, oneOf, range, settings, started, stopped } from "./science.logic";
import { Facts, Lab, T } from "./scienceParts";
import { niceStep } from "./statisticsMath";

const words = {
  topic: ["Konu", "Topic"], limit: ["Limit", "Limit"], tangent: ["Türev: Teğet", "Derivative: Tangent"], graph: ["Türevin Grafiği", "Graph Of The Derivative"], area: ["İntegral: Alan", "Integral: Area"],
  fn: ["Fonksiyon", "Function"], square: ["x²", "x²"], cubic: ["x³ − 3x", "x³ − 3x"], sine: ["sin x", "sin x"], root: ["√x", "√x"], exp: ["eˣ", "eˣ"], inverse: ["1 ÷ x", "1 ÷ x"], abs: ["|x − 1|", "|x − 1|"], hole: ["Boşluklu", "With A Hole"], jump: ["Sıçramalı", "With A Jump"], sinc: ["sin x ÷ x", "sin x ÷ x"], infinite: ["1 ÷ x²", "1 ÷ x²"], own: ["Kendim Yazayım", "My Own"],
  ownText: ["f(x)", "f(x)"], bad: ["Bu ifade anlaşılamadı. Örnek: x^2 - 2x, 3sin(x), sqrt(x), abs(x)", "This could not be read. Examples: x^2 - 2x, 3sin(x), sqrt(x), abs(x)"],
  a: ["a Noktası", "Point a"], h: ["Uzaklık (h)", "Distance (h)"], from: ["Alt Sınır (a)", "Lower Limit (a)"], to: ["Üst Sınır (b)", "Upper Limit (b)"], n: ["Parça Sayısı (n)", "Number Of Parts (n)"],
  kind: ["Yükseklik", "Height"], left: ["Soldan", "Left End"], right: ["Sağdan", "Right End"], middle: ["Ortadan", "Midpoint"], trapezoid: ["Yamuk", "Trapezium"],
  close: ["Yaklaştır", "Move Closer"], play: ["Noktayı Yürüt", "Move The Point"], more: ["Parçaları Artır", "More Parts"], stop: ["Duraklat", "Pause"],
  fromLeft: ["Soldan Limit", "Left-Hand Limit"], fromRight: ["Sağdan Limit", "Right-Hand Limit"], theLimit: ["Limit", "Limit"], noLimit: ["Yok", "None"], value: ["f(a) Değeri", "Value f(a)"], undef: ["Tanımsız", "Undefined"],
  secant: ["Kirişin Eğimi", "Slope Of The Secant"], deriv: ["Türev f ′(a)", "Derivative f ′(a)"], line: ["Teğet Denklemi", "Equation Of The Tangent"], slopeHere: ["Teğetin Eğimi", "Slope Of The Tangent"],
  sum: ["Riemann Toplamı", "Riemann Sum"], integral: ["Belirli İntegral", "Definite Integral"], gap: ["Fark", "Difference"],
  sayLimit: ["Soldan ve sağdan aynı değere yaklaşılıyor: limit var.", "Both sides come to the same value: the limit exists."], sayJump: ["Soldan ve sağdan farklı değerlere yaklaşılıyor: limit yok.", "The two sides come to different values: there is no limit."], sayInf: ["Değerler sınırsız büyüyor ya da küçülüyor.", "The values grow or fall without bound."], sayNone: ["Bu noktaya iki taraftan da yaklaşılamıyor ya da değerler oturmuyor.", "The point cannot be reached from both sides, or the values do not settle."],
  sayHole: ["Fonksiyon bu noktada tanımsız; yine de limiti var.", "The function is undefined here, and still it has a limit."],
  saySecant: ["Q noktası P'ye yaklaştıkça kiriş, teğete dönüşür.", "As Q moves to P, the secant becomes the tangent."], sayTangent: ["h sıfıra yaklaştı: kirişin eğimi türeve eşitlendi.", "h is almost zero: the slope of the secant is now the derivative."], sayCorner: ["Bu noktada tek bir teğet yok: türev yok.", "There is no single tangent at this point: no derivative."],
  up: ["Fonksiyon artıyor: türev pozitif.", "The function rises: the derivative is positive."], down: ["Fonksiyon azalıyor: türev negatif.", "The function falls: the derivative is negative."], flat: ["Teğet yatay: türev sıfır.", "The tangent is level: the derivative is zero."],
  sayArea: ["Parça sayısı arttıkça dikdörtgenlerin toplamı alana yaklaşır.", "With more parts the sum of the rectangles comes closer to the area."], sayBelow: ["x ekseninin altında kalan bölüm eksi sayılır.", "What lies below the x-axis counts as negative."], sayNoArea: ["Bu aralıkta fonksiyonun sonlu bir integrali bulunamadı.", "No finite integral was found on this interval."],
  pointP: ["P noktası, x = {x}", "Point P, x = {x}"], pointQ: ["Q noktası, h = {h}", "Point Q, h = {h}"], endA: ["Alt sınır {x}", "Lower limit {x}"], endB: ["Üst sınır {x}", "Upper limit {x}"], scene: ["{f} fonksiyonunun grafiği", "Graph of {f}"], sceneD: ["Türev fonksiyonunun grafiği", "Graph of the derivative"],
  hintlimit: ["Turuncu ve mavi noktaları sürükleyerek a'ya yaklaştırın; tablodaki değerleri izleyin.", "Drag the orange and blue points towards a and watch the values in the table."], hinttangent: ["P'yi eğri boyunca, Q'yu P'ye doğru sürükleyin.", "Drag P along the curve and Q towards P."], hintgraph: ["Noktayı sürükleyin: alttaki grafik her noktadaki eğimi çizer.", "Drag the point: the lower graph draws the slope at every point."], hintarea: ["Kırmızı uçları sürükleyin, parça sayısını değiştirin.", "Drag the red ends and change the number of parts."],
  note: ["Değerler sayısal yöntemle bulunur ve yuvarlanır; sınavda istenen cebirsel çözümün yerine geçmez. Açılar radyandır, log 10 tabanında, ln doğal logaritmadır. Eksenlerin ölçekleri farklı olabilir; bu yüzden eğimi gözle değil sayıyla karşılaştırın.", "Values are found numerically and rounded; they do not replace the algebraic solution. Angles are in radians, log has base 10 and ln is the natural logarithm. The axes may have different scales, so compare slopes by number, not by eye."],
};
const fields = settings({ topic: oneOf(...TOPICS), fn: oneOf(...Object.keys(LIBRARY), "own"), kind: oneOf(...KINDS), h: range(SMALL, 3, 0.001), n: range(1, 200) });
const fresh = (s, fn) => {
  const own = fn === "own";
  const one = own ? { a: 1, ab: [0, 2] } : LIBRARY[fn];
  const [x0, x1] = windowOf({ ...s, fn });
  return { ...s, fn, a: one.a, from: one.ab[0], to: one.ab[1], h: Number(((x1 - x0) * (s.topic === "limit" ? 0.22 : 0.27)).toFixed(1)), n: 8, clock: stopped() };
};
export const def = {
  id: "calculus",
  words,
  initial: () => ({ topic: "tangent", fn: "square", own: "x^2 - 2x", a: 1, h: 2, from: 0, to: 3, n: 8, kind: "left", clock: stopped() }),
  check: (s) => (fields.check(s) && typeof s.own === "string" && s.own.length <= 60 && goodPlace(s) && Number.isInteger(s.n) && goodClock(s.clock) && (s.fn === "own" || LISTS[s.topic].includes(s.fn)) ? s : null),
  reduce(s, action, value) {
    const time = serverNow();
    switch (action) {
      case "topic": return TOPICS.includes(value) && value !== s.topic ? fresh({ ...s, topic: value }, s.fn === "own" ? "own" : LISTS[value][0]) : s;
      case "fn": return value !== s.fn && (value === "own" || LISTS[s.topic].includes(value)) ? fresh(s, value) : s;
      case "own": return typeof value === "string" && value.slice(0, 60) !== s.own ? { ...s, own: value.slice(0, 60), clock: stopped() } : s;
      case "start": { const at = settled(s, time); return { ...at, h: at.h <= SMALL * 5 ? fresh(s, s.fn).h : at.h, clock: started(stopped(), time) }; }
      case "stop": return s.clock.since === null ? s : settled(s, time);
      case "h": case "n": case "kind": { const base = s.clock.since === null ? s : settled(s, time); const next = fields.put(base, action, value); return action === "n" ? { ...next, n: Math.round(next.n) } : next; }
      case "a": case "from": case "to": { const base = s.clock.since === null ? s : settled(s, time); const fits = inWindow(value, windowOf(s), base[action]); return fits === base[action] ? base : { ...base, [action]: fits }; }
      default: return s;
    }
  },
  controls(s, w) {
    const at = live(s, serverNow());
    const [x0, x1] = windowOf(s);
    const running = s.clock.since !== null && !at.end;
    const place = (id) => ({ id, type: "step", label: w(id), value: Number(clamp(id === "a" ? at.a : s[id], x0, x1).toFixed(2)), min: x0, max: x1, step: 0.05 });
    const go = { limit: ["close", PiArrowsInLineHorizontalBold], tangent: ["close", PiArrowsInLineHorizontalBold], graph: ["play", PiPlayBold], area: ["more", PiPlayBold] }[s.topic];
    return [
      { id: "topic", type: "choice", label: w("topic"), value: s.topic, options: TOPICS.map((id) => ({ id, label: w(id) })) },
      { id: "fn", type: "choice", label: w("fn"), value: s.fn, options: [...LISTS[s.topic], "own"].map((id) => ({ id, label: w(id) })) },
      running ? { id: "stop", type: "button", label: w("stop"), icon: PiPauseBold, main: true } : { id: "start", type: "button", label: w(go[0]), icon: go[1], main: true },
      s.fn === "own" && { id: "own", type: "text", label: w("ownText"), value: s.own, max: 60, math: true },
      s.topic === "area" && { id: "kind", type: "choice", label: w("kind"), value: s.kind, options: KINDS.map((id) => ({ id, label: w(id) })) },
      s.topic !== "area" && place("a"),
      (s.topic === "limit" || s.topic === "tangent") && { id: "h", type: "step", label: w("h"), value: Number(at.h.toFixed(3)), min: SMALL, max: 3, step: 0.001 },
      s.topic === "area" && place("from"), s.topic === "area" && place("to"),
      s.topic === "area" && { id: "n", type: "step", label: w("n"), value: at.n, min: 1, max: 200 },
    ].filter(Boolean);
  },
};

const LEFT = "#d9480f", RIGHT = "#1d5fd1", CURVE = "#334155", TAN = "#0f766e", RED = "#c62828";
const path = (points, X, Y) => `M${points.map(([x, y]) => `${X(x).toFixed(1)} ${clamp(Y(y), -3000, 3000).toFixed(1)}`).join("L")}`;

// toMathML escapes everything that was typed.
const Formula = ({ children }) => <span dangerouslySetInnerHTML={{ __html: toMathML(children) }} />;

export default function Calculus() {
  const tool = useTool(def);
  const { state: s, act, w, locale } = tool;
  const [box, W] = useBox(788);
  const [, draw] = useReducer((n) => n + 1, 0);
  const held = useRef(null);
  const at = live(s, serverNow());
  useFrame(s.clock.since !== null && !at.end, draw);
  const over = s.clock.since !== null && at.end && !tool.watching;
  useEffect(() => { if (over) act("stop"); }, [over, act]);

  const text = textOf(s);
  const f = fnOf(text);
  const win = windowOf(s);
  const [x0, x1, y0, y1] = win;
  const wide = W >= 560;
  const two = s.topic === "graph";
  const H = two ? (wide ? 212 : 200) : wide ? 318 : 280;
  const X = (v) => ((v - x0) / (x1 - x0)) * W;
  const Y = (v) => H - ((v - y0) / (y1 - y0)) * H;
  const back = (px) => x0 + (px / W) * (x1 - x0);
  const lines = useMemo(() => (f ? curve(f, [x0, x1, y0, y1]) : []), [f, x0, x1, y0, y1]);
  const slopes = useMemo(() => {
    if (!f || !two) return [];
    const out = [];
    let now = [];
    for (let n = 0; n <= 240; n += 1) { const x = x0 + ((x1 - x0) * n) / 240 + 1e-7; const m = slope(f, x); if (m === null) { if (now.length > 1) out.push(now); now = []; } else now.push([x, m]); }
    return now.length > 1 ? [...out, now] : out;
  }, [f, two, x0, x1]);
  const number = (v, digits = 3) => (v === null ? "—" : v === Infinity ? "+∞" : v === -Infinity ? "−∞" : signed(new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(Number(v.toFixed(digits)) || 0)));

  const plain = (v) => number(v).replace("−", "-");
  const show = { text: "", tone: undefined };
  const { a, h, n } = at;
  const fa = f?.(a);
  const here = Number.isFinite(fa);
  const found = useMemo(() => (f && s.topic === "limit" ? limit(f, s.a) : null), [f, s.topic, s.a]);
  const m = f && (s.topic === "tangent" || two) ? slope(f, a) : null;
  const q = f ? f(a + h) : NaN;
  const list = f && s.topic === "area" ? bars(f, s.from, s.to, n, s.kind) : [];
  const exact = useMemo(() => (f && s.topic === "area" ? integral(f, s.from, s.to) : null), [f, s.topic, s.from, s.to]);
  const sum = sumOf(list);

  // What is dragged: the nearest of what this topic offers.
  const grips = { limit: [["l", a - h], ["r", a + h]], tangent: [["q", a + h], ["a", a]], graph: [["a", a]], area: [["from", s.from], ["to", s.to]] }[s.topic];
  const neat = (v) => { const step = niceStep(x1 - x0, 10) / 20; return Number((Math.round(v / step) * step).toFixed(4)); };
  const pull = (id, x) => {
    if (id === "l") act("h", clamp(s.a - x, SMALL, 3));
    else if (id === "r") act("h", clamp(x - s.a, SMALL, 3));
    else if (id === "q") act("h", clamp(x - a, SMALL, 3));
    else act(id, neat(x));
  };
  const onPoint = (kind, point) => {
    if (kind === "down") {
      const best = grips.map(([id, x]) => [id, Math.abs(X(x) - point.x)]).sort((p, r) => p[1] - r[1])[0];
      if (best[1] > (two ? W : 60)) return false;
      held.current = best[0];
    }
    if (!held.current) return undefined;
    pull(held.current, back(point.x));
    if (kind === "up") held.current = null;
    return true;
  };
  const key = (id, x) => (dx) => pull(id, x + (dx * (x1 - x0)) / 100);

  if (!f) show.text = "bad";
  else if (s.topic === "limit") {
    const { left, right, both } = found;
    if ([left, right].some((v) => v === Infinity || v === -Infinity)) Object.assign(show, { text: "sayInf", tone: both === null ? "bad" : undefined });
    else if (left === null || right === null) Object.assign(show, { text: "sayNone", tone: "bad" });
    else if (both === null) Object.assign(show, { text: "sayJump", tone: "bad" });
    else Object.assign(show, { text: here ? "sayLimit" : "sayHole", tone: "good" });
  } else if (s.topic === "tangent") Object.assign(show, m === null ? { text: "sayCorner", tone: "bad" } : h <= SMALL * 5 ? { text: "sayTangent", tone: "good" } : { text: "saySecant" });
  else if (two) Object.assign(show, { text: m === null ? "sayCorner" : Math.abs(m) < 0.02 ? "flat" : m > 0 ? "up" : "down" });
  else Object.assign(show, exact === null ? { text: "sayNoArea", tone: "bad" } : { text: list.some((b) => b.l < -1e-9 || b.r < -1e-9) ? "sayBelow" : "sayArea" });

  const facts = !f ? [] : {
    limit: () => [{ label: w("fromLeft"), value: number(found.left), color: LEFT }, { label: w("fromRight"), value: number(found.right), color: RIGHT }, { label: w("theLimit"), value: found.both === null ? w("noLimit") : number(found.both) }, { label: w("value"), value: here ? number(fa) : w("undef") }],
    tangent: () => [{ label: w("h"), value: number(h, 3) }, { label: w("secant"), value: number(Number.isFinite(q) && here ? (q - fa) / h : null), color: LEFT }, { label: w("deriv"), value: m === null ? w("noLimit") : number(m), color: TAN }, { label: w("line"), value: m === null ? "—" : `y = ${Math.abs(m) < 1e-9 ? "" : `${number(m, 2) === "1" ? "" : number(m, 2) === "−1" ? "−" : number(m, 2)}x`}${Math.abs(m) < 1e-9 ? number(fa, 2) : Math.abs(fa - m * a) < 0.005 ? "" : ` ${fa - m * a < 0 ? "−" : "+"} ${number(Math.abs(fa - m * a), 2)}`}` }],
    graph: () => [{ label: "x", value: number(a, 2) }, { label: "f(x)", value: number(here ? fa : null, 2), color: CURVE }, { label: w("slopeHere"), value: m === null ? w("noLimit") : number(m, 2), color: TAN }],
    area: () => [{ label: w("n"), value: n }, { label: w("sum"), value: number(sum), color: "#3b82f6" }, { label: w("integral"), value: number(exact) }, { label: w("gap"), value: exact === null || sum === null ? "—" : number(Math.abs(exact - sum)) }],
  }[s.topic]();

  const sx = niceStep(x1 - x0, wide ? 10 : 6), sy = niceStep(y1 - y0, two ? 5 : 7);
  const tangent = (k, color, more) => <line x1={X(x0)} x2={X(x1)} y1={clamp(Y(fa + k * (x0 - a)), -9999, 9999)} y2={clamp(Y(fa + k * (x1 - a)), -9999, 9999)} stroke={color} strokeWidth="3" {...more} />;
  const dot = (x, y, color, label, id, name) => (
    <Handle key={id} x={X(x)} y={clamp(Y(y), 10, H - 10)} label={label} onKey={tool.watching ? undefined : key(id, x)}><circle r="22" fill="transparent" /><circle r="9.5" fill={color} stroke="#fff" strokeWidth="3" />{name && <T y={-16} halo color={color} style={{ fontWeight: 800 }}>{name}</T>}</Handle>
  );
  // Where the slope's graph has its zero.
  const most = Math.max(1, ...slopes.flat().map(([, v]) => Math.min(Math.abs(v), (y1 - y0) * 1.2)));
  const [d0, d1] = [slopes.flat().some(([, v]) => v < -0.05) ? -most * 1.15 : -most * 0.25, most * 1.15];
  const YD = (v) => H - 20 - ((v - d0) / (d1 - d0)) * (H - 20);
  const rows = s.topic === "limit" && f ? [1, 0.1, 0.01, 0.001] : [];
  return (
    <Lab tool={tool} drag={{ x: "a" }} hint={w(`hint${s.topic}`)} note={w("note")} more={["a", "h", "from", "to", "kind"]}>
      <div className="lab-nm-fx">
        {f ? <Formula>{`f(x) = ${text}`}</Formula> : <span className="tool-error">{w("bad")}</span>}
        {f && s.topic === "area" && <Formula>{`int_(${plain(s.from)})^(${plain(s.to)}) f(x) dx = ${exact === null ? "?" : plain(exact)}`}</Formula>}
        {f && s.topic === "limit" && (found.both === null ? <span><Formula>{`lim_(x -> ${plain(s.a)}) f(x)`}</Formula>{`: ${w("noLimit").toLocaleLowerCase(locale)}`}</span> : <Formula>{`lim_(x -> ${plain(s.a)}) f(x) = ${found.both === Infinity ? "+inf" : found.both === -Infinity ? "-inf" : plain(found.both)}`}</Formula>)}
      </div>
      <div ref={box}>
        <Fit width={W} height={H} label={w("scene", { f: text })} onPoint={tool.watching || !f ? undefined : onPoint}>
          <Axes win={win} X={X} Y={Y} stepX={sx} stepY={sy} box={[0, 0, W, H]} number={number} />
          {s.topic === "area" && (
            <g>
              {list.map((b) => <path key={b.x} d={`M${X(b.x)} ${Y(0)}V${clamp(Y(b.l), -999, 1999)}L${X(b.x + b.w)} ${clamp(Y(b.r), -999, 1999)}V${Y(0)}Z`} fill={b.area < 0 ? "#fca5a5" : "#93c5fd"} fillOpacity=".62" stroke={b.area < 0 ? "#dc2626" : "#2563eb"} strokeWidth={n > 64 ? 0.4 : 1.4} />)}
              {[["from", s.from, "a"], ["to", s.to, "b"]].map(([id, x, name]) => <g key={id}><line x1={X(x)} x2={X(x)} y1="26" y2={H} stroke={RED} strokeWidth="2.4" strokeDasharray="7 5" /><Handle x={X(x)} y={18} label={w(id === "from" ? "endA" : "endB", { x: number(x, 2) })} onKey={tool.watching ? undefined : key(id, x)}><circle r="22" fill="transparent" /><circle r="13" fill={RED} stroke="#fff" strokeWidth="3" /><T y={5} color="#fff" style={{ fontStyle: "italic", fontWeight: 800 }}>{name}</T></Handle></g>)}
            </g>
          )}
          {s.topic === "limit" && f && (
            <g>
              <line x1={X(a)} x2={X(a)} y1="0" y2={H} stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="6 6" /><T x={X(a) + 8} y={H - 8} halo anchor="start" style={{ fontStyle: "italic" }}>a</T>
              {[[-1, LEFT, found.left], [1, RIGHT, found.right]].map(([dir, color, to]) => { const y = f(a + dir * h); return Number.isFinite(y) && <g key={dir}><path d={`M${X(a + dir * h)} ${Y(0)}V${clamp(Y(y), 0, H)}H${X(a)}`} fill="none" stroke={color} strokeWidth="2" strokeDasharray="5 5" />{Number.isFinite(to) && <circle cx={X(a)} cy={Y(to)} r="13" fill="none" stroke={color} strokeWidth="2.5" opacity=".55" />}</g>; })}
            </g>
          )}
          {lines.map((points, i) => <path key={i} d={path(points, X, Y)} fill="none" stroke={CURVE} strokeWidth="3.4" strokeLinejoin="round" />)}
          {s.topic === "limit" && f && (
            <g>
              {[found.left, found.right].map((v, i) => Number.isFinite(v) && (!here || Math.abs(v - fa) > 1e-6) && <circle key={i} cx={X(a)} cy={Y(v)} r="6.5" fill="#fff" stroke={CURVE} strokeWidth="3" />)}
              {here && <circle cx={X(a)} cy={Y(fa)} r="6.5" fill={CURVE} />}
              {[[-1, LEFT, "l"], [1, RIGHT, "r"]].map(([dir, color, id]) => { const y = f(a + dir * h); return Number.isFinite(y) && dot(a + dir * h, y, color, w("pointQ", { h: number(h) }), id); })}
            </g>
          )}
          {s.topic === "tangent" && here && (
            <g>
              {m !== null && tangent(m, TAN, { strokeDasharray: h > SMALL * 5 ? "8 7" : undefined, opacity: h > SMALL * 5 ? 0.5 : 1 })}
              {Number.isFinite(q) && h > SMALL * 5 && <g>{tangent((q - fa) / h, LEFT)}<path d={`M${X(a)} ${Y(fa)}H${X(a + h)}V${clamp(Y(q), -99, H + 99)}`} fill="none" stroke="#7c3aed" strokeWidth="2.4" strokeDasharray="5 4" />{X(h) - X(0) > 34 && <T x={X(a + h / 2)} y={Y(fa) + (q >= fa ? 19 : -9)} halo color="#7c3aed">h</T>}{Math.abs(Y(q) - Y(fa)) > 30 && <T x={X(a + h) + 8} y={(Y(fa) + clamp(Y(q), 0, H)) / 2 + 5} halo anchor="start" color="#7c3aed">{wide ? "f(a + h) − f(a)" : "Δy"}</T>}</g>}
              {Number.isFinite(q) && dot(a + h, q, LEFT, w("pointQ", { h: number(h) }), "q", h > 0.02 * (x1 - x0) ? "Q" : null)}
              {dot(a, fa, TAN, w("pointP", { x: number(a, 2) }), "a", "P")}
            </g>
          )}
          {two && here && (
            <g>
              <line x1={X(a)} x2={X(a)} y1={Y(fa)} y2={H} stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="5 5" />
              {m !== null && (() => { const long = Math.hypot(X(1) - X(0), (Y(0) - Y(1)) * m); const k = 92 / long; return <line x1={X(a - k)} x2={X(a + k)} y1={Y(fa - m * k)} y2={Y(fa + m * k)} stroke={m > 0.02 ? "#15803d" : m < -0.02 ? RED : TAN} strokeWidth="5" strokeLinecap="round" />; })()}
              {dot(a, fa, CURVE, w("pointP", { x: number(a, 2) }), "a")}
            </g>
          )}
        </Fit>
        {two && f && (
          <>
            <div style={{ height: ".5rem" }} />
            <Fit width={W} height={H - 20} label={w("sceneD")} onPoint={tool.watching ? undefined : onPoint}>
              <Axes win={[x0, x1, d0, d1]} X={X} Y={YD} stepX={sx} stepY={niceStep(d1 - d0, 5)} box={[0, 0, W, H - 20]} number={number} nameY="f ′(x)" />
              {slopes.map((points, i) => <path key={i} d={path(points, X, YD)} fill="none" stroke={TAN} strokeWidth="2" opacity=".28" strokeDasharray="5 5" />)}
              {slopes.map((points, i) => { const until = points.filter(([x]) => x <= a); return until.length > 1 && <path key={i} d={path(until, X, YD)} fill="none" stroke={TAN} strokeWidth="3.6" strokeLinejoin="round" />; })}
              <line x1={X(a)} x2={X(a)} y1="0" y2={m === null ? H : YD(m)} stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="5 5" />
              {m !== null && <g><line x1={X(a)} x2={X(a)} y1={YD(0)} y2={YD(m)} stroke={m > 0 ? "#15803d" : RED} strokeWidth="5" strokeLinecap="round" /><circle cx={X(a)} cy={YD(m)} r="8.5" fill={TAN} stroke="#fff" strokeWidth="3" /></g>}
            </Fit>
          </>
        )}
      </div>
      {f && <p className="lab-sc-say" role="status" data-tone={show.tone}><span>{w(show.text)}</span></p>}
      <Facts items={facts} />
      {rows.length > 0 && (
        <table className="lab-nm-table">
          <tbody>
            <tr><th>h</th>{rows.map((d) => <th key={d}>{number(d)}</th>)}<th>h = {number(h)}</th></tr>
            <tr><th>f(a − h)</th>{[...rows, h].map((d, i) => <td key={i} data-c="l">{number(Number.isFinite(f(s.a - d)) ? f(s.a - d) : null, 4)}</td>)}</tr>
            <tr><th>f(a + h)</th>{[...rows, h].map((d, i) => <td key={i} data-c="r">{number(Number.isFinite(f(s.a + d)) ? f(s.a + d) : null, 4)}</td>)}</tr>
          </tbody>
        </table>
      )}
    </Lab>
  );
}
