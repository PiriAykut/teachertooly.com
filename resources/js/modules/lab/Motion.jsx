/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useMemo } from "react";
import { PiArrowCounterClockwiseBold, PiBookmarkSimpleBold, PiTrashBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { balls, dragOf, niceStep, places, pointAt, pushed, PUSH_TIME, throwBall } from "./motion.logic";
import { clamp, elapsed, flag, goodClock, oneOf, range, settings, started, stopped } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords,
  mode: ["Deney", "Experiment"], throw: ["Atış", "Throwing"], push: ["Kuvvet", "Force"], start: ["Başlat", "Start"], rewind: ["Başa Al", "Back To Start"], keep: ["İzi Sakla", "Keep The Path"], dropKept: ["İzleri Sil", "Clear Paths"],
  speed: ["İlk Sürat (m/s)", "First Speed (m/s)"], angle: ["Açı (°)", "Angle (°)"], height: ["Yükseklik (m)", "Height (m)"], place: ["Yer", "Place"], earth: ["Dünya", "Earth"], moon: ["Ay", "Moon"], mars: ["Mars", "Mars"], drag: ["Hava Direnci", "Air Drag"],
  ball: ["Cisim", "Ball"], football: ["Futbol Topu", "Football"], tennis: ["Tenis Topu", "Tennis Ball"], shot: ["Gülle", "Shot"], pingpong: ["Pinpon Topu", "Ping-Pong Ball"], arrows: ["Hız Okları", "Velocity Arrows"],
  graph: ["Grafik", "Graph"], "y-t": ["Yükseklik – Zaman", "Height – Time"], "x-t": ["Yol – Zaman", "Distance – Time"], "v-t": ["Sürat – Zaman", "Speed – Time"], "a-t": ["İvme – Zaman", "Acceleration – Time"],
  force: ["Kuvvet (N)", "Force (N)"], mass: ["Kütle (kg)", "Mass (kg)"], mu: ["Sürtünme Katsayısı", "Friction Coefficient"], first: ["İlk Hız (m/s)", "First Velocity (m/s)"],
  graph2: ["Grafik", "Graph"], time: ["Zaman", "Time"], distance: ["Yol", "Distance"], now: ["Sürat", "Speed"], high: ["Yükseklik", "Height"], range: ["Menzil", "Range"], top: ["En Yüksek Nokta", "Highest Point"], flight: ["Uçuş Süresi", "Time Of Flight"], acceleration: ["İvme", "Acceleration"], friction: ["Sürtünme Kuvveti", "Friction"], net: ["Net Kuvvet", "Net Force"],
  noAir: ["hava direnci olmadan", "without air drag"], faster: ["Gösterim {n} kat hızlı", "Shown {n}× faster"], aim: ["Nişan oku: açı ve sürat", "Aiming arrow: angle and speed"], scene: ["Topun yolu", "Path of the ball"], scenePush: ["Yatay yolda itilen kutu", "A box pushed along level ground"],
  atRest: ["Kuvvet, sürtünmeyi yenemiyor: kutu duruyor.", "The force cannot overcome friction: the box stays still."], faster2: ["Net kuvvet ileri: kutu hızlanıyor.", "The net force points forwards: the box speeds up."], slower: ["Net kuvvet geriye: kutu yavaşlayıp duruyor.", "The net force points backwards: the box slows down and stops."], steady: ["Net kuvvet sıfır: hız değişmiyor.", "No net force: the velocity does not change."],
  hintThrow: ["Oku sürükleyerek nişan alın, sonra Başlat’a basın.", "Drag the arrow to aim, then press Start."], hintPush: ["Değerleri değiştirip grafiğin nasıl değiştiğine bakın.", "Change the values and see how the graph changes."],
  noteThrow: ["Topun dönmesi, rüzgâr ve yüksekliğe göre değişen hava yoğunluğu katılmaz; sürüklenme katsayısı sabittir. Ay’da hava yoktur, Mars’ta çok azdır.", "Spin, wind and the thinning of air with height are left out; the drag coefficient is constant. The Moon has no air and Mars very little."],
  notePush: ["Duran ve kayan cisim için aynı sürtünme katsayısı kullanılır; hava direnci yoktur, g = 9,81 m/s².", "The same friction coefficient is used at rest and while sliding; no air drag, g = 9.81 m/s²."],
};
const shape = {
  mode: oneOf("throw", "push"), speed: range(2, 40), angle: range(0, 90), height: range(0, 20), place: oneOf(...Object.keys(places)), drag: flag, ball: oneOf(...Object.keys(balls)), arrows: flag,
  graph: oneOf("y-t", "x-t", "v-t"), force: range(0, 100, 5), mass: range(1, 20), mu: range(0, 0.8, 0.05), first: range(0, 10), graph2: oneOf("x-t", "v-t", "a-t"),
};
const fields = settings(shape);
const still = ["arrows", "graph", "graph2"];
const flying = (s) => throwBall({ speed: s.speed, angle: s.angle, height: s.height, g: places[s.place].g, drag: s.drag ? dragOf(s.ball, places[s.place].air) : 0 });
const lasts = (s) => (s.mode === "push" ? PUSH_TIME : Math.max(0.01, flying(s).at(-1).t));
// A long flight is not waited for: it is shown faster.
const rateOf = (s) => { const t = lasts(s); return s.mode === "push" || t <= 7 ? 1 : Math.ceil(t / 6); };
const goodPath = (one) => shape.speed.good(one.speed) && shape.angle.good(one.angle) && shape.height.good(one.height) && shape.place.good(one.place) && shape.drag.good(one.drag) && shape.ball.good(one.ball);

