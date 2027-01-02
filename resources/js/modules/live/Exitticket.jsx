/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from "react";
import { PiFileCsvBold } from "react-icons/pi";
import { download, fileName } from "../kit/output";
import { Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { Ask, QuestionsEditor } from "../studio/QuestionViews";
import { asked, blankQuestion, cleanQuestion, cleanQuestions, letter, problemOf } from "../studio/questions";
import useLive, { cleanLive, liveControls, liveQuiet, liveReduce, liveStart } from "./core";
import { MOODS, moodWords } from "./moods";
import { Bars, csvOf, forStage, JoinCard, LivePanel } from "./parts";
import { counted, isRight, optionsOf, tallyOf } from "./results";
import { liveWords } from "./words";
import { pick } from "../../words";

const words = {
  ...liveWords, ...moodWords,
  title: ["Başlık", "Title"], exampleTitle: ["Çıkış Kartı", "Exit Ticket"], mood: ["Anlama Düzeyi Sor", "Ask How Well They Understood"], showResults: ["Sonuçları Yansıt", "Show Results To Class"], came: ["{n} kart geldi", "{n} tickets in"],
  understanding: ["Anlama Düzeyi", "Understanding"], answers: ["Cevaplar", "Answers"], student: ["Öğrenci", "Student"], nameless: ["İsimsiz", "No Name"], yes: ["Doğru", "True"], no: ["Yanlış", "False"],
  right: ["Doğru", "Right"], partly: ["Kısmen", "Partly"], wrong: ["Yanlış", "Wrong"], given: ["Yazılan", "Written"], few: ["En çok 3 kısa soru sorulabilir.", "Up to 3 short questions can be asked."], clear: ["Kartları Sil", "Clear Tickets"], clearAsk: ["Gelen kartlar silinsin mi?", "Delete the tickets that came in?"],
  hint: ["Öğrenciler kısa soruları kendi cihazında cevaplar; cevapları yalnızca siz görürsünüz.", "Students answer a few short questions on their own device; only you see the answers."],
};
const TYPES = ["open", "short", "choice", "truefalse", "number"];
const usable = (s) => s.questions.filter((q) => !problemOf(q));

export const def = {
  id: "exitticket",
  words,
  secret: true,
  quiet: [...liveQuiet, "results"],
  initial(lang) {
    const ask = (type, more) => cleanQuestion({ ...blankQuestion(type), ...more });
    return {
      ...liveStart, locked: false, title: pick(words.exampleTitle, lang), mood: true, anonymous: true, results: false,
      questions: [ask("open", { text: pick(["Bugün öğrendiğiniz en önemli şey nedir?", "What is the most important thing you learned today?"], lang) }), ask("open", { text: pick(["Aklınıza takılan bir şey var mı?", "What are you still wondering about?"], lang) })],
    };
  },
  check: (s) => ({ ...cleanLive(s), locked: s.locked === true, title: String(s.title ?? "").slice(0, 120), mood: s.mood !== false, anonymous: s.anonymous !== false, results: s.results === true, questions: cleanQuestions(s.questions, 3).filter((q) => TYPES.includes(q.type)) }),
  // The class sees the questions; how they were answered only when the teacher shows it, and what
  // was written never.
  view: (s) => ({ ...s, questions: s.results ? s.questions : s.questions.map((q) => cleanQuestion({ ...q, ...(q.type === "truefalse" ? { answer: true } : q.type === "choice" ? { answer: 0 } : {}), note: "", sample: "" })).filter(Boolean), live: s.live && { ...s.live, sheets: undefined, tallies: s.results ? s.live.tallies : undefined, moods: s.results ? s.live.moods : undefined } }),
  reduce(s, action, value) {
    const live = liveReduce(s, action, value);
    if (live) return action === "start" && live !== s ? { ...live, results: false } : live;
    switch (action) {
      case "title": return { ...s, title: String(value).slice(0, 120) };
      // The questions the students have in front of them stay as they are.
      case "questions": return s.on ? s : { ...s, questions: cleanQuestions(value, 3) };
      case "mood": return s.on ? s : { ...s, mood: value === true };
      case "anonymous": return s.on ? s : { ...s, anonymous: value === true };
      case "results": return { ...s, results: value === true };
      case "clear": return s.on ? s : { ...s, live: null, results: false };
      default: return s;
    }
  },
  controls: (s, w) => [
    ...liveControls(s, w),
    !s.on && { id: "mood", type: "toggle", label: w("mood"), value: s.mood },
    !s.on && { id: "anonymous", type: "toggle", label: w("anonymous"), value: s.anonymous },
    Boolean(s.live?.n) && { id: "results", type: "toggle", label: w("showResults"), value: s.results },
    !s.on && Boolean(s.live) && { id: "clear", type: "button", label: w("clear"), confirm: w("clearAsk") },
  ],
};

export default function Exitticket() {
  const tool = useTool(def);
  const { state: s, act, w, lang, watching } = tool;
  const [mixed] = useState(() => new Map());
  const list = usable(s);
  const plain = (q) => {
    if (!mixed.has(q)) mixed.set(q, asked(q));
    return mixed.get(q);
  };
  const live = useLive(tool, { settings: { anonymous: s.anonymous }, screen: { view: { t: "ticket", title: s.title, mood: s.mood, anonymous: s.anonymous, questions: list.map(plain).map((q) => (JSON.stringify(q).length > 60000 ? { ...q, image: undefined } : q)) }, round: "ticket" } });
  const names = new Map(live.people.map((one) => [one.id, one.name]));
  const sheets = live.host && s.on ? live.answers.map((one) => ({ name: one.person ? names.get(one.person) ?? "" : "", mood: [0, 1, 2].includes(one.value?.mood) ? one.value.mood : null, answers: list.map((_, n) => one.value?.answers?.[n] ?? null) })) : null;
  const summary = sheets?.length ? JSON.stringify({
    n: sheets.length, sheets, moods: [0, 1, 2].map((n) => sheets.filter((one) => one.mood === n).length),
    tallies: list.map((q, n) => tallyOf(q, sheets.map((one) => one.answers[n]).filter((one) => one !== null && one !== ""), lang)),
  }) : null;
  useEffect(() => { if (summary) act("live", JSON.parse(summary)); }, [summary, act]);

  const text = (q, value) => (value === null || value === undefined ? "" : q.type === "choice" ? `${letter(value)}) ${q.options[value] ?? ""}` : q.type === "truefalse" ? w(value ? "yes" : "no") : String(value));
  const csv = () => download(fileName(s.title, "csv"), csvOf([[w("student"), ...(s.mood ? [w("understanding")] : []), ...list.map((q) => q.text)],
    ...s.live.sheets.map((one) => [one.name || w("nameless"), ...(s.mood ? [one.mood === null ? "" : w(MOODS[one.mood].id)] : []), ...list.map((q, n) => text(q, one.answers[n]))])]), "text/csv;charset=utf-8");
  const results = (
    <>
      {s.mood && s.live?.moods && <><h3 className="lv-sub">{w("understanding")}</h3><Bars rows={MOODS.map(({ id, color }, n) => ({ label: w(id), n: s.live.moods[n], color }))} /></>}
      {s.live?.tallies && list.map((q, n) => q.type !== "open" && (
        <div key={q.id}><h3 className="lv-sub">{q.text}</h3>
          <Bars rows={counted(q) ? optionsOf(q, w("yes"), w("no")).map((label, at) => ({ label, n: s.live.tallies[n]?.[at] ?? 0, good: isRight(q, at) })) : ["right", "partly", "wrong"].map((id, at) => ({ label: w(id), n: s.live.tallies[n]?.[at] ?? 0, good: at === 0 }))} />
        </div>
      ))}
    </>
  );
  return (
    <Stage tool={forStage(tool)} title={s.title} controls={false} keep={!s.on}
      extra={!watching && s.live?.sheets?.length > 0 && <button type="button" className="chip" onClick={csv}><PiFileCsvBold aria-hidden="true" />{w("csv")}</button>}
      aside={!watching && (
        <>
          <LivePanel tool={tool} live={live} only={["start", "stop", "lock", "mood", "anonymous", "results", "clear"]} />
          {!s.on && <><TextField label={w("title")} value={s.title} max={120} onChange={(value) => act("title", value)} /><p className="tool-hint">{w("few")}</p><QuestionsEditor questions={s.questions} types={TYPES} max={3} lang={lang} onChange={(next) => act("questions", next)} /></>}
          {s.live?.sheets?.length > 0 && (
            <div className="lv-scroll">
              {!s.results && results}
              {list.map((q, n) => ["open", "short", "number"].includes(q.type) && (
                <div key={q.id}><h3 className="lv-sub">{q.text}</h3><ul className="lv-items">{s.live.sheets.map((one, at) => text(q, one.answers[n]) && <li key={at} className="lv-item"><span>{text(q, one.answers[n])}</span>{one.name && <small>{one.name}</small>}</li>)}</ul></div>
              ))}
            </div>
          )}
        </>
      )}>
      {s.title && <h2 className="kit-big">{s.title}</h2>}
      <JoinCard s={s} w={w} watching={tool.watching} small={Boolean(s.live?.n)} />
      {(s.on || s.live?.n > 0) && <p className="kit-note" role="status"><b>{w("came", { n: s.live?.n ?? 0 })}</b></p>}
      {s.results ? results : !s.on && <>{s.questions.map((q) => <div key={q.id} className="kit-card"><Ask q={plain(q)} value={null} onChange={() => {}} disabled /></div>)}<p className="kit-note">{w("hint")}</p></>}
    </Stage>
  );
}
