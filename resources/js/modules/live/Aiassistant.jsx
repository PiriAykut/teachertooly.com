/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { PiBooksBold, PiCopyBold, PiSparkleBold, PiWarningBold } from "react-icons/pi";
import "./live.css";
import { api, useAccount } from "../../account";
import { Choice, Controls, Paper, Stage, Step, TextField, Toggle } from "../kit/ui";
import useTool from "../kit/useTool";
import { keepInBank } from "../studio/bank";
import { PrintQuestion, QuestionsEditor } from "../studio/QuestionViews";
import { cleanQuestions, problemOf, typeWords } from "../studio/questions";
import { wrongSums } from "./results";
import { pick } from "../../words";

const words = {
  consent: ["Onay", "Consent"], accept: ["Okudum, Kabul Ediyorum", "I Have Read This And Agree"], state: ["Durum", "State"], onBoard: ["Uzun metin; tahtada düzenleyin", "A long text; edit it on the board"],
  task: ["Ne Hazırlansın", "What To Make"], questions: ["Sorular", "Questions"], reading: ["Okuma Metni", "Reading Text"], simplify: ["Metni Sadeleştir", "Simplify Text"], summary: ["Özet", "Summary"], translate: ["Çeviri", "Translation"], activity: ["Sınıf Etkinliği", "Class Activity"], plan: ["Ders Planı", "Lesson Plan"], concepts: ["Kavram Listesi", "Concept List"],
  topic: ["Konu Ya Da Kazanım", "Topic Or Objective"], source: ["Kaynak Metin", "Source Text"], level: ["Sınıf Düzeyi", "Grade Level"], levelHint: ["Örneğin: 5. Sınıf", "For example: Grade 5"], language: ["Dil", "Language"], count: ["Soru Sayısı", "Number Of Questions"], types: ["Soru Türleri", "Question Types"], difficulty: ["Zorluk", "Difficulty"],
  easy: ["Kolay", "Easy"], medium: ["Orta", "Medium"], hard: ["Zor", "Hard"], words: ["Kelime Sayısı", "Number Of Words"], minutes: ["Süre (Dakika)", "Minutes"],
  agree: ["Yazdıklarımın taslak hazırlanması için dış bir yapay zekâ servisine (Anthropic Claude) gönderileceğini biliyorum; içinde öğrenci adı ya da kişisel bilgi yok.", "I know that what I write is sent to an outside AI service (Anthropic Claude) to make the draft, and it holds no student names or personal information."],
  make: ["Taslak Hazırla", "Make Draft"], making: ["Taslak hazırlanıyor, bir dakika sürebilir…", "Making the draft; this can take a minute…"], left: ["Bugün kalan: {n}", "Left today: {n}"], draft: ["Yapay Zekâ Taslağı", "AI Draft"],
  check: ["Yapay zekâ yanılabilir. Sınıfta kullanmadan önce bilgileri ve cevapları kontrol edip düzeltin.", "AI can be wrong. Check and correct the facts and answers before using this in class."], sums: ["Bu işlemler yanlış görünüyor: {list}", "These sums look wrong: {list}"], title: ["Başlık", "Title"], text: ["Metin", "Text"], copy: ["Metni Kopyala", "Copy Text"], copied: ["Kopyalandı.", "Copied."],
  bank: ["Soru Bankasına Ekle", "Add To Question Bank"], banked: ["{n} soru bankaya eklendi. Sınav Stüdyosu ve oyunlardan kullanabilirsiniz.", "{n} questions added to the bank. Use them in Quiz Studio and the games."], clear: ["Taslağı Sil", "Delete Draft"], clearAsk: ["Taslak silinsin mi?", "Delete the draft?"],
  sign: ["Yapay zekâ asistanı için giriş yapın.", "Sign in to use the AI assistant."], signIn: ["Giriş Yap", "Sign In"], tool_off: ["Yapay zekâ asistanı şu anda kapalı.", "The AI assistant is switched off at the moment."], limit: ["Bugünkü kullanım hakkınız doldu. Yarın yeniden deneyin.", "You have reached today's limit. Try again tomorrow."], busy: ["Yapay zekâ servisi şu anda cevap vermiyor. Biraz sonra yeniden deneyin.", "The AI service is not answering right now. Try again shortly."],
  no_draft: ["Bu istek için taslak hazırlanamadı. İsteği değiştirip yeniden deneyin.", "No draft could be made for this. Change the request and try again."], offline: ["Yapay zekâ internet ister. Bağlantınızı kontrol edin.", "The assistant needs the internet. Check your connection."], too_many: ["Çok sık denendi. Biraz bekleyin.", "Too many tries. Wait a little."], bad_request: ["Eksik ya da uygunsuz bir alan var.", "Something is missing or not allowed."], login_required: ["Yeniden giriş yapın.", "Please sign in again."], failed: ["Bir sorun oldu. Yeniden deneyin.", "Something went wrong. Try again."],
  exampleTopic: ["Suyun hâl değişimi", "Changes of state of water"], exampleLevel: ["5. Sınıf", "Grade 5"], hint: ["Konuyu yazın, taslağı düzenleyin, sonra saklayın ya da yazdırın.", "Write a topic, edit the draft, then keep or print it."], print: ["Sayfa Görünümü", "Page View"],
};
const TASKS = ["questions", "reading", "simplify", "summary", "translate", "activity", "plan", "concepts"];
const FROM = ["simplify", "summary", "translate"];
const TYPES = ["choice", "multi", "truefalse", "short", "number", "blank", "open"];
const LANGUAGES = [["tr", "Türkçe"], ["en", "English"], ["de", "Deutsch"], ["fr", "Français"], ["es", "Español"], ["ar", "العربية"], ["ru", "Русский"]];
const SHORT = 400; // the longest text a phone's field takes
const ready = (s) => Boolean((FROM.includes(s.task) ? s.source : s.topic || s.source).trim());
const within = (n, min, max, or) => (Number.isInteger(n) && n >= min && n <= max ? n : or);