export const def = {
  id: "motion",
  words,
  quiet: ["start", "pause", "rewind"],
  initial: () => ({ mode: "throw", speed: 18, angle: 45, height: 0, place: "earth", drag: false, ball: "football", arrows: true, graph: "y-t", force: 30, mass: 5, mu: 0.3, first: 0, graph2: "v-t", clock: stopped(), kept: [] }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && s.clock.at >= 0 && s.kept.length <= 4 && s.kept.every(goodPath) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const rate = rateOf(s);
    const t = Math.min(elapsed(s.clock, now, rate), lasts(s));
    switch (action) {
      case "start": return { ...s, clock: started(stopped(t >= lasts(s) ? 0 : t), now) };
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(t) };
      case "rewind": return s.clock.since === null && !s.clock.at ? s : { ...s, clock: stopped() };
      case "time": return Number.isFinite(value) ? { ...s, clock: stopped(clamp(value, 0, lasts(s))) } : s;
      case "keep": {
        const one = Object.fromEntries(["speed", "angle", "height", "place", "drag", "ball"].map((key) => [key, s[key]]));
        return s.kept.some((old) => JSON.stringify(old) === JSON.stringify(one)) ? s : { ...s, kept: [...s.kept.slice(-3), one] };
      }
      case "dropKept": return s.kept.length ? { ...s, kept: [] } : s;
      case "aim": {
        const next = fields.put(fields.put(s, "angle", value?.angle), "speed", value?.speed);
        return next === s ? s : { ...next, clock: stopped() };
      }
      default: {
        const next = fields.put(s, action, value);
        return next === s || still.includes(action) ? next : { ...next, clock: stopped() };
      }
    }
  },
  controls: (s, w) => {
    const running = s.clock.since !== null && elapsed(s.clock, serverNow(), rateOf(s)) < lasts(s);
    return [
      runButton(w, running),
      { id: "rewind", type: "button", label: w("rewind"), icon: PiArrowCounterClockwiseBold },
      ...(s.mode === "throw" ? [
        { id: "keep", type: "button", label: w("keep"), icon: PiBookmarkSimpleBold },
        s.kept.length > 0 && { id: "dropKept", type: "button", label: w("dropKept"), icon: PiTrashBold },
      ] : []),
      ...fields.controls(s, w, ["mode"]),
      ...(s.mode === "throw" ? fields.controls(s, w, ["speed", "angle", "height", "drag", "place", "ball", "graph", "arrows"])
        : fields.controls(s, w, ["force", "mass", "mu", "first", "graph2"])),
    ].filter(Boolean);
  },
};

const colors = ["#f59e0b", "#8b5cf6", "#10b981", "#ec4899"];
const brand = "rgb(var(--brand-600))";

