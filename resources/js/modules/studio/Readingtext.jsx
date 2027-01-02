/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiEyeBold, PiRepeatBold, PiTextAaBold } from "react-icons/pi";
import { NameLines, newId, Paper, Rows, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { makeQuestion } from "./examples";
import { common, Pages, Sized, sized, Tabs, TakeQuestions, Verdict } from "./parts";
import { Ask, PrintQuestion, QuestionsEditor } from "./QuestionViews";
import { answerText, asked, cleanQuestions, mark, plain } from "./questions";
import { hash, rng } from "./seeded";
import { askable, cleanAnswer, cleanNow, given, nowOf, paragraphs } from "./session";

const words = {
  ...common,
  read: ["Oku", "Read"], ask: ["Sorular", "Questions"], author: ["Yazan", "Author"], text: ["Metin", "Text"], textHint: ["Paragrafları Enter ile ayırın.", "Press Enter between paragraphs."], vocabulary: ["Kelimeler", "Words"], word: ["Kelime", "Word"], meaning: ["Anlamı", "Meaning"], addWord: ["Kelime Ekle", "Add Word"],
  stats: ["{n} kelime · yaklaşık {m} dk", "{n} words · about {m} min"], numbers: ["Paragrafları Numarala", "Number Paragraphs"], tapWord: ["Anlamını görmek için renkli kelimelere dokunun.", "Tap a coloured word to see its meaning."], restart: ["Cevapları Temizle", "Clear Answers"], restartAsk: ["Verilen cevaplar silinsin mi?", "Clear the answers given?"],
  askHead: ["Metne göre cevaplayın.", "Answer from the text."], of: ["Soru {n} / {all}", "Question {n} of {all}"], waiting: ["Cevabı birlikte değerlendirin.", "Talk about the answer together."],
};
const MODES = ["read", "ask", "edit", "paper"];
const SIZES = ["small", "medium", "large"];
const samples = {
  tr: {
    title: "Küçük Tohum", text: "Rüzgârlı bir sonbahar günüydü. Yaşlı ıhlamur ağacının dalındaki küçük tohum, yere düşmekten korkuyordu. “Ya kaybolursam?” diye fısıldadı.\nAğaç usulca sallandı. “Ben de bir zamanlar senin gibiydim,” dedi. “Toprak seni saklar, yağmur sana su getirir. Sabredersen güneş de yolunu gösterir.”\nO gece fırtına çıktı. Tohum döne döne uçtu ve derenin kenarındaki yumuşak toprağa kondu. Üzeri önce yapraklarla, sonra karla örtüldü. Bütün kış uyudu.\nİlkbahar geldiğinde topraktan incecik, yeşil bir filiz çıktı. Karşı kıyıda ihtiyar ıhlamur dallarını salladı. Küçük filiz artık korkmuyordu; büyümenin biraz cesaret, biraz da sabır istediğini öğrenmişti.",
    words: [["usulca", "yavaşça, sessizce"], ["filiz", "tohumdan çıkan yeni, ince bitki"], ["ihtiyar", "yaşlı"], ["sabır", "acele etmeden bekleyebilme"]],
    questions: [["choice", { text: "Tohum neden korkuyordu?", options: ["Yağmurdan", "Yere düşüp kaybolmaktan", "Kuşlardan", "Güneşten"], answer: 1 }], ["truefalse", { text: "Tohum bütün kış toprağın altında uyudu.", answer: true }], ["order", { text: "Olayları oluş sırasına koyun.", items: ["Ağaç tohumla konuştu.", "Fırtına çıktı.", "Kar yağdı.", "Filiz topraktan çıktı."] }], ["open", { text: "Bu metnin ana fikri nedir? Kendi cümlelerinizle yazın.", sample: "Büyümek ve yeni şeylere başlamak cesaret ve sabır ister." }]],
  },
  en: {
    title: "The Little Seed", text: "It was a windy autumn day. On a branch of the old lime tree, a little seed was afraid to fall. “What if I get lost?” it whispered.\nThe tree swayed gently. “I was once just like you,” it said. “The soil will hide you and the rain will bring you water. If you are patient, the sun will show you the way.”\nThat night there was a storm. The seed flew round and round and landed on the soft earth beside the stream. First leaves covered it, and then snow. It slept all winter.\nWhen spring came, a thin green shoot pushed out of the ground. On the other bank the ancient lime tree waved its branches. The little shoot was not afraid any more: it had learned that growing takes some courage and some patience.",
    words: [["swayed", "moved slowly from side to side"], ["shoot", "a new young plant coming out of the ground"], ["ancient", "very old"], ["patience", "being able to wait calmly"]],
    questions: [["choice", { text: "Why was the seed afraid?", options: ["Because of the rain", "It might fall and get lost", "Because of the birds", "Because of the sun"], answer: 1 }], ["truefalse", { text: "The seed slept under the ground all winter.", answer: true }], ["order", { text: "Put the events in order.", items: ["The tree talked to the seed.", "There was a storm.", "Snow fell.", "The shoot came out of the ground."] }], ["open", { text: "What is the main idea of this text? Write it in your own words.", sample: "Growing and starting something new take courage and patience." }]],
  },
};
const cleanWord = (one) => ({ id: typeof one?.id === "string" ? one.id.slice(0, 40) : newId(), word: String(one?.word ?? "").slice(0, 80), meaning: String(one?.meaning ?? "").slice(0, 300) });
const SEED = 11;
const screenOf = (s) => {
  const list = askable(s.questions);
  const at = Math.min(s.at, Math.max(0, list.length - 1));
  const q = list[at] ?? null;
  const open = Boolean(q && s.open[q.id]);
  const now = nowOf(q, SEED, open);
  return { now, at, size: list.length, share: open ? mark(q, given(now, s.answers[q.id] ?? null), s.lang) : null };
};

export const def = {
  id: "readingtext",
  words,
  initial(lang) {
    const own = lang === "tr" ? "tr" : "en";
    const t = samples[own];
    return { lang: own, mode: "read", title: t.title, author: "", text: t.text, words: t.words.map(([word, meaning]) => ({ id: newId(), word, meaning })), questions: t.questions.map(([type, rest]) => makeQuestion(type, rest)), size: "medium", numbers: false, key: true, at: 0, answers: {}, open: {} };
  },
  check(s) {
    if (!MODES.includes(s.mode) || typeof s.title !== "string" || typeof s.text !== "string" || typeof s.author !== "string" || !Array.isArray(s.words) || !SIZES.includes(s.size) || !Number.isInteger(s.at) || s.at < 0) return null;
    const map = (from, clean) => Object.fromEntries(Object.entries(from ?? {}).slice(0, 200).map(([id, value]) => [id, clean(value)]));
    const out = { lang: s.lang === "tr" ? "tr" : "en", mode: s.mode, title: s.title.slice(0, 200), author: s.author.slice(0, 100), text: s.text.slice(0, 30000), words: s.words.slice(0, 60).map(cleanWord), questions: cleanQuestions(s.questions, 60), size: s.size, numbers: s.numbers === true, key: s.key === true, at: s.at, answers: map(s.answers, cleanAnswer), open: map(s.open, Boolean) };
    return s.screen ? { ...out, screen: { ...s.screen, now: cleanNow(s.screen.now) } } : out;
  },
  reduce(s, action, value) {
    const put = (good) => (good && value !== s[action] ? { ...s, [action]: value } : s);
    const list = askable(s.questions);
    const q = list[Math.min(s.at, list.length - 1)];
    switch (action) {
      case "mode": return put(MODES.includes(value));
      case "title": case "author": return put(typeof value === "string" && value.length <= 200);
      case "text": return put(typeof value === "string" && value.length <= 30000);
      case "words": return Array.isArray(value) ? { ...s, words: value.slice(0, 60).map(cleanWord) } : s;
      case "questions": { const questions = cleanQuestions(value, 60); return { ...s, questions, at: Math.min(s.at, Math.max(0, askable(questions).length - 1)) }; }
      case "size": return put(SIZES.includes(value));
      case "numbers": case "key": return put(typeof value === "boolean");
      case "next": return s.at < list.length - 1 ? { ...s, at: s.at + 1 } : s;
      case "prev": return s.at > 0 ? { ...s, at: s.at - 1 } : s;
      case "answer": return q && !s.open[q.id] ? { ...s, answers: { ...s.answers, [q.id]: cleanAnswer(value) } } : s;
      case "reveal": return q && !s.open[q.id] ? { ...s, open: { ...s.open, [q.id]: true } } : s;
      case "restart": return { ...s, at: 0, answers: {}, open: {} };
      default: return s;
    }
  },
  controls(s, w) {
    const pick = (id, list) => ({ id, type: "choice", label: w(id), value: s[id], options: list.map((one) => ({ id: one, label: w(one) })) });
    const mode = pick("mode", MODES);
    const numbers = { id: "numbers", type: "toggle", label: w("numbers"), value: s.numbers };
    if (s.mode === "edit") return [mode];
    if (s.mode !== "ask") return [mode, pick("size", SIZES), numbers, s.mode === "paper" && { id: "key", type: "toggle", label: w("key"), value: s.key }];
    const list = askable(s.questions);
    const q = list[Math.min(s.at, list.length - 1)];
    const open = Boolean(q && s.open[q.id]);
    return [
      mode, { id: "prev", type: "button", label: w("prev"), icon: PiArrowLeftBold, disabled: s.at === 0 }, { id: "reveal", type: "button", label: w("check"), icon: PiEyeBold, main: !open, disabled: !q || open },
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: open, disabled: s.at >= list.length - 1 }, { id: "restart", type: "button", label: w("restart"), icon: PiRepeatBold, confirm: w("restartAsk") },
    ];
  },
  quiet: ["mode", "answer"],
  secret: true,
  view: (s) => { const screen = screenOf(s); const id = screen.now?.q.id; return { ...s, mode: s.mode === "ask" ? "ask" : "read", questions: [], key: false, open: {}, answers: id && s.answers[id] !== undefined ? { [id]: s.answers[id] } : {}, screen }; },
};