// A list of ideas, each under its parent, as indented lines.
export function ideaText(ideas) {
  const lines = [];
  const seen = new Set();
  const write = (parent, depth) => ideas.forEach((one, n) => {
    if (seen.has(n) || (parent === -1 ? ideas[one.parent] && one.parent !== n : one.parent !== parent || one.parent === n)) return;
    seen.add(n);
    lines.push(`${"  ".repeat(depth)}- ${one.text}`);
    write(n, depth + 1);
  });
  write(-1, 0);
  // A circle of parents has no beginning: those come last.
  ideas.forEach((one, n) => { if (!seen.has(n)) lines.push(`- ${one.text}`); });
  return lines.join("\n");
}
function cleanDraft(raw) {
  if (!raw || typeof raw !== "object") return null;
  const title = String(raw.title ?? "").slice(0, 200);
  if (Array.isArray(raw.questions)) return { title, questions: cleanQuestions(raw.questions, 40) };
  return { title, text: String(raw.text ?? "").slice(0, 30000) };
}

export const def = {
  id: "aiassistant",
  words,
  secret: true,
  initial(lang) {
    return { task: "questions", topic: pick(words.exampleTopic, lang), source: "", level: pick(words.exampleLevel, lang), language: LANGUAGES.some(([id]) => id === lang) ? lang : "en", count: 5, types: ["choice", "truefalse"], difficulty: "medium", words: 200, minutes: 40, draft: null, print: false };
  },
  check: (s) => ({
    task: TASKS.includes(s.task) ? s.task : "questions", topic: String(s.topic ?? "").slice(0, 500), source: String(s.source ?? "").slice(0, 12000), level: String(s.level ?? "").slice(0, 40), language: LANGUAGES.some(([id]) => id === s.language) ? s.language : "en",
    count: within(s.count, 1, 20, 5), types: Array.isArray(s.types) && s.types.some((one) => TYPES.includes(one)) ? TYPES.filter((one) => s.types.includes(one)) : ["choice"], difficulty: ["easy", "medium", "hard"].includes(s.difficulty) ? s.difficulty : "medium",
    words: within(s.words, 50, 800, 200), minutes: within(s.minutes, 10, 180, 40), draft: cleanDraft(s.draft), print: s.print === true,
  }),
  // An unchecked draft, with its answers, is not for the class.
  view: (s) => ({ ...s, topic: "", source: "", draft: null }),
  reduce(s, action, value) {
    if (action === "type") return s.types.includes(value) ? (s.types.length > 1 ? { ...s, types: s.types.filter((one) => one !== value) } : s) : TYPES.includes(value) ? { ...s, types: [...s.types, value] } : s;
    // From the phone each type is a switch of its own.
    if (action.startsWith("type:")) return TYPES.includes(action.slice(5)) && s.types.includes(action.slice(5)) !== value ? def.reduce(s, "type", action.slice(5)) : s;
    if (action === "draft") return { ...s, draft: cleanDraft(value), print: false };
    if (action === "clear") return s.draft ? { ...s, draft: null, print: false } : s;
    if (["task", "topic", "source", "level", "language", "count", "difficulty", "words", "minutes", "print"].includes(action)) return def.check({ ...s, [action]: value });
    return s;
  },
  // The board draws its own form; all of this is for the phone. `session`: see the component.
  controls: (s, w, { agreed = false, busy = false, error = null, left = null, signed = true } = {}) => [
    error && { id: "error", type: "info", label: w("state"), value: w(error) },
    busy && { id: "busy", type: "info", label: w("state"), value: w("making") },
    s.draft && { id: "title", type: "info", label: w("draft"), value: s.draft.title || "–" },
    s.draft && { id: "check", type: "info", label: w("state"), value: w("check") },
    s.draft?.questions && { id: "bank", type: "button", label: w("bank"), disabled: !s.draft.questions.some((q) => !problemOf(q)) },
    s.draft && { id: "print", type: "toggle", label: w("print"), value: s.print },
    s.draft && { id: "clear", type: "button", label: w("clear"), confirm: w("clearAsk") },
    { id: "task", type: "choice", label: w("task"), value: s.task, options: TASKS.map((id) => ({ id, label: w(id) })) },
    !FROM.includes(s.task) && (s.topic.length > SHORT ? { id: "topicLong", type: "info", label: w("topic"), value: w("onBoard") } : { id: "topic", type: "text", label: w("topic"), value: s.topic, max: SHORT }),
    (FROM.includes(s.task) || s.task === "questions") && (s.source.length > SHORT ? { id: "sourceLong", type: "info", label: w("source"), value: w("onBoard") } : { id: "source", type: "text", label: w("source"), value: s.source, max: SHORT }),
    { id: "level", type: "text", label: w("level"), value: s.level, max: 40 },
    { id: "language", type: "choice", label: w("language"), value: s.language, options: LANGUAGES.map(([id, label]) => ({ id, label })) },
    ...(s.task === "questions" ? [
      { id: "count", type: "step", label: w("count"), value: s.count, min: 1, max: 20 },
      { id: "difficulty", type: "choice", label: w("difficulty"), value: s.difficulty, options: ["easy", "medium", "hard"].map((id) => ({ id, label: w(id) })) },
      ...TYPES.map((id) => ({ id: `type:${id}`, type: "toggle", label: pick(typeWords[id], w.site ?? w.lang), value: s.types.includes(id) })),
    ] : []),
    ["reading", "summary"].includes(s.task) && { id: "words", type: "step", label: w("words"), value: s.words, min: 50, max: 800, step: 50 },
    ["activity", "plan"].includes(s.task) && { id: "minutes", type: "step", label: w("minutes"), value: s.minutes, min: 10, max: 180, step: 5 },
    !signed && { id: "sign", type: "info", label: w("state"), value: w("sign") },
    ...(signed ? [
      { id: "consent", type: "info", label: w("consent"), value: w("agree") },
      { id: "agree", type: "toggle", label: w("accept"), value: agreed },
      { id: "make", type: "button", main: true, label: w("make"), disabled: busy || !agreed || !ready(s) },
      left !== null && { id: "left", type: "info", label: w("make"), value: w("left", { n: left }) },
    ] : []),
  ],
};

