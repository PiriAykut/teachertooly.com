/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useReducer, useState } from "react";
import { PiArrowRightBold, PiEyeBold, PiLightbulbBold, PiPlayBold, PiQuestionBold, PiTrashBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Handle, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { int, isInt, put, signed } from "./mathCore";
import { useBox } from "./mathParts";
import { Axes, Fit } from "./newmathParts";
import { BEADS, BEAT, beadAt, choicesFor, FIGURES, figure, goodNumbers, goodString, holes, LONG, makeUnit, ruleOf, ruleText, secret, solved, SPAN, term, UNITS } from "./pattern.logic";
import { Lab, Spot, T } from "./scienceParts";
import { niceStep } from "./statisticsMath";

const words = {
  mode: ["Örüntü", "Pattern"], shapes: ["Şekil", "Shapes"], numbers: ["Sayı", "Numbers"],
  kind: ["Kural", "Rule"], ab: ["AB", "AB"], abc: ["ABC", "ABC"], aab: ["AAB", "AAB"], abb: ["ABB", "ABB"], aabb: ["AABB", "AABB"], abcd: ["ABCD", "ABCD"], own: ["Kendi Örüntüm", "My Own"],
  hole: ["Boşluklar", "Gaps"], end: ["Sonda", "At The End"], within: ["Arada", "In Between"], next: ["Yeni Örüntü", "New Pattern"], show: ["Tamamla", "Complete It"], read: ["Ritimle Oku", "Read The Rhythm"], rule: ["Kuralı Göster", "Show The Rule"],
  bead: ["Sıradaki Boncuk", "Next Bead"], add: ["Boncuk Ekle", "Add A Bead"], drop: ["Sonuncuyu Sil", "Remove The Last"], done: ["Harika, örüntü tamam!", "Great, the pattern is complete!"], go: ["Sırada ne var?", "What comes next?"], wrong: ["Kurala bir daha bakın.", "Look at the rule again."], unit: ["Tekrar eden bölüm", "The part that repeats"], ownAsk: ["Aşağıdan tekrar eden bölümü seçin.", "Choose the repeating part below."],
  circle: ["Daire", "Circle"], square: ["Kare", "Square"], triangle: ["Üçgen", "Triangle"], star: ["Yıldız", "Star"], heart: ["Kalp", "Heart"], hexagon: ["Altıgen", "Hexagon"], diamond: ["Eşkenar Dörtgen", "Rhombus"], moon: ["Ay", "Moon"],
  place: ["{n}. boncuk: {name}", "Bead {n}: {name}"], empty: ["boş", "empty"], string: ["Boncuk dizisi", "A string of beads"],
  fig: ["Dizi", "Sequence"], f_own: ["an + b", "an + b"], f_triangles: ["Kibrit Üçgenler", "Match Triangles"], f_squares: ["Kibrit Kareler", "Match Squares"], f_houses: ["Kibrit Evler", "Match Houses"], f_plus: ["Artılar", "Plus Signs"], f_square: ["Kare Sayılar", "Square Numbers"], f_triangular: ["Üçgensel Sayılar", "Triangular Numbers"],
  a: ["Artış Miktarı (a)", "Amount Added (a)"], b: ["Sabit (b)", "Constant (b)"], n: ["Adım (n)", "Step (n)"], graph: ["Grafik", "Graph"],
  ask: ["Kuralı Bul", "Find The Rule"], again: ["Yeni Soru", "New Question"], stop: ["Kuralı Aç", "Reveal The Rule"], ga: ["Tahmin: a", "Guess: a"], gb: ["Tahmin: b", "Guess: b"],
  step: ["Adım", "Step"], value: ["Terim", "Term"], guess: ["Tahmin", "Guess"], general: ["Genel Terim", "General Term"], termN: ["{n}. terim", "Term {n}"], far: ["100. terim", "Term 100"],
  found: ["Kuralı buldunuz!", "You found the rule!"], seek: ["Terimler kaçar artıyor? 1. terimi bulmak için ne ekleniyor?", "By how much do the terms grow? What is added to reach term 1?"],
  say_line: ["Her adımda {a} artar; n ile {a} çarpılır, {b}.", "Each step adds {a}; multiply n by {a}, {b}."], plusB: ["{b} eklenir", "add {b}"], minusB: ["{b} çıkarılır", "subtract {b}"], noB: ["başka bir şey eklenmez", "nothing else is added"],
  say_square: ["Artışlar 3, 5, 7… diye büyür: her adımda bir kenar daha eklenir.", "The steps grow by 3, 5, 7…: each time another edge is added."], say_triangular: ["Artışlar 2, 3, 4… diye büyür: her adımda bir sıra daha eklenir.", "The steps grow by 2, 3, 4…: each time another row is added."],
  hintshapes: ["Alttaki boncuklardan birini boş yere sürükleyin ya da dokunun: ilk boşluğa gider. Yanlış boncuğa dokununca çıkar.", "Drag a bead to a gap, or tap it: it goes to the first gap. Tap a wrong bead to take it off."],
  hintnumbers: ["Turuncu: hiç değişmeyen bölüm. Mavi: her adımda artan bölüm. Bir adıma dokunup inceleyin.", "Orange: the part that never changes. Blue: the part that grows. Tap a step to look at it."],
  noteshapes: ["Aynı harf aynı boncuktur: ABC örüntüsünde üç farklı boncuk sırayla tekrar eder.", "The same letter is the same bead: in an ABC pattern three different beads repeat in order."],
  notenumbers: ["Artış hep aynıysa genel terim an + b biçimindedir: a artış miktarı, b ise 1. terimden a çıkarılınca kalandır. Kare ve üçgensel sayılarda artış her adımda değişir; genel terim an + b biçiminde yazılamaz.", "When the increase stays the same, the general term is an + b: a is the increase and b is what remains when a is taken from term 1. For square and triangular numbers the increase changes, so the general term is not of the form an + b."],
  figures: ["{list}. adımların şekilleri", "The figures of steps {list}"], table: ["Terimler ve aralarındaki farklar", "The terms and their differences"],
};
const fillFrom = (s, patch = {}) => { const next = { ...s, since: null, ...patch }; const blanks = next.kind === "own" ? [] : holes(next.unit, next.hole); return { ...next, blanks, fills: blanks.map(() => null) }; };
export const def = {
  id: "pattern",
  words,
  quiet: ["read"],
  initial: () => ({ mode: "shapes", kind: "abc", hole: "end", rule: false, unit: ["circle", "star", "square"], blanks: [8, 9, 10, 11], fills: [null, null, null, null], since: null, fig: "squares", a: 3, b: 2, n: 4, graph: false, ask: false, ga: 1, gb: 0 }),
  check: (s) => (["shapes", "numbers"].includes(s.mode) && Object.hasOwn(UNITS, s.kind) && ["end", "within"].includes(s.hole) && goodString(s) && goodNumbers(s) && (s.since === null || Number.isFinite(s.since)) && [s.rule, s.graph, s.ask].every((v) => typeof v === "boolean") && (!s.ask || s.fig === "own") ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "mode": return ["shapes", "numbers"].includes(value) ? put(s, { mode: value }) : s;
      case "kind": return !Object.hasOwn(UNITS, value) || value === s.kind ? s : fillFrom(s, { kind: value, unit: value === "own" ? s.unit : makeUnit(value) });
      case "hole": return ["end", "within"].includes(value) && value !== s.hole ? fillFrom(s, { hole: value }) : s;
      case "next": return s.kind === "own" ? s : fillFrom(s, { unit: makeUnit(s.kind) });
      case "rule": case "graph": return put(s, { [action]: Boolean(value) });
      case "read": return { ...s, since: serverNow() };
      case "show": return s.blanks.length && !solved(s) ? { ...s, fills: s.blanks.map((n) => beadAt(s.unit, n)) } : s;
      case "bead": { const i = s.fills.indexOf(null); return i < 0 ? s : def.reduce(s, "put", { i, id: value }); }
      case "put": return value && isInt(value.i, 0, s.fills.length - 1) && (value.id === null || BEADS.includes(value.id)) && s.fills[value.i] !== value.id ? { ...s, fills: s.fills.map((id, n) => (n === value.i ? value.id : id)) } : s;
      case "add": return s.kind === "own" && BEADS.includes(value) && s.unit.length < 5 ? fillFrom(s, { unit: [...s.unit, value] }) : s;
      case "drop": return s.kind === "own" && s.unit.length > 1 ? fillFrom(s, { unit: s.unit.slice(0, -1) }) : s;
      case "fig": return FIGURES.includes(value) ? put(s, { fig: value, ask: s.ask && value === "own" }) : s;
      case "a": case "b": return s.ask || s.fig !== "own" ? s : put(s, { [action]: int(value, ...SPAN[action], s[action]) });
      case "n": return put(s, { n: int(value, ...SPAN.n, s.n) });
      case "ga": case "gb": return s.ask ? put(s, { [action]: int(value, ...SPAN[action[1]], s[action]) }) : s;
      case "ask": return { ...s, fig: "own", ask: true, ga: 1, gb: 0, n: 4, ...secret(s) };
      case "stop": return s.ask ? { ...s, ask: false } : s;
      default: return s;
    }
  },
  controls(s, w) {
    const mode = { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["shapes", "numbers"].map((id) => ({ id, label: w(id) })) };
    if (s.mode === "shapes") {
      const own = s.kind === "own";
      const won = solved(s);
      const beads = (own ? BEADS : choicesFor(s.unit)).map((id) => ({ id, label: w(id) }));
      return [
        mode,
        !own && { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: won },
        { id: "read", type: "button", label: w("read"), icon: PiPlayBold, main: own },
        !own && { id: "show", type: "button", label: w("show"), icon: PiEyeBold, disabled: won },
        { id: "rule", type: "toggle", label: w("rule"), value: s.rule },
        own && { id: "drop", type: "button", label: w("drop"), icon: PiTrashBold, disabled: s.unit.length < 2 },
        { id: "kind", type: "choice", label: w("kind"), value: s.kind, options: Object.keys(UNITS).map((id) => ({ id, label: w(id) })) },
        !own && { id: "hole", type: "choice", label: w("hole"), value: s.hole, options: ["end", "within"].map((id) => ({ id, label: w(id) })) },
        own ? s.unit.length < 5 && { id: "add", type: "choice", label: w("add"), value: null, options: beads } : s.fills.includes(null) && { id: "bead", type: "choice", label: w("bead"), value: null, options: beads },
      ].filter(Boolean);
    }
    const step = (id, key = id) => ({ id, type: "step", label: w(id), value: s[id], min: SPAN[key][0], max: SPAN[key][1] });
    const found = s.ask && s.ga === s.a && s.gb === s.b;
    return [
      mode,
      { id: "ask", type: "button", label: w(s.ask ? "again" : "ask"), icon: s.ask ? PiArrowRightBold : PiQuestionBold, main: !s.ask || found },
      s.ask && { id: "stop", type: "button", label: w("stop"), icon: PiLightbulbBold },
      { id: "graph", type: "toggle", label: w("graph"), value: s.graph },
      !s.ask && { id: "fig", type: "choice", label: w("fig"), value: s.fig, options: FIGURES.map((id) => ({ id, label: w(`f_${id}`) })) },
      s.ask && step("ga", "a"), s.ask && step("gb", "b"),
      !s.ask && s.fig === "own" && step("a"), !s.ask && s.fig === "own" && step("b"), step("n"),
    ].filter(Boolean);
  },
};

