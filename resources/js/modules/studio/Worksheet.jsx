/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useState } from "react";
import { PiArticleBold, PiFileDashedBold, PiGridFourBold, PiImageBold, PiListChecksBold, PiRowsBold, PiSquareBold, PiTableBold, PiTagBold, PiTextHBold } from "react-icons/pi";
import { AskButton, Choice, NameLines, newId, Paper, pickPicture, Rows, Stage, Step, TextField, useKitWords } from "../kit/ui";
import useTool from "../kit/useTool";
import { exampleQuestions } from "./examples";
import { common, Pages, Sized, sized, Tabs, TakeQuestions } from "./parts";
import { PrintQuestion, QuestionsEditor } from "./QuestionViews";
import { answerText, asked, cleanQuestions } from "./questions";
import { goodSeed, hash, newSeed, rng } from "./seeded";
import { askable, paragraphs } from "./session";

const words = {
  ...common,
  school: ["Okul", "School"], intro: ["Yönerge", "Instructions"], lines: ["Ad Ve Tarih Satırı", "Name And Date Line"], showPoints: ["Puanları Yaz", "Print Points"], columns1: ["Tek Sütun", "One Column"], columns2: ["İki Sütun", "Two Columns"],
  addPart: ["Bölüm Ekle", "Add A Part"], heading: ["Başlık", "Heading"], text: ["Metin", "Text"], questions: ["Sorular", "Questions"], picture: ["Resim", "Picture"], table: ["Tablo", "Table"], words: ["Kelime Kutusu", "Word Box"], write: ["Yazı Satırları", "Writing Lines"], squares: ["Kareli Alan", "Squared Area"], space: ["Boş Alan", "Empty Space"], break: ["Yeni Sayfa", "New Page"],
  box: ["Çerçeve İçinde", "In A Frame"], caption: ["Resim Altı Yazısı", "Caption"], choosePicture: ["Resim Seç", "Choose Picture"], wordsHint: ["Kelimeleri virgülle ayırın.", "Put commas between the words."], tableHint: ["Her satır tablonun bir satırıdır; hücreleri | ile ayırın. Boş hücre için arada boşluk bırakın.", "Each line is a row; put | between the cells. Leave an empty cell blank."], firstRow: ["İlk Satır Başlık", "First Row Is A Header"],
  many: ["Satır", "Rows"], open: ["Soruları Düzenle", "Edit Questions"], shut: ["Kapat", "Close"], count: ["{n} soru", "{n} questions"], template: ["Şablon", "Template"], sheet: ["Çalışma Kâğıdı", "Worksheet"], exam: ["Sınav Kâğıdı", "Exam Paper"], activity: ["Etkinlik Kâğıdı", "Activity Sheet"], templateAsk: ["Kâğıttaki her şey bu şablonla değişsin mi?", "Replace everything on the sheet with this template?"],
  total: ["Toplam: {n} puan", "Total: {n} points"], breakNote: ["Buradan sonrası yeni sayfada başlar.", "What follows starts on a new page."], nothing: ["Kâğıt boş. Düzenle görünümünden bölüm ekleyin.", "The sheet is empty. Add parts in the Edit view."],
};
const PARTS = { heading: PiTextHBold, text: PiArticleBold, questions: PiListChecksBold, picture: PiImageBold, table: PiTableBold, words: PiTagBold, write: PiRowsBold, squares: PiGridFourBold, space: PiSquareBold, break: PiFileDashedBold };
const SIZES = ["small", "medium", "large"];
const imageOf = (url) => (typeof url === "string" && /^data:image\/(png|jpeg|webp|gif);base64,/.test(url) && url.length < 800000 ? url : null);
const blank = { heading: { text: "" }, text: { text: "", box: false }, questions: { questions: [] }, picture: { image: null, text: "", size: "medium" }, table: { text: " | | \n | | ", head: true }, words: { text: "" }, write: { rows: 4 }, squares: { rows: 6 }, space: { rows: 3 }, break: {} };
const part = (type, rest) => ({ id: newId(), type, ...blank[type], ...rest });
function cleanPart(one) {
  if (!one || !blank[one.type]) return null;
  const out = { id: typeof one.id === "string" ? one.id.slice(0, 40) : newId(), type: one.type };
  if ("text" in blank[one.type]) out.text = String(one.text ?? "").slice(0, 8000);
  if ("rows" in blank[one.type]) out.rows = Number.isInteger(one.rows) ? Math.min(30, Math.max(1, one.rows)) : 4;
  if (one.type === "text") out.box = one.box === true;
  if (one.type === "table") out.head = one.head === true;
  if (one.type === "questions") out.questions = cleanQuestions(one.questions);
  if (one.type === "picture") Object.assign(out, { image: imageOf(one.image), size: SIZES.includes(one.size) ? one.size : "medium" });
  return out;
}
const makers = {
  sheet(tr, lang) {
    const [choice, truth, gaps, , match, , number] = exampleQuestions("quiz", lang);
    return { title: tr ? "Genel Tekrar Çalışması" : "Review Worksheet", intro: tr ? "Soruları dikkatle okuyup cevaplayın." : "Read each question carefully and answer it.", showPoints: false, parts: [
      part("heading", { text: tr ? "A. Bilgi Soruları" : "A. What Do You Know?" }), part("questions", { questions: [choice, truth, gaps] }), part("heading", { text: tr ? "B. Eşleştirme Ve İşlem" : "B. Matching And Maths" }), part("questions", { questions: [match, number] }),
      part("heading", { text: tr ? "C. Yazma" : "C. Writing" }), part("text", { text: tr ? "En sevdiğiniz hayvanı birkaç cümleyle anlatın." : "Describe your favourite animal in a few sentences." }), part("write", { rows: 4 }),
    ] };
  },
  exam(tr, lang) {
    return { title: tr ? "1. Dönem Sınavı" : "Term 1 Exam", intro: tr ? "Süre 40 dakikadır. Her sorunun puanı yanında yazar." : "You have 40 minutes. The points are beside each question.", showPoints: true, parts: [part("questions", { questions: exampleQuestions("quiz", lang).map((q) => ({ ...q, points: 10 })) })] };
  },
  activity(tr) {
    return { title: tr ? "Gözlem Etkinliği" : "Observation Activity", intro: tr ? "Okul bahçesinde gördüğünüz canlıları inceleyin." : "Look closely at the living things in the school garden.", showPoints: false, parts: [
      part("words", { text: tr ? "ağaç, karınca, kuş, çiçek, kelebek" : "tree, ant, bird, flower, butterfly" }), part("table", { text: tr ? "Canlı | Nerede gördüm? | Ne yapıyordu?\n | | \n | | \n | | " : "Living thing | Where was it? | What was it doing?\n | | \n | | \n | | " }),
      part("text", { text: tr ? "Gördüklerinizden birini çizin." : "Draw one of the things you saw.", box: false }), part("squares", { rows: 10 }),
    ] };
  },
};
const LOOK = { school: "", lines: true, columns: 1, size: "medium", landscape: false, key: true };

