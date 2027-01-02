/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { PiBooksBold, PiCaretDownBold, PiCaretUpBold, PiCheckBold, PiCopyBold, PiFloppyDiskBold, PiImageBold, PiPlusBold, PiTrashBold, PiXBold } from "react-icons/pi";
import "./questions.css";
import Modal from "../../components/Modal";
import { Choice, ClearAll, Field, IconButton, pickPicture, Step, TextField, useKitWords } from "../kit/ui";
import { useWords } from "../kit/useTool";
import { dropFromBank, fromBank, keepInBank, listBank } from "./bank";
import { answerText, blankQuestion, gapsOf, letter, piecesOf, problemOf, readLines, trimmed, TYPES, typeWords } from "./questions";

// How a question is written (QuestionEditor, QuestionsEditor), answered (Ask) and printed
// (PrintQuestion), in every tool and on the students' devices.

export const questionWords = {
  ...Object.fromEntries(Object.entries(typeWords).map(([id, row]) => [`type.${id}`, row])),
  question: ["Soru", "Question"], questions: ["Sorular", "Questions"], add: ["Soru Ekle", "Add Question"], type: ["Soru Türü", "Question Type"], option: ["{n}. Seçenek", "Option {n}"], addOption: ["Seçenek Ekle", "Add Option"],
  right: ["Doğru Cevap", "Right Answer"], yes: ["Doğru", "True"], no: ["Yanlış", "False"], answers: ["Kabul Edilen Cevaplar", "Accepted Answers"], answersHint: ["Her satıra bir cevap yazın. Büyük ve küçük harf fark etmez.", "One answer on each line. Capitals do not matter."],
  number: ["Cevap", "Answer"], tolerance: ["Kabul Edilen Fark", "Accepted Difference"], blankHint: ["Boşlukları köşeli ayraçla yazın: Su [100] derecede [kaynar|buharlaşır].", "Put the gaps in square brackets: Water [boils|evaporates] at [100] degrees."],
  pair: ["{n}. Eş", "Pair {n}"], addPair: ["Eş Ekle", "Add Pair"], item: ["{n}. Öğe", "Item {n}"], addItem: ["Öğe Ekle", "Add Item"], orderHint: ["Doğru sırayla yazın; öğrenciye karışık gösterilir.", "Write them in the right order; the class sees them mixed."],
  group: ["{n}. Grup", "Group {n}"], addGroup: ["Grup Ekle", "Add Group"], picture: ["Resim", "Picture"], noPicture: ["Resmi Kaldır", "Remove Picture"], labelHint: ["Resme dokunarak etiket ekleyin, ardından adını yazın.", "Tap the picture to add a label, then write its name."],
  sample: ["Örnek Cevap", "Sample Answer"], note: ["Açıklama", "Explanation"], hint: ["İpucu", "Hint"], points: ["Puan", "Points"], answer: ["Cevap", "Answer"], yourAnswer: ["Cevabınız", "Your Answer"], choose: ["Seçin…", "Choose…"], up: ["Yukarı", "Up"], down: ["Aşağı", "Down"],
  quick: ["Yapıştır Veya Yaz", "Paste Or Type"], quickHint: ["Her satıra bir soru: “2 + 3 = 5”, “Başkent? = *Ankara | İzmir | Bursa”, “Dünya yuvarlaktır = doğru”.", "One question a line: “2 + 3 = 5”, “Capital? = *Paris | Lyon | Nice”, “The Earth is round = true”."],
  pasteHint: ["Hazır bir testi Word'den ya da bir web sayfasından kopyalayıp buraya yapıştırabilirsiniz. Seçenekler A) B) C) ile başlasın; doğrusu “Cevap: B” satırından, seçeneğin başındaki yıldızdan ya da sondaki cevap anahtarından okunur.", "You can copy a test from Word or a web page and paste it here. Options begin with A) B) C); the right one is read from a line like “Answer: B”, a star before the option, or an answer key at the end."],
  unsure: ["{n} soruda doğru cevap bulunamadı; ilk seçenek doğru sayıldı. Ekledikten sonra kontrol edin.", "No right answer was found for {n} questions; the first option was taken. Please check them after adding."],
  addThese: ["{n} Soruyu Ekle", "Add {n} Questions"], bank: ["Soru Bankası", "Question Bank"], toBank: ["Bankaya Kaydet", "Save To Bank"], kept: ["{n} soru bankaya kaydedildi.", "{n} questions are in the bank."], search: ["Soru Ara", "Search Questions"],
  bankEmpty: ["Bankada bu aramaya uyan soru yok.", "No question in the bank matches."], all: ["Tümü", "All"], addThis: ["Ekle", "Add"], done: ["Tamam", "Done"], missing: ["Eksik", "Unfinished"], remove: ["Sil", "Delete"], open: ["Düzenle", "Edit"],
  "miss.text": ["Soru metni yazılmadı.", "The question has no text."], "miss.options": ["Yeterli seçenek yok.", "There are not enough options."], "miss.answer": ["Doğru cevap belirtilmedi.", "The right answer is missing."], "miss.image": ["Resim eklenmedi.", "There is no picture."],
  noneYet: ["Henüz soru yok. Yukarıdan ekleyin.", "No questions yet. Add one above."],
};
export const useQuestionWords = () => useWords(questionWords);

