/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newhumanities.css";
import { PiArrowRightBold, PiCheckCircleFill, PiShuffleBold, PiSpeakerHighBold, PiXCircleFill } from "react-icons/pi";
import { playEffect } from "../../utils/sounds";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { flag, oneOf, settings } from "./science.logic";
import { Arrow, Lab, T } from "./scienceParts";
import { answers, aspects, formOf, formulas, goodQuestion, makeQuestion, rightOf, sentence, subjectIds, subjects, tenseIds, times, verbIds, verbs, write } from "./tenses.logic";
import { speak, useVoice } from "./voice";

const words = {
  mode: ["Çalışma", "Activity"], build: ["Cümle Kur", "Build A Sentence"], practice: ["Alıştırma", "Practice"],
  subject: ["Özne", "Subject"], verb: ["Fiil", "Verb"], kind: ["Cümle", "Sentence"], positive: ["Olumlu (+)", "Positive (+)"], negative: ["Olumsuz (−)", "Negative (−)"], question: ["Soru (?)", "Question (?)"], short: ["Kısaltma: I’m, Don’t", "Short Forms: I’m, Don’t"], formulas: ["Kuralı Göster", "Show The Rule"],
  say: ["Dinle", "Listen"], mix: ["Rastgele Cümle", "Random Sentence"], next: ["Sonraki Soru", "Next Question"], restart: ["Baştan Başla", "Start Again"], level: ["Düzey", "Level"], basic: ["Temel 4 Zaman", "The 4 Basic Tenses"], all: ["12 Zaman", "All 12 Tenses"],
  past: ["Geçmiş", "Past"], present: ["Şimdiki", "Present"], future: ["Gelecek", "Future"], now: ["Şimdi", "Now"], simple: ["Simple", "Simple"], continuous: ["Continuous", "Continuous"], perfect: ["Perfect", "Perfect"], perfectContinuous: ["Perfect Continuous", "Perfect Continuous"],
  aux: ["Yardımcı Fiil", "Helping Verb"], not: ["Olumsuzluk", "Negative"], rest: ["Tamamlayıcı", "Object / Place"], time: ["Zaman İfadesi", "Time Words"], other: ["Diğer olay", "The other event"], moment: ["O an", "That moment"],
  line: ["Zaman çizgisi: {name}", "Timeline: {name}"], timeline: ["Fiil zamanları tablosu", "Table of tenses"], regular: ["düzenli", "regular"], irregular: ["düzensiz", "irregular"],
  askForm: ["Boşluğa hangisi gelir?", "Which one fits the gap?"], askName: ["Bu cümle hangi zamanda?", "Which tense is this sentence in?"], right: ["Doğru!", "Right!"], wrong: ["Doğrusu: {a}", "The answer: {a}"], score: ["Doğru: {n} / {all}", "Right: {n} / {all}"],
  "u.present.simple": ["Her zaman yapılan işler, alışkanlıklar ve genel doğrular. Türkçedeki geniş zamana benzer.", "Habits, routines and things that are always true."],
  "u.present.continuous": ["Konuşma anında süren işler; kesinleşmiş yakın planlar da bununla söylenir. Türkçede: -yor.", "Something going on right now; also fixed plans for the near future."],
  "u.present.perfect": ["Geçmişte olmuş ama sonucu ya da etkisi bugüne uzanan işler; ne zaman olduğu söylenmez. Türkçede tam karşılığı yoktur.", "Something in the past with a result now, or in a period that is not over yet; no exact time is given."],
  "u.present.perfectContinuous": ["Geçmişte başlayıp hâlâ süren (ya da yeni biten) işler; ne kadardır sürdüğü vurgulanır. Türkçede: bir saattir …-yor.", "It began in the past and still goes on, or has just stopped; how long matters."],
  "u.past.simple": ["Geçmişte belli bir anda olup bitmiş işler. Türkçede: -di.", "Something finished at a known time in the past."],
  "u.past.continuous": ["Geçmişte belli bir anda sürmekte olan işler. Türkçede: -yordu.", "Something that was going on at a moment in the past."],
  "u.past.perfect": ["Geçmişteki bir olaydan daha önce olmuş işler. Türkçede: -mişti.", "Something that had happened before another event in the past."],
  "u.past.perfectContinuous": ["Geçmişteki bir olaya kadar bir süredir devam eden işler. Türkçede: bir saattir …-yordu.", "Something that had been going on for some time up to another event in the past."],
  "u.future.simple": ["Gelecek için tahminler, sözler ve o anda verilen kararlar. Önceden yapılmış planlar için “be going to” kullanılır.", "Predictions, promises and decisions made now. For plans made earlier, “be going to” is used."],
  "u.future.continuous": ["Gelecekte belli bir anda sürüyor olacak işler. Türkçede: -yor olacak.", "Something that will be going on at a moment in the future."],
  "u.future.perfect": ["Gelecekteki belli bir ana kadar bitmiş olacak işler. Türkçede: -miş olacak.", "Something that will be finished before a moment in the future."],
  "u.future.perfectContinuous": ["Gelecekteki belli bir anda ne kadardır sürüyor olacağı anlatılan işler.", "How long something will have been going on at a moment in the future."],
  note: ["V1: fiilin yalın hâli, V2: geçmiş hâli, V3: üçüncü hâli (past participle). “for an hour” ve “by then” gibi zaman ifadeleri örnek içindir; her zaman başka ifadelerle de kullanılır. İngiliz ve Amerikan kullanımında Present Perfect ile Past Simple seçimi değişebilir.", "V1: base form, V2: past form, V3: past participle. The time words here are examples; each tense is used with others too. British and American English sometimes choose differently between the Present Perfect and the Past Simple."],
};
const fields = settings({ mode: oneOf("build", "practice"), subject: oneOf(...subjectIds), verb: oneOf(...verbIds), kind: oneOf("positive", "negative", "question"), short: flag, rule: flag, tense: oneOf(...tenseIds), level: oneOf("basic", "all") });
const whole = (n) => Number.isInteger(n) && n >= 0 && n < 1e6;
const title = (id) => { const [time, aspect] = id.split("."); return `${time[0].toUpperCase()}${time.slice(1)} ${words[aspect][1]}`; };
// "It" goes with what an animal can do.
const fitting = (s, changed) => (s.subject !== "it" || verbs[s.verb].it ? s : changed === "verb" ? { ...s, subject: "she" } : { ...s, verb: "eat" });
const some = (list) => list[Math.floor(Math.random() * list.length)];