// --- Beads, 48 × 48 around the middle ---------------------------------------
const poly = (count, r, turn = -90) => Array.from({ length: count }, (_, n) => { const a = ((turn + (n * 360) / count) * Math.PI) / 180; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("L");
const STAR = Array.from({ length: 10 }, (_, n) => { const a = ((-90 + n * 36) * Math.PI) / 180, r = n % 2 ? 10.5 : 22; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r + 1.5).toFixed(1)}`; }).join("L");
const LOOKS = {
  circle: ["#ff8a7d", "#d12c2c", "M-19 0A19 19 0 1 1 19 0A19 19 0 1 1 -19 0Z"], square: ["#7dbcff", "#1a66c2", "M-17 -12Q-17 -17 -12 -17H12Q17 -17 17 -12V12Q17 17 12 17H-12Q-17 17 -17 12Z"],
  triangle: ["#ffe17a", "#eb9f05", "M0 -19L20 15H-20Z"], star: ["#c9a4ff", "#7c3fd0", `M${STAR}Z`], heart: ["#ff9dc8", "#d42a78", "M0 19C-26 2 -20 -17 -9 -17C-4 -17 -1 -14 0 -10C1 -14 4 -17 9 -17C20 -17 26 2 0 19Z"],
  hexagon: ["#86e0a0", "#1d8a44", `M${poly(6, 20, 0)}Z`], diamond: ["#8ce9f2", "#0e8fa3", "M0 -22L16 0L0 22L-16 0Z"], moon: ["#ffc48a", "#dd6b10", "M6 -20A20 20 0 1 0 18 10A16 16 0 0 1 6 -20Z"],
};
function Bead({ id }) {
  const [, dark, d] = LOOKS[id];
  return (
    <g>
      <path d={d} fill={dark} stroke={dark} strokeWidth="5" strokeLinejoin="round" transform="translate(0 2)" opacity=".85" />
      <path d={d} fill={`url(#pt-${id})`} stroke={`url(#pt-${id})`} strokeWidth="5" strokeLinejoin="round" />
      {id !== "moon" && id !== "triangle" && <ellipse cx="-6" cy="-9" rx="6" ry="3.2" fill="#fff" opacity=".5" transform="rotate(-28 -6 -9)" />}
    </g>
  );
}

function Strings({ tool }) {
  const { state: s, act, w } = tool;
  const [box, W] = useBox(706);
  const [hold, setHold] = useState(null);
  const [, draw] = useReducer((n) => n + 1, 0);
  const across = W >= 540 ? LONG : LONG / 2;
  const gap = (W - 16) / across;
  const size = Math.min(1.12, gap / 50);
  const own = s.kind === "own";
  const line = W >= 540 ? 104 : 88;
  const top = W >= 540 ? 84 : 56;
  const place = (n) => { const col = n % across; const row = Math.floor(n / across); return [8 + gap * (col + 0.5), top + row * line + Math.sin(col * 0.9 + row) * (W >= 540 ? 12 : 7)]; };
  const rows = LONG / across;
  const tray = own ? BEADS : choicesFor(s.unit);
  const trayY = top + (rows - 1) * line + 118;
  const H = trayY + 44;
  const trayAt = (n) => [W / 2 + (n - (tray.length - 1) / 2) * Math.min(76, (W - 24) / tray.length), trayY];
  const big = Math.min(1.3, (W - 24) / tray.length / 50);
  const time = s.since === null ? Infinity : (serverNow() - s.since) / 1000 / BEAT;
  const beat = time < LONG ? Math.floor(time) : -1;
  useFrame(beat >= 0, draw);
  const shown = (n) => { const i = s.blanks.indexOf(n); return i < 0 ? beadAt(s.unit, n) : s.fills[i]; };
  const wrongs = s.blanks.some((n, i) => s.fills[i] && s.fills[i] !== beadAt(s.unit, n));
  const won = solved(s);
  const give = (id) => act(own ? "add" : "bead", id);
  const onPoint = (kind, at) => {
    if (kind === "down") {
      const near = (p, r) => Math.hypot(p[0] - at.x, p[1] - at.y) < r;
      const t = tray.findIndex((_, n) => near(trayAt(n), 30));
      if (t >= 0) { setHold({ id: tray[t], ...at, from: at, far: false }); return true; }
      const i = s.blanks.findIndex((n) => near(place(n), 28));
      if (i < 0 || !s.fills[i]) return false;
      setHold({ id: s.fills[i], i, ...at, from: at, far: false });
      return true;
    }
    if (!hold) return undefined;
    const now = { ...hold, ...at, far: hold.far || Math.hypot(at.x - hold.from.x, at.y - hold.from.y) > 7 };
    if (kind === "move") { setHold(now); return undefined; }
    setHold(null);
    if (!now.far) { if (now.i === undefined) give(now.id); else act("put", { i: now.i, id: null }); return undefined; }
    if (own) { if (now.y < trayY - 44) act("add", now.id); return undefined; }
    const to = s.blanks.findIndex((n) => { const [x, y] = place(n); return Math.hypot(x - now.x, y - now.y) < 40; });
    if (now.i !== undefined && now.i !== to) act("put", { i: now.i, id: null });
    if (to >= 0) act("put", { i: to, id: now.id });
    return undefined;
  };
  const moving = hold?.far ? hold : null;
  const cord = Array.from({ length: rows }, (_, r) => Array.from({ length: across }, (_, c) => place(r * across + c))).map((points) => `M${points[0][0] - gap / 2} ${points[0][1]}${points.map(([x, y], n) => { const [a, b] = n ? points[n - 1] : [x - gap / 2, y]; return `C${(a + x) / 2} ${b} ${(a + x) / 2} ${y} ${x} ${y}`; }).join("")}l${gap / 2} 0`);
  return (
    <>
      <p className="lab-sc-say" role="status" data-tone={won ? "good" : wrongs ? "bad" : undefined}><b>{w(own ? "ownAsk" : won ? "done" : wrongs ? "wrong" : "go")}</b></p>
      <div ref={box}>
        <Fit width={W} height={H} label={w("string")} onPoint={tool.watching ? undefined : onPoint}>
          <defs>{BEADS.map((id) => <radialGradient key={id} id={`pt-${id}`} cx=".36" cy=".28" r=".85"><stop offset="0" stopColor={LOOKS[id][0]} /><stop offset="1" stopColor={LOOKS[id][1]} /></radialGradient>)}<linearGradient id="pt-sky" x2="0" y2="1"><stop offset="0" stopColor="#eef6ff" /><stop offset="1" stopColor="#fdf6ec" /></linearGradient></defs>
          <rect width={W} height={H} rx="16" fill="url(#pt-sky)" />
          <rect x="10" y={trayY - 42} width={W - 20} height="78" rx="22" fill="#fff" stroke="#e3dccf" strokeWidth="1.5" />
          {cord.map((d) => <g key={d}><path d={d} stroke="#9a6b3b" strokeWidth="5" fill="none" strokeLinecap="round" /><path d={d} stroke="#d9b384" strokeWidth="2" fill="none" strokeDasharray="6 5" /></g>)}
          {(s.rule || own) && Array.from({ length: LONG }, (_, n) => n).map((n) => {
            const x = place(n)[0], y = top + Math.floor(n / across) * line + 8;
            const unit = Math.floor(n / s.unit.length);
            const first = n % s.unit.length === 0, last = n % s.unit.length === s.unit.length - 1 || n === LONG - 1;
            const letter = [...new Set(s.unit)].indexOf(beadAt(s.unit, n));
            return <g key={n}><rect x={x - gap / 2 + (first ? 4 : 0)} y={y + 30} width={gap - (first ? 4 : 0) - (last ? 4 : 0) + 0.5} height="7" rx={first || last ? 3 : 0} fill={unit % 2 ? "#0f766e" : "#f59e0b"} /><T x={x} y={y + 52} color="#475569">{"ABCDE"[letter]}</T></g>;
          })}
          {Array.from({ length: LONG }, (_, n) => {
            const [x, y] = place(n);
            const i = s.blanks.indexOf(n);
            const id = moving && moving.i === i && i >= 0 ? null : shown(n);
            const bad = i >= 0 && id && id !== beadAt(s.unit, n);
            const near = moving && i >= 0 && Math.hypot(moving.x - x, moving.y - y) < 40;
            return (
              <g key={n} transform={`translate(${x} ${y}) scale(${size * (beat === n ? 1.32 : 1)})`}>
                {i >= 0 && !id && <g><circle r="21" fill={near ? "#fff3bf" : "#fff"} stroke={near ? "#f59e0b" : "#94a3b8"} strokeWidth="2.6" strokeDasharray="6 5" /><T y={7} style={{ fontSize: 20 }} color="#94a3b8">?</T></g>}
                {id && (i >= 0 && !tool.watching
                  ? <Handle x={0} y={0} label={w("place", { n: n + 1, name: w(id) })} onPress={() => act("put", { i, id: null })}><g key={id} className={bad ? "lab-nm-shake" : "lab-nm-pop"}><Bead id={id} /></g></Handle>
                  : <Bead id={id} />)}
                {bad && <g transform="translate(17 -17)"><circle r="9" fill="#dc2626" stroke="#fff" strokeWidth="2" /><path d="M-3.4 -3.4L3.4 3.4M3.4 -3.4L-3.4 3.4" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></g>}
              </g>
            );
          })}
          {tray.map((id, n) => { const [x, y] = trayAt(n); return <Handle key={id} x={x} y={y - 3} label={w(id)} onPress={tool.watching ? undefined : () => give(id)}><circle r="28" fill="transparent" /><g transform={`scale(${big})`}><Bead id={id} /></g></Handle>; })}
          {moving && <g transform={`translate(${moving.x} ${moving.y}) scale(1.35)`} pointerEvents="none"><Bead id={moving.id} /></g>}
        </Fit>
      </div>
    </>
  );
}

// --- Numbers ----------------------------------------------------------------
const GROW = "#1d6fd1", KEEP = "#e8730c";
function Figure({ shape, x, y, unit, plain }) {
  const { kind, parts, size: [w, h] } = shape;
  const [ox, oy] = [x - (w * unit) / 2, y - h * unit];
  if (kind === "match") {
    return parts.map(([x1, y1, x2, y2, grows], n) => {
      const [a, b, c, d] = [ox + x1 * unit, oy + y1 * unit, ox + x2 * unit, oy + y2 * unit];
      const [dx, dy] = [(c - a) * 0.1, (d - b) * 0.1];
      return <g key={n}><path d={`M${a + dx} ${b + dy}L${c - dx} ${d - dy}`} stroke={plain || grows ? "#e3b873" : "#f3a65a"} strokeWidth={Math.min(6, unit * 0.13)} strokeLinecap="round" /><path d={`M${c - dx * 1.9} ${d - dy * 1.9}L${c - dx} ${d - dy}`} stroke={plain || grows ? GROW : KEEP} strokeWidth={Math.min(8, unit * 0.18)} strokeLinecap="round" /></g>;
    });
  }
  return parts.map(([px, py, grows, off], n) => {
    const [cx, cy] = [ox + (px + 0.5) * unit, oy + (py + 0.5) * unit];
    const ink = plain || grows ? GROW : KEEP;
    if (off) return <g key={n}><circle cx={cx} cy={cy} r={unit * 0.36} fill="#fff" stroke={KEEP} strokeWidth="1.6" strokeDasharray="3 3" /><path d={`M${cx - unit * 0.2} ${cy - unit * 0.2}l${unit * 0.4} ${unit * 0.4}m0 ${-unit * 0.4}l${-unit * 0.4} ${unit * 0.4}`} stroke={KEEP} strokeWidth="2" /></g>;
    return kind === "dot" ? <g key={n}><circle cx={cx} cy={cy} r={unit * 0.41} fill={ink} /><circle cx={cx - unit * 0.12} cy={cy - unit * 0.13} r={unit * 0.11} fill="#fff" opacity=".55" /></g>
      : <g key={n}><rect x={cx - unit * 0.46} y={cy - unit * 0.46} width={unit * 0.92} height={unit * 0.92} rx={unit * 0.14} fill={ink} /><rect x={cx - unit * 0.36} y={cy - unit * 0.36} width={unit * 0.72} height={unit * 0.2} rx={unit * 0.1} fill="#fff" opacity=".28" /></g>;
  });
}

function Numbers({ tool }) {
  const { state: s, act, w, locale } = tool;
  const [box, W] = useBox(706);
  const number = (v) => signed(new Intl.NumberFormat(locale).format(v));
  const wide = W >= 540;
  const seen = wide ? 4 : 3;
  const from = Math.max(1, s.n - seen + 1);
  const list = Array.from({ length: seen }, (_, n) => from + n);
  const shapes = list.map((n) => figure(s, n));
  const slot = W / seen;
  const high = wide ? 236 : 200;
  const unit = Math.min(44, ...shapes.map(({ size: [a, b] }) => Math.min((slot - 22) / a, (high - 70) / b)));
  const H = s.graph ? high : Math.max(150, Math.min(high, Math.max(...shapes.map(({ size }) => size[1])) * unit + 78));
  const line = ruleOf(s);
  const found = s.ask && s.ga === s.a && s.gb === s.b;
  const hide = s.ask && !found;
  // The table.
  const many = wide ? 8 : 5;
  const begin = Math.max(1, Math.min(s.n - many + 1 > 0 ? s.n - many + 1 : 1, SPAN.n[1]));
  const columns = Array.from({ length: many }, (_, n) => begin + n);
  const head = wide ? 76 : 58;
  const cw = (W - head - 6) / many;
  const TH = s.ask ? 168 : 134;
  const first = (n) => term(s, n + 1) - term(s, n);
  const pick = tool.watching ? null : (n) => () => act("n", n);
  // The graph.
  const gw = [0, 10.6, Math.min(0, term(s, 1), s.ask ? s.ga + s.gb : 0) - 1, Math.max(term(s, 10), 4) * 1.08];
  const [X, Y] = [(v) => 8 + ((v - gw[0]) / (gw[1] - gw[0])) * (W - 20), (v) => 8 + (1 - (v - gw[2]) / (gw[3] - gw[2])) * (H - 16)];
  const text = line ? ruleText(line) : s.fig === "square" ? "n²" : "n · (n + 1) ÷ 2";
  return (
    <>
      <p className="lab-nm-sum" role="status">
        <small>{w("general")}</small>
        {hide ? <><span data-c="a">{s.ga === 1 ? "" : s.ga}n</span>{s.gb !== 0 && <><i>{s.gb < 0 ? "−" : "+"}</i><span data-c="b">{Math.abs(s.gb)}</span></>}<small>?</small></>
          : line ? <><span data-c="a">{line[0] === 1 ? "" : line[0]}n</span>{line[1] !== 0 && <><i>{line[1] < 0 ? "−" : "+"}</i><span data-c="b">{Math.abs(line[1])}</span></>}</> : <span data-c="a">{text}</span>}
      </p>
      <div ref={box}>
        {s.graph ? (
          <Fit width={W} height={H} label={w("graph")}>
            <Axes win={gw} X={X} Y={Y} stepX={1} stepY={niceStep(gw[3] - gw[2], 6)} box={[8, 8, W - 20, H - 16]} number={number} nameX="n" nameY="" />
            {line && !hide && <path d={`M${X(0)} ${Y(line[1])}L${X(10)} ${Y(line[0] * 10 + line[1])}`} stroke={GROW} strokeWidth="2" strokeDasharray="6 6" opacity=".55" />}
            {Array.from({ length: 10 }, (_, n) => n + 1).map((n) => <g key={n}>{s.ask && <circle cx={X(n)} cy={Y(s.ga * n + s.gb)} r="9" fill="none" stroke={KEEP} strokeWidth="2.5" />}<circle cx={X(n)} cy={Y(term(s, n))} r={n === s.n ? 8 : 5.5} fill={GROW} stroke="#fff" strokeWidth="2" />{n === s.n && <T x={X(n) - 12} y={Y(term(s, n)) - 8} anchor="end" halo>{`(${n}${tool.lang === "tr" ? ";" : ","} ${number(term(s, n))})`}</T>}</g>)}
          </Fit>
        ) : (
          <Fit width={W} height={H} label={w("figures", { list: list.join(", ") })}>
            {list.map((n, i) => (
              <Spot key={n} label={w("termN", { n })} pressed={n === s.n} onPress={pick && pick(n)}>
                <rect x={i * slot + 5} y="5" width={slot - 10} height={H - 10} rx="14" fill={n === s.n ? "#eef5fe" : "#fbfcfe"} stroke={n === s.n ? "#8fbef2" : "#edf1f6"} strokeWidth="2" />
                <Figure shape={shapes[i]} x={(i + 0.5) * slot} y={H - 48} unit={unit} plain={hide} />
                <T x={(i + 0.5) * slot} y={H - 18} size={wide ? "m" : "s"}>{w("termN", { n })}{` = ${number(term(s, n))}`}</T>
              </Spot>
            ))}
          </Fit>
        )}
        <div style={{ height: ".6rem" }} />
        <Fit width={W} height={TH} label={w("table")}>
          <T x="10" y="30" anchor="start" soft>{w("step")}</T><T x="10" y="70" anchor="start" soft>{w("value")}</T>{s.ask && <T x="10" y="150" anchor="start" soft>{w("guess")}</T>}
          {columns.map((n, i) => {
            const x = head + i * cw;
            const on = n === s.n;
            const guess = s.ga * n + s.gb;
            return (
              <g key={n}>
                <Spot label={w("termN", { n })} pressed={on} onPress={pick && n <= 10 ? pick(n) : null}><rect x={x + 2} y="6" width={cw - 4} height="82" rx="10" fill={on ? "#dcebfd" : "#f5f8fb"} /><T x={x + cw / 2} y="30" soft>{n}</T><T x={x + cw / 2} y="71" size="l">{number(term(s, n))}</T></Spot>
                {i < many - 1 && <g><path d={`M${x + cw / 2 + 5} 93C${x + cw * 0.7} 107 ${x + cw * 1.3} 107 ${x + cw * 1.5 - 5} 93`} fill="none" stroke="#0f766e" strokeWidth="2" /><path d={`M${x + cw * 1.5 - 4} 92l-8 1l5 6z`} fill="#0f766e" /><T x={x + cw} y="122" color="#0f766e">{`+${first(n)}`}</T></g>}
                {s.ask && <g><rect x={x + 2} y="130" width={cw - 4} height="32" rx="9" fill={guess === term(s, n) ? "#dcfce7" : "#fef2f2"} /><T x={x + cw / 2} y="152" color={guess === term(s, n) ? "#15803d" : "#b91c1c"}>{number(guess)}</T></g>}
              </g>
            );
          })}
        </Fit>
      </div>
      <p className="lab-sc-say" role="status" data-tone={found ? "good" : undefined}>
        {hide ? <span>{w("seek")}</span> : found ? <b>{w("found")}</b> : line ? <span>{w("say_line", { a: line[0], b: line[1] > 0 ? w("plusB", { b: line[1] }) : line[1] < 0 ? w("minusB", { b: -line[1] }) : w("noB") })}</span> : <span>{w(`say_${s.fig}`)}</span>}
        {!hide && <b>{`${w("far")}: ${number(term(s, 100))}`}</b>}
      </p>
    </>
  );
}

export default function Pattern() {
  const tool = useTool(def);
  const { mode } = tool.state;
  return (
    <Lab tool={tool} without={["bead", "add"]} more={["hole"]} note={tool.w(`note${mode}`)} hint={tool.w(`hint${mode}`)}>
      {mode === "shapes" ? <Strings tool={tool} /> : <Numbers tool={tool} />}
    </Lab>
  );
}
