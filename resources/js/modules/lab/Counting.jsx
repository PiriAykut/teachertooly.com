/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useId, useReducer, useRef, useState } from "react";
import { PiArrowsInBold, PiArrowsOutBold, PiHandPointingBold, PiMinusCircleBold, PiQuestionBold, PiArrowRightBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Handle, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { answerOf, arrange, BEAT, build, clean, counted, freeCell, goodAsk, goodThing, left, MODES, MOST, move, order, question, resize, thing } from "./counting.logic";
import { among, isInt, put } from "./mathCore";
import { useBox } from "./mathParts";
import { Fit } from "./newmathParts";
import { inWords } from "./numberWords";
import { Lab, T } from "./scienceParts";
import { hush, speak } from "./voice";

const words = {
  mode: ["Çalışma", "Activity"], count: ["Say", "Count"], add: ["Topla", "Add"], take: ["Çıkar", "Take Away"],
  kind: ["Nesne", "Things"], apple: ["Elma", "Apple"], fish: ["Balık", "Fish"], ladybug: ["Uğur Böceği", "Ladybird"], flower: ["Çiçek", "Flower"], car: ["Araba", "Car"], duck: ["Ördek", "Duck"], disc: ["Pul", "Counter"],
  most: ["En Çok", "Up To"], look: ["Diziliş", "Layout"], frame: ["Onluk Kart", "Ten Frame"], free: ["Dağınık", "Scattered"],
  say: ["Birlikte Sayalım", "Count Together"], n: ["Kaç Tane", "How Many"], a1: ["1. Grup", "Group 1"], b1: ["2. Grup", "Group 2"], a2: ["Başta", "At First"], b2: ["Giden", "Taken"],
  join: ["Birleştir", "Put Together"], split: ["Ayır", "Separate"], takeOne: ["Bir Tane Al", "Take One"], voice: ["Sesli", "Aloud"],
  ask: ["Soru Sor", "Ask A Question"], next: ["Yeni Soru", "New Question"], endAsk: ["Soruyu Kapat", "Close The Question"], answer: ["Yanıt", "Answer"],
  askCount: ["Kaç tane var?", "How many are there?"], askAdd: ["Hepsi kaç eder?", "How many altogether?"], askTake: ["Kaç tane kaldı?", "How many are left?"], good: ["Doğru!", "Right!"], again: ["Bir daha sayın.", "Count once more."],
  toTen: ["{n} daha gelirse {t} olur.", "{n} more make {t}."], full: ["{t} tamam!", "A full {t}!"], tens: ["1 onluk ve {n} birlik", "1 ten and {n} ones"], twoTens: ["2 onluk", "2 tens"], split10: ["{a} + {b} = 10 + {r}", "{a} + {b} = 10 + {r}"],
  hintcount: ["Sepetten karta sürükleyin; geri götürünce azalır. Nesneye dokununca sayılır.", "Drag things from the basket to the frame, and back to take them away. Tap a thing to count it."],
  hintadd: ["İki grubu sayın, sonra birleştirin. Önce onluk kart dolar.", "Count both groups, then put them together. The ten frame fills first."],
  hinttake: ["Almak için nesneye dokunun ya da sepete sürükleyin. Sepetteki de geri konabilir.", "Tap a thing or drag it into the basket to take it away. It can be put back."],
  thing: ["{name} {n}", "{name} {n}"], basket: ["Sepet: bir tane ekle", "Basket: add one"], scene: ["Onluk kart ve {n} nesne: {name}", "Ten frames and {n} things: {name}"],
};
const KINDS = ["apple", "fish", "ladybug", "flower", "car", "duck", "disc"];
export const def = {
  id: "counting",
  words,
  initial: () => ({ ...build({ mode: "add", kind: "apple", most: 20, look: "frame", a: 8, b: 5, joined: false, voice: false }), ask: null }),
  check(s) {
    const good = MODES.includes(s.mode) && KINDS.includes(s.kind) && MOST.includes(s.most) && ["frame", "free"].includes(s.look) && isInt(s.a, 0, s.most) && isInt(s.b, 0, s.most) && [s.joined, s.voice].every((v) => typeof v === "boolean")
      && (s.since === null || Number.isFinite(s.since)) && Array.isArray(s.list) && s.list.length <= 20 && s.list.every((t) => goodThing(t, s.most))
      && s.list.length === (s.mode === "add" ? s.a + s.b : s.a) && (s.mode !== "take" || s.b === s.list.filter((t) => t.gone).length);
    return good && goodAsk(s.ask, answerOf(s)) ? s : null;
  },
  reduce(s, action, value) {
    const open = !s.ask || s.ask.done;
    switch (action) {
      case "mode": {
        if (!MODES.includes(value) || value === s.mode) return s;
        const small = s.most === 10;
        const next = { ...s, mode: value, ask: null, ...(value === "count" ? { a: small ? 7 : 12, b: 0 } : value === "add" ? { a: small ? 4 : 8, b: small ? 3 : 5, joined: false } : { a: small ? 9 : 14, b: small ? 3 : 4 }) };
        return s.ask ? question(build(next)) : build(next);
      }
      case "kind": return put(s, { kind: among(value, KINDS, s.kind) });
      case "voice": return put(s, { voice: Boolean(value) });
      case "most": {
        if (!MOST.includes(value) || value === s.most) return s;
        const fit = { ...s, most: value, a: Math.min(s.a, s.mode === "add" ? value / 2 : value), b: Math.min(s.b, value / 2), ask: null };
        if (fit.mode === "take") fit.b = Math.min(fit.b, fit.a);
        return s.ask ? question(build(fit)) : build(fit);
      }
      case "look": return s.mode === "count" && ["frame", "free"].includes(value) ? { ...s, look: value, since: null, list: arrange(s.list, value) } : s;
      case "a": case "b": return s.ask ? s : resize(s, action, value);
      case "join": case "split": return s.mode === "add" && s.joined !== (action === "join") ? build({ ...s, joined: action === "join" }) : s;
      case "say": return left(s) ? { ...s, list: order(s.list), since: serverNow() } : s;
      case "takeOne": {
        if (s.mode !== "take" || s.ask) return s;
        const last = s.list.map((t) => !t.gone).lastIndexOf(true);
        return last < 0 ? s : def.reduce(s, "drop", last);
      }
      // Into the basket: it goes away, or counts as taken.
      case "drop": {
        if (!s.list[value] || s.ask || s.mode === "add" || s.list[value].gone) return s;
        if (s.mode === "count") return { ...s, a: s.a - 1, since: null, list: clean(s.list.filter((_, n) => n !== value)) };
        return { ...s, b: s.b + 1, since: null, list: clean(s.list).map((t, n) => (n === value ? { ...t, gone: true } : t)) };
      }
      case "new": {
        if (s.mode !== "count" || s.ask || s.list.length >= s.most) return s;
        const list = [...clean(s.list), thing({})];
        const at = Number.isFinite(value?.u) ? value : value?.at >= 0 ? value : { at: freeCell(s.list, s.most) };
        return { ...move({ ...s, list }, { ...at, i: list.length - 1 }), a: list.length, since: null };
      }
      case "put": {
        const next = value && typeof value === "object" && !(s.ask && s.list[value.i]?.gone) ? move(s, value) : s;
        return next === s ? s : { ...next, since: null, list: clean(next.list) };
      }
      case "tap": {
        const one = s.list[value];
        if (!one || one.gone) return s;
        if (s.mode === "take" && !s.ask) return def.reduce(s, "drop", value);
        const list = s.since === null ? s.list : clean(s.list);
        if (s.since === null && one.n) return s;
        return { ...s, since: null, list: list.map((t, n) => (n === value ? { ...t, n: counted(list) + 1 } : t)) };
      }
      case "ask": return question(s);
      case "endAsk": return s.ask ? { ...s, ask: null } : s;
      case "answer": {
        if (open || !s.ask.options.includes(value) || s.ask.wrong.includes(value)) return s;
        return { ...s, ask: value === answerOf(s) ? { ...s.ask, done: true } : { ...s.ask, wrong: [...s.ask.wrong, value] } };
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: MODES.map((id) => ({ id, label: w(id) })) },
    s.mode === "add" && (s.joined ? { id: "split", type: "button", label: w("split"), icon: PiArrowsOutBold, main: !s.ask } : { id: "join", type: "button", label: w("join"), icon: PiArrowsInBold, main: !s.ask }),
    s.mode === "take" && !s.ask && { id: "takeOne", type: "button", label: w("takeOne"), icon: PiMinusCircleBold, main: true, disabled: !left(s) },
    { id: "say", type: "button", label: w("say"), icon: PiHandPointingBold, main: s.mode === "count" && !s.ask, disabled: !left(s) },
    { id: "ask", type: "button", label: w(s.ask ? "next" : "ask"), icon: s.ask ? PiArrowRightBold : PiQuestionBold, main: Boolean(s.ask?.done) },
    s.ask && !s.ask.done && { id: "answer", type: "choice", label: w("answer"), value: null, options: s.ask.options.map((n) => ({ id: n, label: String(n) })) },
    s.ask && { id: "endAsk", type: "button", label: w("endAsk") },
    { id: "voice", type: "toggle", label: w("voice"), value: s.voice },
    { id: "kind", type: "choice", label: w("kind"), value: s.kind, options: KINDS.map((id) => ({ id, label: w(id) })) },
    !s.ask && { id: "a", type: "step", label: w({ count: "n", add: "a1", take: "a2" }[s.mode]), value: s.a, min: s.mode === "count" ? 0 : 1, max: s.mode === "add" ? 10 : s.most },
    !s.ask && s.mode !== "count" && { id: "b", type: "step", label: w(s.mode === "add" ? "b1" : "b2"), value: s.b, min: 0, max: s.mode === "add" ? 10 : s.a },
    s.mode === "count" && { id: "look", type: "choice", label: w("look"), value: s.look, options: ["frame", "free"].map((id) => ({ id, label: w(id) })) },
    { id: "most", type: "choice", label: w("most"), value: s.most, options: MOST.map((id) => ({ id, label: String(id) })) },
  ].filter(Boolean),
};

// --- Pictures, 48 × 48 around the middle -----------------------------------
const INKS = { apple: [["#ff7a6b", "#c81e2b"], ["#b8e05a", "#5b9a1f"]], fish: [["#ffb057", "#e8590c"], ["#7cc7ff", "#1c6fc4"]], ladybug: [["#ff6b5e", "#c81e1e"], ["#ffd35c", "#d98a04"]], flower: [["#ff9cc5", "#d6336c"], ["#c6a8ff", "#7048c8"]], car: [["#ff7d72", "#c92a2a"], ["#74b8ff", "#1864ab"]], duck: [["#ffe27a", "#f0a800"], ["#a5ecd4", "#1f9d7c"]], disc: [["#ff8377", "#d12c2c"], ["#78b9ff", "#1a66c2"]] };
function Thing({ kind, c, id }) {
  const dark = INKS[kind][c][1];
  const skin = `url(#${id}-${kind}${c})`;
  switch (kind) {
    case "apple": return <g><path d="M0 -12C-5 -17 -21 -16 -20 1C-19 15 -9 22 -4 21C-1 20 1 20 4 21C9 22 19 15 20 1C21 -16 5 -17 0 -12Z" fill={skin} /><path d="M0 -11C0 -17 2 -20 5 -22" stroke="#7a4a21" strokeWidth="2.6" fill="none" strokeLinecap="round" /><path d="M3 -16C7 -22 14 -22 17 -19C13 -14 7 -13 3 -16Z" fill="#4d9a2a" /><ellipse cx="-10" cy="-4" rx="3.4" ry="6" fill="#fff" opacity=".5" transform="rotate(20 -10 -4)" /></g>;
    case "fish": return <g><path d="M11 0C15 -7 20 -11 23 -12C21 -4 21 4 23 12C20 11 15 7 11 0Z" fill={dark} /><path d="M-3 -12C1 -19 8 -18 10 -15C8 -10 5 -8 2 -8Z" fill={dark} /><path d="M-22 1C-16 -14 4 -17 15 0C4 17 -16 15 -22 1Z" fill={skin} /><path d="M-8 -10C-4 -4 -4 5 -8 11" stroke="#fff" strokeWidth="2" fill="none" opacity=".65" /><path d="M1 -7C4 -3 4 3 1 8" stroke="#fff" strokeWidth="1.6" fill="none" opacity=".45" /><circle cx="-14" cy="-3" r="3.6" fill="#fff" /><circle cx="-14.6" cy="-2.8" r="1.9" fill="#1e293b" /><path d="M-20 4Q-17 7 -14 5" stroke={dark} strokeWidth="1.5" fill="none" strokeLinecap="round" /></g>;
    case "ladybug": return <g><path d="M-6 -17Q-9 -22 -12 -22M6 -17Q9 -22 12 -22" stroke="#1f2937" strokeWidth="1.8" fill="none" strokeLinecap="round" /><circle cy="-11" r="9" fill="#1f2937" /><circle cx="-4" cy="-14" r="2.2" fill="#fff" /><circle cx="4" cy="-14" r="2.2" fill="#fff" /><ellipse cy="4" rx="18" ry="17" fill={skin} /><path d="M0 -13V21" stroke="#1f2937" strokeWidth="1.8" />{[[-9, -3], [9, -3], [-11, 8], [11, 8], [-5, 15], [5, 15]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.1" fill="#1f2937" />)}<ellipse cx="-9" cy="-7" rx="4" ry="2" fill="#fff" opacity=".45" transform="rotate(-30 -9 -7)" /></g>;
    case "flower": return <g>{[0, 60, 120, 180, 240, 300].map((turn) => <ellipse key={turn} cy="-13" rx="7.4" ry="9.6" fill={skin} stroke="#fff" strokeWidth="1" transform={`rotate(${turn})`} />)}<circle r="7.4" fill="#ffd43b" stroke="#e8a100" strokeWidth="1.4" /><circle cx="-2" cy="-2" r="2" fill="#fff" opacity=".7" /></g>;
    case "car": return <g><path d="M-12 -4C-9 -14 -6 -15 1 -15C8 -15 10 -12 13 -4Z" fill={dark} /><path d="M-8.6 -4C-7 -11 -5 -12 -1 -12V-4ZM2 -12C6 -12 8 -10 9.6 -4H2Z" fill="#dff1fb" /><path d="M-22 9C-22 1 -20 -3 -13 -4H13C20 -3 22 0 22 9Q22 11 20 11H-20Q-22 11 -22 9Z" fill={skin} /><rect x="-22" y="1" width="4" height="4" rx="2" fill="#ffe066" /><rect x="18" y="1" width="4" height="4" rx="2" fill="#ffd8d8" />{[-12, 12].map((x) => <g key={x}><circle cx={x} cy="11" r="6.4" fill="#293241" /><circle cx={x} cy="11" r="2.7" fill="#cfd8e0" /></g>)}</g>;
    case "duck": return <g><path d="M-21 5C-20 -1 -14 0 -8 2C-2 4 3 1 4 -3C18 -2 20 8 15 14C10 20 -8 20 -14 16C-19 13 -21 9 -21 5Z" fill={skin} /><circle cx="8" cy="-10" r="10.5" fill={skin} /><path d="M17 -11C22 -11 24 -8 23 -6C20 -4 17 -5 16 -7Z" fill="#f76707" /><circle cx="10.5" cy="-12.5" r="2" fill="#1e293b" /><path d="M-10 7C-5 4 3 5 6 9C2 14 -6 14 -10 7Z" fill={dark} opacity=".55" /></g>;
    default: return <g><circle r="20" cy="1.6" fill={dark} /><circle r="20" cy="-.6" fill={skin} /><circle r="14.5" cy="-.6" fill="none" stroke="#fff" strokeWidth="1.8" opacity=".55" /><path d="M-12 -9A15 15 0 0 1 -2 -14.5" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".7" /></g>;
  }
}
function Basket({ x, y, front = false }) {
  const id = useId();
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      {!front && <><path d="M-46 -12C-44 -58 44 -58 46 -12" fill="none" stroke="#a8713a" strokeWidth="7" strokeLinecap="round" /><path d="M-46 -12C-44 -58 44 -58 46 -12" fill="none" stroke="#d6a466" strokeWidth="2.5" strokeLinecap="round" /><ellipse cy="-10" rx="52" ry="13" fill="#7c4f22" /></>}
      {front && (
        <>
          <defs><pattern id={`${id}w`} width="16" height="14" patternUnits="userSpaceOnUse"><rect width="16" height="14" fill="#c98f4e" /><rect x="1" y="1" width="9" height="5" rx="2.5" fill="#e3b377" /><rect x="9" y="8" width="9" height="5" rx="2.5" fill="#dca765" /><rect x="-7" y="8" width="9" height="5" rx="2.5" fill="#dca765" /></pattern></defs>
          <path d="M-52 -10C-50 12 -46 32 -42 38Q0 50 42 38C46 32 50 12 52 -10Q0 9 -52 -10Z" fill={`url(#${id}w)`} stroke="#9a6430" strokeWidth="1.5" />
          <path d="M-53 -11Q0 11 53 -11" fill="none" stroke="#b67c3f" strokeWidth="7" strokeLinecap="round" /><path d="M-52 -12.5Q0 9 52 -12.5" fill="none" stroke="#e7bf8b" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}

// Where everything stands in a drawing `W` wide.
function plan(W, most, mode) {
  const wide = W >= 540;
  const two = most === 20;
  const cell = wide ? (two ? Math.min(66, (W - 56) / 10) : 66) : Math.min(62, (W - 20) / 5);
  const gap = 16;
  const frames = [0, 1].slice(0, two ? 2 : 1).map((n) => (wide ? { x: (two ? (W - 10 * cell - gap) / 2 : (W - 5 * cell) / 2) + n * (5 * cell + gap), y: 14 } : { x: (W - 5 * cell) / 2, y: 10 + n * (2 * cell + 12) }));
  const top = frames.at(-1).y + 2 * cell + 16;
  const high = mode === "take" ? 132 : wide ? 206 : 212;
  const size = Math.min(1.12, cell / 54);
  const basket = mode === "add" ? null : { x: W - 72, y: top + high - 52 };
  const mat = { x: 8, y: top, w: W - 16 - (basket ? 128 : 0), h: high };
  const pad = 27 * size;
  const inside = { x: mat.x + pad * 0.5, y: mat.y + pad * 0.45, w: mat.w - pad, h: mat.h - pad * 0.9 };
  const cellAt = (at) => { const f = frames[Math.floor(at / 10)] ?? frames[0]; return [f.x + ((at % 5) + 0.5) * cell, f.y + (Math.floor((at % 10) / 5) + 0.5) * cell]; };
  return {
    W, H: top + high + 8, cell, frames, mat, basket, size,
    place: (t) => (t.at >= 0 ? cellAt(t.at) : [inside.x + t.u * inside.w, inside.y + t.v * inside.h]),
    read(x, y) {
      for (let n = 0; n < most; n += 1) { const [cx, cy] = cellAt(n); if (Math.abs(x - cx) <= cell / 2 && Math.abs(y - cy) <= cell / 2) return { at: n }; }
      return { u: (x - inside.x) / inside.w, v: (y - inside.y) / inside.h };
    },
    inBasket: (x, y) => Boolean(basket) && Math.abs(x - basket.x) < 66 && y > basket.y - 62,
  };
}

export default function Counting() {
  const tool = useTool(def);
  const { state: s, act, w, lang, locale } = tool;
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const [box, W] = useBox(672);
  const [hold, setHold] = useState(null);
  const [, draw] = useReducer((n) => n + 1, 0);
  const g = plan(W, s.most, s.mode);
  const many = left(s);
  const all = counted(s.list);
  // While counting together, one more each beat.
  const upTo = s.since === null ? all : Math.min(all, Math.floor((serverNow() - s.since) / 1000 / BEAT) + 1);
  useFrame(s.since !== null && upTo < all, draw);
  const said = useRef(upTo);
  useEffect(() => {
    if (s.voice && !tool.watching && upTo > 0 && upTo !== said.current) speak(inWords(upTo, lang), locale, { rate: 1 });
    said.current = upTo;
  }, [upTo, s.voice, tool.watching, lang, locale]);
  useEffect(() => hush, []);

  const gone = s.list.filter((t) => t.gone);
  const spot = (t, n) => {
    if (!t.gone) return g.place(t);
    const k = gone.indexOf(s.list[n]);
    return [g.basket.x + ((k % 4) - 1.5) * 21 + (k % 8 > 3 ? 8 : 0), g.basket.y - 14 - Math.floor(k / 4) * 9];
  };
  const onPoint = (kind, at) => {
    if (kind === "down") {
      let i = -1;
      s.list.forEach((t, n) => { const [x, y] = spot(t, n); if (Math.hypot(x - at.x, y - at.y) < Math.max(24, 25 * g.size) && !(s.ask && t.gone)) i = n; });
      if (i < 0 && s.mode === "count" && !s.ask && g.inBasket(at.x, at.y) && s.list.length < s.most) { setHold({ i: -1, ...at, from: at, far: false }); return true; }
      if (i < 0) return false;
      setHold({ i, ...at, from: at, far: false });
      return true;
    }
    if (!hold) return undefined;
    const now = { ...hold, ...at, far: hold.far || Math.hypot(at.x - hold.from.x, at.y - hold.from.y) > 7 };
    if (kind === "move") { setHold(now); return undefined; }
    setHold(null);
    const basket = g.inBasket(now.x, now.y);
    if (!now.far) { if (now.i < 0) act("new"); else if (s.list[now.i]?.gone) act("put", { i: now.i, at: s.list[now.i].at }); else act("tap", now.i); } else if (now.i < 0) { if (!basket) act("new", g.read(now.x, now.y)); } else if (basket && !s.ask) act("drop", now.i);
    else if (!basket) act("put", { i: now.i, ...g.read(now.x, now.y) });
    return undefined;
  };
  const moving = hold?.far ? hold : null;
  const hidden = s.ask && !s.ask.done;
  const sum = answerOf(s);
  const show = (t, n) => {
    const on = moving?.i === n;
    const [x, y] = on ? [moving.x, moving.y] : spot(t, n);
    const size = g.size * (on ? 1.15 : t.gone ? 0.74 : 1);
    const lit = t.n > 0 && t.n <= upTo;
    return (
      <g key={n} className={on ? undefined : "lab-nm-go"} style={{ transform: `translate(${x}px, ${y}px) scale(${size})` }}>
        {!t.gone && <ellipse cy="21" rx="17" ry="4" fill="#0f172a" opacity={on ? 0.06 : 0.1} />}
        <Handle x={0} y={0} label={w("thing", { name: w(s.kind), n: n + 1 })} onPress={tool.watching ? undefined : () => act("tap", n)}>
          <g className={lit && t.n === upTo ? "lab-nm-pop" : undefined}><Thing kind={s.kind} c={t.c} id={id} /></g>
        </Handle>
        {lit && <g transform="translate(15 -17)"><g className="lab-nm-pop"><circle r="11.5" fill="#1e293b" stroke="#fff" strokeWidth="2" /><text y="5.2" textAnchor="middle" style={{ fontSize: 14, fontWeight: 800, fill: "#fff" }}>{t.n}</text></g></g>}
      </g>
    );
  };
  const ten = many < 10 ? w("toTen", { n: 10 - many, t: 10 }) : many === 10 ? w("full", { t: 10 }) : many === 20 ? w("twoTens") : w("tens", { n: many - 10 });
  return (
    <Lab tool={tool} drag={{ x: "a", y: "b" }} without={["answer"]} more={["voice", "kind", "a", "b", "look", "most"]} hint={w(`hint${s.mode}`)}>
      <p className="lab-nm-sum" role="status">
        {s.mode === "count" && (hidden ? <small>{w("askCount")}</small> : <>{upTo > 0 && upTo < many ? <span>{upTo}</span> : <span>{many}</span>}<small>{upTo > 0 && upTo < many ? inWords(upTo, lang) : `${inWords(many, lang)} · ${ten}`}</small></>)}
        {s.mode === "add" && <><span style={{ color: INKS[s.kind][0][1] }}>{s.a}</span><i>+</i><span style={{ color: INKS[s.kind][1][1] }}>{s.b}</span><i>=</i><span>{hidden || !s.joined ? "?" : sum}</span>{hidden ? <small>{w("askAdd")}</small> : s.joined && s.a < 10 && sum > 10 && <small>{w("split10", { a: s.a, b: s.b, r: sum - 10 })}</small>}</>}
        {s.mode === "take" && <><span>{s.a}</span><i>−</i><span data-c="0">{s.b}</span><i>=</i><span>{hidden ? "?" : sum}</span>{hidden && <small>{w("askTake")}</small>}</>}
      </p>
      <div ref={box}>
        <Fit className="lab-nm-bare" width={W} height={g.H} label={w("scene", { n: many, name: w(s.kind) })} onPoint={tool.watching ? undefined : onPoint}>
          <defs>
            {[0, 1].map((c) => <radialGradient key={c} id={`${id}-${s.kind}${c}`} cx=".36" cy=".3" r=".85"><stop offset="0" stopColor={INKS[s.kind][c][0]} /><stop offset="1" stopColor={INKS[s.kind][c][1]} /></radialGradient>)}
            <linearGradient id={`${id}mat`} x2="0" y2="1"><stop offset="0" stopColor="#e6f6d4" /><stop offset="1" stopColor="#c5e7a6" /></linearGradient>
            <linearGradient id={`${id}card`} x2="0" y2="1"><stop offset="0" stopColor="#fffdf7" /><stop offset="1" stopColor="#fdf3dc" /></linearGradient>
          </defs>
          <rect x="2" y={g.mat.y} width={W - 4} height={g.mat.h} rx="26" fill={`url(#${id}mat)`} stroke="#a9d184" strokeWidth="2" />
          {Array.from({ length: 9 }, (_, n) => <path key={n} d={`M${((n * 0.37 + 0.07) % 0.94) * W + 12} ${g.mat.y + 34 + ((n * 67) % (g.mat.h - 56))}q-1 -8 -5 -11m5 11q0 -9 1 -13m-1 13q2 -7 6 -9`} stroke="#8cc46a" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity=".55" />)}
          {s.mode === "add" && !s.joined && [0, 1].map((n) => <rect key={n} x={12 + n * (W / 2 - 4)} y={g.mat.y + 10} width={W / 2 - 20} height={g.mat.h - 20} rx="22" fill="#fff" opacity=".38" />)}
          {g.frames.map((f, n) => (
            <g key={n}>
              <rect x={f.x - 5} y={f.y - 3} width={5 * g.cell + 10} height={2 * g.cell + 10} rx="14" fill="#8a5a24" opacity=".14" />
              <rect x={f.x - 5} y={f.y - 5} width={5 * g.cell + 10} height={2 * g.cell + 10} rx="14" fill="#e0a13a" />
              {Array.from({ length: 10 }, (_, c) => <rect key={c} x={f.x + (c % 5) * g.cell + 1.5} y={f.y + Math.floor(c / 5) * g.cell + 1.5} width={g.cell - 3} height={g.cell - 3} rx="8" fill={moving && g.read(moving.x, moving.y).at === n * 10 + c ? "#fff3bf" : `url(#${id}card)`} />)}
            </g>
          ))}
          {s.mode === "take" && gone.map((t, n) => { const [x, y] = g.place(t); return <g key={n} transform={`translate(${x} ${y}) scale(${g.size})`}><circle r="18" fill="none" stroke="#b9a27c" strokeWidth="2.4" strokeDasharray="5 6" /><path d="M-9 -9L9 9M9 -9L-9 9" stroke="#dc2626" strokeWidth="3.4" strokeLinecap="round" opacity=".55" /></g>; })}
          {g.basket && <Basket {...g.basket} />}
          {g.basket && s.mode === "count" && [[-24, -14], [0, -18], [24, -14], [-12, -7], [13, -7]].map(([x, y], n) => <g key={n} transform={`translate(${g.basket.x + x} ${g.basket.y + y}) scale(.72)`}><Thing kind={s.kind} c={0} id={id} /></g>)}
          {s.list.map((t, n) => t.gone && moving?.i !== n && show(t, n))}
          {g.basket && <Basket {...g.basket} front />}
          {g.basket && s.mode === "count" && !tool.watching && !s.ask && <Handle x={g.basket.x} y={g.basket.y} label={w("basket")} onPress={() => act("new")}><rect x="-54" y="-50" width="108" height="94" rx="20" fill="transparent" /></Handle>}
          {s.list.map((t, n) => !t.gone && moving?.i !== n && show(t, n))}
          {moving?.i >= 0 && show(s.list[moving.i], moving.i)}
          {moving?.i === -1 && <g transform={`translate(${moving.x} ${moving.y}) scale(${g.size * 1.15})`}><Thing kind={s.kind} c={0} id={id} /></g>}
          {s.mode === "take" && <g transform={`translate(${g.basket.x} ${g.basket.y + 22})`}><circle r="15" fill="#fff" stroke="#9a6430" strokeWidth="2" /><T y={6} style={{ fontSize: 17, fontWeight: 800 }}>{s.b}</T></g>}
        </Fit>
      </div>
      {s.ask && (
        <div className="lab-nm-answers">
          {s.ask.options.map((n) => <button key={n} type="button" disabled={tool.watching || s.ask.done || s.ask.wrong.includes(n)} data-good={(s.ask.done && n === sum) || undefined} data-bad={s.ask.wrong.includes(n) || undefined} onClick={() => act("answer", n)}>{n}</button>)}
        </div>
      )}
      {s.ask && (s.ask.done || s.ask.wrong.length > 0) && <p className="lab-sc-say" data-tone={s.ask.done ? "good" : "bad"} role="status"><b>{w(s.ask.done ? "good" : "again")}</b></p>}
    </Lab>
  );
}
