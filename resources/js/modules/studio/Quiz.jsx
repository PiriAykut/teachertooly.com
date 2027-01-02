/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useState } from "react";
import toast from "react-hot-toast";
import { PiArrowLeftBold, PiArrowRightBold, PiCheckBold, PiEyeBold, PiFileArrowDownBold, PiFileArrowUpBold, PiMinusBold, PiPauseBold, PiPlayBold, PiQuestionBold, PiRepeatBold, PiXBold } from "react-icons/pi";
import Modal from "../../components/Modal";
import { download, fileName } from "../kit/output";
import { NameLines, Paper, Stage, TextField, useKitWords } from "../kit/ui";
import useTool from "../kit/useTool";
import { exampleQuestions } from "./examples";
import { Clock, common, Pages, TakeQuestions, useTimeUp, Verdict, Tabs } from "./parts";
import { Ask, PrintQuestion, QuestionsEditor } from "./QuestionViews";
import { answerText, asked, cleanQuestions, mark, piecesOf } from "./questions";
import { goodSeed, hash, newSeed, rng, shuffle } from "./seeded";
import { askable, cleanAnswer, cleanNow, clockOver, clockSet, clockStart, clockStop, goodClock, hasAnswer, nowOf, secondsLeft, withMixedOptions } from "./session";
import { pick } from "../../words";

const words = {
  ...common,
  solve: ["Çöz", "Solve"], subject: ["Ders Ya Da Konu", "Subject Or Topic"], mixQ: ["Soruları Karıştır", "Mix Questions"], mixO: ["Seçenekleri Karıştır", "Mix Options"], finish: ["Sonucu Gör", "See Result"],
  restart: ["Baştan Başla", "Start Over"], retry: ["Yanlışları Yeniden Sor", "Ask The Missed Ones Again"], onlyMissed: ["Yalnızca yanlış yapılan sorular soruluyor. “Baştan Başla” hepsini geri getirir.", "Only the missed questions are being asked. “Start Over” brings them all back."], restartAsk: ["Verilen cevaplar silinip sınav baştan başlasın mı?", "Clear the answers and start the quiz again?"], form: ["Kitapçık", "Form"], showPoints: ["Puanları Yaz", "Print Points"],
  importJson: ["JSON İçe Aktar", "Import JSON"], exportJson: ["JSON Dışa Aktar", "Export JSON"], jsonHint: ["Soru dizisini ya da bu araçtan indirilen dosyanın içeriğini yapıştırın.", "Paste a list of questions, or what is in a file downloaded from this tool."],
  jsonText: ["JSON Metni", "JSON Text"], jsonFile: ["Dosya Seç", "Choose File"], jsonBad: ["Bu metinde kullanılabilir soru bulunamadı.", "There are no usable questions in this text."], jsonAdd: ["Ekle", "Add"],
  result: ["Sonuç", "Result"], score: ["{total} puanın {got} puanı", "{got} of {total} points"], question: ["Soru {n}", "Question {n}"], answered: ["Cevaplandı", "Answered"], waiting: ["Öğretmen değerlendirecek", "The teacher marks this one"],
  judge: ["Değerlendir", "Mark"], half: ["Yarım", "Half"], exampleTitle: ["Genel Tekrar", "General Review"], exampleSubject: ["Karışık", "Mixed"], hint: ["İpucu", "Hint"], total: ["Toplam: {n} puan", "Total: {n} points"], clock: ["Süreyi Başlat", "Start Timer"],
  columns1: ["Tek Sütun", "One Column"], columns2: ["İki Sütun", "Two Columns"],
};
const TIMES = [0, 15, 30, 60, 120, 300];
const MODES = ["play", "edit", "paper"];

// The questions in the order, and with the options, this run or this form has them in.
// `only`: the missed ones are being asked again. Paper always has all of them.
function playable(s, seed = s.seed, only = s.only) {
  const list = askable(s.questions).filter((q) => !only || only.includes(q.id));
  const row = s.mixQ ? shuffle(rng(seed), list) : list;
  return s.mixO ? row.map((q) => withMixedOptions(q, seed)) : row;
}
const shareOf = (s, q) => s.grades[q.id] ?? mark(q, hasAnswer(s.answers[q.id]) ? s.answers[q.id] : q.type === "order" ? asked(q, rng(s.seed + hash(q.id))).keys : null, s.lang);

