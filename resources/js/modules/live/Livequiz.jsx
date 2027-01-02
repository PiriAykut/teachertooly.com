/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from "react";
import { PiFileCsvBold, PiListChecksBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { download, fileName } from "../kit/output";
import { Stage, Step, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { exampleQuestions } from "../studio/examples";
import { Clock, TakeQuestions } from "../studio/parts";
import { Ask, QuestionsEditor } from "../studio/QuestionViews";
import { answerText, asked, cleanQuestions, letter, problemOf } from "../studio/questions";
import { hash, rng } from "../studio/seeded";
import useLive, { cleanLive, liveControls, liveQuiet, liveReduce, liveStart } from "./core";
import { Bars, csvOf, forStage, JoinCard, LivePanel } from "./parts";
import { counted, isRight, optionsOf, tableOf, tallyOf } from "./results";
import { liveWords } from "./words";
import { pick } from "../../words";

const words = {
  ...liveWords,
  begin: ["Sınavı Başlat", "Start Quiz"], reveal: ["Cevabı Göster", "Show Answer"], nextQ: ["Sonraki Soru", "Next Question"], finish: ["Sonucu Göster", "Show Results"], restart: ["Baştan Başla", "Start Over"],
  restartAsk: ["Cevaplar silinip sınav baştan başlasın mı?", "Clear the answers and start again?"], seconds: ["Soru Süresi", "Time Per Question"], sec: ["{n} Saniye", "{n} Seconds"], untimed: ["Süresiz", "No Limit"], title: ["Başlık", "Title"],
  question: ["Soru {n} / {of}", "Question {n} of {of}"], answered: ["{n} cevap geldi", "{n} answers in"], right: ["Doğru", "Right"], partly: ["Kısmen", "Partly"], wrong: ["Yanlış", "Wrong"], yes: ["Doğru", "True"], no: ["Yanlış", "False"],
  board: ["Sıralama", "Leaderboard"], names: ["Sıralamada Adlar", "Names On Leaderboard"], handCount: ["{text} sayısı", "Count of {text}"], answer: ["Doğru cevap", "Right answer"], student: ["Öğrenci", "Student"], points: ["Puan", "Points"],
  exampleTitle: ["Canlı Tekrar", "Live Review"], lobby: ["{n} soru hazır. Öğrenciler katılınca başlatın; cihaz yoksa da başlatıp elle sayabilirsiniz.", "{n} questions are ready. Start once students have joined; without devices, start anyway and count by hand."],
  editOpen: ["Soruları Düzenle", "Edit Questions"], editShut: ["Kapat", "Close"],
  noQuestions: ["Başlamak için en az bir soru ekleyin.", "Add at least one question to begin."], done: ["Sınav Bitti", "Quiz Finished"], handTotal: ["Elle sayılan cevaplar", "Answers counted by hand"],
};
const TYPES = ["choice", "multi", "truefalse", "short", "number", "blank", "match", "order", "sort"];
const TIMES = [0, 10, 20, 30, 60, 120];
const PHASES = ["lobby", "ask", "result", "end"];

const usable = (s) => s.questions.filter((q) => !problemOf(q));
const roundOf = (s, n) => `${s.run}-${n}`;
const fresh = { phase: "lobby", at: 0, ends: null, hand: {} };
const open = (s, at) => ({ ...s, phase: "ask", at, ends: s.seconds ? serverNow() + s.seconds * 1000 : null });
const run = () => Math.random().toString(36).slice(2, 8).padEnd(6, "0");

// What the class sees: the open question without its answer, then with it.
function screenOf(s) {
  const list = usable(s);
  const q = ["ask", "result"].includes(s.phase) ? list[s.at] : null;
  return { of: list.length, q: q ? asked(q, rng(hash(roundOf(s, s.at)))) : null, full: q && s.phase === "result" ? q : null };
}

export const def = {
  id: "livequiz",
  words,
  secret: true,
  quiet: [...liveQuiet, "begin", "reveal", "next", "finish"],
  initial: (lang) => ({ ...liveStart, locked: false, title: pick(words.exampleTitle, lang), questions: exampleQuestions("quiz", lang).filter((q) => TYPES.includes(q.type)), seconds: 30, names: true, run: run(), ...fresh }),
  check(s) {
    const questions = cleanQuestions(s.questions, 100).filter((q) => TYPES.includes(q.type));
    const at = Number.isInteger(s.at) && s.at >= 0 ? s.at : 0;
    const out = {
      ...cleanLive(s), locked: s.locked === true, title: String(s.title ?? "").slice(0, 120), questions, seconds: TIMES.includes(s.seconds) ? s.seconds : 30, names: s.names !== false,
      run: /^[a-z0-9]{6,8}$/.test(s.run) ? s.run : run(), phase: PHASES.includes(s.phase) ? s.phase : "lobby", at, ends: Number.isFinite(s.ends) ? s.ends : null, hand: s.hand && typeof s.hand === "object" ? s.hand : {},
    };
    if (s.shown && typeof s.shown === "object") return { ...out, shown: s.shown };
    return ["ask", "result"].includes(out.phase) && at >= usable(out).length ? { ...out, ...fresh } : out;
  },
  view: (s) => ({ ...s, questions: [], shown: screenOf(s), live: s.live && { ...s.live, table: undefined, tally: s.phase === "ask" ? undefined : s.live.tally, top: s.names && s.phase === "end" ? s.live.top : undefined } }),
  reduce(s, action, value) {
    const live = liveReduce(s, action, value);
    // A new session begins the quiz anew.
    if (live) return action === "start" && live !== s ? { ...live, ...fresh, run: run() } : live;
    const size = usable(s).length;
    switch (action) {
      case "title": return { ...s, title: String(value).slice(0, 120) };
      case "questions": return s.phase === "lobby" || s.phase === "end" ? { ...s, questions: cleanQuestions(value, 100) } : s;
      case "seconds": return TIMES.includes(value) ? { ...s, seconds: value } : s;
      case "names": return { ...s, names: value === true };
      case "begin": return s.phase === "lobby" && size ? open(s, 0) : s;
      case "reveal": return s.phase === "ask" ? { ...s, phase: "result", ends: null } : s;
      case "next": return s.phase === "result" && s.at + 1 < size ? open(s, s.at + 1) : s;
      case "finish": return s.phase === "result" ? { ...s, phase: "end", ends: null } : s;
      case "restart": return { ...s, ...fresh, run: run(), live: s.on && s.live ? { code: s.live.code, here: s.live.here } : null };
      case "hand": {
        const q = usable(s)[s.at];
        if (!q || !counted(q) || !["ask", "result"].includes(s.phase) || !Number.isInteger(value?.n) || !Number.isInteger(value.to)) return s;
        const counts = [...Array(q.type === "truefalse" ? 2 : q.options.length)].map((_, n) => s.hand[s.at]?.[n] ?? 0);
        if (!(value.n in counts)) return s;
        counts[value.n] = Math.min(99, Math.max(0, value.to));
        return { ...s, hand: { ...s.hand, [s.at]: counts } };
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    ...liveControls(s, w),
    s.phase === "lobby" && { id: "begin", type: "button", label: w("begin"), main: s.on, disabled: !usable(s).length },
    s.phase === "ask" && { id: "reveal", type: "button", label: w("reveal"), main: true },
    s.phase === "result" && s.at + 1 < usable(s).length && { id: "next", type: "button", label: w("nextQ"), main: true },
    s.phase === "result" && { id: "finish", type: "button", label: w("finish"), main: s.at + 1 >= usable(s).length },
    s.phase !== "lobby" && { id: "restart", type: "button", label: w("restart"), confirm: w("restartAsk") },
    { id: "seconds", type: "choice", label: w("seconds"), value: s.seconds, options: TIMES.map((n) => ({ id: n, label: n ? w("sec", { n }) : w("untimed") })) },
    { id: "names", type: "toggle", label: w("names"), value: s.names },
  ],
};

// The students' screens. A picture too large to send is only on the board.
function forStudents(s) {
  const { q, full, of } = screenOf(s);
  const slim = (one) => one && JSON.stringify(one).length > 150000 ? { ...one, image: undefined } : one;
  const more = { n: s.at + 1, of };
  if (s.phase === "ask") return { view: { t: "ask", q: slim(q), ...more }, round: roundOf(s, s.at), ...(s.seconds ? { seconds: s.seconds } : {}) };
  if (s.phase === "result") return { view: { t: "result", q: slim(q), full: slim(full), key: roundOf(s, s.at), ...more }, round: null };
  return { view: s.phase === "end" ? { t: "end", top: s.names ? s.live?.top ?? [] : [], keys: usable(s).map((_, n) => roundOf(s, n)) } : { t: "lobby" }, round: null };
}

export default function Livequiz() {
  const tool = useTool(def);
  const { state: s, act, w, lang, watching } = tool;
  const live = useLive(tool, { screen: forStudents(s) });
  const [editing, setEditing] = useState(false);
  const canEdit = !watching && (s.phase === "lobby" || s.phase === "end");
  const list = usable(s);
  const { of, q, full } = s.shown ?? screenOf(s);

  // The host counts; every other screen is told.
  const now = list[s.at];
  const values = live.answers.filter((one) => one.round === roundOf(s, s.at)).map((one) => one.value);
  const table = live.host && s.on ? tableOf(list, list.map((_, n) => roundOf(s, n)), live.people, live.answers, lang) : null;
  const summary = table && live.people.length ? JSON.stringify({ got: values.length, tally: now ? tallyOf(now, values, lang) : null, table, top: table.slice(0, 5).map(({ name, points }) => ({ name, points })) }) : null;
  useEffect(() => { if (summary) act("live", JSON.parse(summary)); }, [summary, act]);
  // Time is up: the teacher's device shows the answer.
  useEffect(() => {
    if (watching || s.phase !== "ask" || !s.ends) return undefined;
    const timer = setTimeout(() => act("reveal"), Math.max(0, s.ends - serverNow()) + 700);
    return () => clearTimeout(timer);
  }, [watching, s.phase, s.ends, act]);

  const hand = s.hand[s.at] ?? [];
  const tally = s.live?.tally ?? [];
  const rows = full && (counted(full)
    ? optionsOf(full, w("yes"), w("no")).map((text, n) => ({ label: full.type === "truefalse" ? text : `${letter(n)}) ${text}`, n: (tally[n] ?? 0) + (hand[n] ?? 0), good: isRight(full, n) }))
    : ["right", "partly", "wrong"].map((id, n) => ({ label: w(id), n: tally[n] ?? 0, good: n === 0 })));
  const csv = () => download(fileName(s.title, "csv"), csvOf([[w("student"), w("points"), ...list.map((one) => one.text)], ...(s.live?.table ?? []).map((row) => [row.name, row.points, ...row.shares.map((share) => share ?? "")])]), "text/csv;charset=utf-8");
  return (
    <Stage tool={forStage(tool)} title={s.title} controls={false} keep={s.phase === "lobby"}
      extra={!watching && s.live?.table?.length > 0 && <button type="button" className="chip" onClick={csv}><PiFileCsvBold aria-hidden="true" />{w("csv")}</button>}
      aside={!watching && (
        <>
          <LivePanel tool={tool} live={live} only={def.controls(s, w).filter(Boolean).map((item) => item.id).filter((id) => s.phase === "lobby" || !["seconds", "names"].includes(id))} />
          {s.phase === "ask" && now && counted(now) && !s.live?.got && (
            <div className="kit-controls" role="group" aria-label={w("noDevices")}>
              <p className="tool-hint">{w("noDevicesHint")}</p>
              {optionsOf(now, w("yes"), w("no")).map((text, n) => <Step key={n} label={now.type === "truefalse" ? text : letter(n)} value={hand[n] ?? 0} max={99} onChange={(to) => act("hand", { n, to })} />)}
            </div>
          )}
          {canEdit && (
            <>
              <TextField label={w("title")} value={s.title} max={120} onChange={(value) => act("title", value)} />
              <div className="kit-controls">
                <button type="button" className="chip" aria-expanded={editing} onClick={() => setEditing(!editing)}><PiListChecksBold aria-hidden="true" />{editing ? w("editShut") : `${w("editOpen")} (${s.questions.length})`}</button>
                <TakeQuestions types={TYPES} lang={lang} onPick={(more, instead) => act("questions", [...(instead ? [] : s.questions), ...more])} />
              </div>
            </>
          )}
        </>
      )}>
      {s.title && <h2 className="kit-big">{s.title}</h2>}
      <JoinCard s={s} w={w} watching={tool.watching} small={s.phase !== "lobby" || editing} />
      {canEdit && editing && <div className="su-form lv-editor" data-noprint=""><QuestionsEditor questions={s.questions} types={TYPES} lang={lang} onChange={(next) => act("questions", next)} /></div>}
      {s.phase === "lobby" && <p className="kit-note">{of ? w("lobby", { n: of }) : w("noQuestions")}</p>}
      {q && (
        <>
          <div className="lv-top"><span>{w("question", { n: s.at + 1, of })}</span>{s.on && <b role="status">{w("answered", { n: s.live?.got ?? 0 })}</b>}</div>
          {s.phase === "ask" && s.ends && <Clock clock={{ ends: s.ends, left: null }} total={s.seconds} />}
          <Ask q={q} value={null} onChange={() => {}} disabled />
        </>
      )}
      {full && <>{rows && <Bars rows={rows} />}<p className="kit-good">{w("answer")}: {answerText(full, w("yes"), w("no"))}</p>{full.note && <p className="kit-note">{full.note}</p>}</>}
      {s.phase === "end" && (
        <>
          <p className="kit-note">{w("done")}</p>
          {s.names && s.live?.top?.length > 0 && <ol className="lv-board" aria-label={w("board")}>{s.live.top.map((row, n) => <li key={row.name}><b>{n + 1}</b><span>{row.name}</span>{row.points}</li>)}</ol>}
        </>
      )}
    </Stage>
  );
}
