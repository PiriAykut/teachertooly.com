/* eslint-disable react-refresh/only-export-components */
import { PiArrowLeftBold, PiArrowRightBold, PiCalendarCheckBold, PiCheckCircleDuotone, PiEyeBold, PiEyeSlashBold, PiLightbulbDuotone, PiPencilSimpleBold } from "react-icons/pi";
import { Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { answerText, asked, cleanQuestion, cleanQuestions, mark, problemOf } from "../studio/questions";
import { Ask, QuestionsEditor, useQuestionWords } from "../studio/QuestionViews";
import { dailyQuestions, dayNumber, kindsOfDay, wrap } from "./dailyquestion.data";
import { isWhole } from "./logic";
import { useFolds } from "./parts";

const words = {
  title: ["Günün Sorusu", "Question Of The Day"], show: ["Cevabı Göster", "Show Answer"], hide: ["Cevabı Gizle", "Hide Answer"], next: ["Sonraki Soru", "Next Question"], prev: ["Önceki Soru", "Previous Question"], today: ["Bugünün Sorusu", "Today's Question"],
  source: ["Sorular", "Questions"], built: ["Hazır Sorular", "Ready Questions"], own: ["Benim Sorularım", "My Questions"], kind: ["Konu", "Topic"], all: ["Hepsi", "All"], think: ["Düşünce", "Thinking"], logic: ["Bilmece Ve Mantık", "Riddles And Logic"], science: ["Bilim", "Science"], math: ["Matematik", "Maths"],
  edit: ["Sorularımı Düzenle", "Edit My Questions"], none: ["Henüz kendi sorunuz yok. “Sorularımı Düzenle” ile yazın ya da soru bankasından alın.", "You have no questions of your own yet. Write some with “Edit My Questions”, or take them from the question bank."],
  talk: ["Birlikte Konuşalım", "Let's Talk About It"], answer: ["Cevap", "Answer"], right: ["Doğru!", "Right!"], close: ["Birlikte bakalım.", "Let's look at it together."],
};
// The same mixed order on every drawing of the same question.
const seeded = (id) => {
  let seed = [...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 4294967296, 7);
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
};
const mine = (s) => s.own.filter((q) => !problemOf(q));
// Today's question when the teacher has not moved away from it.
const full = (s) => {
  const list = s.source === "own" ? mine(s) : dailyQuestions(s.lang, s.kind);
  return list.length ? list[wrap(dayNumber(new Date()) + s.shift, list.length)] : null;
};
const soundAnswer = (a) => a === null || ["string", "boolean"].includes(typeof a) ? typeof a !== "string" || a.length <= 2000 : Number.isFinite(a) || (Array.isArray(a) && a.length <= 40 && a.every((one) => one === null || (typeof one === "string" && one.length <= 300) || Number.isFinite(one)));

export const def = {
  id: "dailyquestion",
  words,
  initial: (lang) => ({ lang: lang === "tr" ? "tr" : "en", source: "built", kind: "all", shift: 0, open: false, answer: null, own: [] }),
  secret: true,
  view: (s) => {
    const q = full(s);
    return { ...s, own: [], q: q && asked(q, seeded(q.id)), right: q && s.open ? q : null };
  },
  check: (s) => {
    if (!(["tr", "en"].includes(s.lang) && ["built", "own"].includes(s.source) && ["all", ...kindsOfDay].includes(s.kind) && isWhole(s.shift, -9999, 9999) && typeof s.open === "boolean" && soundAnswer(s.answer) && Array.isArray(s.own))) return null;
    if (s.q !== undefined && !(s.q === null || (typeof s.q === "object" && typeof s.q.type === "string" && typeof s.q.text === "string"))) return null;
    if (s.right) return cleanQuestion(s.right) ? s : null;
    const own = cleanQuestions(s.own, 60);
    return own.length === s.own.length ? { ...s, own } : null;
  },
  quiet: ["answer"],
  reduce(s, action, value) {
    const fresh = { open: false, answer: null };
    switch (action) {
      case "open": return { ...s, open: Boolean(value) };
      case "next": return s.shift >= 9999 ? s : { ...s, ...fresh, shift: s.shift + 1 };
      case "prev": return s.shift <= -9999 ? s : { ...s, ...fresh, shift: s.shift - 1 };
      case "today": return s.shift ? { ...s, ...fresh, shift: 0 } : s;
      case "source": return ["built", "own"].includes(value) && value !== s.source ? { ...s, ...fresh, source: value, shift: 0 } : s;
      case "kind": return ["all", ...kindsOfDay].includes(value) && value !== s.kind ? { ...s, ...fresh, kind: value, shift: 0 } : s;
      case "answer": return !s.open && soundAnswer(value ?? null) ? { ...s, answer: value ?? null } : s;
      case "own": {
        const own = cleanQuestions(value, 60);
        // The first question of one's own is asked at once.
        return { ...s, own, answer: null, ...(mine({ own }).length && !mine(s).length ? { ...fresh, source: "own", shift: 0 } : {}) };
      }
      default: return s;
    }
  },
  controls: (s, w) => {
    const q = full(s);
    return [
      { id: "open", type: "toggle", label: w(s.open ? "hide" : "show"), value: s.open, disabled: !q },
      { id: "prev", type: "button", label: w("prev"), icon: PiArrowLeftBold, disabled: !q },
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, disabled: !q },
      { id: "today", type: "button", label: w("today"), icon: PiCalendarCheckBold, disabled: !s.shift },
      { id: "source", type: "choice", label: w("source"), value: s.source, options: ["built", "own"].map((id) => ({ id, label: w(id) })) },
      s.source === "built" && { id: "kind", type: "choice", label: w("kind"), value: s.kind, options: ["all", ...kindsOfDay].map((id) => ({ id, label: w(id) })) },
      // Only on the teacher's phone: the answer before the class sees it.
      q && { id: "key", type: "info", label: w("answer"), value: answerText(q, "✓", "✗").slice(0, 390) || "–" },
    ];
  },
};