// The text in a list; the gaps of a fill-in question hold its answers.
const titleOf = (q) => (q.type === "blank" ? piecesOf(q.text).map((piece) => (piece.answers ? "…" : piece.text)).join("") : q.text);

// What is on the class's screen: one question, or the result. Nothing that is not open yet.
export function screenOf(s) {
  const list = playable(s);
  const at = Math.min(s.at, list.length);
  const q = list[at] ?? null;
  const ended = list.length > 0 && !q;
  const seen = (one) => ended || Boolean(s.open[one.id]);
  const marks = list.map((one) => ({ text: titleOf(one), points: one.points, done: hasAnswer(s.answers[one.id]), share: seen(one) ? shareOf(s, one) : null, seen: seen(one) }));
  const round = (n) => Math.round(n * 100) / 100;
  return {
    at, ended, marks, now: nowOf(q, s.seed, Boolean(q && s.open[q.id])), share: q && s.open[q.id] ? shareOf(s, q) : null, hint: q && s.hint === q.id ? q.hint ?? "" : "",
    got: round(marks.reduce((sum, one) => sum + (one.share ?? 0) * one.points, 0)), total: round(marks.reduce((sum, one) => sum + one.points, 0)),
  };
}
const cleanOnly = (only, questions) => {
  const left = Array.isArray(only) ? only.filter((id) => askable(questions).some((q) => q.id === id)) : [];
  return left.length ? left : null;
};
function cleanScreen(raw) {
  if (!raw || !Array.isArray(raw.marks)) return null;
  return { ...raw, now: raw.now ? cleanNow(raw.now) : null };
}
const begin = (s, at) => ({ ...s, at, clock: s.seconds && at < playable(s).length ? clockStart(s.seconds) : clockSet(s.seconds) });
const fresh = { at: 0, answers: {}, open: {}, grades: {}, hint: null, only: null };
// What was answered wrong or not at all, once the result is there.
const missedIn = (s) => playable(s).filter((q) => (q.type !== "open" || s.grades[q.id] !== undefined) && shareOf(s, q) < 1).map((q) => q.id);