function Graph({ curves, t, end, unit, label, number, height = 170 }) {
  const all = curves.flatMap(({ points }) => points.map(([, y]) => y));
  const [low, high] = [Math.min(0, ...all), Math.max(0.1, ...all)];
  const stepY = niceStep(high - low, 3);
  const top = Math.ceil(high / stepY - 1e-9) * stepY;
  const bottom = Math.floor(low / stepY + 1e-9) * stepY;
  const stepX = niceStep(end, 7);
  const x = (value) => 66 + (value / end) * 670;
  const y = (value) => height - 28 - ((value - bottom) / (top - bottom)) * (height - 46);
  const now = curves[0].points.reduce((best, point) => (Math.abs(point[0] - t) < Math.abs(best[0] - t) ? point : best));
  return (
    <Canvas width={760} height={height} label={label}>
      {Array.from({ length: Math.round((top - bottom) / stepY) + 1 }, (_, n) => bottom + n * stepY).map((value) => <g key={value}><line x1="66" x2="736" y1={y(value)} y2={y(value)} stroke={Math.abs(value) < 1e-9 ? "#64748b" : "#e2e8f0"} strokeWidth={Math.abs(value) < 1e-9 ? 2 : 1} /><T x="58" y={y(value) + 5} anchor="end" size="s" soft>{number(value, 2)}</T></g>)}
      {Array.from({ length: Math.floor(end / stepX + 1e-9) + 1 }, (_, n) => n * stepX).map((value) => <T key={value} x={x(value)} y={height - 8} size="s" soft className={Math.round(value / stepX) % 2 ? "lab-sc-wide" : ""}>{`${number(value, 2)}${value ? "" : " s"}`}</T>)}
      {curves.map(({ points, color, dashed }, n) => <polyline key={n} points={points.map((point) => `${x(point[0]).toFixed(1)},${y(point[1]).toFixed(1)}`).join(" ")} fill="none" stroke={color} strokeWidth="3" strokeDasharray={dashed ? "7 6" : undefined} />)}
      <line x1={x(t)} x2={x(t)} y1="18" y2={height - 28} stroke="#94a3b8" strokeDasharray="4 4" />
      <circle cx={x(now[0])} cy={y(now[1])} r="7" fill={curves[0].color} stroke="#fff" strokeWidth="2" />
      <T x="74" y="17" anchor="start" size="s">{`${label} (${unit})`}</T>
    </Canvas>
  );
}

