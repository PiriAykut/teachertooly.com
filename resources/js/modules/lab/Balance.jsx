/* eslint-disable react-refresh/only-export-components */
import "./math.css";
import { PiArrowsClockwiseBold, PiArrowsDownUpBold, PiLightbulbBold, PiRewindBold } from "react-icons/pi";
import { Canvas, Choice, Stage, Step } from "../kit/ui";
import useTool from "../kit/useTool";
import { answerOf, both, equation, equationText, LEVELS, make, nextStep, sideAt, sideText, soundEquation, stateOf, stepText } from "./equation";
import { among, fSub, fText, int, isInt, put } from "./mathCore";
import { useBox, useDeck } from "./mathParts";

const words = {
  new: ["Yeni Denklem", "New Equation"], level: ["Seviye", "Level"], next: ["Adımı Göster", "Show A Step"], restart: ["Başa Dön", "Start Again"],
  op: ["İşlem", "Operation"], add: ["Ekle", "Add"], subtract: ["Çıkar", "Subtract"], multiply: ["Çarp", "Multiply"], divide: ["Böl", "Divide"],
  n: ["Kaç", "Amount"], of: ["Neyi", "What"], ones: ["Sayı", "Number"], xs: ["x'li Terim", "x Term"], apply: ["İki Tarafa Uygula", "Do To Both Sides"],
  trial: ["Sayı Dene", "Try A Number"], t: ["Denenen x", "Trial x"],
  a: ["Solda x Sayısı", "x's On The Left"], b: ["Solda Sayı", "Number On The Left"], c: ["Sağda x Sayısı", "x's On The Right"], d: ["Sağda Sayı", "Number On The Right"],
  scales: ["Terazi: solda {l}, sağda {r}", "Scales: {l} on the left, {r} on the right"],
  even: ["x = {t} için iki taraf eşit: {l} = {r}. Terazi dengede.", "For x = {t} both sides are equal: {l} = {r}. The scales are level."], heavyL: ["x = {t} için sol taraf daha büyük: {l} > {r}.", "For x = {t} the left side is greater: {l} > {r}."], heavyR: ["x = {t} için sağ taraf daha büyük: {l} < {r}.", "For x = {t} the right side is greater: {l} < {r}."],
  solved: ["Çözüm: x = {x}", "Solution: x = {x}"], proof: ["Kontrol: x yerine {x} yazılınca iki taraf da {v} olur.", "Check: with {x} for x, both sides come to {v}."],
  never: ["Bu denklemi sağlayan hiçbir x yoktur: iki taraf hiçbir zaman eşit olmaz.", "No x makes this true: the sides are never equal."], always: ["Her x bu denklemi sağlar: iki taraf her zaman eşittir.", "Every x makes this true: the sides are always equal."],
  hint: ["Kefedeki bir parçaya dokununca aynısı iki taraftan da kalkar. Kırmızı parçalar negatiftir.", "Tap a piece on a pan to take the same away from both sides. Red pieces are negative."],
};
const OPS = ["subtract", "add", "divide", "multiply"];
const MOST = 30;
const play = (s) => s.steps.reduce((eq, step) => eq && both(eq, step), s.start);
const open = (start, more) => ({ start, steps: [], op: "subtract", n: 1, of: "ones", trial: false, t: 1, ...more });
const initial = () => open(equation(3, 5, 1, 13), { level: 4 });
const COEFFICIENTS = ["a", "b", "c", "d"];