export const def = {
  id: "quiz",
  words,
  initial: (lang) => ({
    title: pick(words.exampleTitle, lang), subject: pick(words.exampleSubject, lang), lang: lang === "tr" ? "tr" : "en", questions: exampleQuestions("quiz", lang), mode: "play", ...fresh,
    seconds: 0, clock: clockSet(0), mixQ: false, mixO: false, seed: newSeed(), form: 1, columns: 1, key: true, showPoints: true,
  }),
  check(s) {
    const questions = cleanQuestions(s.questions);
    const map = (from, clean) => Object.fromEntries(Object.entries(from ?? {}).slice(0, 300).map(([id, value]) => [id, clean(value)]));
    if (typeof s.title !== "string" || !MODES.includes(s.mode) || !goodSeed(s.seed) || !Number.isInteger(s.at) || s.at < 0 || !TIMES.includes(s.seconds) || !goodClock(s.clock)) return null;
    const out = {
      title: s.title.slice(0, 200), subject: String(s.subject ?? "").slice(0, 60), lang: String(s.lang ?? "en").slice(0, 5), questions, mode: s.mode, at: s.at, answers: map(s.answers, cleanAnswer), open: map(s.open, Boolean),
      grades: map(s.grades, (n) => Math.min(1, Math.max(0, Number(n) || 0))), hint: typeof s.hint === "string" ? s.hint : null, only: cleanOnly(s.only, questions), seconds: s.seconds, clock: s.clock, mixQ: s.mixQ === true, mixO: s.mixO === true, seed: s.seed,
      form: [1, 2, 3, 4].includes(s.form) ? s.form : 1, columns: s.columns === 2 ? 2 : 1, key: s.key === true, showPoints: s.showPoints === true,
    };
    const screen = s.screen ? cleanScreen(s.screen) : null;
    return screen ? { ...out, retrying: s.retrying === true, screen } : out;
  },
  reduce(s, action, value) {
    const list = playable(s);
    const q = list[s.at];
    switch (action) {
      case "mode": return MODES.includes(value) && value !== s.mode ? { ...s, mode: value } : s;
      case "title": return typeof value === "string" ? { ...s, title: value.slice(0, 200) } : s;
      case "subject": return typeof value === "string" ? { ...s, subject: value.slice(0, 60) } : s;
      case "questions": {
        const questions = cleanQuestions(value);
        const next = { ...s, questions, only: cleanOnly(s.only, questions) };
        return { ...next, at: Math.min(s.at, playable(next).length) };
      }
      case "next": return s.at < list.length ? begin(s, s.at + 1) : s;
      case "prev": return s.at > 0 ? { ...s, at: s.at - 1, clock: clockSet(s.seconds) } : s;
      case "go": return Number.isInteger(value) && value >= 0 && value <= list.length && value !== s.at ? { ...s, at: value, clock: clockSet(s.seconds) } : s;
      case "answer": return q && !s.open[q.id] ? { ...s, answers: { ...s.answers, [q.id]: cleanAnswer(value) } } : s;
      case "reveal": return q && !s.open[q.id] ? { ...s, open: { ...s.open, [q.id]: true }, clock: clockStop(s.clock) } : s;
      case "hint": return q?.hint && s.hint !== q.id ? { ...s, hint: q.id } : s;
      case "grade": return q && s.open[q.id] && [0, 50, 100].includes(value) ? { ...s, grades: { ...s.grades, [q.id]: value / 100 } } : s;
      case "restart": return { ...s, ...fresh, seed: newSeed(), clock: clockSet(s.seconds) };
      case "retry": { const only = q || !list.length ? [] : missedIn(s); return only.length ? { ...s, ...fresh, only, seed: newSeed(), clock: clockSet(s.seconds) } : s; }
      case "seconds": return TIMES.includes(value) && value !== s.seconds ? { ...s, seconds: value, clock: clockSet(value) } : s;
      case "clock": return !s.seconds || !q ? s : { ...s, clock: s.clock.ends !== null ? clockStop(s.clock) : clockStart(secondsLeft(s.clock) || s.seconds) };
      case "timeup": return clockOver(s.clock) ? { ...s, clock: clockSet(0) } : s;
      case "mixQ": case "mixO": return { ...s, [action]: value === true, at: 0 };
      case "form": return [1, 2, 3, 4].includes(value) ? { ...s, form: value } : s;
      case "columns": return value === 1 || value === 2 ? { ...s, columns: value } : s;
      case "key": case "showPoints": return { ...s, [action]: value === true };
      default: return s;
    }
  },
  controls(s, w) {
    const toggle = (id) => ({ id, type: "toggle", label: w(id), value: s[id] });
    const mode = { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: [["play", "solve"], ["edit", "edit"], ["paper", "paper"]].map(([id, key]) => ({ id, label: w(key) })) };
    if (s.mode === "paper") return [
      mode, { id: "columns", type: "choice", label: w("columns"), value: s.columns, options: [1, 2].map((id) => ({ id, label: w(`columns${id}`) })) },
      toggle("mixQ"), toggle("mixO"), (s.mixQ || s.mixO) && { id: "form", type: "choice", label: w("form"), value: s.form, options: [1, 2, 3, 4].map((id) => ({ id, label: "ABCD"[id - 1] })) }, toggle("showPoints"), toggle("key"),
    ];
    if (s.mode === "edit") return [mode];
    const list = playable(s);
    const q = list[s.at];
    const open = Boolean(q && s.open[q.id]);
    return [
      mode, { id: "prev", type: "button", label: w("prev"), icon: PiArrowLeftBold, disabled: s.at === 0 },
      !q && list.length > 0 && missedIn(s).length > 0 && { id: "retry", type: "button", label: w("retry"), icon: PiRepeatBold, main: true },
      { id: "reveal", type: "button", label: w("check"), icon: PiEyeBold, main: Boolean(q) && !open, disabled: !q || open },
      { id: "next", type: "button", label: w(s.at >= list.length - 1 ? "finish" : "next"), icon: PiArrowRightBold, main: open, disabled: s.at >= list.length },
      open && q.type === "open" && { id: "grade", type: "choice", label: w("judge"), value: s.grades[q.id] === undefined ? null : s.grades[q.id] * 100, options: [[100, "correct"], [50, "half"], [0, "wrong"]].map(([id, key]) => ({ id, label: w(key) })) },
      q?.hint && { id: "hint", type: "button", label: w("hint"), icon: PiQuestionBold, disabled: s.hint === q.id },
      s.seconds > 0 && { id: "clock", type: "button", label: w(s.clock.ends !== null ? "pause" : "clock"), icon: s.clock.ends !== null ? PiPauseBold : PiPlayBold, disabled: !q || open },
      { id: "seconds", type: "choice", label: w("seconds"), value: s.seconds, options: TIMES.map((id) => ({ id, label: id === 0 ? w("off") : id < 60 ? w("sec", { n: id }) : w("min", { n: id / 60 }) })) },
      toggle("mixQ"), toggle("mixO"),
      { id: "restart", type: "button", label: w("restart"), icon: PiRepeatBold, confirm: w("restartAsk") },
    ];
  },
  quiet: ["mode", "answer", "hint", "timeup"],
  secret: true,
  view: (s) => {
    const screen = screenOf(s);
    const id = screen.now?.q.id;
    return { ...s, questions: [], answers: id && s.answers[id] !== undefined ? { [id]: s.answers[id] } : {}, open: {}, grades: {}, hint: null, only: null, retrying: Boolean(s.only), screen };
  },
};

