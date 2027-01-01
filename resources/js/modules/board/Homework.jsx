/* eslint-disable react-refresh/only-export-components */
import { useState } from "react";
import { PiCalendarCheckDuotone, PiCheckBold, PiPencilSimpleBold, PiPrinterBold } from "react-icons/pi";
import { NameLines, Paper, Rows, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { addDays, dateOf, dayKey, daysBetween, hues, isDay, newId, text } from "./logic";
import { useFolds } from "./parts";
import { pick } from "../../words";

const words = {
  title: ["Ödevlerimiz", "Our Homework"], edit: ["Ödevleri Düzenle", "Edit Homework"], subject: ["Ders", "Subject"], task: ["Ödev", "Homework"], due: ["Teslim Günü", "Due Day"], note: ["Not", "Note"], noteHint: ["Örn. Defterini ve cetvelini getir.", "E.g. Bring your notebook and ruler."], add: ["Ödev Ekle", "Add Homework"],
  today: ["Bugün", "Today"], tomorrow: ["Yarın", "Tomorrow"], days: ["{n} Gün Kaldı", "{n} Days Left"], past: ["Süresi Doldu", "Overdue"], noDay: ["Gün Verilmedi", "No Day Set"], finished: ["Tamamlandı", "Finished"],
  none: ["Şu an ödev yok.", "There is no homework at the moment."], done: ["Tamamlandı: {t}", "Finished: {t}"], hide: ["Tamamlananları Gizle", "Hide Finished Ones"], clear: ["Tamamlananları Sil", "Delete Finished Ones"], clearAsk: ["Tamamlanan ödevler listeden silinsin mi?", "Delete the finished homework from the list?"],
  paper: ["Kâğıt Görünümü", "Paper View"], sheetNote: ["Veli İmzası", "Parent's Signature"], heading: ["Başlık", "Heading"],
};
const MOST = 20;
const examples = {
  tr: [["Matematik", "Kesirlerle toplama: sayfa 42, 1–6. sorular", 1, "Çözüm yollarını da yazın."], ["Türkçe", "“En Sevdiğim Yer” konulu bir paragraf", 3, ""], ["Fen Bilimleri", "Bitki gözlem çizelgesini doldur", 6, "Bitkini her gün aynı saatte ölç."]],
  en: [["Maths", "Adding fractions: page 42, questions 1–6", 1, "Show how you worked them out."], ["English", "Write a paragraph called “My Favourite Place”", 3, ""], ["Science", "Fill in the plant diary", 6, "Measure your plant at the same time each day."]],
};
const fresh = (day = "") => ({ id: newId(), subject: "", text: "", due: day, note: "", done: false });
const good = (one) => typeof one.id === "string" && one.id && ["subject", "text", "note"].every((key) => typeof one[key] === "string" && one[key].length <= 300) && (one.due === "" || isDay(one.due)) && typeof one.done === "boolean";

export const def = {
  id: "homework",
  words,
  initial: (lang) => ({
    title: pick(words.title, lang), hide: false,
    items: examples[lang === "tr" ? "tr" : "en"].map(([subject, task, days, note]) => ({ ...fresh(addDays(dayKey(new Date()), days)), subject, text: task, note })),
  }),
  check: (s) => (typeof s.title === "string" && s.title.length <= 80 && typeof s.hide === "boolean" && Array.isArray(s.items) && s.items.length <= MOST && s.items.every(good) && new Set(s.items.map((one) => one.id)).size === s.items.length ? s : null),
  reduce(s, action, value) {
    const [kind, at] = action.split(":");
    if (kind === "done" && s.items[at]) return { ...s, items: s.items.map((one, n) => (n === Number(at) ? { ...one, done: !one.done } : one)) };
    switch (action) {
      case "title": return { ...s, title: text(value, 80) };
      case "hide": return { ...s, hide: Boolean(value) };
      case "clear": return s.items.some((one) => one.done) ? { ...s, items: s.items.filter((one) => !one.done) } : s;
      case "items": {
        if (!Array.isArray(value) || value.length > MOST) return s;
        const items = value.map((one) => ({ ...one, subject: text(one.subject, 60), text: text(one.text, 300), note: text(one.note, 300), due: isDay(one.due) ? one.due : "" }));
        return items.every(good) ? { ...s, items } : s;
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    ...s.items.map((one, n) => ({ id: `done:${n}`, type: "button", label: w("done", { t: one.subject || one.text || n + 1 }) })),
    { id: "hide", type: "toggle", label: w("hide"), value: s.hide },
    { id: "clear", type: "button", label: w("clear"), confirm: w("clearAsk"), disabled: !s.items.some((one) => one.done) },
  ],
};

// The same subject has the same colour, whatever its place in the list.
const hueFor = (subject, items) => hues[[...new Set(items.map((one) => one.subject.trim()))].indexOf(subject.trim()) % hues.length];
const sorted = (items) => items.map((one, n) => ({ ...one, n })).sort((a, b) => a.done - b.done || (a.due || "9").localeCompare(b.due || "9"));

export default function Homework() {
  const tool = useTool(def);
  const { state: s, act, w, locale, watching } = tool;
  const [paper, setPaper] = useState(false);
  const today = dayKey(new Date());
  const day = (key, options = { weekday: "long", day: "numeric", month: "long" }) => new Intl.DateTimeFormat(locale, options).format(dateOf(key));
  const shown = sorted(s.items).filter((one) => !(s.hide && one.done));
  const subjects = [...new Set(s.items.map((one) => one.subject.trim()).filter(Boolean))];
  const left = (one) => {
    if (one.done) return ["finished", "done"];
    if (!one.due) return ["noDay", ""];
    const days = daysBetween(today, one.due);
    return days < 0 ? ["past", "past"] : days === 0 ? ["today", "soon"] : days === 1 ? ["tomorrow", "soon"] : ["days", "", days];
  };
  const folds = useFolds([{ id: "edit", label: w("edit"), Icon: PiPencilSimpleBold, body: () => (
    <div className="kit-card cb-fold">
      <label className="kit-field"><span className="kit-label">{w("heading")}</span><input className="tool-input" value={s.title} maxLength={80} onChange={(event) => act("title", event.target.value)} /></label>
      <datalist id="cb-subjects">{subjects.map((name) => <option key={name} value={name} />)}</datalist>
      <Rows items={s.items} max={MOST} addLabel={w("add")} make={() => fresh(addDays(today, 1))} onChange={(items) => act("items", items)}
        render={(one, put) => (
          <>
            <div className="kit-row cb-tight">
              <input className="tool-input cb-short" list="cb-subjects" value={one.subject} maxLength={60} placeholder={w("subject")} aria-label={w("subject")} onChange={(event) => put({ ...one, subject: event.target.value })} />
              <input className="tool-input cb-short" type="date" value={one.due} aria-label={w("due")} title={w("due")} onChange={(event) => put({ ...one, due: event.target.value })} />
            </div>
            <input className="tool-input" value={one.text} maxLength={300} placeholder={w("task")} aria-label={w("task")} onChange={(event) => put({ ...one, text: event.target.value })} />
            <input className="tool-input" value={one.note} maxLength={300} placeholder={w("noteHint")} aria-label={w("note")} onChange={(event) => put({ ...one, note: event.target.value })} />
          </>
        )} />
    </div>
  ) }]);
  return (
    <Stage tool={tool} title={s.title || w("title")} sheets={paper} controls={s.items.map((_, n) => `done:${n}`)} aside={folds.body}
      extra={<>{folds.buttons}<button type="button" className="chip" aria-pressed={paper} onClick={() => setPaper(!paper)}><PiPrinterBold aria-hidden="true" />{w("paper")}</button></>}>
      {paper && !watching ? (
        <Paper foot={s.title}
          head={<><NameLines /><h1>{s.title}</h1></>}
          blocks={shown.map((one) => ({ key: `${one.id}${one.text.length}${one.note.length}`, node: (
            <div className="cb-hw-print"><i /><div><b>{one.subject}</b><p>{one.text}</p>{one.note && <p><small>{one.note}</small></p>}</div><span>{one.due ? day(one.due) : ""}</span></div>
          ) })).concat({ key: "sign", node: <div className="cb-hw-sign">{w("sheetNote")}<i /></div> })} />
      ) : (
        <section className="cb-hw">
          <h3>{s.title}</h3>
          {!shown.length && <p className="kit-empty"><PiCalendarCheckDuotone aria-hidden="true" />{w("none")}</p>}
          <ul>
            {shown.map((one) => {
              const hue = hueFor(one.subject, s.items);
              const [label, tone, n] = left(one);
              return (
                <li key={one.id} data-done={one.done || undefined} style={{ "--c": hue.color, "--s": hue.soft, "--i": hue.ink }}>
                  <button type="button" className="cb-tick" role="checkbox" aria-checked={one.done} disabled={watching} aria-label={w("done", { t: one.subject || one.text })} onClick={() => act(`done:${one.n}`)}><PiCheckBold aria-hidden="true" /></button>
                  <div>
                    {one.subject && <span className="cb-hw-subject">{one.subject}</span>}
                    <b>{one.text}</b>
                    {one.note && <p>{one.note}</p>}
                  </div>
                  <span className="cb-hw-due" data-tone={tone || undefined}><b>{w(label, { n })}</b>{one.due && <small>{day(one.due)}</small>}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </Stage>
  );
}