function Throw({ s, tool, t, number }) {
  const { act, w } = tool;
  const points = useMemo(() => flying(s), [s]);
  const plain = useMemo(() => (s.drag ? throwBall({ ...s, drag: 0, g: places[s.place].g }) : null), [s]);
  const kept = useMemo(() => s.kept.map(flying), [s.kept]);
  const all = [points, ...(plain ? [plain] : []), ...kept];
  const far = Math.max(8, ...all.map((path) => path.at(-1).x));
  const high = Math.max(4, ...all.flat().map((point) => point.y));
  const scale = Math.min(650 / far, 226 / high);
  const [ox, oy] = [70, 266];
  const put = ({ x, y }) => [ox + x * scale, oy - y * scale];
  const now = pointAt(points, t);
  const [bx, by] = put(now);
  const grid = niceStep(650 / scale, 8);
  const arm = 30 + s.speed * 2.6;
  const [sx, sy] = put({ x: 0, y: s.height });
  const a = (s.angle * Math.PI) / 180;
  const tip = [sx + arm * Math.cos(a), sy - arm * Math.sin(a)];
  const line = (path) => path.map((point) => put(point).map((value) => value.toFixed(1)).join(",")).join(" ");
  const aim = (kind, at) => {
    if (kind === "down" && Math.hypot(at.x - tip[0], at.y - tip[1]) > 45 && Math.hypot(at.x - sx, at.y - sy) > 45) return false;
    if (kind === "move") act("aim", { angle: Math.round(clamp((Math.atan2(sy - at.y, at.x - sx) * 180) / Math.PI, 0, 90)), speed: Math.round(clamp((Math.hypot(at.x - sx, at.y - sy) - 30) / 2.6, 2, 40)) });
    return undefined;
  };
  const value = { "y-t": (p) => p.y, "x-t": (p) => p.x, "v-t": (p) => Math.hypot(p.vx, p.vy) }[s.graph];
  const rate = rateOf(s);
  return (
    <>
      <Canvas width={760} height={296} label={w("scene")} onPoint={tool.watching ? undefined : aim} style={{ background: { earth: "#e0f2fe", moon: "#e2e8f0", mars: "#ffedd5" }[s.place] }}>
        {Array.from({ length: Math.floor(680 / scale / grid) + 1 }, (_, n) => n * grid).map((value) => <g key={value}><line x1={ox + value * scale} x2={ox + value * scale} y1="10" y2={oy} stroke="#fff" strokeWidth="1.5" /></g>)}
        {Array.from({ length: Math.floor(280 / scale / grid) + 1 }, (_, n) => n * grid).slice(1).map((value) => <g key={value}><line x1={ox} x2="760" y1={oy - value * scale} y2={oy - value * scale} stroke="#fff" strokeWidth="1.5" /><T x={ox - 32} y={oy - value * scale + 5} size="s" className="lab-sc-wide">{number(value)}</T></g>)}
        <rect y={oy} width="760" height="30" fill={{ earth: "#4d7c5a", moon: "#64748b", mars: "#b45309" }[s.place]} />
        {Array.from({ length: Math.floor(680 / scale / grid) + 1 }, (_, n) => n * grid).map((value) => <T key={value} x={ox + value * scale} y="287" size="s" color="#fff" className={Math.round(value / grid) % 2 ? "lab-sc-wide" : ""}>{`${number(value)} m`}</T>)}
        {s.height > 0 && <rect x={ox - 26} y={sy} width="36" height={oy - sy} fill="#94a3b8" />}
        {kept.map((path, n) => <polyline key={n} points={line(path)} fill="none" stroke={colors[n]} strokeWidth="3" opacity=".75" />)}
        {plain && <polyline points={line(plain)} fill="none" stroke="#64748b" strokeWidth="2.5" strokeDasharray="8 6" />}
        <polyline points={line(points)} fill="none" stroke={brand} strokeWidth="2" opacity=".35" />
        <polyline points={line([...points.filter((point) => point.t <= t), now])} fill="none" stroke={brand} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        {t === 0 && <><Arrow x1={sx} y1={sy} x2={tip[0]} y2={tip[1]} color="#dc2626" width={5} head={16} />
          <path d={`M${sx + 34} ${sy}A34 34 0 0 0 ${sx + 34 * Math.cos(a)} ${sy - 34 * Math.sin(a)}`} fill="none" stroke="#dc2626" strokeWidth="2" />
          <T x={tip[0] + 14} y={tip[1] - 8} anchor="start" color="#b91c1c" halo>{`${s.angle}° · ${s.speed} m/s`}</T>
          {!tool.watching && <Handle x={tip[0]} y={tip[1]} label={w("aim")} onKey={(dx, dy) => act("aim", { angle: s.angle - dy, speed: s.speed + dx })}><circle r="22" fill="transparent" /></Handle>}</>}
        {t > 0 && s.arrows && <><Arrow x1={bx} y1={by} x2={bx + now.vx * 3.2} y2={by} color="#2563eb" width={3} /><Arrow x1={bx} y1={by} x2={bx} y2={by - now.vy * 3.2} color="#16a34a" width={3} /></>}
        <circle cx={bx} cy={by} r="10" fill="#1e293b" stroke="#fff" strokeWidth="3" />
        {rate > 1 && <T x="748" y="24" anchor="end" size="s">{w("faster", { n: rate })}</T>}
      </Canvas>
      <Graph number={number} t={t} end={Math.max(...[points, ...(plain ? [plain] : [])].map((path) => path.at(-1).t))} label={w(s.graph)} unit={s.graph === "v-t" ? "m/s" : "m"} height={136}
        curves={[{ points: points.map((p) => [p.t, value(p)]), color: brand }, ...(plain ? [{ points: plain.map((p) => [p.t, value(p)]), color: "#64748b", dashed: true }] : [])]} />
      <Facts items={[
        { label: w("time"), value: `${number(t, 2)} s` }, { label: w("now"), value: `${number(Math.hypot(now.vx, now.vy))} m/s` },
        { label: w("range"), value: `${number(points.at(-1).x)} m`, color: brand }, { label: w("top"), value: `${number(Math.max(...points.map((p) => p.y)))} m` }, { label: w("flight"), value: `${number(points.at(-1).t, 2)} s` },
        plain && { label: `${w("range")} (${w("noAir")})`, value: `${number(plain.at(-1).x)} m`, color: "#64748b" },
      ]} />
    </>
  );
}