// --- Answering ----------------------------------------------------------

// A question as `asked()` gives it, and the answer so far. `value` and `onChange` carry the answer
// in the form questions.js `mark()` reads. `right`: the full question, to show what was right.
export function Ask({ q, value, onChange, right: full = null, disabled = false }) {
  const right = full && trimmed(full);
  const w = useQuestionWords();
  const off = disabled || Boolean(right);
  const list = Array.isArray(value) ? value : [];
  const put = (n, next, size) => onChange(Array.from({ length: size }, (_, at) => (at === n ? next : list[at] ?? null)));
  const tone = (good, chosen) => (right ? (good ? { "data-good": "" } : chosen ? { "data-bad": "" } : {}) : {});
  const body = () => {
    if (q.type === "choice") return <div className="ask-options">{q.options.map((text, n) => text && <button key={n} type="button" className="kit-tap" disabled={off} aria-pressed={value === n} {...tone(n === right?.answer, value === n)} onClick={() => onChange(n)}><b>{letter(n)}</b>{text}</button>)}</div>;
    if (q.type === "multi") return <div className="ask-options">{q.options.map((text, n) => text && <button key={n} type="button" className="kit-tap" disabled={off} role="checkbox" aria-checked={list.includes(n)} {...tone(right?.answers.includes(n), list.includes(n))} onClick={() => onChange(list.includes(n) ? list.filter((one) => one !== n) : [...list, n].sort())}><b>{list.includes(n) ? <PiCheckBold aria-hidden="true" /> : letter(n)}</b>{text}</button>)}</div>;
    if (q.type === "truefalse") return <div className="ask-options">{[true, false].map((one) => <button key={String(one)} type="button" className="kit-tap" disabled={off} aria-pressed={value === one} {...tone(one === right?.answer, value === one)} onClick={() => onChange(one)}>{w(one ? "yes" : "no")}</button>)}</div>;
    if (q.type === "blank") {
      let gap = -1;
      const size = q.pieces.filter((piece) => piece.gap).length;
      return <p className="ask-blank">{q.pieces.map((piece, at) => {
        if (!piece.gap) return <span key={at}>{piece.text}</span>;
        gap += 1;
        const n = gap;
        return <input key={at} className="tool-input" value={list[n] ?? ""} disabled={off} maxLength={200} aria-label={w("item", { n: n + 1 })} onChange={(event) => put(n, event.target.value, size)} />;
      })}</p>;
    }
    if (q.type === "match") return <div className="ask-rows">{q.left.map((text, n) => (
      <label key={n}><span>{text}</span>
        <select className="tool-input" disabled={off} value={list[n] ?? ""} onChange={(event) => put(n, event.target.value === "" ? null : Number(event.target.value), q.left.length)}>
          <option value="">{w("choose")}</option>{q.right.map((other, at) => <option key={at} value={q.keys[at]}>{other}</option>)}
        </select></label>))}</div>;
    if (q.type === "order") {
      const order = list.length === q.items.length ? list : q.keys;
      const swap = (a, b) => onChange(order.map((one, n) => (n === a ? order[b] : n === b ? order[a] : one)));
      return <ol className="ask-order">{order.map((key, n) => (
        <li key={key}><b>{n + 1}</b><span>{q.items[q.keys.indexOf(key)]}</span>
          <IconButton Icon={PiCaretUpBold} label={`${w("up")}: ${q.items[q.keys.indexOf(key)]}`} disabled={off || !n} onClick={() => swap(n, n - 1)} />
          <IconButton Icon={PiCaretDownBold} label={`${w("down")}: ${q.items[q.keys.indexOf(key)]}`} disabled={off || n === order.length - 1} onClick={() => swap(n, n + 1)} /></li>))}</ol>;
    }
    if (q.type === "sort") return <div className="ask-rows">{q.items.map((text, n) => (
      <div key={n} role="group" aria-label={text}><span>{text}</span><span className="kit-chips">{q.groups.map((group, at) => <button key={at} type="button" className="ask-chip" disabled={off} aria-pressed={list[q.keys[n]] === at} {...tone(right?.items[q.keys[n]]?.group === at, list[q.keys[n]] === at)} onClick={() => put(q.keys[n], at, q.items.length)}>{group}</button>)}</span></div>))}</div>;
    if (q.type === "label") return <div className="ask-rows">{q.spots.map((_, n) => <label key={n}><b>{n + 1}</b><input className="tool-input" value={list[n] ?? ""} disabled={off} maxLength={200} aria-label={w("item", { n: n + 1 })} onChange={(event) => put(n, event.target.value, q.spots.length)} /></label>)}</div>;
    if (q.type === "open") return <textarea className="tool-input ask-open" rows={4} value={value ?? ""} disabled={off} maxLength={2000} aria-label={w("yourAnswer")} placeholder={w("yourAnswer")} onChange={(event) => onChange(event.target.value)} />;
    return <input className="tool-input ask-short" value={value ?? ""} disabled={off} maxLength={200} inputMode={q.type === "number" ? "decimal" : undefined} aria-label={w("yourAnswer")} placeholder={w("yourAnswer")} onChange={(event) => onChange(event.target.value)} />;
  };
  return (
    <div className="ask">
      {q.type !== "blank" && q.text && <p className="ask-text">{q.text}</p>}
      <Picture q={q} />
      {body()}
      {right && !["choice", "multi", "truefalse"].includes(q.type) && <p className="kit-good">{w("answer")}: {answerText(right, w("yes"), w("no"))}</p>}
      {right?.note && <p className="kit-note">{right.note}</p>}
    </div>
  );
}