const countWords = (text) => (text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []).length;
// A paragraph cut where a word of the list stands, whatever its capitals; endings are left alone.
export function marked(text, list, lang) {
  const wanted = new Map(list.filter((one) => one.word.trim()).map((one) => [plain(one.word, lang), one]));
  return text.split(/([\p{L}\p{N}'’-]+)/u).map((piece) => ({ text: piece, word: wanted.get(plain(piece, lang)) ?? null }));
}

function Read({ tool }) {
  const { state: s, w } = tool;
  const [shown, setShown] = useState(null);
  const count = countWords(s.text);
  return (
    <article className="su-read" data-size={s.size}>
      <header><h2>{s.title}</h2>{s.author && <p>{s.author}</p>}<small>{w("stats", { n: new Intl.NumberFormat(tool.locale).format(count), m: Math.max(1, Math.round(count / 120)) })}</small></header>
      <div className="su-read-text" tabIndex={0}>{paragraphs(s.text, 100000).map((one, n) => (
        <p key={n} data-number={s.numbers ? n + 1 : undefined}>{marked(one.text, s.words, s.lang).map((piece, at) => (piece.word ? <button key={at} type="button" aria-expanded={shown?.id === piece.word.id} onClick={() => setShown(shown?.id === piece.word.id ? null : piece.word)}>{piece.text}</button> : piece.text))}</p>))}</div>
      {s.words.length > 0 && <p className="su-hint" role="status">{shown ? <><b>{shown.word}</b>{shown.meaning}</> : <><PiTextAaBold aria-hidden="true" /> {w("tapWord")}</>}</p>}
    </article>
  );
}
function Questions({ tool, screen }) {
  const { state: s, act, w } = tool;
  const { now } = screen;
  if (!now) return <p className="kit-empty">{w("noQuestions")}</p>;
  return (
    <div className="su-ask">
      <p className="su-over">{s.title} · {w("of", { n: screen.at + 1, all: screen.size })}</p>
      <Ask key={now.q.id} q={now.q} right={now.right} value={s.answers[now.q.id] ?? null} disabled={tool.watching} onChange={(value) => act("answer", value)} />
      {now.right && (now.q.type === "open" ? <p className="kit-note">{w("waiting")}</p> : <Verdict share={screen.share} w={w} />)}
    </div>
  );
}
function Sheets({ tool }) {
  const { state: s, w } = tool;
  const list = askable(s.questions);
  let number = 0;
  const glossary = s.words.filter((one) => one.word.trim());
  const blocks = [
    ...paragraphs(s.text).map((one, n) => { if (one.first) number += 1; return { key: `p${n}`, node: <p className="su-story" data-number={s.numbers && one.first ? number : undefined}>{one.text}</p> }; }),
    ...glossary.map((one, n) => ({ key: `w${one.id}`, node: <div className="su-glossary">{n === 0 && <h2>{w("vocabulary")}</h2>}<p><b>{one.word}:</b> {one.meaning}</p></div> })),
    ...list.map((q, n) => ({ key: `q${q.id}`, node: <>{n === 0 && <div className="su-glossary"><h2>{w("ask")}</h2><p className="su-paper-sub">{w("askHead")}</p></div>}<PrintQuestion q={q} n={n + 1} mixed={asked(q, rng(SEED + hash(q.id))).keys} /></> })),
  ];
  return (
    <Pages>
      <Paper gap={10} blocks={sized(s.size, blocks)} foot={s.title || " "} head={<Sized size={s.size}><NameLines /><h1>{s.title}</h1>{s.author && <p className="su-paper-sub">{s.author}</p>}</Sized>} />
      {s.key && list.length > 0 && <Paper gap={8} foot={`${s.title} · ${w("key")}`} head={<><h1>{w("key")}</h1><p className="su-paper-sub">{s.title}</p></>} blocks={sized(s.size, list.map((q, n) => ({ key: q.id, node: <p className="su-key"><b>{n + 1}.</b><span>{answerText(q, w("correct"), w("wrong"))}</span></p> })))} />}
    </Pages>
  );
}
function Edit({ tool }) {
  const { state: s, act, w, lang } = tool;
  return (
    <div className="su-form">
      <div className="su-fields"><TextField label={w("title")} max={200} value={s.title} onChange={(value) => act("title", value)} /><TextField label={w("author")} max={100} value={s.author} onChange={(value) => act("author", value)} /></div>
      <TextField label={w("text")} area rows={9} max={30000} value={s.text} placeholder={w("textHint")} onChange={(value) => act("text", value)} />
      <h3 className="su-sub">{w("vocabulary")}</h3>
      <Rows clear items={s.words} addLabel={w("addWord")} make={() => ({ id: newId(), word: "", meaning: "" })} onChange={(next) => act("words", next)} render={(one, change) => (
        <div className="su-glossary-row">{["word", "meaning"].map((key) => <input key={key} className="tool-input" value={one[key]} maxLength={key === "word" ? 80 : 300} aria-label={w(key)} placeholder={w(key)} onChange={(event) => change({ ...one, [key]: event.target.value })} />)}</div>)} />
      <h3 className="su-sub">{w("ask")}</h3>
      <QuestionsEditor lang={lang} questions={s.questions} max={60} onChange={(questions) => act("questions", questions)} extra={<TakeQuestions lang={lang} onPick={(more, instead) => act("questions", [...(instead ? [] : s.questions), ...more])} />} />
    </div>
  );
}

export default function Readingtext() {
  const tool = useTool(def);
  const { state: s } = tool;
  const mode = tool.watching && !["read", "ask"].includes(s.mode) ? "read" : s.mode;
  return (
    <Stage tool={tool} keep={mode !== "read"} sheets={mode === "paper"} picture={mode !== "edit"} controls={["mode"]} title={s.title}>
      <Tabs tool={tool} />
      {mode === "read" && <Read tool={tool} />}
      {mode === "ask" && <Questions tool={tool} screen={tool.watching && s.screen ? s.screen : screenOf(s)} />}
      {mode === "paper" && <Sheets tool={tool} />}
      {mode === "edit" && <Edit tool={tool} />}
    </Stage>
  );
}
