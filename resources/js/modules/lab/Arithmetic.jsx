/* eslint-disable react-refresh/only-export-components */
import "./math.css";
import { PiArrowsClockwiseBold, PiCaretLeftBold, PiCaretRightBold, PiFastForwardBold, PiRewindBold } from "react-icons/pi";
import { Canvas, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { LIMITS, OPS, question, solve } from "./arithmeticSteps";
import { int, isInt, put, roll } from "./mathCore";
import { useDeck } from "./mathParts";

const words = {
  op: ["İşlem", "Operation"], add: ["Toplama", "Add"], subtract: ["Çıkarma", "Subtract"], multiply: ["Çarpma", "Multiply"], divide: ["Bölme", "Divide"],
  level: ["Seviye", "Level"], l1: ["Kolay", "Easy"], l2: ["Orta", "Medium"], l3: ["Zor", "Hard"], a: ["1. Sayı", "1st Number"], b: ["2. Sayı", "2nd Number"],
  new: ["Yeni İşlem", "New Problem"], next: ["Sonraki Adım", "Next Step"], back: ["Geri", "Back"], all: ["Sonuna Git", "To The End"], first: ["Başa Dön", "To The Start"],
  ask: ["Sınıfa Sor", "Ask The Class"], digit: ["Rakam", "Digit"], page: ["{a} {op} {b} işleminin yazılı çözümü", "Written working of {a} {op} {b}"], count: ["Adım {n} / {m}", "Step {n} of {m}"],
  p0: ["Birler", "Ones"], p1: ["Onlar", "Tens"], p2: ["Yüzler", "Hundreds"], p3: ["Binler", "Thousands"], p4: ["On binler", "Ten thousands"], p5: ["Yüz binler", "Hundred thousands"], p6: ["Milyonlar", "Millions"],
  ready: ["Basamaklar alt alta. Birlerden başlayalım.", "The places are lined up. Start with the ones."], readyDivide: ["Bölmeye soldan, en büyük basamaktan başlanır.", "Division starts on the left, with the largest place."],
  down: ["{place}: {digit} aynen aşağı yazılır.", "{place}: {digit} is copied down."],
  addOne: ["{place}: {sum} = {total}.", "{place}: {sum} = {total}."], addCarry: ["{place}: {sum} = {total}. {digit} yazılır, elde {carry} var.", "{place}: {sum} = {total}. Write {digit}, carry {carry}."], addLast: ["{place}: {sum} = {total}. Başka basamak kalmadığı için {total} yazılır.", "{place}: {sum} = {total}. No places are left, so write {total}."],
  take: ["{place}: {top} − {take} = {digit}.", "{place}: {top} − {take} = {digit}."], lead: ["{place}: 0 kalır. Sayının başına sıfır yazılmaz.", "{place}: 0 is left. A number is not written with a zero in front."],
  borrow: ["{place}: {top}, {take} sayısından küçük. {from} basamağından 1 alınıp bozulur: {was} yerine {left}, {top} yerine {now} olur.", "{place}: {top} is less than {take}. Take 1 from the {from}: {was} becomes {left} and {top} becomes {now}."],
  borrowZero: ["{place}: {top}, {take} sayısından küçük. Aradaki basamaklar 0 olduğu için {from} basamağından 1 bozulur: {was} yerine {left}, sıfırlar 9, {top} yerine {now} olur.", "{place}: {top} is less than {take}. The places between are 0, so take 1 from the {from}: {was} becomes {left}, the zeros become 9 and {top} becomes {now}."],
  times: ["{a} × {b} = {total}.", "{a} × {b} = {total}."], timesCarry: ["{a} × {b} = {total}. {digit} yazılır, elde {carry} var.", "{a} × {b} = {total}. Write {digit}, carry {carry}."], timesLast: ["{a} × {b} = {total}. {total} yazılır.", "{a} × {b} = {total}. Write {total}."],
  timesPlus: ["{a} × {b} = {part}, eldeki {had} eklenir: {total}.", "{a} × {b} = {part}, add the carried {had}: {total}."], timesPlusCarry: ["{a} × {b} = {part}, eldeki {had} eklenir: {total}. {digit} yazılır, elde {carry} var.", "{a} × {b} = {part}, add the carried {had}: {total}. Write {digit}, carry {carry}."], timesPlusLast: ["{a} × {b} = {part}, eldeki {had} eklenir: {total}. {total} yazılır.", "{a} × {b} = {part}, add the carried {had}: {total}. Write {total}."],
  timesZero: ["Bu basamakta 0 var: 0 ile çarpım 0 olduğu için satıra 0 yazılır.", "This digit is 0: anything times 0 is 0, so the row is zeros."],
  start: ["Bölünenin baştan {count} rakamı alınır: {now}.", "Take the first {count} digit(s) of the number: {now}."], fits: ["{now} içinde {b}, {q} kere vardır.", "{b} goes into {now} {q} time(s)."], fitsNot: ["{now}, {b} sayısından küçük: bölüme 0 yazılır.", "{now} is less than {b}: write 0 in the answer."],
  part: ["{q} × {b} = {part}, altına yazılır.", "{q} × {b} = {part} goes underneath."], left: ["{now} − {part} = {rest}.", "{now} − {part} = {rest}."], bring: ["{digit} aşağı indirilir: {now}.", "Bring down {digit}: {now}."],
  qSum: ["{place}: {sum} kaç eder? Buraya yazılacak rakamı seçin.", "{place}: what is {sum}? Choose the digit that goes here."], qDown: ["{place}: Buraya hangi rakam yazılır?", "{place}: which digit goes here?"], qTake: ["{place}: {top} − {take} kaç eder?", "{place}: what is {top} − {take}?"], qTimes: ["{a} × {b} kaç eder? Buraya yazılacak rakamı seçin.", "What is {a} × {b}? Choose the digit that goes here."], qTimesPlus: ["{a} × {b} ile eldeki {had} toplamı kaç eder? Buraya yazılacak rakamı seçin.", "What is {a} × {b} plus the carried {had}? Choose the digit that goes here."], qFits: ["{now} içinde {b} kaç kere vardır?", "How many times does {b} go into {now}?"],
  no: ["{n} değil.", "Not {n}."], tipCarry: ["{n}, elde kalan rakamdır. Buraya {total} sayısının birler basamağı yazılır.", "{n} is the digit to carry. The ones digit of {total} goes here."], tipForgot: ["Eldeki {had} unutulmuş olabilir.", "The carried {had} may have been forgotten."], tipBig: ["{n} × {b} = {part}, {now} sayısından büyük olur.", "{n} × {b} = {part} is more than {now}."], tipSmall: ["{n} × {b} = {part}; geriye {rest} kalır, içinde {b} hâlâ var.", "{n} × {b} = {part} leaves {rest}, and {b} still goes into that."],
  again: ["Yeniden deneyin.", "Try again."],
  done: ["Sonuç: {r}", "Answer: {r}"], minus: ["{a}, {b} sayısından küçük: büyük olan üste yazıldı, sonuç eksi olur.", "{a} is less than {b}: the larger one stands on top and the answer is negative."], doneDivide: ["Bölüm {q}, kalan {r}", "Quotient {q}, remainder {r}"], proof: ["Kontrol: {q} × {b} + {r} = {a}", "Check: {q} × {b} + {r} = {a}"],
};
const SIGN = { add: "+", subtract: "−", multiply: "×", divide: "÷" };
const initial = () => ({ op: "add", level: 2, a: 478, b: 256, step: 2, ask: false, wrong: [] });
const count = (s) => solve(s.op, s.a, s.b).steps.length;
const fresh = (s) => { const [a, b] = question(s.op, s.level, roll); return { ...s, a, b, step: 0, wrong: [] }; };

export const def = {
  id: "arithmetic",
  words,
  initial,
  check: (s) => (OPS.includes(s.op) && isInt(s.level, 1, 3) && isInt(s.a, 0, LIMITS[s.op][0]) && isInt(s.b, s.op === "divide" ? 1 : 0, LIMITS[s.op][1]) && isInt(s.step, 0, count(s)) && Array.isArray(s.wrong) && s.wrong.length <= 10 && s.wrong.every((n) => isInt(n, 0, 9)) ? { ...s, ask: Boolean(s.ask) } : null),
  reduce(s, action, value) {
    const go = (step) => { const to = Math.min(count(s), Math.max(0, step)); return to === s.step ? s : { ...s, step: to, wrong: [] }; };
    switch (action) {
      case "op": return OPS.includes(value) && value !== s.op ? fresh({ ...s, op: value }) : s;
      case "level": return isInt(value, 1, 3) && value !== s.level ? fresh({ ...s, level: value }) : s;
      case "new": return fresh(s);
      case "a": case "b": {
        const typed = Number(String(value).replace(/\D/g, "").slice(0, 5) || 0);
        const n = int(typed, action === "b" && s.op === "divide" ? 1 : 0, LIMITS[s.op][action === "a" ? 0 : 1], s[action]);
        return n === s[action] ? s : { ...s, [action]: n, step: 0, wrong: [] };
      }
      case "next": return go(s.step + 1);
      case "back": return go(s.step - 1);
      case "first": return go(0);
      case "all": return go(1e6);
      case "ask": return put(s, { ask: Boolean(value), wrong: s.wrong.length ? [] : s.wrong });
      case "digit": {
        const step = solve(s.op, s.a, s.b).steps[s.step];
        if (!s.ask || step?.digit === undefined || !isInt(value, 0, 9) || s.wrong.includes(value)) return s;
        return step.digit === value ? go(s.step + 1) : { ...s, wrong: [...s.wrong, value] };
      }
      default: return s;
    }
  },
  controls(s, w) {
    const { steps } = solve(s.op, s.a, s.b);
    const asking = s.ask && steps[s.step]?.digit !== undefined;
    return [
      { id: "next", type: "button", label: w("next"), icon: PiCaretRightBold, main: true, disabled: s.step >= steps.length },
      { id: "back", type: "button", label: w("back"), icon: PiCaretLeftBold, disabled: !s.step },
      { id: "all", type: "button", label: w("all"), icon: PiFastForwardBold, disabled: s.step >= steps.length },
      { id: "first", type: "button", label: w("first"), icon: PiRewindBold, disabled: !s.step },
      { id: "new", type: "button", label: w("new"), icon: PiArrowsClockwiseBold },
      { id: "ask", type: "toggle", label: w("ask"), value: s.ask },
      asking && { id: "digit", type: "choice", label: w("digit"), options: Array.from({ length: 10 }, (_, n) => ({ id: n, label: String(n) })) },
      { id: "op", type: "choice", label: w("op"), value: s.op, options: OPS.map((id) => ({ id, label: w(id) })) },
      { id: "level", type: "choice", label: w("level"), value: s.level, options: [1, 2, 3].map((id) => ({ id, label: w(`l${id}`) })) },
      { id: "a", type: "text", label: w("a"), value: String(s.a), max: 5 },
      { id: "b", type: "text", label: w("b"), value: String(s.b), max: 5 },
    ].filter(Boolean);
  },
};

const ink = { "": "#0f172a", sign: "#475569", carry: "#c2410c", result: "rgb(var(--brand-700))", part: "#475569", soft: "#cbd5e1", down: "#0e7490" };
const CW = 42;
const CH = 42;

// What a step says, and what is asked before it.
function told(step, w) {
  const v = { ...step.vars };
  v.part ??= v.a * v.b;
  const place = (n) => w(`p${n}`);
  const vars = { ...v, place: v.place === undefined ? "" : place(v.place), from: v.from === undefined ? "" : place(v.from).toLowerCase() };
  return { say: w(step.key === "add" ? "addOne" : step.key, vars), vars };
}
function asked(step, w) {
  const { vars } = told(step, w);
  const key = /^add/.test(step.key) ? "qSum" : step.key === "take" ? "qTake" : /^timesPlus/.test(step.key) ? "qTimesPlus" : /^times/.test(step.key) ? "qTimes" : /^fits/.test(step.key) ? "qFits" : "qDown";
  return w(key, vars);
}
// Why a digit is wrong, as far as it can be told from the digit.
function tip(step, n, w) {
  const v = step.vars;
  const out = [w("no", { n })];
  if (/^fits/.test(step.key)) {
    const part = n * v.b;
    out.push(part > v.now ? w("tipBig", { n, b: v.b, part, now: v.now }) : w("tipSmall", { n, b: v.b, part, rest: v.now - part }));
  } else if (v.total > 9 && n === v.carry) out.push(w("tipCarry", { n, total: v.total }));
  else if (v.had && n === (v.a * v.b) % 10) out.push(w("tipForgot", { had: v.had }));
  else out.push(w("again"));
  return out.join(" ");
}

export default function Arithmetic() {
  const tool = useTool(def);
  const { state: s, act, w, lang, watching, locale } = tool;
  const deck = useDeck(tool, ["next", "back", "all", "new", "ask", "op"], ["digit"]);
  const tr = lang === "tr";
  const done = solve(s.op, s.a, s.b, { long: tr ? "right" : "left", zeros: !tr });
  const last = done.steps[s.step - 1];
  const coming = done.steps[s.step];
  const asking = s.ask && coming?.digit !== undefined;
  const look = (asking ? coming : last)?.look ?? [];
  const end = s.step === done.steps.length;
  const format = new Intl.NumberFormat(locale);
  const seen = (item) => item.from <= s.step && !(item.to && s.step > item.to);
  const say = s.step ? told(last, w).say : w(s.op === "divide" ? "readyDivide" : "ready");
  const [x, y] = [(c) => 14 + c * CW, (r) => 8 + r * CH];
  return (
    <Stage tool={tool} {...deck}>
      <Canvas width={done.cols * CW + 28} height={done.rows * CH + 16} label={w("page", { a: s.a, op: SIGN[s.op], b: s.b })} className="lab-page" style={{ "--wide": `${(done.cols * CW + 28) * 1.25}px` }}>
        {look.map(([r, c], n) => <rect key={n} x={x(c) + 3} y={y(r) + 2} width={CW - 6} height={CH - 4} rx="8" fill="#fef3c7" stroke="#fbbf24" strokeWidth="1.5" />)}
        {done.lines.filter(seen).map((line, n) => (line.k === "corner" ? <path key={n} d={`M${x(line.c0) - 2},${y(0)}v${CH * 2}M${x(line.c0) - 2},${y(1)}H${x(line.c1 + 1)}`} stroke="#334155" strokeWidth="3" fill="none" />
          : line.k === "roof" ? <path key={n} d={`M${x(line.c0) + CW * 0.35},${y(2)}q14,-${CH / 2} 0,-${CH}H${x(line.c1 + 1)}`} stroke="#334155" strokeWidth="3" fill="none" />
            : <line key={n} x1={x(line.c0) + 2} x2={x(line.c1 + 1) - 2} y1={y(line.r)} y2={y(line.r)} stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />))}
        {done.cells.filter(seen).map((cell, n) => {
          const small = cell.k === "carry";
          const fresh = cell.from === s.step && s.step > 0;
          return <text key={n} x={x(cell.c) + CW / 2} y={y(cell.r) + CH / 2 + (small ? 7 : 11)} fontSize={small ? 20 : 31} textAnchor="middle" className={fresh ? "lab-fresh" : undefined} style={{ fill: ink[cell.k], fontWeight: fresh || cell.k === "result" ? 800 : 600 }}>{cell.t}</text>;
        })}
        {done.strikes.filter(seen).map((one, n) => <line key={n} x1={x(one.c) + 9} x2={x(one.c) + CW - 9} y1={y(one.r) + CH - 8} y2={y(one.r) + 8} stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" />)}
        {asking && <text x={x(done.cells.find((c) => c.from === s.step + 1 && !["carry", "sign"].includes(c.k))?.c ?? 0) + CW / 2} y={y(done.cells.find((c) => c.from === s.step + 1 && !["carry", "sign"].includes(c.k))?.r ?? 0) + CH / 2 + 11} fontSize="30" textAnchor="middle" style={{ fill: "#d97706", fontWeight: 800 }}>?</text>}
      </Canvas>
      <div className="lab-explain lab-say" role="status">
        <small>{w("count", { n: s.step, m: done.steps.length })}</small>
        <p>{asking ? asked(coming, w) : say}</p>
        {asking && s.wrong.length > 0 && <p className="kit-bad">{tip(coming, s.wrong[s.wrong.length - 1], w)}</p>}
        {end && (s.op === "divide"
          ? <p><b className="lab-solved">{w("doneDivide", { q: format.format(done.result), r: done.rest })}</b><br />{w("proof", { q: done.result, b: s.b, r: done.rest, a: s.a })}</p>
          : <p><b className="lab-solved">{w("done", { r: format.format(done.result).replace("-", "−") })}</b></p>)}
        {done.minus && <p>{w("minus", { a: s.a, b: s.b })}</p>}
      </div>
      {asking && !watching && (
        <div className="lab-keys" role="group" aria-label={w("digit")}>
          {Array.from({ length: 10 }, (_, n) => <button key={n} type="button" className="kit-tap" disabled={s.wrong.includes(n)} data-bad={s.wrong.includes(n) || undefined} onClick={() => act("digit", n)}>{n}</button>)}
        </div>
      )}
    </Stage>
  );
}