export const def = {
  id: "balance",
  words,
  initial,
  check(s) {
    const sound = soundEquation(s.start) && s.start.every((f) => f[1] === 1 && Math.abs(f[0]) <= 200) && Array.isArray(s.steps) && s.steps.length <= MOST
      && s.steps.every((step) => ["add", "subtract", "multiply", "divide"].includes(step.op) && isInt(step.n, -LIMIT, LIMIT) && typeof step.x === "boolean")
      && OPS.includes(s.op) && isInt(s.n, -20, 20) && ["ones", "xs"].includes(s.of) && isInt(s.level, 1, LEVELS) && isInt(s.t, -20, 20) && typeof s.trial === "boolean";
    return sound && play(s) ? s : null;
  },
  reduce(s, action, value) {
    const take = (step) => (step && s.steps.length < MOST && both(play(s), step) ? { ...s, steps: [...s.steps, step] } : s);
    switch (action) {
      case "new": return open(make(s.level), { level: s.level, trial: s.trial, t: s.t });
      case "level": {
        const level = int(value, 1, LEVELS, s.level);
        return level === s.level ? s : open(make(level), { level, trial: s.trial, t: s.t });
      }
      case "restart": return s.steps.length ? { ...s, steps: [] } : s;
      case "op": return put(s, { op: among(value, OPS, s.op) });
      case "n": return put(s, { n: int(value, -20, 20, s.n) });
      case "of": return put(s, { of: among(value, ["ones", "xs"], s.of) });
      case "apply": return s.n ? take({ op: s.op, n: s.n, x: s.of === "xs" && ["add", "subtract"].includes(s.op) }) : s;
      case "do": return value && OPS.includes(value.op) && isInt(value.n, -20, 20) && value.n ? take({ op: value.op, n: value.n, x: Boolean(value.x) }) : s;
      case "next": return take(nextStep(play(s)));
      case "trial": return put(s, { trial: Boolean(value) });
      case "t": return put(s, { t: int(value, -20, 20, s.t) });
      case "a": case "b": case "c": case "d": {
        const at = COEFFICIENTS.indexOf(action);
        const now = play(s).every((f) => f[1] === 1 && Math.abs(f[0]) <= 200) && s.steps.length ? play(s) : s.start;
        const n = int(value, -30, 30, now[at][0]);
        if (n === now[at][0]) return s;
        return { ...s, start: now.map((f, i) => (i === at ? [n, 1] : f)), steps: [] };
      }
      default: return s;
    }
  },
  controls(s, w) {
    const eq = play(s);
    const done = stateOf(eq).is !== "open";
    const own = eq.every((f) => f[1] === 1 && Math.abs(f[0]) <= 200) && s.steps.length ? eq : s.start;
    return [
      { id: "apply", type: "button", label: w("apply"), icon: PiArrowsDownUpBold, main: true, disabled: !s.n || s.steps.length >= MOST },
      { id: "next", type: "button", label: w("next"), icon: PiLightbulbBold, disabled: done || s.steps.length >= MOST },
      { id: "restart", type: "button", label: w("restart"), icon: PiRewindBold, disabled: !s.steps.length },
      { id: "new", type: "button", label: w("new"), icon: PiArrowsClockwiseBold },
      { id: "level", type: "step", label: w("level"), value: s.level, min: 1, max: LEVELS },
      { id: "op", type: "choice", label: w("op"), value: s.op, options: OPS.map((id) => ({ id, label: w(id) })) },
      { id: "n", type: "step", label: w("n"), value: s.n, min: -20, max: 20 },
      ["add", "subtract"].includes(s.op) && { id: "of", type: "choice", label: w("of"), value: s.of, options: ["ones", "xs"].map((id) => ({ id, label: w(id) })) },
      { id: "trial", type: "toggle", label: w("trial"), value: s.trial },
      s.trial && { id: "t", type: "step", label: w("t"), value: s.t, min: -20, max: 20 },
      ...COEFFICIENTS.map((id, at) => ({ id, type: "step", label: w(id), value: own[at][0], min: Math.min(-30, own[at][0]), max: Math.max(30, own[at][0]) })),
    ].filter(Boolean);
  },
};
const LIMIT = 99999;