export const def = {
  id: "tenses",
  words,
  initial: () => ({ mode: "build", subject: "she", verb: "write", kind: "positive", short: false, rule: true, tense: "present.continuous", level: "basic", q: makeQuestion("basic"), answer: null, good: 0, asked: 0 }),
  check: (s) => (fields.check(s) && fitting(s) === s && goodQuestion(s.q) && (s.answer === null || s.q.options.includes(s.answer)) && whole(s.good) && whole(s.asked) && s.good <= s.asked ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "subject": case "verb": return fitting(fields.put(s, action, value), action);
      case "level": { const next = fields.put(s, action, value); return next === s ? s : { ...next, q: makeQuestion(value), answer: null, good: 0, asked: 0 }; }
      case "mix": return fitting({ ...s, subject: some(subjectIds), verb: some(verbIds), tense: some(tenseIds), kind: some(["positive", "negative", "question"]) });
      case "answer": {
        const given = s.q.options[value];
        if (given === undefined || s.answer !== null) return s;
        return { ...s, answer: given, asked: s.asked + 1, good: s.good + (given === rightOf(s.q) ? 1 : 0) };
      }
      case "next": return { ...s, q: makeQuestion(s.level), answer: null };
      case "restart": return { ...s, q: makeQuestion(s.level), answer: null, good: 0, asked: 0 };
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["mode"]),
    ...(s.mode === "practice" ? [
      ...fields.controls(s, w, ["level"]),
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true }, { id: "restart", type: "button", label: w("restart"), disabled: !s.asked },
    ] : [
      ...fields.controls(s, w, ["kind", "subject"], { subject: (id) => subjects[id] }),
      { id: "verb", type: "choice", label: w("verb"), value: s.verb, options: verbIds.map((id) => ({ id, label: w.lang === "tr" ? `${id} (${verbs[id].tr})` : id })) },
      { id: "tense", type: "choice", label: w("timeline"), value: s.tense, options: tenseIds.map((id) => ({ id, label: title(id) })) },
      { id: "short", type: "toggle", label: w("short"), value: s.short }, { id: "rule", type: "toggle", label: w("formulas"), value: s.rule },
      { id: "mix", type: "button", label: w("mix"), icon: PiShuffleBold },
    ]),
  ],
};