export default function Dailyquestion() {
  const tool = useTool(def);
  const { state: s, act, w, lang, locale, watching } = tool;
  const words2 = useQuestionWords();
  const known = watching ? null : full(s);
  const q = watching ? s.q ?? null : known && asked(known, seeded(known.id));
  const right = watching ? s.right ?? null : s.open ? known : null;
  const talk = q?.type === "open";
  const got = right && !talk && s.answer !== null && s.answer !== "" ? mark(right, s.answer, lang) : null;
  const date = new Date();
  date.setDate(date.getDate() + s.shift);
  const folds = useFolds([{ id: "edit", label: w("edit"), Icon: PiPencilSimpleBold, body: () => <div className="kit-card"><QuestionsEditor questions={s.own} max={60} lang={lang} onChange={(own) => act("own", own)} /></div> }]);
  return (
    <Stage tool={tool} title={w("title")} controls={["open", "prev", "next", "key"]} extra={folds.buttons} aside={folds.body}>
      <section className="cb-day">
        <header>
          <PiLightbulbDuotone aria-hidden="true" />
          <div><h3>{w("title")}</h3><p>{new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(date)}{s.source === "built" && known && ` · ${w(known.kind)}`}</p></div>
        </header>
        {!q && <p className="kit-empty">{w("none")}</p>}
        {q && (talk ? <p className="ask-text">{q.text}</p>
          : <Ask key={q.id} q={q} value={s.answer} right={right && { ...right, note: undefined }} disabled={watching} onChange={(value) => act("answer", value)} />)}
        {talk && q.image && <p className="ask-picture"><img src={q.image} alt="" /></p>}
        {right && (
          <div className="cb-day-answer" role="status">
            <PiCheckCircleDuotone aria-hidden="true" />
            <div>
              <b>{talk ? w("talk") : got === 1 ? w("right") : got === null ? w("answer") : w("close")}</b>
              <p>{talk ? right.sample : right.note || answerText(right, words2("yes"), words2("no"))}</p>
            </div>
          </div>
        )}
      </section>
      {!watching && q && (
        <div className="kit-controls">
          <button type="button" className="primary-button" onClick={() => act("open", !s.open)}>{s.open ? <PiEyeSlashBold aria-hidden="true" /> : <PiEyeBold aria-hidden="true" />}{w(s.open ? "hide" : "show")}</button>
          <button type="button" className="chip" onClick={() => act("prev")}><PiArrowLeftBold aria-hidden="true" />{w("prev")}</button>
          <button type="button" className="chip" onClick={() => act("next")}><PiArrowRightBold aria-hidden="true" />{w("next")}</button>
        </div>
      )}
    </Stage>
  );
}