function Play({ tool, screen }) {
  const { state: s, act, w } = tool;
  const { now } = screen;
  const late = s.seconds > 0 && s.clock.ends === null && s.clock.left === 0;
  if (!screen.marks.length) return <p className="kit-empty">{w("noQuestions")}</p>;
  if (screen.ended) {
    return (
      <div className="su-result">
        <p className="su-over">{s.title || w("result")}</p>
        <p className="kit-big">{w("score", { got: new Intl.NumberFormat(tool.locale).format(screen.got), total: new Intl.NumberFormat(tool.locale).format(screen.total) })}</p>
        <div className="progress-track"><span style={{ width: `${screen.total ? (screen.got / screen.total) * 100 : 0}%` }} /></div>
        <ol>{screen.marks.map((one, n) => (
          <li key={n}><button type="button" disabled={tool.watching} onClick={() => act("go", n)}><b>{n + 1}</b><span>{one.text || w("question", { n: n + 1 })}</span>{one.share === null ? <small>{w("waiting")}</small> : <Mark share={one.share} w={w} />}</button></li>))}</ol>
      </div>
    );
  }
  const value = s.answers[now.q.id] ?? null;
  return (
    <>
      <div className="su-top">
        <ol className="su-dots">{screen.marks.map((one, n) => (
          <li key={n}><button type="button" aria-label={`${w("question", { n: n + 1 })}${one.done ? `, ${w("answered")}` : ""}`} aria-current={n === screen.at ? "step" : undefined} disabled={tool.watching} data-kind={one.seen && one.share !== null ? (one.share >= 1 ? "correct" : one.share > 0 ? "partly" : "wrong") : one.done ? "done" : undefined} onClick={() => act("go", n)}>{one.seen && one.share !== null ? <Sign share={one.share} /> : n + 1}</button></li>))}</ol>
        {s.seconds > 0 && <Clock clock={s.clock} total={s.seconds} />}
      </div>
      {(s.only || s.retrying) && <p className="su-over">{w("onlyMissed")}</p>}
      <div className="su-ask"><Ask key={now.q.id} q={now.q} right={now.right} value={value} disabled={tool.watching || late} onChange={(next) => act("answer", next)} />
        {screen.hint && <p className="su-hint"><b>{w("hint")}</b> {screen.hint}</p>}
        {late && !now.right && <p className="su-verdict" data-kind="partly">{w("timeUp")}</p>}
        {now.right && (screen.share !== null ? <Verdict share={screen.share} w={w} /> : <p className="kit-note">{w("waiting")}</p>)}
      </div>
    </>
  );
}
const Sign = ({ share }) => (share >= 1 ? <PiCheckBold aria-hidden="true" /> : share > 0 ? <PiMinusBold aria-hidden="true" /> : <PiXBold aria-hidden="true" />);
const Mark = ({ share, w }) => <em data-kind={share >= 1 ? "correct" : share > 0 ? "partly" : "wrong"}><Sign share={share} />{w(share >= 1 ? "correct" : share > 0 ? "partly" : "wrong")}</em>;