export default function Aiassistant() {
  const { user } = useAccount();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [left, setLeft] = useState(null);
  const here = useRef(true);
  const signed = Boolean(user);
  const session = useMemo(() => ({ agreed, busy, error, left, signed }), [agreed, busy, error, left, signed]);
  // The phone asks, the board sends: with the consent given there or here, and only as signed in here.
  const jobs = useRef({});
  const tool = useTool(def, { session, run: (action, value) => { const job = jobs.current[action]; job?.(value); return Boolean(job); } });
  const { state: s, act, w, lang, watching } = tool;
  useEffect(() => {
    here.current = true;
    if (user) api("/assistant/info").then((found) => { if (here.current) setLeft(found.left); }, () => {});
    return () => { here.current = false; };
  }, [user]);
  const fromText = FROM.includes(s.task);
  const make = async () => {
    setBusy(true);
    setError(null);
    try {
      const { left: now, ...found } = await api("/assistant/draft", {
        task: s.task, topic: s.topic.trim() || null, source: s.source.trim() || null, level: s.level.trim() || null, language: LANGUAGES.find(([id]) => id === s.language)[1], agreed,
        ...(s.task === "questions" ? { count: s.count, types: s.types, difficulty: s.difficulty } : {}), ...(["reading", "summary"].includes(s.task) ? { words: s.words } : {}), ...(["activity", "plan"].includes(s.task) ? { minutes: s.minutes } : {}),
      });
      setLeft(now);
      act("draft", found.ideas ? { title: found.title, text: ideaText(found.ideas) } : found);
    } catch ({ error: why }) {
      setError(words[why] ? why : "failed");
    } finally {
      setBusy(false);
    }
  };
  const { draft } = s;
  const bank = async () => toast.success(w("banked", { n: await keepInBank(draft.questions.filter((q) => !problemOf(q)), s.topic) }));
  jobs.current = { agree: setAgreed, make, bank };
  const put = (change) => act("draft", { ...draft, ...change });
  const wrong = draft ? wrongSums(draft.text ?? draft.questions.map((q) => `${q.text}\n${q.note ?? ""}`).join("\n")) : [];
  if (watching) return <div className="tool-stack kit"><p className="kit-empty">{w("hint")}</p></div>;
  const form = (
    <div className="lv-form">
      <Choice label={w("task")} value={s.task} options={TASKS.map((id) => ({ id, label: w(id) }))} onChange={(id) => act("task", id)} />
      {!fromText && <TextField label={w("topic")} value={s.topic} max={500} onChange={(value) => act("topic", value)} />}
      {(fromText || s.task === "questions") && <TextField label={w("source")} value={s.source} max={12000} area rows={fromText ? 6 : 2} onChange={(value) => act("source", value)} />}
      <div className="kit-controls">
        <TextField label={w("level")} value={s.level} max={40} placeholder={w("levelHint")} onChange={(value) => act("level", value)} />
        <Choice label={w("language")} value={s.language} options={LANGUAGES.map(([id, label]) => ({ id, label }))} onChange={(id) => act("language", id)} />
      </div>
      <div className="kit-controls">
        {s.task === "questions" && <><Step label={w("count")} value={s.count} min={1} max={20} onChange={(value) => act("count", value)} /><Choice label={w("difficulty")} value={s.difficulty} options={["easy", "medium", "hard"].map((id) => ({ id, label: w(id) }))} onChange={(id) => act("difficulty", id)} /></>}
        {["reading", "summary"].includes(s.task) && <Step label={w("words")} value={s.words} min={50} max={800} step={50} onChange={(value) => act("words", value)} />}
        {["activity", "plan"].includes(s.task) && <Step label={w("minutes")} value={s.minutes} min={10} max={180} step={5} onChange={(value) => act("minutes", value)} />}
      </div>
      {s.task === "questions" && <div className="kit-field" role="group" aria-label={w("types")}><span className="kit-label">{w("types")}</span><span className="kit-chips">{TYPES.map((id) => <Toggle key={id} label={pick(typeWords[id], lang)} value={s.types.includes(id)} onChange={() => act("type", id)} />)}</span></div>}
      <label className="lv-check"><input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />{w("agree")}</label>
      {!user ? <p className="kit-note">{w("sign")} <Link to="/login" className="font-semibold underline">{w("signIn")}</Link></p> : (
        <div className="kit-controls"><button type="button" className="primary-button" disabled={busy || !agreed || !ready(s)} onClick={make}><PiSparkleBold aria-hidden="true" />{w("make")}</button>{left !== null && <span className="tool-hint">{w("left", { n: left })}</span>}</div>
      )}
      {busy && <p className="tool-hint" role="status">{w("making")}</p>}
      {error && <p className="tool-error" role="alert">{w(error)}</p>}
    </div>
  );
  return (
    <Stage tool={tool} title={draft?.title} keep controls={false} sheets={Boolean(draft && s.print)} picture={Boolean(draft && s.print)} aside={draft && (
      <>
        <div className="kit-controls">
          <Controls tool={tool} only={["print", "clear"]} />
          {draft.questions ? <button type="button" className="chip" disabled={!draft.questions.some((q) => !problemOf(q))} onClick={bank}><PiBooksBold aria-hidden="true" />{w("bank")}</button>
            : <button type="button" className="chip" onClick={() => navigator.clipboard.writeText(`${draft.title}\n\n${draft.text}`).then(() => toast.success(w("copied")), () => toast.error(w("failed")))}><PiCopyBold aria-hidden="true" />{w("copy")}</button>}
        </div>
        {!s.print && form}
      </>
    )}>
      {!draft && <><p className="kit-note">{w("hint")}</p>{form}</>}
      {draft && !s.print && (
        <div className="lv-form">
          <span className="lv-draft"><PiSparkleBold aria-hidden="true" />{w("draft")}</span>
          <p className="tool-hint">{w("check")}</p>
          {wrong.length > 0 && <p className="tool-error" role="alert"><PiWarningBold className="lv-inline" aria-hidden="true" /> {w("sums", { list: wrong.join("; ") })}</p>}
          <TextField label={w("title")} value={draft.title} max={200} onChange={(title) => put({ title })} />
          {draft.questions ? <QuestionsEditor questions={draft.questions} types={TYPES} lang={lang} max={40} subject={s.topic} onChange={(questions) => put({ questions })} /> : <TextField label={w("text")} value={draft.text} max={30000} area rows={14} onChange={(text) => put({ text })} />}
        </div>
      )}
      {draft && s.print && <Paper head={<h1>{draft.title}</h1>} blocks={draft.questions ? draft.questions.filter((q) => !problemOf(q)).map((q, n) => ({ key: q.id, node: <PrintQuestion q={q} n={n + 1} /> })) : draft.text.split("\n").filter((line) => line.trim()).map((line, n) => ({ key: `${n}-${line.length}`, node: <p style={{ whiteSpace: "pre-wrap" }}>{line}</p> }))} />}
    </Stage>
  );
}