// --- The timeline ---------------------------------------------------------
const NOW = 380;
const Y = 92;
const wave = (from, to) => { const n = Math.round((to - from) / 14); const step = (to - from) / n; return `M${from} ${Y}${Array.from({ length: n }, (_, k) => `q${step / 2} ${k % 2 ? 15 : -15} ${step} 0`).join("")}`; };
const shapes = {
  simple: { past: { dots: [215] }, present: { dots: [110, 177, 245, 312, 448, 515, 583, 650, NOW] }, future: { dots: [555] } },
  continuous: { past: { wave: [130, 300], mark: 215, say: "moment" }, present: { wave: [300, 460] }, future: { wave: [470, 640], mark: 555, say: "moment" } },
  perfect: { past: { dots: [135], mark: 265, arc: [135, 265], say: "other" }, present: { dots: [215], arc: [215, NOW] }, future: { dots: [510], mark: 640, arc: [510, 640], say: "moment" } },
  perfectContinuous: { past: { wave: [110, 265], mark: 265, say: "other" }, present: { wave: [190, NOW] }, future: { wave: [470, 640], mark: 640, say: "moment" } },
};
function Line({ tense, w }) {
  const [time, aspect] = tense.split(".");
  const { dots = [], wave: band, mark, arc, say } = shapes[aspect][time];
  return (
    <Canvas width={760} height={150} label={w("line", { name: title(tense) })} className="lab-nh-line">
      {[["past", 30, NOW - 34], ["future", NOW + 34, 730]].map(([id, from, to]) => <g key={id}><rect x={from} y="14" width={to - from} height="122" rx="16" fill={id === "past" ? "#fdf2e3" : "#eaf3fd"} opacity={id === time ? 1 : 0.55} /><T x={(from + to) / 2} y="35" size="s" color={id === "past" ? "#9a5b13" : "#1d5fa8"}>{w(id)}</T></g>)}
      <rect x={NOW - 34} y="14" width="68" height="122" rx="16" fill={time === "present" ? "#dff5e6" : "#f1f5f4"} /><T x={NOW} y="35" size="s" color="#166a3c">{w("now")}</T>
      <Arrow x1={24} y1={Y} x2={744} y2={Y} color="#94a3b8" width={3.5} head={14} />
      <line x1={NOW} x2={NOW} y1="46" y2="126" stroke="#1f9d57" strokeWidth="3.5" strokeLinecap="round" />
      <g key={tense}>
        {arc && <><path d={`M${arc[0]} ${Y - 10}Q${(arc[0] + arc[1]) / 2} ${Y - 62} ${arc[1] - 9} ${Y - 15}`} fill="none" stroke="#7c3aed" strokeWidth="3.5" strokeDasharray="7 6" /><path d={`M${arc[1] - 2} ${Y - 7}l-15 -3l10 -11z`} fill="#7c3aed" /></>}
        {band && <><line x1={band[0]} x2={band[1]} y1={Y} y2={Y} stroke="#7c3aed" strokeWidth="24" strokeLinecap="round" opacity=".16" /><path className="lab-nh-wave" d={wave(...band)} pathLength="100" fill="none" stroke="#7c3aed" strokeWidth="5.5" strokeLinecap="round" /></>}
        {mark && <><line x1={mark} x2={mark} y1="62" y2="112" stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" /><circle cx={mark} cy={Y} r="6" fill="#dc2626" /><T x={mark} y="129" size="s" color="#b91c1c">{w(say)}</T></>}
        {dots.map((x, n) => <circle key={x} className="lab-nh-dot" style={{ animationDelay: `${n * 50}ms` }} cx={x} cy={Y} r={dots.length > 1 ? 9 : 13} fill="#7c3aed" stroke="#fff" strokeWidth="3" />)}
      </g>
    </Canvas>
  );
}

export default function Tenses() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const voice = useVoice("en-GB");
  const made = sentence(s);
  const text = write(made);
  const SayIt = ({ of }) => voice === "ready" && <button type="button" className="icon-button lab-nh-say" aria-label={w("say")} title={w("say")} onClick={() => speak(of, "en-GB", { rate: 0.85 })}><PiSpeakerHighBold aria-hidden="true" /></button>;

  if (s.mode === "practice") {
    const { q } = s;
    const right = rightOf(q);
    const whole2 = sentence({ tense: q.tense, subject: q.subject, verb: q.verb, kind: "positive" });
    const show = (one) => (q.kind === "name" ? title(one) : one);
    const answered = s.answer !== null;
    return (
      <Lab tool={tool} note={w("note")} title="English Tenses">
        <div className="lab-nh-tense">
          {/* The line would give the answer away while the tense is being asked for. */}
          {(q.kind === "form" || answered) && <Line tense={q.tense} w={w} />}
          <div className="lab-nh-task">
            <p>{w(q.kind === "form" ? "askForm" : "askName")}{q.kind === "form" && <strong>{title(q.tense)}</strong>}</p>
            <p className="lab-nh-gap" lang="en">
              {q.kind === "name" || answered ? <span>{write(whole2)}</span> : <span>{subjects[q.subject]} <i aria-label="…" /> <small>({q.verb})</small> {whole2.parts.filter(({ role }) => role === "rest" || role === "time").map((part) => part.text).join(" ")}.</span>}
              {(q.kind === "name" || answered) && <SayIt of={write(whole2)} />}
            </p>
            <div className="lab-nh-options" lang="en">{q.options.map((one, n) => <button key={one} type="button" disabled={answered || watching} data-state={answered ? (one === right ? "good" : one === s.answer ? "bad" : "off") : undefined} onClick={() => { act("answer", n); if (one === right) playEffect("correct"); }}>{show(one)}</button>)}</div>
            <p className="lab-nh-status" role="status" data-tone={answered ? (s.answer === right ? "good" : "bad") : undefined}>
              {answered && (s.answer === right ? <><PiCheckCircleFill aria-hidden="true" /><b>{w("right")}</b></> : <><PiXCircleFill aria-hidden="true" /><b>{w("wrong", { a: show(right) })}</b></>)}
              <span>{w("score", { n: s.good, all: s.asked })}</span>
            </p>
            {answered && <p className="lab-nh-use">{w(`u.${q.tense}`)}</p>}
          </div>
        </div>
      </Lab>
    );
  }
  return (
    <Lab tool={tool} without={["tense"]} more={["short", "rule"]} note={w("note")} title="English Tenses">
      <div className="lab-nh-tense">
        <div className="lab-nh-sentence" lang="en">
          <p>{made.parts.map(({ role, text: part, glue }, n) => <span key={`${role}-${n}`} data-role={role} data-glue={glue || undefined}><b>{part}{n === made.parts.length - 1 && made.end}</b><small lang={w.lang}>{w(role)}</small></span>)}<SayIt of={text} /></p>
          {s.kind === "question" && <p className="lab-nh-answers">{answers(s.tense, s.subject, s.verb).map((one) => <em key={one}>{one}</em>)}</p>}
        </div>
        <Line tense={s.tense} w={w} />
        <div className="lab-nh-use"><strong>{title(s.tense)}</strong><span>{w(`u.${s.tense}`)}</span>{s.rule && <code lang="en">{formulas[s.tense][["positive", "negative", "question"].indexOf(s.kind)]}</code>}</div>
        <table className="lab-nh-table" aria-label={w("timeline")}>
          <thead><tr><td />{times.map((time) => <th key={time} scope="col" data-time={time}>{time === "past" ? "Past" : time === "present" ? "Present" : "Future"}</th>)}</tr></thead>
          <tbody lang="en">
            {aspects.map((aspect) => (
              <tr key={aspect}>
                <th scope="row">{w(aspect)}</th>
                {times.map((time) => {
                  const id = `${time}.${aspect}`;
                  const { aux, form } = formOf(id, s.subject, s.verb);
                  return <td key={time}><button type="button" aria-label={title(id)} aria-pressed={id === s.tense} data-time={time} disabled={watching} onClick={() => act("tense", id)}>{aux.length > 0 && <i>{aux.join(" ")} </i>}<b>{form}</b></button></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="lab-nh-forms" lang="en"><b>{verbs[s.verb].base}</b><b>{verbs[s.verb].past}</b><b>{verbs[s.verb].done}</b><span lang={w.lang}>{w(verbs[s.verb].regular ? "regular" : "irregular")}</span></p>
      </div>
    </Lab>
  );
}