export const def = {
  id: "worksheet",
  words,
  initial: (lang) => ({ lang: lang === "tr" ? "tr" : "en", mode: "paper", seed: newSeed(), ...LOOK, ...makers.sheet(lang === "tr", lang) }),
  check(s) {
    if (!Array.isArray(s.parts) || typeof s.title !== "string" || typeof s.intro !== "string" || typeof s.school !== "string" || !SIZES.includes(s.size) || !goodSeed(s.seed)) return null;
    return {
      lang: s.lang === "tr" ? "tr" : "en", mode: s.mode === "edit" ? "edit" : "paper", seed: s.seed, school: s.school.slice(0, 120), lines: s.lines === true, columns: s.columns === 2 ? 2 : 1, size: s.size, landscape: s.landscape === true, key: s.key === true,
      title: s.title.slice(0, 200), intro: s.intro.slice(0, 1000), showPoints: s.showPoints === true, parts: s.parts.slice(0, 60).map(cleanPart).filter(Boolean),
    };
  },
  reduce(s, action, value) {
    const put = (good) => (good && value !== s[action] ? { ...s, [action]: value } : s);
    switch (action) {
      case "mode": return put(["edit", "paper"].includes(value));
      case "title": case "intro": case "school": return put(typeof value === "string" && value.length <= 1000);
      case "parts": return Array.isArray(value) ? { ...s, parts: value.slice(0, 60).map(cleanPart).filter(Boolean) } : s;
      case "add": return blank[value] && s.parts.length < 60 ? { ...s, parts: [...s.parts, part(value)] } : s;
      case "sheet": case "exam": case "activity": return { ...s, ...makers[action](s.lang === "tr", s.lang) };
      case "columns": return put(value === 1 || value === 2);
      case "size": return put(SIZES.includes(value));
      case "lines": case "showPoints": case "landscape": case "key": return put(typeof value === "boolean");
      default: return s;
    }
  },
  controls: (s, w) => {
    const toggle = (id) => ({ id, type: "toggle", label: w(id), value: s[id] });
    return [
      { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["paper", "edit"].map((id) => ({ id, label: w(id) })) },
      { id: "columns", type: "choice", label: w("columns"), value: s.columns, options: [1, 2].map((id) => ({ id, label: w(`columns${id}`) })) }, { id: "size", type: "choice", label: w("size"), value: s.size, options: SIZES.map((id) => ({ id, label: w(id) })) },
      toggle("lines"), toggle("showPoints"), toggle("landscape"), toggle("key"),
    ];
  },
  quiet: ["mode"],
  secret: true,
  // The class sees the sheet without its key. What tells an answer is taken out of each question.
  view: (s) => ({ ...s, mode: "paper", key: false, parts: s.parts.map((one) => (one.type === "questions" ? { ...one, questions: askable(one.questions).map((q) => hidden(q, s.seed)) } : one)) }),
};
// A question that still prints the same, with nothing in it that says what is right.
const keysOf = (q, seed) => asked(q, rng(seed + hash(q.id))).keys;
export function hidden(q, seed) {
  const { note, hint, ...rest } = q;
  void note; void hint;
  const order = keysOf(q, seed);
  if (q.type === "choice") return { ...rest, answer: 0 };
  if (q.type === "multi") return { ...rest, answers: [] };
  if (q.type === "truefalse") return { ...rest, answer: false };
  if (q.type === "short") return { ...rest, answers: [] };
  if (q.type === "number") return { ...rest, answer: 0, tolerance: 0 };
  if (q.type === "open") return { ...rest, sample: "" };
  if (q.type === "blank") return { ...rest, text: q.text.replace(/\[([^[\]]+)\]/g, (all, inside) => (inside.split("|").some((one) => one.trim()) ? "[?]" : all)) };
  if (q.type === "label") return { ...rest, spots: q.spots.map((spot) => ({ ...spot, text: "?" })) };
  const full = { match: "pairs", order: "items", sort: "items" }[q.type];
  const rows = asked(q, rng(seed + hash(q.id)));
  // Already in the order of the paper: `mixed` tells Sheets to leave it so.
  if (q.type === "match") return { ...rest, [full]: rows.left.map((a, n) => ({ a, b: rows.right[n] })), tags: ["mixed"] };
  if (q.type === "order") return { ...rest, [full]: rows.items, tags: ["mixed"] };
  return order ? { ...rest, [full]: rows.items.map((text) => ({ text, group: 0 })), tags: ["mixed"] } : rest;
}