// The pieces on one pan: [{ k: "x" | "1", sign, w, h, text, x, y, many }], heaped up from the plate.
function pieces([much, more], room) {
  const out = [];
  const some = (f, k, side, most) => {
    if (!f[0]) return;
    const sign = Math.sign(f[0]);
    const name = k === "x" ? "x" : "";
    if (f[1] === 1 && Math.abs(f[0]) <= most) for (let n = 0; n < Math.abs(f[0]); n += 1) out.push({ k, sign, w: side, h: side, text: `${sign < 0 ? "−" : ""}${name || 1}` });
    else { const text = `${fText(f)}${name}`; out.push({ k, sign, w: Math.max(54, text.length * 13 + 16), h: 46, text, many: true }); }
  };
  some(much, "x", 38, 10);
  some(more, "1", 25, 24);
  let row = [];
  let [wide, base] = [0, 0];
  const close = () => {
    let x = -(wide - 4) / 2;
    for (const p of row) { p.x = x + p.w / 2; p.y = -base - p.h / 2; x += p.w + 4; }
    base += Math.max(0, ...row.map((p) => p.h)) + 3;
    [row, wide] = [[], 0];
  };
  for (const p of out) {
    if (row.length && (wide + p.w > room || (p.k !== row[0].k && row[0].k === "x" && row.length > 2))) close();
    row.push(p);
    wide += p.w + 4;
  }
  close();
  return out;
}

