/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useReducer, useRef } from "react";
import { PiPlayBold, PiShuffleBold, PiStopBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Handle, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { roll, signed } from "./mathCore";
import { useBox } from "./mathParts";
import { Axes, Fit, Vec, VecName } from "./newmathParts";
import { clamp, elapsed, flag, goodClock, oneOf, range, settings, stopped, within } from "./science.logic";
import { Arrow, Facts, Lab, T } from "./scienceParts";
import { add, along, between, dot, heading, less, none, rootText, size, times, walk } from "./vectors.logic";

const words = {
  topic: ["İşlem", "Operation"], sum: ["Toplama", "Sum"], diff: ["Çıkarma", "Difference"], parts: ["Bileşenler", "Components"], scale: ["Sayıyla Çarpma", "Scalar Multiple"], dot: ["Skaler Çarpım", "Dot Product"],
  way: ["Yöntem", "Method"], tip: ["Uç Uca Ekleme", "Tip To Tail"], para: ["Paralelkenar", "Parallelogram"], k: ["k Sayısı", "Number k"], whole: ["Tam Sayılara Yapış", "Snap To Whole Numbers"],
  start: ["Yolu Yürüt", "Walk The Path"], stop: ["Durdur", "Stop"], random: ["Rastgele", "Random"],
  ux: ["u Yatay", "u Across"], uy: ["u Düşey", "u Up"], vx: ["v Yatay", "v Across"], vy: ["v Düşey", "v Up"],
  length: ["Uzunluk", "Length"], angle: ["Yön Açısı", "Direction"], angleBetween: ["Aradaki Açı", "Angle Between"], product: ["Skaler Çarpım", "Dot Product"], proj: ["İz Düşüm Uzunluğu", "Length Of The Projection"],
  saysum: ["u ile v'nin yerini tek başına tutan vektör bileşke vektördür.", "The one vector that does the work of u and v is the resultant."], saydiff: ["u − v, v'nin ucundan u'nun ucuna gider.", "u − v runs from the tip of v to the tip of u."], sayparts: ["Her vektör yatay ve düşey iki bileşenin toplamıdır.", "Every vector is the sum of a horizontal and a vertical component."],
  sayscaleUp: ["Yön aynı, uzunluk {k} katı.", "The same direction, {k} times as long."], sayscaleDown: ["Yön ters, uzunluk {k} katı.", "The opposite direction, {k} times as long."], sayscale0: ["Sıfır vektörü: uzunluğu 0, yönü yok.", "The zero vector: length 0, no direction."],
  acute: ["Açı dar: skaler çarpım pozitif.", "The angle is acute: the product is positive."], obtuse: ["Açı geniş: skaler çarpım negatif.", "The angle is obtuse: the product is negative."], square: ["Vektörler birbirine dik: skaler çarpım sıfır.", "The vectors are perpendicular: the product is zero."], zero: ["Sıfır vektörünün yönü yoktur.", "The zero vector has no direction."],
  opposite: ["Zıt vektörler: bileşke sıfır.", "Opposite vectors: the resultant is zero."],
  tipOf: ["{name} vektörünün ucu ({x}; {y})", "Tip of vector {name} ({x}; {y})"], scene: ["Koordinat düzleminde vektörler", "Vectors in the plane"],
  hint: ["Okların uçlarını sürükleyin.", "Drag the tips of the arrows."], note: ["Kuvvet, hız, yer değiştirme gibi vektörel büyüklükler böyle toplanır. Yön açısı x ekseninden saat yönünün tersine ölçülür. Ondalıklı değerler yuvarlanmıştır.", "Vector quantities such as force, velocity and displacement add in this way. The direction is measured from the x-axis, anticlockwise. Decimal values are rounded."],
};
const TOPICS = ["sum", "diff", "parts", "scale", "dot"];
const fields = settings({ topic: oneOf(...TOPICS), way: oneOf("tip", "para"), k: range(-3, 3, 0.5), whole: flag, ux: range(-7, 7, 0.5), uy: range(-5, 5, 0.5), vx: range(-7, 7, 0.5), vy: range(-5, 5, 0.5) });
const TIME = 5;
const snap = (s, v) => (s.whole ? Math.round(v) : Math.round(v * 2) / 2) || 0;
export const def = {
  id: "vectors",
  words,
  initial: () => ({ topic: "sum", way: "tip", k: 2, whole: true, ux: 4, uy: 1, vx: 1, vy: 3, clock: stopped() }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && within(s.clock.at, 0, 1e6) ? s : null),
  reduce(s, action, value) {
    const calm = s.clock.since === null ? s : { ...s, clock: stopped() };
    switch (action) {
      case "start": return s.topic === "sum" || s.topic === "parts" ? { ...s, clock: { at: 0, since: serverNow() } } : s;
      case "stop": return calm;
      case "random": {
        const pick = (name, most) => { let v = 0; while (!v || v === s[name]) v = roll(-most, most); return v; };
        return { ...calm, ux: pick("ux", 5), uy: pick("uy", 4), vx: pick("vx", 5), vy: pick("vy", 4) };
      }
      case "u": case "v": {
        if (!Array.isArray(value) || !value.every(Number.isFinite) || value.length !== 2) return s;
        const [x, y] = [clamp(snap(s, value[0]), -7, 7), clamp(snap(s, value[1]), -5, 5)];
        return s[`${action}x`] === x && s[`${action}y`] === y ? s : { ...calm, [`${action}x`]: x, [`${action}y`]: y };
      }
      case "ux": case "uy": case "vx": case "vy": case "k": case "topic": case "way": { const next = fields.put(s, action, value); return next === s ? s : { ...next, clock: stopped() }; }
      case "whole": { const next = fields.put(calm, action, value); return next.whole ? { ...next, ...Object.fromEntries(["ux", "uy", "vx", "vy"].map((id) => [id, Math.round(next[id]) || 0])) } : next; }
      default: return s;
    }
  },
  controls(s, w) {
    const walking = s.clock.since !== null && elapsed(s.clock, serverNow()) < TIME;
    const one = s.topic === "parts" || s.topic === "scale";
    return [
      ...fields.controls(s, w, ["topic"]),
      (s.topic === "sum" || s.topic === "parts") && (walking ? { id: "stop", type: "button", label: w("stop"), icon: PiStopBold, main: true } : { id: "start", type: "button", label: w("start"), icon: PiPlayBold, main: true }),
      ...fields.controls(s, w, [s.topic === "sum" && "way"]),
      { id: "random", type: "button", label: w("random"), icon: PiShuffleBold },
      ...fields.controls(s, w, [s.topic === "scale" && "k", "whole", "ux", "uy", !one && "vx", !one && "vy"]).map((item) => (s.whole && /^[uv][xy]$/.test(item.id) ? { ...item, step: 1, min: Math.ceil(item.min), max: Math.floor(item.max) } : item)),
    ].filter(Boolean);
  },
};

const U = "#1d5fd1", V = "#d9480f", R = "#0f766e";
// An arc from one direction to another, in degrees of the plane.
function arc(cx, cy, r, from, to) {
  const at = (deg) => `${cx + Math.cos((deg * Math.PI) / 180) * r} ${cy - Math.sin((deg * Math.PI) / 180) * r}`;
  const turn = ((to - from) + 360) % 360;
  return turn <= 180 ? `M${at(from)}A${r} ${r} 0 0 0 ${at(to)}` : `M${at(to)}A${r} ${r} 0 0 0 ${at(from)}`;
}
export default function Vectors() {
  const tool = useTool(def);
  const { state: s, act, w, locale } = tool;
  const [box, W] = useBox(728);
  const [, draw] = useReducer((n) => n + 1, 0);
  const held = useRef(null);
  const zoom = useRef(8);
  const time = s.clock.since === null ? null : elapsed(s.clock, serverNow()) / TIME;
  const walking = time !== null && time < 1;
  useFrame(walking, draw);
  const over = time !== null && time >= 1 && !tool.watching;
  useEffect(() => { if (over) act("stop"); }, [over, act]);

  const u = [s.ux, s.uy], v = [s.vx, s.vy];
  const r = s.topic === "sum" ? add(u, v) : s.topic === "diff" ? less(u, v) : s.topic === "scale" ? times(s.k, u) : s.topic === "dot" ? along(u, v) : u;
  const two = s.topic !== "parts" && s.topic !== "scale";
  const H = W >= 560 ? 352 : 290;
  // Everything fits; while a tip is held the scale stays as it is.
  const ratio = H / W;
  const all = [u, two ? v : u, ...(r && s.topic !== "diff" ? [r] : [])];
  const need = Math.max(...all.map(([x, y]) => Math.max(Math.abs(x) * 1.14, (Math.abs(y) * 1.16) / ratio)));
  if (!held.current) zoom.current = [6, 8, 10, 13, 17, 24].find((one) => one >= need) ?? 30;
  const far = zoom.current;
  const px = W / 2 / far;
  const X = (x) => W / 2 + x * px, Y = (y) => H / 2 - y * px;
  const number = (value, digits = 2) => signed(new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(Number(value.toFixed(digits)) || 0));
  const pair = (p) => `(${number(p[0])}${tool.lang === "tr" ? ";" : ","} ${number(p[1])})`;
  const long = (p) => { const exact = rootText(p); return exact?.includes("√") ? `${exact} ≈ ${number(size(p))}` : number(size(p)); };

  const tips = [["u", u], ...(two ? [["v", s.topic === "sum" && s.way === "tip" ? add(u, v) : v]] : [])];
  const onPoint = (kind, at) => {
    const place = [(at.x - W / 2) / px, (H / 2 - at.y) / px];
    if (kind === "down") {
      const near = tips.map(([id, p]) => [id, Math.hypot(X(p[0]) - at.x, Y(p[1]) - at.y)]).sort((a, b) => a[1] - b[1])[0];
      if (near[1] > 40) return false;
      held.current = near[0];
      return true;
    }
    if (!held.current) return undefined;
    act(held.current, held.current === "v" && s.topic === "sum" && s.way === "tip" ? less(place, u) : place);
    if (kind === "up") { held.current = null; draw(); }
    return undefined;
  };
  const line = (from, to, color, more = {}) => <Arrow x1={X(from[0])} y1={Y(from[1])} x2={X(to[0])} y2={Y(to[1])} color={color} width={6} head={20} {...more} />;
  // A name beside the middle of an arrow, on its left or right.
  const name = (from, to, text, color, way = 1) => {
    const d = less(to, from);
    const l = size(d) || 1;
    const off = text.length > 1 ? 24 + 20 * Math.abs(d[1] / l) : 24;
    return <VecName x={X((from[0] + to[0]) / 2) - (d[1] / l) * off * way} y={Y((from[1] + to[1]) / 2) - (d[0] / l) * 24 * way + 7} color={color}>{text}</VecName>;
  };
  const O = [0, 0];
  const grip = (id, p) => <Handle key={id} x={X(p[0])} y={Y(p[1])} label={w("tipOf", { name: id, x: number(s[`${id}x`]), y: number(s[`${id}y`]) })} onKey={tool.watching ? undefined : (dx, dy) => act(id, [s[`${id}x`] + dx * (s.whole ? 1 : 0.5), s[`${id}y`] - dy * (s.whole ? 1 : 0.5)])}><circle r="22" fill="transparent" /><circle r="10" fill={id === "u" ? U : V} fillOpacity=".22" stroke={id === "u" ? U : V} strokeWidth="2.5" /></Handle>;
  const [hu, hv, ang] = [heading(u), heading(v), two ? between(u, v) : null];
  const path = s.topic === "parts" ? [O, [u[0], 0], u] : [O, u, add(u, v)];
  const step = walking ? walk(path, time) : null;
  const say = s.topic === "dot" ? (ang === null ? "zero" : dot(u, v) === 0 ? "square" : dot(u, v) > 0 ? "acute" : "obtuse") : s.topic === "scale" ? (none(r) ? "sayscale0" : s.k > 0 ? "sayscaleUp" : "sayscaleDown") : s.topic === "sum" && none(r) && !none(u) ? "opposite" : `say${s.topic}`;
  const R_ = { sum: "u + v", diff: "u − v", scale: `${number(s.k)}u` }[s.topic];
  const unit = (c) => (c === 1 ? "" : c === -1 ? "−" : number(c));
  const head = { sum: <><Vec>u</Vec> + <Vec>v</Vec> = {pair(r ?? O)}</>, diff: <><Vec>u</Vec> − <Vec>v</Vec> = {pair(r ?? O)}</>, parts: <><Vec>u</Vec> = {unit(u[0])}<Vec>i</Vec> {u[1] < 0 ? "−" : "+"} {unit(Math.abs(u[1]))}<Vec>j</Vec></>, scale: <>{number(s.k)} · <Vec>u</Vec> = {pair(r ?? O)}</>, dot: <><Vec>u</Vec> · <Vec>v</Vec> = {`${u[0] < 0 ? `(${number(u[0])})` : number(u[0])}·${v[0] < 0 ? `(${number(v[0])})` : number(v[0])} + ${u[1] < 0 ? `(${number(u[1])})` : number(u[1])}·${v[1] < 0 ? `(${number(v[1])})` : number(v[1])} = ${number(dot(u, v))}`}</> }[s.topic];
  const grid = far > 13 ? 5 : far > 8 ? 2 : 1;
  const top = H / 2 / px;
  return (
    <Lab tool={tool} more={["whole", "ux", "uy", "vx", "vy"]} hint={w("hint")} note={w("note")}>
      <p className="lab-nm-sum" style={{ fontSize: "1.65rem", minHeight: "2.5rem" }} role="status"><span>{head}</span></p>
      <div ref={box}>
        <Fit width={W} height={H} label={w("scene")} onPoint={tool.watching ? undefined : onPoint}>
          <Axes win={[-far, far, -top, top]} X={X} Y={Y} stepX={grid} stepY={grid} box={[0, 0, W, H]} number={number} />
          {s.topic === "sum" && !none(u) && !none(v) && <path d={`M${X(0)} ${Y(0)}L${X(u[0])} ${Y(u[1])}L${X(r[0])} ${Y(r[1])}L${X(v[0])} ${Y(v[1])}Z`} fill={R} opacity=".08" />}
          {s.topic === "sum" && s.way === "para" && <>{line(v, r, U, { width: 2.4, head: 0.01, dashed: true, opacity: 0.7 })}{line(u, r, V, { width: 2.4, head: 0.01, dashed: true, opacity: 0.7 })}</>}
          {s.topic === "parts" && !none(u) && (
            <g>
              <path d={`M${X(u[0])} ${Y(0)}V${Y(u[1])}M${X(0)} ${Y(u[1])}H${X(u[0])}`} stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 5" fill="none" />
              {line(O, [u[0], 0], V, { width: 5, head: 17 })}{line(O, [0, u[1]], R, { width: 5, head: 17 })}
              {u[0] !== 0 && <T x={X(u[0] / 2)} y={Y(0) + (u[1] >= 0 ? 36 : -14)} halo color={V} size="l">{`uₓ = ${number(u[0])}`}</T>}
              {u[1] !== 0 && <T x={X(0) + (u[0] >= 0 ? -28 : 28)} y={Y(u[1] / 2) + 6} halo color={R} size="l" anchor={u[0] >= 0 ? "end" : "start"}>{`uᵧ = ${number(u[1])}`}</T>}
              <path d={arc(X(0), Y(0), 46, 0, hu)} fill="none" stroke="#7c3aed" strokeWidth="3" />
              <T x={X(0) + Math.cos((hu / 2) * Math.PI / 180) * 72 * (hu > 180 ? -1 : 1)} y={Y(0) - Math.sin((hu / 2) * Math.PI / 180) * 66 * (hu > 180 ? -1 : 1) + 5} halo color="#7c3aed">{`${number(hu > 180 ? 360 - hu : hu, 0)}°`}</T>
            </g>
          )}
          {s.topic === "dot" && r && !none(u) && (
            <g>
              <line x1={X(-v[0] * 9)} y1={Y(-v[1] * 9)} x2={X(v[0] * 9)} y2={Y(v[1] * 9)} stroke={V} strokeWidth="1.5" strokeDasharray="3 6" opacity=".6" />
              <path d={`M${X(u[0])} ${Y(u[1])}L${X(r[0])} ${Y(r[1])}`} stroke="#64748b" strokeWidth="2.4" strokeDasharray="7 5" />
              {ang !== null && <><path d={arc(X(0), Y(0), 44, hu, hv)} fill="none" stroke="#7c3aed" strokeWidth="3" />{(() => { const mid = add(times(1 / size(u), u), times(1 / size(v), v)); const q = size(mid) < 0.05 ? [-u[1] / size(u), u[0] / size(u)] : times(1 / size(mid), mid); return <T x={X(0) + q[0] * 68} y={Y(0) - q[1] * 68 + 5} halo color="#7c3aed">{`${number(ang, 1)}°`}</T>; })()}</>}
            </g>
          )}
          {s.topic === "scale" && line(O, r, R, { width: 11, head: 27, opacity: 0.55 })}
          {two && (s.topic === "sum" && s.way === "tip" ? <>{line(O, v, V, { width: 2.5, head: 12, opacity: 0.35 })}{line(u, add(u, v), V)}{name(u, add(u, v), "v", V, ((u[0] * v[1] - u[1] * v[0]) >= 0 ? -1 : 1))}</> : <>{line(O, v, V)}{name(O, v, "v", V, (u[0] * v[1] - u[1] * v[0]) >= 0 ? 1 : -1)}</>)}
          {line(O, u, U)}
          {!none(u) && name(O, u, "u", U, s.topic === "scale" ? 1 : (u[0] * v[1] - u[1] * v[0]) >= 0 && two ? -1 : 1)}
          {s.topic === "dot" && r && !none(r) && line(O, r, R, { width: 8, head: 20, opacity: 0.85 })}
          {s.topic === "sum" && !none(r) && <g opacity={walking ? 0.25 : 1}>{line(O, r, R, { width: 8, head: 24 })}{name(O, r, R_, R, (u[0] * v[1] - u[1] * v[0]) >= 0 ? 1 : -1)}</g>}
          {s.topic === "diff" && !none(r) && <>{line(v, u, R, { width: 8, head: 24 })}{name(v, u, R_, R, (u[0] * v[1] - u[1] * v[0]) >= 0 ? -1 : 1)}</>}
          {s.topic === "scale" && !none(r) && Math.abs(s.k) !== 1 && name(s.k > 0 ? u : O, r, R_, R, s.k > 0 ? -1 : 1)}
          {!walking && tips.map(([id, p]) => grip(id, p))}
          {step && (
            <g>
              <path d={`M${X(0)} ${Y(0)}${path.slice(1, step.leg + 1).map((p) => `L${X(p[0])} ${Y(p[1])}`).join("")}L${X(step.at[0])} ${Y(step.at[1])}`} fill="none" stroke="#facc15" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              <path d={`M${X(0)} ${Y(0)}L${X(step.at[0])} ${Y(step.at[1])}`} stroke={R} strokeWidth="3.5" strokeDasharray="8 6" />
              <g transform={`translate(${X(step.at[0])} ${Y(step.at[1])}) rotate(${-step.way})`}><path d="M24 0C20 -4 12 -4.5 6 -4.5L-6 -21H-11L-5 -4.5H-14L-19 -11H-23L-19.5 0L-23 11H-19L-14 4.5H-5L-11 21H-6L6 4.5C12 4.5 20 4 24 0Z" fill="#fff" stroke="#334155" strokeWidth="2" strokeLinejoin="round" /><circle cx="14" r="2.4" fill="#38bdf8" /></g>
            </g>
          )}
        </Fit>
      </div>
      <p className="lab-sc-say" role="status"><span>{w(say, { k: number(Math.abs(s.k)) })}</span></p>
      <Facts items={[
        { key: "u", label: <>|<Vec>u</Vec>| , <Vec>u</Vec> = {pair(u)}</>, value: long(u), color: U },
        two && { key: "v", label: <>|<Vec>v</Vec>| , <Vec>v</Vec> = {pair(v)}</>, value: long(v), color: V },
        s.topic !== "dot" && s.topic !== "parts" && { key: "r", label: w("length"), value: `${long(r)}`, color: R },
        s.topic === "parts" || s.topic === "scale" ? { key: "a", label: w("angle"), value: hu === null ? "—" : `${number(hu, 1)}°`, color: "#7c3aed" } : { key: "b", label: w("angleBetween"), value: ang === null ? "—" : `${number(ang, 1)}°`, color: "#7c3aed" },
        s.topic === "dot" && { key: "p", label: w("proj"), value: r ? number(size(r)) : "—", color: R },
        s.topic === "sum" && { key: "ra", label: w("angle"), value: none(r) ? "—" : `${number(heading(r), 1)}°`, color: R },
      ]} />
    </Lab>
  );
}