function cells(text) {
  const rows = text.split("\n").map((line) => line.split("|").map((cell) => cell.trim())).slice(0, 60);
  const wide = Math.min(10, Math.max(1, ...rows.map((row) => row.length)));
  return rows.map((row) => Array.from({ length: wide }, (_, n) => row[n] ?? ""));
}
const Squares = ({ rows }) => <svg className="su-squares" viewBox={`0 0 680 ${rows * 20}`}><path d={`${Array.from({ length: rows + 1 }, (_, n) => `M0 ${n * 20}H680`).join("")}${Array.from({ length: 35 }, (_, n) => `M${n * 20} 0V${rows * 20}`).join("")}`} stroke="#9ca3af" strokeWidth=".7" fill="none" /></svg>;

// The blocks of each run of pages; a "new page" part begins another run.
function blocksOf(s) {
  const runs = [[]];
  // A heading goes with what follows it: never alone at the foot of a page.
  let heading = null;
  const flush = () => { if (heading) runs[runs.length - 1].push(heading); heading = null; };
  const put = (key, node) => { runs[runs.length - 1].push(heading ? { key: `${heading.key}+${key}`, node: <div className="su-with-heading">{heading.node}{node}</div> } : { key, node }); heading = null; };
  let number = 0;
  for (const one of s.parts) {
    if (one.type === "break") { flush(); if (runs[runs.length - 1].length) runs.push([]); }
    else if (one.type === "heading") { if (one.text.trim()) { flush(); heading = { key: one.id, node: <h2 className="su-sheet-heading">{one.text}</h2> }; } }
    else if (one.type === "text") paragraphs(one.text).forEach((line, n) => put(`${one.id}-${n}`, <p className={one.box ? "su-sheet-box" : "su-sheet-text"}>{line.text}</p>));
    else if (one.type === "questions") for (const q of askable(one.questions)) { number += 1; put(`${one.id}-${q.id}`, <PrintQuestion q={q} n={number} points={s.showPoints} mixed={q.tags?.includes("mixed") ? null : keysOf(q, s.seed)} />); }
    else if (one.type === "picture") { if (one.image) put(one.id, <figure className="su-sheet-picture" data-size={one.size}><img src={one.image} alt="" />{one.text && <figcaption>{one.text}</figcaption>}</figure>); }
    else if (one.type === "words") { const list = one.text.split(/[,\n]/).map((word) => word.trim()).filter(Boolean); if (list.length) put(one.id, <p className="print-words su-sheet-words">{list.map((word, n) => <span key={n}>{word}</span>)}</p>); }
    else if (one.type === "table") {
      const rows = cells(one.text);
      const head = one.head ? rows[0] : null;
      const body = one.head ? rows.slice(1) : rows;
      for (let from = 0; from < Math.max(1, body.length); from += 12) put(`${one.id}-${from}`, <table className="su-sheet-table">{head && <thead><tr>{head.map((cell, n) => <th key={n}>{cell}</th>)}</tr></thead>}<tbody>{body.slice(from, from + 12).map((row, n) => <tr key={n}>{row.map((cell, c) => <td key={c}>{cell || "\u00a0"}</td>)}</tr>)}</tbody></table>);
    } else if (one.type === "write") for (let n = 0; n < one.rows; n += 1) put(`${one.id}-${n}`, <span className="print-line" />);
    else if (one.type === "squares") put(one.id, <Squares rows={one.rows} />);
    else if (one.type === "space") put(one.id, <div style={{ height: one.rows * 26 }} />);
  }
  flush();
  return runs.filter((run, n) => run.length || n === 0);
}