function Picture({ q, onPick = null, names = false }) {
  if (!q.image) return null;
  const pick = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    onPick({ x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height });
  };
  return (
    <div className="ask-picture">
      <span onClick={onPick ? pick : undefined} style={onPick ? { cursor: "crosshair" } : undefined}>
        <img src={q.image} alt="" draggable="false" />
        {q.spots?.map((spot, n) => <i key={n} style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%` }}>{n + 1}{names && spot.text ? ` ${spot.text}` : ""}</i>)}
      </span>
    </div>
  );
}

// The same question on paper. `solved`: with its answer, for the answer key.
export function PrintQuestion({ q: full, n = null, solved = false, points = false, mixed = null }) {
  const w = useQuestionWords();
  const q = trimmed(full);
  const keys = mixed ?? [];
  const line = <span className="print-line" />;
  const text = q.type === "blank" ? piecesOf(q.text).map((piece, at) => (piece.answers ? (solved ? <u key={at}>{piece.answers[0]}</u> : <span key={at} className="print-gap" />) : <span key={at}>{piece.text}</span>)) : q.text;
  return (
    <div className="print-question">
      {n !== null && <b className="print-number">{n}.</b>}
      <div>
        <p className="print-text">{text}{points && q.points ? <small> ({q.points})</small> : null}</p>
        <Picture q={q} names={solved} />
        {(q.type === "choice" || q.type === "multi") && <ul className="print-options">{q.options.map((option, at) => option && <li key={at} data-right={(solved && (q.type === "choice" ? q.answer === at : q.answers.includes(at))) || undefined}><i>{letter(at)}</i>{option}</li>)}</ul>}
        {q.type === "truefalse" && <ul className="print-options">{[true, false].map((one) => <li key={String(one)} data-right={(solved && q.answer === one) || undefined}><i />{w(one ? "yes" : "no")}</li>)}</ul>}
        {(q.type === "short" || q.type === "number") && (solved ? <p><u>{answerText(q, "", "")}</u></p> : line)}
        {q.type === "open" && (solved ? <p>{q.sample}</p> : <>{line}{line}{line}</>)}
        {q.type === "label" && !solved && <div className="print-two">{q.spots.map((_, at) => <span key={at}>{at + 1}. {line}</span>)}</div>}
        {q.type === "match" && (solved ? <p>{answerText(q)}</p> : <div className="print-match"><ol>{q.pairs.map((pair, at) => <li key={at}>{pair.a}</li>)}</ol><ul>{(keys.length === q.pairs.length ? keys : q.pairs.map((_, at) => at)).map((at) => <li key={at}>{q.pairs[at].b}</li>)}</ul></div>)}
        {q.type === "order" && (solved ? <p>{answerText(q)}</p> : <ul className="print-boxes">{(keys.length === q.items.length ? keys : q.items.map((_, at) => at)).map((at) => <li key={at}><i />{q.items[at]}</li>)}</ul>)}
        {q.type === "sort" && (solved ? <p>{answerText(q)}</p> : <><p className="print-words">{(keys.length === q.items.length ? keys : q.items.map((_, at) => at)).map((at) => <span key={at}>{q.items[at].text}</span>)}</p><table><thead><tr>{q.groups.map((group, at) => <th key={at}>{group}</th>)}</tr></thead><tbody><tr>{q.groups.map((_, at) => <td key={at} style={{ height: 80 }} />)}</tr></tbody></table></>)}
      </div>
    </div>
  );
}

// --- Writing ------------------------------------------------------------

const replace = (list, n, value) => list.map((old, at) => (at === n ? value : old));
const without = (list, n) => list.filter((_, at) => at !== n);

export function QuestionEditor({ q, onChange }) {
  const w = useQuestionWords();
  const k = useKitWords();
  const put = (patch) => onChange({ ...q, ...patch });
  const row = (key, value, label, change, remove, before = null) => (
    <div key={key} className="qe-row">{before}<input className="tool-input" value={value} maxLength={400} aria-label={label} placeholder={label} onChange={(event) => change(event.target.value)} />{remove && <IconButton Icon={PiXBold} label={`${w("remove")}: ${label}`} onClick={remove} />}</div>
  );
  const add = (label, onClick) => <button type="button" className="chip kit-add" onClick={onClick}><PiPlusBold aria-hidden="true" />{label}</button>;
  const setOptions = (n) => {
    const gone = (at) => (at === n ? null : at > n ? at - 1 : at);
    put(q.type === "choice" ? { options: without(q.options, n), answer: gone(q.answer) ?? 0 } : { options: without(q.options, n), answers: q.answers.map(gone).filter((at) => at !== null) });
  };
  return (
    <div className="qe">
      <TextField label={w("question")} area rows={2} max={2000} value={q.text} onChange={(text) => put({ text })} />
      {q.type === "blank" && <p className="tool-hint">{w("blankHint")}{gapsOf(q).length ? ` (${gapsOf(q).length})` : ""}</p>}
      {(q.type === "choice" || q.type === "multi") && <>
        {q.options.map((text, n) => {
          const on = q.type === "choice" ? q.answer === n : q.answers.includes(n);
          const mark = <button type="button" className="qe-mark" role={q.type === "choice" ? "radio" : "checkbox"} aria-checked={on} aria-label={`${w("right")}: ${letter(n)}`} title={w("right")} onClick={() => put(q.type === "choice" ? { answer: n } : { answers: on ? q.answers.filter((one) => one !== n) : [...q.answers, n].sort() })}>{on ? <PiCheckBold aria-hidden="true" /> : letter(n)}</button>;
          return row(n, text, w("option", { n: n + 1 }), (next) => put({ options: replace(q.options, n, next) }), q.options.length > 2 && (() => setOptions(n)), mark);
        })}
        {q.options.length < 8 && add(w("addOption"), () => put({ options: [...q.options, ""] }))}
      </>}
      {q.type === "truefalse" && <Choice label={w("right")} value={q.answer ? 1 : 0} options={[{ id: 1, label: w("yes") }, { id: 0, label: w("no") }]} onChange={(n) => put({ answer: n === 1 })} />}
      {q.type === "short" && <><TextField label={w("answers")} area rows={2} value={q.answers.join("\n")} onChange={(text) => put({ answers: text.split("\n").slice(0, 10) })} /><p className="tool-hint">{w("answersHint")}</p></>}
      {q.type === "number" && <div className="kit-row">{["answer", "tolerance"].map((key) => <Field key={key} label={w(key === "answer" ? "number" : "tolerance")}><input className="tool-input" type="number" step="any" min={key === "tolerance" ? 0 : undefined} value={q[key]} onChange={(event) => put({ [key]: event.target.value === "" ? 0 : Number(event.target.value) })} /></Field>)}</div>}
      {q.type === "match" && <>
        {q.pairs.map((pair, n) => <div key={n} className="qe-row">{["a", "b"].map((side) => <input key={side} className="tool-input" value={pair[side]} maxLength={300} aria-label={`${w("pair", { n: n + 1 })} ${side.toUpperCase()}`} placeholder={`${w("pair", { n: n + 1 })} ${side.toUpperCase()}`} onChange={(event) => put({ pairs: replace(q.pairs, n, { ...pair, [side]: event.target.value }) })} />)}{q.pairs.length > 2 && <IconButton Icon={PiXBold} label={`${w("remove")}: ${w("pair", { n: n + 1 })}`} onClick={() => put({ pairs: without(q.pairs, n) })} />}</div>)}
        {q.pairs.length < 12 && add(w("addPair"), () => put({ pairs: [...q.pairs, { a: "", b: "" }] }))}
      </>}
      {q.type === "order" && <>
        <p className="tool-hint">{w("orderHint")}</p>
        {q.items.map((text, n) => row(n, text, w("item", { n: n + 1 }), (next) => put({ items: replace(q.items, n, next) }), q.items.length > 2 && (() => put({ items: without(q.items, n) }))))}
        {q.items.length < 12 && add(w("addItem"), () => put({ items: [...q.items, ""] }))}
      </>}
      {q.type === "sort" && <>
        {q.groups.map((text, n) => row(`g${n}`, text, w("group", { n: n + 1 }), (next) => put({ groups: replace(q.groups, n, next) }), q.groups.length > 2 && (() => put({ groups: without(q.groups, n), items: q.items.map((item) => ({ ...item, group: item.group === n ? 0 : item.group > n ? item.group - 1 : item.group })) }))))}
        {q.groups.length < 5 && add(w("addGroup"), () => put({ groups: [...q.groups, ""] }))}
        {q.items.map((item, n) => row(`i${n}`, item.text, w("item", { n: n + 1 }), (text) => put({ items: replace(q.items, n, { ...item, text }) }), q.items.length > 2 && (() => put({ items: without(q.items, n) })),
          <select className="tool-input qe-group" aria-label={w("group", { n: "" })} value={item.group} onChange={(event) => put({ items: replace(q.items, n, { ...item, group: Number(event.target.value) }) })}>{q.groups.map((group, at) => <option key={at} value={at}>{group || w("group", { n: at + 1 })}</option>)}</select>))}
        {q.items.length < 24 && add(w("addItem"), () => put({ items: [...q.items, { text: "", group: 0 }] }))}
      </>}
      {q.type === "label" && <>
        <p className="tool-hint">{w("labelHint")}</p>
        <Picture q={q} onPick={(spot) => q.spots.length < 20 && put({ spots: [...q.spots, { ...spot, text: "" }] })} />
        {q.spots.map((spot, n) => row(n, spot.text, w("item", { n: n + 1 }), (text) => put({ spots: replace(q.spots, n, { ...spot, text }) }), () => put({ spots: without(q.spots, n) }), <b>{n + 1}</b>))}
      </>}
      {q.type === "open" && <TextField label={w("sample")} area rows={2} value={q.sample} max={2000} onChange={(sample) => put({ sample })} />}
      {q.type !== "label" && <Picture q={q} />}
      <div className="kit-controls">
        <Step label={w("points")} value={q.points} min={0} max={100} onChange={(points) => put({ points })} />
        <button type="button" className="chip" onClick={() => pickPicture(k, (image) => put({ image }))}><PiImageBold aria-hidden="true" />{w("picture")}</button>
        {q.image && <button type="button" className="chip" onClick={() => put(q.type === "label" ? { image: null, spots: [] } : { image: undefined })}><PiTrashBold aria-hidden="true" />{w("noPicture")}</button>}
      </div>
      <div className="kit-row">
        <TextField label={w("hint")} value={q.hint ?? ""} max={400} onChange={(hint) => put({ hint })} />
        <TextField label={w("note")} value={q.note ?? ""} max={600} onChange={(note) => put({ note })} />
      </div>
    </div>
  );
}

function Bank({ onAdd, onClose, types }) {
  const w = useQuestionWords();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [list, setList] = useState([]);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let gone = false;
    listBank({ search, type: type === "all" ? null : type, lang: document.documentElement.lang }).then((found) => { if (!gone) setList(found.filter((q) => types.includes(q.type))); });
    return () => { gone = true; };
  }, [search, type, version, types]);
  return (
    <Modal title={w("bank")} onClose={onClose}>
      <TextField label={w("search")} value={search} onChange={setSearch} />
      <Choice label={w("type")} value={type} onChange={setType} options={[{ id: "all", label: w("all") }, ...types.map((id) => ({ id, label: w(`type.${id}`) }))]} />
      {!list.length && <p className="kit-empty">{w("bankEmpty")}</p>}
      <ul className="kit-works">{list.slice(0, 100).map((q) => <li key={q.id}><span className="kit-work-name"><b>{q.text || w(`type.${q.type}`)}</b><small>{w(`type.${q.type}`)}{q.subject ? ` · ${q.subject}` : ""}</small></span><button type="button" className="chip" onClick={() => onAdd([fromBank(q)])}>{w("addThis")}</button><IconButton Icon={PiTrashBold} label={w("remove")} onClick={() => dropFromBank(q.id).then(() => setVersion(version + 1))} /></li>)}</ul>
    </Modal>
  );
}

// A whole set of questions: adding by type, by quick lines or from the bank; one open at a time.
// `extra`: more ways to get questions, beside its own.
export function QuestionsEditor({ questions, onChange, types = TYPES, max = 100, subject = "", lang = "en", extra = null }) {
  const w = useQuestionWords();
  const k = useKitWords();
  const [open, setOpen] = useState(null);
  const [type, setType] = useState(types[0]);
  const [panel, setPanel] = useState(null);
  const [lines, setLines] = useState("");
  const read = useMemo(() => readLines(lines, lang).filter((q) => types.includes(q.type)), [lines, lang, types]);
  const unsure = read.filter((q) => q.unsure).length;
  const room = max - questions.length;
  // A question just added may open far below: it comes into sight, ready to be written.
  const list = useRef(null);
  const [added, setAdded] = useState(null);
  useEffect(() => {
    if (!added) return;
    const row = list.current?.querySelector("[data-open]");
    row?.scrollIntoView({ block: "nearest" });
    row?.querySelector(".qe textarea")?.focus({ preventScroll: true });
  }, [added]);
  const add = (more) => {
    const taken = more.slice(0, room);
    if (!taken.length) return;
    onChange([...questions, ...taken]);
    if (taken.length === 1) { setOpen(taken[0].id); setAdded(taken[0].id); }
  };
  const again = (q, n) => {
    const copy = fromBank(q);
    if (!copy || room <= 0) return;
    onChange([...questions.slice(0, n + 1), copy, ...questions.slice(n + 1)]);
    setOpen(copy.id);
    setAdded(copy.id);
  };
  const swap = (a, b) => onChange(questions.map((old, n) => (n === a ? questions[b] : n === b ? questions[a] : old)));
  return (
    <div className="qs" role="group" aria-label={w("questions")}>
      <div className="kit-controls">
        <Choice label={w("type")} value={type} onChange={setType} options={types.map((id) => ({ id, label: w(`type.${id}`) }))} />
        <button type="button" className="primary-button" disabled={room <= 0} onClick={() => add([blankQuestion(type)])}><PiPlusBold aria-hidden="true" />{w("add")}</button>
        <button type="button" className="chip" aria-expanded={panel === "quick"} onClick={() => setPanel(panel === "quick" ? null : "quick")}>{w("quick")}</button>
        <button type="button" className="chip" onClick={() => setPanel("bank")}><PiBooksBold aria-hidden="true" />{w("bank")}</button>
        {extra}
        {questions.length > 0 && <button type="button" className="chip" onClick={async () => toast.success(w("kept", { n: await keepInBank(questions.filter((q) => !problemOf(q)), subject) }))}><PiFloppyDiskBold aria-hidden="true" />{w("toBank")}</button>}
        {questions.length > 2 && <ClearAll onYes={() => { onChange([]); setOpen(null); }} />}
      </div>
      {panel === "quick" && <div className="kit-card"><TextField label={w("quick")} area rows={6} max={40000} value={lines} onChange={setLines} /><p className="tool-hint">{w("quickHint")}</p><p className="tool-hint">{w("pasteHint")}</p>{unsure > 0 && <p className="qs-unsure" role="status">{w("unsure", { n: unsure })}</p>}<button type="button" className="primary-button" disabled={!read.length} onClick={() => { add(read.map(({ unsure: open_, ...q }) => { void open_; return q; })); setLines(""); setPanel(null); }}>{w("addThese", { n: read.length })}</button></div>}
      {panel === "bank" && <Bank types={types} onAdd={add} onClose={() => setPanel(null)} />}
      {!questions.length && <p className="kit-empty">{w("noneYet")}</p>}
      <ol className="qs-list" ref={list}>
        {questions.map((q, n) => {
          const problem = problemOf(q);
          return (
            <li key={q.id} data-open={open === q.id || undefined}>
              <div className="qs-head">
                <button type="button" className="qs-title" aria-expanded={open === q.id} onClick={() => setOpen(open === q.id ? null : q.id)}><b>{n + 1}</b><span><span>{q.text || w(`type.${q.type}`)}</span><small>{w(`type.${q.type}`)}{problem && <em> · {w(`miss.${problem}`)}</em>}</small></span></button>
                <IconButton Icon={PiCaretUpBold} data-move="" label={`${w("up")}: ${n + 1}`} disabled={!n} onClick={() => swap(n, n - 1)} />
                <IconButton Icon={PiCaretDownBold} data-move="" label={`${w("down")}: ${n + 1}`} disabled={n === questions.length - 1} onClick={() => swap(n, n + 1)} />
                <IconButton Icon={PiTrashBold} label={`${w("remove")}: ${n + 1}`} onClick={() => onChange(without(questions, n))} />
              </div>
              {open === q.id && (
                <>
                  <QuestionEditor q={q} onChange={(next) => onChange(replace(questions, n, next))} />
                  <p className="qs-foot">
                    <button type="button" className="chip" disabled={room <= 0} onClick={() => again(q, n)}><PiCopyBold aria-hidden="true" />{k("copy")}</button>
                    <button type="button" className="secondary-button" onClick={() => setOpen(null)}><PiCheckBold aria-hidden="true" />{w("done")}</button>
                  </p>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