function Push({ s, tool, t, number }) {
  const { w } = tool;
  const run = pushed({ force: s.force, mass: s.mass, mu: s.mu, start: s.first });
  const now = run.at(t);
  const moving = now.v > 1e-6 || (run.a > 0 && t === 0);
  const friction = moving ? run.friction : Math.min(s.force, run.friction);
  const net = s.force - friction;
  const size = 46 + s.mass * 2.6;
  const [cx, ground] = [360, 190];
  const shift = (now.x * 30) % 90;
  const say = !run.moves || (t > 0 && !moving) ? "atRest" : run.a > 0 ? "faster2" : run.a < 0 ? "slower" : "steady";
  const key = { "x-t": "x", "v-t": "v", "a-t": "a" }[s.graph2];
  const points = Array.from({ length: 201 }, (_, n) => run.at((PUSH_TIME * n) / 200));
  return (
    <>
      <Canvas width={760} height={240} label={w("scenePush")} style={{ background: "#f0f9ff" }}>
        {[0, 1, 2].map((n) => { const x = ((((n * 300 - now.x * 6) % 900) + 900) % 900) - 70; return <path key={n} d={`M${x} 190q30 -70 80 -40q40 -50 90 0q40 10 50 40z`} fill="#bae6c8" />; })}
        <rect y={ground} width="760" height="50" fill="#64748b" />
        {Array.from({ length: 11 }, (_, n) => <rect key={n} x={n * 90 - shift - 40} y={ground + 20} width="44" height="6" rx="3" fill="#f8fafc" opacity=".8" />)}
        {s.mu > 0 && Array.from({ length: 60 }, (_, n) => <circle key={n} cx={(((n * 13.7 - now.x * 30) % 780) + 780) % 780 - 10} cy={ground + 3 + (n % 3) * 2} r={1 + s.mu * 2.4} fill="#1e293b" opacity=".55" />)}
        <rect x={cx - size / 2} y={ground - size} width={size} height={size} rx="8" fill="#d6a76a" stroke="#92683a" strokeWidth="3" />
        <path d={`M${cx - size / 2} ${ground - size / 2}h${size}M${cx} ${ground - size}v${size}`} stroke="#92683a" strokeWidth="2" opacity=".45" />
        <T x={cx} y={ground - size / 2 + 6} halo>{`${s.mass} kg`}</T>
        {s.force > 0 && <><Arrow x1={cx + size / 2} y1={ground - size / 2} x2={cx + size / 2 + 14 + s.force * 1.8} y2={ground - size / 2} color="#2563eb" width={7} head={18} /><T x={cx + size / 2 + 12} y={ground - size / 2 - 16} anchor="start" color="#1d4ed8">{`F = ${number(s.force)} N`}</T></>}
        {friction > 0.01 && <><Arrow x1={cx - size / 2} y1={ground - 12} x2={cx - size / 2 - 14 - friction * 1.8} y2={ground - 12} color="#dc2626" width={7} head={18} /><T x={cx - size / 2 - 12} y={ground - 32} anchor="end" color="#b91c1c">{`${w("friction")} ${number(friction)} N`}</T></>}
        <T x="14" y="28" anchor="start" size="l">{`${number(now.v)} m/s`}</T>
      </Canvas>
      <p className="lab-sc-say" role="status"><span>{w(say)}</span></p>
      <Graph number={number} t={t} end={PUSH_TIME} label={w(s.graph2)} unit={{ "x-t": "m", "v-t": "m/s", "a-t": "m/s²" }[s.graph2]} curves={[{ points: points.map((p) => [p.t, p[key]]), color: brand }]} />
      <Facts items={[{ label: w("time"), value: `${number(t, 1)} s` }, { label: w("distance"), value: `${number(now.x)} m` }, { label: w("net"), value: `${number(net)} N` }, { label: w("acceleration"), value: `${number(net / s.mass, 2)} m/s²` }]} />
    </>
  );
}

export default function Motion() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const end = lasts(s);
  const t = Math.min(elapsed(s.clock, serverNow(), rateOf(s)), end);
  useRedraw(s.clock.since !== null && t < end);
  // At the end the clock stops, so that a phone offers "start" again as well.
  const over = s.clock.since !== null && t >= end && !tool.watching;
  useEffect(() => { if (over) act("pause"); }, [over, act]);
  const Show = s.mode === "throw" ? Throw : Push;
  return (
    <Lab tool={tool} drag={{ x: "speed", y: "angle" }} more={["keep", "ball", "arrows", "graph", "dropKept"]} hint={w(s.mode === "throw" ? "hintThrow" : "hintPush")} note={w(s.mode === "throw" ? "noteThrow" : "notePush")}>
      <Show s={s} tool={tool} t={t} number={number} />
    </Lab>
  );
}