function Sheets({ tool }) {
  const { state: s, w } = tool;
  const runs = blocksOf(s);
  const all = s.parts.flatMap((one) => (one.type === "questions" ? askable(one.questions) : []));
  if (!runs[0].length && !s.title) return <p className="kit-empty">{w("nothing")}</p>;
  const head = <>{s.school && <p className="su-sheet-school">{s.school}</p>}{s.lines && <NameLines />}<div className="su-head-row"><h1>{s.title}</h1>{s.showPoints && all.length > 0 && <p>{w("total", { n: all.reduce((sum, q) => sum + q.points, 0) })}</p>}</div>{s.intro && <p className="su-paper-sub">{s.intro}</p>}</>;
  return (
    <Pages>
      {runs.map((blocks, n) => <Paper key={n} columns={s.columns} landscape={s.landscape} gap={16} head={n === 0 ? <Sized size={s.size}>{head}</Sized> : null} foot={s.title || " "} blocks={sized(s.size, blocks)} />)}
      {s.key && !tool.watching && all.length > 0 && <Paper landscape={s.landscape} gap={8} foot={`${s.title} · ${w("key")}`} head={<><h1>{w("key")}</h1><p className="su-paper-sub">{s.title}</p></>} blocks={sized(s.size, all.map((q, n) => ({ key: `${q.id}-${n}`, node: <p className="su-key"><b>{n + 1}.</b><span>{answerText(q, w("correct"), w("wrong"))}{q.note ? <small>{q.note}</small> : null}</span></p> })))} />}
    </Pages>
  );
}

