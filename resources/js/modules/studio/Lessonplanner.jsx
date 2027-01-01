/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiClockBold, PiWarningBold } from "react-icons/pi";
import { AskButton, newId, Paper, Rows, Stage, Step, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { common, Pages, Tabs } from "./parts";

const words = {
  ...common,
  paper: ["Plan", "Plan"], title: ["Dersin Konusu", "Lesson Topic"], subject: ["Ders", "Subject"], grade: ["Sınıf", "Class"], teacher: ["Öğretmen", "Teacher"], date: ["Tarih", "Date"], length: ["Ders Süresi (Dakika)", "Lesson Length (Minutes)"],
  goals: ["Kazanımlar", "Learning Goals"], materials: ["Araç Ve Gereçler", "Materials"], before: ["Ön Bilgi Ve Hazırlık", "Prior Knowledge And Preparation"], assessment: ["Değerlendirme", "Assessment"], support: ["Farklılaştırma", "Differentiation"], homework: ["Ödev", "Homework"], notes: ["Ders Sonrası Notlar", "Notes After The Lesson"],
  goalsHint: ["Her satıra bir tane yazın.", "Write one on each line."], activities: ["Etkinlikler", "Activities"], activity: ["Etkinliğin Adı", "Activity Name"], doing: ["Neler Yapılacak?", "What Happens?"], minutes: ["Dakika", "Minutes"], how: ["Çalışma Şekli", "Grouping"], addActivity: ["Etkinlik Ekle", "Add Activity"],
  whole: ["Bütün Sınıf", "Whole Class"], group: ["Grup", "Groups"], pair: ["İkili", "Pairs"], alone: ["Bireysel", "Alone"],
  template: ["Şablon", "Template"], basic: ["Giriş, Gelişme, Sonuç", "Start, Middle, End"], five: ["5E Modeli", "5E Model"], lab: ["Deney Dersi", "Lab Lesson"], reading: ["Okuma Dersi", "Reading Lesson"], blank: ["Boş Plan", "Empty Plan"],
  templateAsk: ["Etkinlikler bu şablonunkilerle değişsin mi? Diğer alanlar olduğu gibi kalır.", "Replace the activities with those of this template? The other fields stay as they are."],
  blankAsk: ["Konu, etkinlikler ve bütün metinler silinsin mi?", "Clear the topic, the activities and all the texts?"],
  fits: ["{sum} / {all} dakika planlandı", "{sum} of {all} minutes planned"], over: ["{n} dakika fazla", "{n} minutes too long"], left: ["{n} dakika boş", "{n} minutes free"], mins: ["{n} dk", "{n} min"], lessonPlan: ["Ders Planı", "Lesson Plan"], landscape: ["Yatay Sayfa", "Landscape"], noteLines: ["Not Satırları", "Lines For Notes"],
};
const HOW = ["whole", "group", "pair", "alone"];
const LONG = ["goals", "materials", "before", "assessment", "support", "homework"];
const SHORT = { title: 160, subject: 60, grade: 40, teacher: 80, date: 40 };
// [name, part of the lesson, grouping, what happens]
const templates = {
  tr: {
    basic: [["Giriş Ve Dikkat Çekme", 0.15, "whole", "Kısa bir soru ya da görselle konuya giriş yapılır."], ["Anlatım Ve Örnekler", 0.3, "whole", "Yeni bilgi örneklerle açıklanır."], ["Uygulama", 0.4, "pair", "Öğrenciler alıştırmaları birlikte çözer."], ["Özet Ve Kapanış", 0.15, "whole", "Öğrenilenler özetlenir, sorular cevaplanır."]],
    five: [["Giriş", 0.1, "whole", "Merak uyandıran bir soru ya da gösteriyle ilgi çekilir."], ["Keşfetme", 0.25, "group", "Gruplar konuyu araştırır, gözlemlerini yazar."], ["Açıklama", 0.25, "whole", "Bulgular paylaşılır, kavramlar açıklanır."], ["Derinleştirme", 0.25, "group", "Öğrenilen bilgi yeni bir durumda kullanılır."], ["Değerlendirme", 0.15, "alone", "Kısa sorularla öğrenme ölçülür."]],
    lab: [["Soru Ve Tahmin", 0.15, "whole", "Araştırma sorusu sorulur, tahminler yazılır."], ["Güvenlik Ve Hazırlık", 0.1, "whole", "Kurallar hatırlatılır, malzemeler dağıtılır."], ["Deney", 0.4, "group", "Gruplar deneyi yapar, ölçümleri tabloya yazar."], ["Sonuçları Yorumlama", 0.25, "group", "Veriler tahminlerle karşılaştırılır."], ["Toparlama", 0.1, "whole", "Ortak sonuç yazılır, malzemeler toplanır."]],
    reading: [["Okuma Öncesi", 0.15, "whole", "Başlık ve görsellerden tahmin yapılır."], ["Sessiz Okuma", 0.2, "alone", "Bilinmeyen kelimelerin altı çizilir."], ["Birlikte Okuma", 0.25, "whole", "Metin sesli okunur, kelimeler açıklanır."], ["Anlama Çalışması", 0.3, "pair", "Metinle ilgili sorular cevaplanır."], ["Okuma Sonrası", 0.1, "whole", "Ana fikir bir cümleyle söylenir."]],
  },
  en: {
    basic: [["Starter", 0.15, "whole", "Open the topic with a short question or a picture."], ["Teaching With Examples", 0.3, "whole", "Explain the new idea with worked examples."], ["Practice", 0.4, "pair", "Students work through the exercises together."], ["Summary", 0.15, "whole", "Sum up what was learned and answer questions."]],
    five: [["Engage", 0.1, "whole", "Catch their interest with a question or a demonstration."], ["Explore", 0.25, "group", "Groups look into the topic and write down what they see."], ["Explain", 0.25, "whole", "Share the findings and explain the ideas."], ["Elaborate", 0.25, "group", "Use the new knowledge in a new situation."], ["Evaluate", 0.15, "alone", "Check the learning with short questions."]],
    lab: [["Question And Prediction", 0.15, "whole", "Ask the question; everyone writes a prediction."], ["Safety And Setting Up", 0.1, "whole", "Go over the rules and hand out the equipment."], ["Experiment", 0.4, "group", "Groups do the experiment and fill in the table."], ["Making Sense", 0.25, "group", "Compare the data with the predictions."], ["Tidying Up", 0.1, "whole", "Write the shared conclusion and collect everything."]],
    reading: [["Before Reading", 0.15, "whole", "Predict from the title and the pictures."], ["Silent Reading", 0.2, "alone", "Underline the words you do not know."], ["Reading Together", 0.25, "whole", "Read aloud and explain the words."], ["Understanding", 0.3, "pair", "Answer questions about the text."], ["After Reading", 0.1, "whole", "Say the main idea in one sentence."]],
  },
};
const KINDS = ["basic", "five", "lab", "reading"];
// The minutes of a template's parts, whole numbers that add up to the lesson.
function share(parts, all) {
  const out = parts.map((part) => Math.max(1, Math.round(part * all)));
  const most = out.indexOf(Math.max(...out));
  out[most] = Math.max(1, out[most] + all - out.reduce((a, b) => a + b, 0));
  return out;
}
const activitiesOf = (kind, lang, all) => {
  const rows = templates[lang][kind];
  const minutes = share(rows.map((row) => row[1]), all);
  return rows.map(([name, , how, text], n) => ({ id: newId(), name, minutes: minutes[n], how, text }));
};
const cleanActivity = (one) => ({ id: typeof one?.id === "string" ? one.id.slice(0, 40) : newId(), name: String(one?.name ?? "").slice(0, 120), minutes: Number.isFinite(one?.minutes) ? Math.min(240, Math.max(0, Math.round(one.minutes))) : 5, how: HOW.includes(one?.how) ? one.how : "whole", text: String(one?.text ?? "").slice(0, 1500) });
const example = {
  tr: { title: "Maddenin Hâlleri", subject: "Fen Bilimleri", grade: "4. Sınıf", goals: "Maddenin katı, sıvı ve gaz hâllerini örneklerle açıklar.\nIsınan ve soğuyan maddelerin hâl değiştirebildiğini gözlemler.", materials: "Buz, su, çaydanlık\nBalon\nGözlem formu", before: "Öğrenciler çevrelerindeki maddeleri görünüşlerine göre gruplayabilir.", assessment: "Çıkış kartı: Günlük yaşamdan birer katı, sıvı ve gaz örneği yazın.", support: "Destek gerekenlere resimli kelime kartları verilir; erken bitirenler yeni örnekler bulur.", homework: "Evde gözlemlediğiniz iki hâl değişimini yazın." },
  en: { title: "States Of Matter", subject: "Science", grade: "Year 4", goals: "Explain solids, liquids and gases with examples.\nObserve that heating and cooling can change the state of a material.", materials: "Ice, water, kettle\nBalloon\nObservation sheet", before: "Students can group materials around them by how they look.", assessment: "Exit ticket: write one solid, one liquid and one gas from daily life.", support: "Picture word cards for those who need them; early finishers look for new examples.", homework: "Write down two changes of state you see at home." },
};

export const def = {
  id: "lessonplanner",
  words,
  initial(lang) {
    const own = lang === "tr" ? "tr" : "en";
    return { lang: own, mode: "paper", ...example[own], teacher: "", date: "", length: 40, activities: activitiesOf("five", own, 40), noteLines: false, landscape: false };
  },
  check(s) {
    if (!Array.isArray(s.activities) || !Number.isInteger(s.length) || s.length < 5 || s.length > 240 || [...LONG, ...Object.keys(SHORT)].some((key) => typeof s[key] !== "string")) return null;
    return {
      lang: s.lang === "tr" ? "tr" : "en", mode: s.mode === "edit" ? "edit" : "paper", ...Object.fromEntries(Object.entries(SHORT).map(([key, max]) => [key, s[key].slice(0, max)])), ...Object.fromEntries(LONG.map((key) => [key, s[key].slice(0, 3000)])),
      length: s.length, activities: s.activities.slice(0, 30).map(cleanActivity), noteLines: s.noteLines === true, landscape: s.landscape === true,
    };
  },
  reduce(s, action, value) {
    if (SHORT[action] || LONG.includes(action)) return typeof value === "string" && value !== s[action] ? { ...s, [action]: value.slice(0, SHORT[action] ?? 3000) } : s;
    if (KINDS.includes(action)) return { ...s, activities: activitiesOf(action, s.lang, s.length) };
    switch (action) {
      case "mode": return ["edit", "paper"].includes(value) && value !== s.mode ? { ...s, mode: value } : s;
      case "length": return Number.isInteger(value) && value >= 5 && value <= 240 && value !== s.length ? { ...s, length: value } : s;
      case "activities": return Array.isArray(value) ? { ...s, activities: value.slice(0, 30).map(cleanActivity) } : s;
      case "blank": return { ...s, ...Object.fromEntries([...LONG, "title"].map((key) => [key, ""])), activities: [] };
      case "noteLines": case "landscape": return typeof value === "boolean" && value !== s[action] ? { ...s, [action]: value } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["paper", "edit"].map((id) => ({ id, label: w(id) })) },
    { id: "length", type: "step", label: w("length"), value: s.length, min: 5, max: 240, step: 5 }, { id: "noteLines", type: "toggle", label: w("noteLines"), value: s.noteLines }, { id: "landscape", type: "toggle", label: w("landscape"), value: s.landscape },
  ],
  quiet: ["mode"],
};

const hues = ["#2563eb", "#0f8a5f", "#d9480f", "#7c3aed", "#b7791f", "#be185d"];
const sumOf = (s) => s.activities.reduce((sum, one) => sum + one.minutes, 0);
// The lesson as one bar, each activity as long as it takes.
function Bar({ s, print = false }) {
  const all = Math.max(s.length, sumOf(s), 1);
  return <div className="su-time" data-print={print || undefined} aria-hidden="true">{s.activities.map((one, n) => one.minutes > 0 && <i key={one.id} style={{ width: `${(one.minutes / all) * 100}%`, background: hues[n % hues.length] }}>{one.minutes / all > 0.06 ? one.minutes : ""}</i>)}</div>;
}

function Edit({ tool }) {
  const { state: s, act, w } = tool;
  const sum = sumOf(s);
  const field = (key, rest) => <TextField key={key} label={w(key)} max={SHORT[key] ?? 3000} value={s[key]} onChange={(value) => act(key, value)} {...rest} />;
  return (
    <div className="su-form">
      <div className="su-fields">{field("title")}{["subject", "grade", "teacher", "date"].map((key) => field(key))}</div>
      <div className="su-fields">{field("goals", { area: true, rows: 3, placeholder: w("goalsHint") })}{field("materials", { area: true, rows: 3, placeholder: w("goalsHint") })}</div>
      <h3 className="su-sub">{w("activities")}</h3>
      <div className="su-chips" role="group" aria-label={w("template")}>{[...KINDS, "blank"].map((id) => <AskButton key={id} label={w(id)} ask={w(id === "blank" ? "blankAsk" : "templateAsk")} onYes={() => act(id)} />)}</div>
      <Bar s={s} />
      <p className={sum > s.length ? "su-time-note kit-bad" : "su-time-note"}>{sum > s.length ? <PiWarningBold aria-hidden="true" /> : <PiClockBold aria-hidden="true" />}{w("fits", { sum, all: s.length })}{sum !== s.length && ` · ${sum > s.length ? w("over", { n: sum - s.length }) : w("left", { n: s.length - sum })}`}</p>
      <Rows items={s.activities} max={30} addLabel={w("addActivity")} make={() => ({ id: newId(), name: "", minutes: 5, how: "whole", text: "" })} onChange={(activities) => act("activities", activities)} render={(one, change) => (
        <>
          <div className="kit-row su-activity">
            <input className="tool-input" value={one.name} maxLength={120} aria-label={w("activity")} placeholder={w("activity")} onChange={(event) => change({ ...one, name: event.target.value })} />
            <Step label={w("minutes")} value={one.minutes} min={0} max={240} onChange={(minutes) => change({ ...one, minutes })} />
            <select className="tool-input" value={one.how} aria-label={w("how")} onChange={(event) => change({ ...one, how: event.target.value })}>{HOW.map((id) => <option key={id} value={id}>{w(id)}</option>)}</select>
          </div>
          <textarea className="tool-input" rows={2} value={one.text} maxLength={1500} aria-label={w("doing")} placeholder={w("doing")} onChange={(event) => change({ ...one, text: event.target.value })} />
        </>
      )} />
      <div className="su-fields">{["before", "assessment", "support", "homework"].map((key) => field(key, { area: true, rows: 3 }))}</div>
    </div>
  );
}

const linesOf = (text) => text.split("\n").map((line) => line.trim()).filter(Boolean);
function Sheet({ s, w }) {
  const part = (key) => {
    const lines = linesOf(s[key]);
    // Long texts are cut between lines, so that they can go on over the page.
    return lines.map((line, n) => ({ key: `${key}${n}`, node: <div className="su-plan-part">{n === 0 && <h2>{w(key)}</h2>}{lines.length > 1 ? <p data-point="">{line}</p> : <p>{line}</p>}</div> }));
  };
  let from = 0;
  const blocks = [
    ...part("goals"), ...part("materials"), ...part("before"),
    ...(s.activities.length ? [{ key: "bar", node: <div className="su-plan-part"><h2>{w("activities")}</h2><Bar s={s} print /></div> }] : []),
    ...s.activities.map((one, n) => {
      const begin = from;
      from += one.minutes;
      return { key: one.id, node: <div className="su-plan-row" style={{ "--tone": hues[n % hues.length] }}><div><b>{w("mins", { n: one.minutes })}</b><small>{begin}–{from}</small></div><div><h3>{one.name}</h3>{one.text && <p>{one.text}</p>}</div><small>{w(one.how)}</small></div> };
    }),
    ...part("assessment"), ...part("support"), ...part("homework"),
    ...(s.noteLines ? [{ key: "notes", node: <div className="su-plan-part"><h2>{w("notes")}</h2>{[1, 2, 3].map((n) => <i key={n} className="print-line" />)}</div> }] : []),
  ];
  const facts = [["subject", s.subject], ["grade", s.grade], ["date", s.date], ["teacher", s.teacher]];
  return (
    <Pages><Paper landscape={s.landscape} gap={6} blocks={blocks} foot={`${w("lessonPlan")} · ${s.title}`} head={(
      <div className="su-plan-head"><small>{w("lessonPlan")}</small><h1>{s.title || "\u00a0"}</h1><dl>{facts.map(([key, value]) => <div key={key}><dt>{w(key)}</dt><dd>{value || "\u00a0"}</dd></div>)}<div><dt>{w("seconds")}</dt><dd>{w("mins", { n: s.length })}</dd></div></dl></div>
    )} /></Pages>
  );
}

export default function Lessonplanner() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const edit = s.mode === "edit" && !tool.watching;
  return (
    <Stage tool={tool} keep sheets={!edit} picture={!edit} landscape={s.landscape} controls={["mode"]} title={s.title}>
      <Tabs tool={tool} />
      {edit ? <Edit tool={tool} /> : <Sheet s={s} w={w} />}
    </Stage>
  );
}