export default function Balance() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const [box, width] = useBox(688);
  const deck = useDeck(tool, ["apply", "next", "restart", "new"], ["op", "n", "of"]);
  const eq = play(s);
  const now = stateOf(eq);
  const x = answerOf(s.start);
  const trial = [s.t, 1];
  const [l, r] = [sideAt(eq[0], eq[1], trial), sideAt(eq[2], eq[3], trial)];
  const more = fSub(l, r)[0] / fSub(l, r)[1];
  const tilt = s.trial ? Math.sign(more) * Math.min(11, 3 + Math.abs(more)) : 0;

  const middle = width / 2;
  const arm = Math.min(190, width / 4 + 6);
  const high = 62;
  const room = Math.min(230, width / 2 - 26);
  const sin = Math.sin((tilt * Math.PI) / 180) * arm;
  const cos = Math.cos((tilt * Math.PI) / 180) * arm;
  const tall = 314;
  // Left heavy: the left end goes down.
  const pans = [{ x: middle - cos, y: high + sin, eq: [eq[0], eq[1]] }, { x: middle + cos, y: high - sin, eq: [eq[2], eq[3]] }].map((pan) => {
    const list = pieces(pan.eq, room);
    const top = Math.min(0, ...list.map((p) => p.y - p.h / 2));
    return { ...pan, list, scale: Math.min(1, 128 / Math.max(1, -top)) };
  });
  const plate = 158;
  const onPoint = (kind, point) => {
    if (kind !== "down") return undefined;
    for (const pan of pans) for (const p of pan.list) {
      const [px, py] = [pan.x + p.x * pan.scale, pan.y + plate + p.y * pan.scale];
      if (!p.many && Math.abs(px - point.x) < (p.w * pan.scale) / 2 + 2 && Math.abs(py - point.y) < (p.h * pan.scale) / 2 + 2) act("do", { op: p.sign > 0 ? "subtract" : "add", n: 1, x: p.k === "x" });
    }
    return false;
  };
  const say = (f) => fText(f);
  const list = s.steps.reduce((all, step) => [...all, { step, eq: both(all[all.length - 1].eq, step) }], [{ eq: s.start }]);
  return (
    <Stage tool={tool} {...deck}>
      <p className="lab-equation" dir="ltr"><span>{sideText(eq[0], eq[1])}</span><i data-off={(s.trial && more !== 0) || undefined}>{s.trial && more ? (more > 0 ? ">" : "<") : "="}</i><span>{sideText(eq[2], eq[3])}</span></p>
      <div ref={box}>
        <Canvas width={width} height={tall} label={w("scales", { l: sideText(eq[0], eq[1]), r: sideText(eq[2], eq[3]) })} onPoint={watching ? undefined : onPoint}>
          <path d={`M${middle - 60},${tall - 12}h120l-14,-16h-92zM${middle - 6},${high}h12v${tall - high - 28}h-12z`} fill="#94a3b8" />
          <g className="lab-beam" style={{ transform: `translate(${middle}px, ${high}px) rotate(${-tilt}deg)` }}>
            <rect x={-arm - 6} y="-6" width={arm * 2 + 12} height="12" rx="6" fill="#475569" />
            <path d="M0,6l-7,24h14z" fill={tilt ? "#d9480f" : "#15803d"} />
          </g>
          <circle cx={middle} cy={high} r="12" fill="#1e293b" /><circle cx={middle} cy={high} r="4" fill="#fff" />
          {pans.map((pan, side) => (
            <g key={side} className="lab-beam" style={{ transform: `translate(${pan.x}px, ${pan.y}px)` }}>
              <path d={`M0,0L${-room / 2 + 4},${plate}M0,0L${room / 2 - 4},${plate}`} stroke="#94a3b8" strokeWidth="2" fill="none" />
              <circle r="6" fill="#1e293b" />
              <path d={`M${-room / 2 - 6},${plate}h${room + 12}q-10,24 -40,24h${-room + 68}q-30,0 -40,-24z`} fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />
              <g transform={`translate(0 ${plate}) scale(${pan.scale})`}>
                {pan.list.map((p, n) => {
                  const color = p.sign < 0 ? "#dc2626" : p.k === "x" ? "rgb(var(--brand-600))" : "#f6b73c";
                  return (
                    <g key={n} transform={`translate(${p.x} ${p.y})`} style={watching || p.many ? undefined : { cursor: "pointer" }}>
                      {p.k === "x" ? <rect x={-p.w / 2} y={-p.h / 2} width={p.w} height={p.h} rx="6" fill={color} stroke="#fff" strokeWidth="2" /> : <rect x={-p.w / 2} y={-p.h / 2} width={p.w} height={p.h} rx={p.many ? 12 : p.w / 2} fill={color} stroke="#fff" strokeWidth="1.5" />}
                      <text y={p.many || p.k === "x" ? 7 : 5} fontSize={p.many || p.k === "x" ? 20 : 14} textAnchor="middle" style={{ fill: p.k === "x" || p.sign < 0 ? "#fff" : "#422006", fontWeight: 700 }}>{p.text}</text>
                    </g>
                  );
                })}
                {!pan.list.length && <text y="-14" fontSize="24" textAnchor="middle" data-soft="">0</text>}
              </g>
            </g>
          ))}
        </Canvas>
      </div>
      {s.trial && <p className={`kit-note ${more ? "" : "kit-good"}`} role="status">{w(more > 0 ? "heavyL" : more < 0 ? "heavyR" : "even", { t: say(trial), l: say(l), r: say(r) })}</p>}
      {list.length > 1 && (
        <ol className="lab-steps" dir="ltr">
          {list.map((line, n) => <li key={n}><span>{equationText(line.eq)}</span><small>{list[n + 1] ? `| ${stepText(list[n + 1].step)}` : ""}</small></li>)}
        </ol>
      )}
      {now.is === "solved" && <div className="lab-explain"><b className="lab-solved" dir="ltr">{w("solved", { x: say(now.x) })}</b><p>{w("proof", { x: say(now.x), v: say(sideAt(s.start[0], s.start[1], x)) })}</p></div>}
      {(now.is === "never" || now.is === "always") && <p className="lab-explain">{w(now.is)}</p>}
      {!watching && (
        <div className="kit-controls">
          <Choice label={w("op")} value={s.op} options={OPS.map((id) => ({ id, label: w(id) }))} onChange={(id) => act("op", id)} />
          <Step label={w("n")} value={s.n} min={-20} max={20} show={(n) => fText([n, 1])} onChange={(n) => act("n", n)} />
          {["add", "subtract"].includes(s.op) && <Choice label={w("of")} value={s.of} options={["ones", "xs"].map((id) => ({ id, label: w(id) }))} onChange={(id) => act("of", id)} />}
        </div>
      )}
      <p className="tool-hint">{w("hint")}</p>
    </Stage>
  );
}