function Part({ one, change, tool }) {
  const { w, lang } = tool;
  const k = useKitWords();
  const [open, setOpen] = useState(false);
  const Icon = PARTS[one.type];
  const put = (patch) => change({ ...one, ...patch });
  const text = (rest) => <textarea className="tool-input" rows={3} maxLength={8000} value={one.text} aria-label={w(one.type)} onChange={(event) => put({ text: event.target.value })} {...rest} />;
  return (
    <>
      <p className="su-part"><Icon aria-hidden="true" /><b>{w(one.type)}</b>{one.type === "questions" && <span>{w("count", { n: one.questions.length })}</span>}</p>
      {one.type === "heading" && <input className="tool-input" value={one.text} maxLength={200} aria-label={w("heading")} onChange={(event) => put({ text: event.target.value })} />}
      {one.type === "text" && <>{text()}<div><button type="button" className="chip" role="switch" aria-checked={one.box} aria-pressed={one.box} onClick={() => put({ box: !one.box })}>{w("box")}</button></div></>}
      {one.type === "words" && <>{text({ rows: 2 })}<p className="tool-hint">{w("wordsHint")}</p></>}
      {one.type === "table" && <>{text({ rows: 4 })}<p className="tool-hint">{w("tableHint")}</p><div><button type="button" className="chip" role="switch" aria-checked={one.head} aria-pressed={one.head} onClick={() => put({ head: !one.head })}>{w("firstRow")}</button></div></>}
      {"rows" in one && <Step label={w("many")} value={one.rows} min={1} max={30} onChange={(rows) => put({ rows })} />}
      {one.type === "break" && <p className="tool-hint">{w("breakNote")}</p>}
      {one.type === "picture" && <div className="kit-controls">{one.image && <img className="su-thumb" src={one.image} alt="" />}<button type="button" className="chip" onClick={() => pickPicture(k, (image) => put({ image }))}><PiImageBold aria-hidden="true" />{w("choosePicture")}</button>{one.image && <><Choice label={w("size")} value={one.size} options={SIZES.map((id) => ({ id, label: w(id) }))} onChange={(size) => put({ size })} /><TextField label={w("caption")} max={200} value={one.text} onChange={(caption) => put({ text: caption })} /></>}</div>}
      {one.type === "questions" && (
        <>
          <div className="su-chips"><button type="button" className="chip" aria-expanded={open} onClick={() => setOpen(!open)}>{w(open ? "shut" : "open")}</button><TakeQuestions lang={lang} onPick={(more, instead) => put({ questions: [...(instead ? [] : one.questions), ...more] })} /></div>
          {(open || !one.questions.length) && <QuestionsEditor lang={lang} questions={one.questions} onChange={(questions) => put({ questions })} />}
        </>
      )}
    </>
  );
}
function Edit({ tool }) {
  const { state: s, act, w } = tool;
  return (
    <div className="su-form">
      <div className="su-chips" role="group" aria-label={w("template")}>{Object.keys(makers).map((id) => <AskButton key={id} label={w(id)} ask={w("templateAsk")} onYes={() => act(id)} />)}</div>
      <div className="su-fields"><TextField label={w("title")} max={200} value={s.title} onChange={(value) => act("title", value)} /><TextField label={w("school")} max={120} value={s.school} onChange={(value) => act("school", value)} /></div>
      <TextField label={w("intro")} max={1000} value={s.intro} onChange={(value) => act("intro", value)} />
      <Rows clear items={s.parts} onChange={(parts) => act("parts", parts)} render={(one, change) => <Part one={one} change={change} tool={tool} />} />
      <div className="su-box"><p className="kit-label">{w("addPart")}</p><div className="su-chips">{Object.entries(PARTS).map(([id, Icon]) => <button key={id} type="button" className="chip" onClick={() => act("add", id)}><Icon aria-hidden="true" />{w(id)}</button>)}</div></div>
    </div>
  );
}

export default function Worksheet() {
  const tool = useTool(def);
  const { state: s } = tool;
  const edit = s.mode === "edit" && !tool.watching;
  return (
    <Stage tool={tool} keep sheets={!edit} picture={!edit} landscape={s.landscape} controls={["mode"]} title={s.title}>
      <Tabs tool={tool} />
      {edit ? <Edit tool={tool} /> : <Sheets tool={tool} />}
    </Stage>
  );
}