// Reads a list of questions, { questions }, or a whole work of this tool.
export function questionsIn(text) {
  try {
    const found = JSON.parse(text);
    return cleanQuestions(Array.isArray(found) ? found : found?.questions ?? found?.state?.questions);
  } catch {
    return [];
  }
}
function Import({ w, onAdd, onClose }) {
  const [text, setText] = useState("");
  const add = (from) => {
    const found = questionsIn(from);
    if (!found.length) return toast.error(w("jsonBad"));
    onAdd(found);
    return onClose();
  };
  return (
    <Modal title={w("importJson")} onClose={onClose}>
      <p className="tool-hint">{w("jsonHint")}</p>
      <TextField label={w("jsonText")} area rows={7} max={4000000} value={text} onChange={setText} spellCheck={false} placeholder='[{ "type": "choice", "text": "2 + 2?", "options": ["3", "4"], "answer": 1 }]' />
      <div className="adm-dialog-foot">
        <label className="secondary-button su-file">{w("jsonFile")}<input type="file" accept=".json,application/json" onChange={async (event) => event.target.files[0] && add(await event.target.files[0].text())} /></label>
        <button type="button" className="primary-button" disabled={!text.trim()} onClick={() => add(text)}>{w("jsonAdd")}</button>
      </div>
    </Modal>
  );
}

function Edit({ tool }) {
  const { state: s, act, w, lang } = tool;
  const [asking, setAsking] = useState(false);
  // A question that came in twice needs an id of its own.
  const add = (more) => act("questions", [...s.questions, ...more.map((q) => (s.questions.some((old) => old.id === q.id) ? { ...q, id: undefined } : q))]);
  return (
    <div className="su-form">
      <div className="su-fields">
        <TextField label={w("title")} max={200} value={s.title} onChange={(value) => act("title", value)} />
        <TextField label={w("subject")} max={60} value={s.subject} onChange={(value) => act("subject", value)} />
      </div>
      <QuestionsEditor questions={s.questions} subject={s.subject} lang={lang} max={200} onChange={(questions) => act("questions", questions)}
        extra={<TakeQuestions own lang={lang} onPick={(more, instead) => (instead ? act("questions", more) : add(more))} />} />
      <div className="kit-controls">
        <button type="button" className="chip" onClick={() => setAsking(true)}><PiFileArrowUpBold aria-hidden="true" />{w("importJson")}</button>
        <button type="button" className="chip" disabled={!s.questions.length} onClick={() => download(fileName(s.title || "quiz", "json"), JSON.stringify(s.questions, null, 2), "application/json")}><PiFileArrowDownBold aria-hidden="true" />{w("exportJson")}</button>
      </div>
      {asking && <Import w={w} onAdd={add} onClose={() => setAsking(false)} />}
    </div>
  );
}

// The quiz on paper, and its key on pages of its own.
function Sheets({ tool }) {
  const { state: s, w } = tool;
  const mixed = s.mixQ || s.mixO;
  const seed = mixed ? s.seed + s.form * 1000003 : s.seed;
  const list = playable(s, seed, null);
  const form = mixed ? ` · ${w("form")} ${"ABCD"[s.form - 1]}` : "";
  const keys = (q) => asked(q, rng(seed + hash(q.id))).keys;
  const total = list.reduce((sum, q) => sum + q.points, 0);
  const title = <><h1>{s.title}</h1>{(s.subject || form) && <p className="su-paper-sub">{s.subject}{form}</p>}</>;
  return (
    <Pages>
      <Paper columns={s.columns} gap={20} foot={s.title} head={<><NameLines />{title}{s.showPoints && <p className="su-paper-sub">{w("total", { n: total })}</p>}</>}
        blocks={list.map((q, n) => ({ key: `${q.id}-${n}`, node: <PrintQuestion q={q} n={n + 1} points={s.showPoints} mixed={keys(q)} /> }))} />
      {s.key && <Paper gap={9} foot={`${s.title} · ${w("key")}`} head={<><h1>{w("key")}</h1><p className="su-paper-sub">{s.title}{form}</p></>}
        blocks={list.map((q, n) => ({ key: `${q.id}-${n}`, node: <p className="su-key"><b>{n + 1}.</b><span>{answerText(q, w("correct"), w("wrong"))}{q.note ? <small>{q.note}</small> : null}</span></p> }))} />}
    </Pages>
  );
}

export default function Quiz() {
  const tool = useTool(def);
  const k = useKitWords();
  useTimeUp(tool);
  const { state: s } = tool;
  const mode = tool.watching ? "play" : s.mode;
  return (
    <Stage tool={tool} keep={mode === "edit"} controls={["mode"]} sheets={mode === "paper"} picture={mode !== "edit"} title={s.title || k("name")}>
      <Tabs tool={tool} />
      {mode === "edit" ? <Edit tool={tool} /> : mode === "paper" ? <Sheets tool={tool} /> : <Play tool={tool} screen={tool.watching && s.screen ? s.screen : screenOf(s)} />}
    </Stage>
  );
}
