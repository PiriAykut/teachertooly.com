/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useState } from "react";
import { PiArrowCounterClockwiseBold, PiChartBarBold, PiHandTapDuotone, PiLockSimpleBold } from "react-icons/pi";
import { Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { isWhole, text } from "./logic";
import "./board.css";

const words = {
  ask: ["Bugün Nasılsın?", "How Are You Today?"], question: ["Soru", "Question"],
  great: ["Harika", "Great"], good: ["İyi", "Good"], fine: ["İdare Eder", "So-So"], tired: ["Yorgun", "Tired"], sad: ["Üzgün", "Sad"], tense: ["Gergin", "Tense"],
  vote: ["Ekle: {m}", "Add: {m}"], show: ["Sonucu Göster", "Show Result"], hide: ["Sonucu Gizle", "Hide Result"], clear: ["Yeni Yoklama", "New Check-In"], clearAsk: ["Bütün yanıtlar silinsin mi?", "Delete all the answers?"], take: ["Son Yanıtı Geri Al", "Undo Last Answer"],
  tap: ["Yüzüne dokun. Kimse adını yazmaz.", "Tap your face. Nobody writes a name."], thanks: ["Teşekkürler!", "Thank You!"], answers: ["{n} yanıt", "{n} answers"], one: ["1 yanıt", "1 answer"],
  few: ["Az yanıt varken kimin ne seçtiği tahmin edilebilir; göstermeden önce bekleyin.", "With few answers it can be guessed who chose what; wait before you show them."],
  note: ["Yalnız sayılar tutulur, isim tutulmaz. Bu bir sohbet başlangıcıdır, ölçme aracı değildir.", "Only numbers are kept, no names. It starts a conversation; it does not measure anyone."],
  each: ["{m}: {n}", "{m}: {n}"],
};
const moods = [
  { id: "great", fill: "#fde047", ink: "#713f12", brows: "", eyes: "M28 44Q34 34 40 44M60 44Q66 34 72 44", mouth: "M28 58Q50 86 72 58Z", full: true },
  { id: "good", fill: "#86efac", ink: "#14532d", eyes: null, mouth: "M32 62Q50 78 68 62" },
  { id: "fine", fill: "#bae6fd", ink: "#0c4a6e", eyes: null, mouth: "M34 66H66" },
  { id: "tired", fill: "#ddd6fe", ink: "#4c1d95", eyes: "M27 45Q34 51 41 45M59 45Q66 51 73 45", mouth: "M42 68Q50 62 58 68" },
  { id: "sad", fill: "#93c5fd", ink: "#1e3a8a", eyes: null, brows: "M25 35L39 30M75 35L61 30", mouth: "M34 72Q50 56 66 72", tear: true },
  { id: "tense", fill: "#fdba74", ink: "#7c2d12", eyes: null, brows: "M26 30L40 35M74 30L60 35", mouth: "M30 67L37 62L44 69L51 62L58 69L65 62L70 67" },
];
const LIMIT = 999;

export const def = {
  id: "moodcheck",
  words,
  initial: () => ({ question: "", counts: moods.map(() => 0), last: null, show: false }),
  secret: true,
  // How many have answered is for all to see; what they chose only once it is shown.
  view: (s) => (s.show ? { ...s, last: null } : { ...s, counts: moods.map(() => 0), last: null, total: s.counts.reduce((a, b) => a + b, 0) }),
  check: (s) => (typeof s.question === "string" && s.question.length <= 120 && Array.isArray(s.counts) && s.counts.length === moods.length && s.counts.every((n) => isWhole(n, 0, LIMIT)) && (s.last === null || isWhole(s.last, 0, moods.length - 1)) && typeof s.show === "boolean" && (s.total === undefined || isWhole(s.total, 0, 99999)) ? s : null),
  reduce(s, action, value) {
    const [kind, id] = action.split(":");
    const at = moods.findIndex((mood) => mood.id === id);
    if (kind === "vote" && at >= 0) return s.counts[at] >= LIMIT ? s : { ...s, last: at, counts: s.counts.map((n, m) => (m === at ? n + 1 : n)) };
    switch (action) {
      case "show": return { ...s, show: Boolean(value) };
      case "take": return s.last === null || !s.counts[s.last] ? s : { ...s, last: null, counts: s.counts.map((n, m) => (m === s.last ? n - 1 : n)) };
      case "clear": return { ...s, counts: moods.map(() => 0), last: null, show: false };
      case "question": return { ...s, question: text(value, 120) };
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "show", type: "toggle", label: w(s.show ? "hide" : "show"), value: s.show },
    ...moods.map(({ id }) => ({ id: `vote:${id}`, type: "button", label: w("vote", { m: w(id) }), disabled: s.show })),
    { id: "take", type: "button", label: w("take"), icon: PiArrowCounterClockwiseBold, disabled: s.last === null },
    { id: "clear", type: "button", label: w("clear"), confirm: w("clearAsk"), disabled: !s.counts.some(Boolean) },
  ],
};

function Face({ mood }) {
  const line = { fill: "none", stroke: mood.ink, strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round" };
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill={mood.fill} />
      <path d="M12 62A40 40 0 0 0 88 62A46 46 0 0 1 12 62" fill={mood.ink} opacity=".1" />
      {mood.brows && <path d={mood.brows} {...line} strokeWidth="4" />}
      {mood.eyes ? <path d={mood.eyes} {...line} /> : <><circle cx="34" cy="45" r="5" fill={mood.ink} /><circle cx="66" cy="45" r="5" fill={mood.ink} /></>}
      <path d={mood.mouth} {...line} fill={mood.full ? "#fff" : "none"} />
      {mood.tear && <path d="M72 54Q79 64 72 67Q65 64 72 54Z" fill="#fff" />}
    </svg>
  );
}

export default function Moodcheck() {
  const tool = useTool(def);
  const { state: s, act, w, locale, watching } = tool;
  const [thanks, setThanks] = useState(0);
  const total = s.total ?? s.counts.reduce((a, b) => a + b, 0);
  const most = Math.max(1, ...s.counts);
  // One tap, one answer: a second finger or a double tap does not count.
  useEffect(() => {
    if (!thanks) return undefined;
    const timer = setTimeout(() => setThanks(0), 1100);
    return () => clearTimeout(timer);
  }, [thanks]);
  const vote = (id) => {
    if (thanks || watching) return;
    act(`vote:${id}`);
    setThanks(Date.now());
  };
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  return (
    <Stage tool={tool} title={w("ask")} controls={["show", ...moods.map(({ id }) => `vote:${id}`)]}
      aside={<div className="kit-controls"><TextField label={w("question")} value={s.question} max={120} placeholder={w("ask")} onChange={(next) => act("question", next)} /></div>}>
      <section className="cb-moods">
        <h3>{s.question.trim() || w("ask")}</h3>
        {s.show ? (
          <ul className="cb-mood-bars">
            {moods.map((mood, n) => (
              <li key={mood.id} aria-label={w("each", { m: w(mood.id), n: s.counts[n] })}>
                <b>{s.counts[n]}</b><small>{total ? percent.format(s.counts[n] / total) : ""}</small>
                <i style={{ height: `${(s.counts[n] / most) * 100}%`, background: mood.fill, boxShadow: `inset 0 0 0 2px ${mood.ink}33` }} />
                <Face mood={mood} /><span>{w(mood.id)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="cb-faces" data-busy={thanks ? "" : undefined}>
            {moods.map((mood) => <button key={mood.id} type="button" disabled={watching} onClick={() => vote(mood.id)}><Face mood={mood} /><span>{w(mood.id)}</span></button>)}
            {thanks > 0 && <p role="status">{w("thanks")}</p>}
          </div>
        )}
        <p className="cb-mood-count">{s.show ? null : <PiHandTapDuotone aria-hidden="true" />}{s.show ? "" : `${w("tap")} `}<b>{total === 1 ? w("one") : w("answers", { n: total })}</b></p>
      </section>
      {!watching && <div className="kit-controls"><button type="button" className="primary-button" onClick={() => act("show", !s.show)}>{s.show ? <PiLockSimpleBold aria-hidden="true" /> : <PiChartBarBold aria-hidden="true" />}{w(s.show ? "hide" : "show")}</button></div>}
      <p className="tool-hint">{w(!watching && !s.show && total > 0 && total < 5 ? "few" : "note")}</p>
    </Stage>
  );
}
