import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useI18n } from "../../i18n";
import { api } from "./api";
import Loader from "./Loader";

// What teachers want to show everyone in the material library: it is listed after a look here.
const words = {
  tr: {
    title: "Materyal Kütüphanesi", lead: "Herkese açık materyaller burada onaylandıktan sonra listelenir. Öğrenci adı, kişisel bilgi, telifli ya da uygunsuz içerik olup olmadığına bakın.",
    waiting: "Bekleyen", reported: "Bildirilen", approved: "Yayında", rejected: "Yayınlanmayan", none: "Bu listede materyal yok.", approve: "Yayınla", reject: "Yayınlama", note: "Öğretmene Not", content: "İçeriği Göster", reports: "Bildirimler", failed: "İşlem yapılamadı. Yeniden deneyin.", saved: "Kaydedildi",
  },
  en: {
    title: "Material Library", lead: "Public materials are listed once approved here. Look for student names, personal information, and copyrighted or unsuitable content.",
    waiting: "Waiting", reported: "Reported", approved: "Listed", rejected: "Not Listed", none: "There are no materials in this list.", approve: "List It", reject: "Don't List", note: "Note To The Teacher", content: "Show Content", reports: "Reports", failed: "That didn't work. Try again.", saved: "Saved",
  },
};
// The material's own texts, in order, without the settings between them.
const textsOf = (value) => (typeof value === "string" ? (value.startsWith("data:") ? ["[…]"] : value.trim() ? [value] : []) : value && typeof value === "object" ? Object.entries(value).flatMap(([key, one]) => (key === "id" ? [] : textsOf(one))) : []);
const picturesOf = (value) => (typeof value === "string" ? (/^data:image\/(png|jpeg|webp|gif);/.test(value) ? [value] : []) : value && typeof value === "object" ? Object.values(value).flatMap(picturesOf) : []);

export default function Materials() {
  const { lang, locale, t } = useI18n();
  const w = (key) => (words[lang] ?? words.en)[key];
  const [state, setState] = useState("waiting");
  const [data, setData] = useState(null);
  const [notes, setNotes] = useState({});
  const failed = useCallback(() => toast.error((words[lang] ?? words.en).failed), [lang]);
  const load = useCallback(() => api("/admin/materials", { state }).then(setData).catch(failed), [state, failed]);
  useEffect(() => { load(); }, [load]);
  const review = (item, answer) => api("/admin/material_review", { uid: item.uid, review: answer, note: notes[item.uid] ?? "" }).then(() => { toast.success(w("saved")); load(); }).catch(failed);
  if (!data) return <Loader />;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  return (
    <section className="mt-4">
      <h2 className="mb-1 text-lg font-semibold text-slate-950">{w("title")}</h2>
      <p className="mb-4 max-w-3xl text-sm text-slate-500">{w("lead")}</p>
      <div className="adm-seg" role="group" aria-label={w("title")}>{["waiting", "reported", "approved", "rejected"].map((id) => <button key={id} type="button" aria-pressed={state === id} onClick={() => setState(id)}>{w(id)}{data[id] > 0 && ` (${data[id]})`}</button>)}</div>
      {!data.items.length && <p className="py-8 text-center text-slate-500">{w("none")}</p>}
      <ul className="mt-4 grid gap-3">
        {data.items.map((item) => (
          <li key={item.uid} className="surface rounded-2xl p-4">
            <b className="text-slate-950">{item.title}</b>
            <p className="text-sm text-slate-500">{[t(`tool.${item.tool}`), item.subject, item.language, date.format(new Date(item.date))].filter(Boolean).join(" · ")} · <span dir="ltr">{item.email}</span>{item.author && ` (${item.author})`}</p>
            {item.description && <p className="mt-1 text-slate-700">{item.description}</p>}
            {item.reports.length > 0 && <div className="mt-2 text-sm text-red-700"><b>{w("reports")}</b><ul className="list-disc ps-5">{item.reports.map((text, n) => <li key={n}>{text}</li>)}</ul></div>}
            <details className="mt-2"><summary className="cursor-pointer font-semibold">{w("content")}</summary>
              <ul className="mt-2 max-h-72 overflow-auto rounded-xl bg-slate-50 p-3 text-sm">{textsOf(item.data).map((text, n) => <li key={n} className="whitespace-pre-wrap break-words">{text}</li>)}</ul>
              <div className="mt-2 flex flex-wrap gap-2">{picturesOf(item.data).slice(0, 30).map((url, n) => <img key={n} src={url} alt="" className="h-28 rounded-lg" />)}</div>
            </details>
            <div className="mt-3 flex flex-wrap gap-2">
              <input className="tool-input min-w-0 flex-1" maxLength={300} placeholder={w("note")} aria-label={w("note")} value={notes[item.uid] ?? item.note ?? ""} onChange={(event) => setNotes({ ...notes, [item.uid]: event.target.value })} />
              <button type="button" className="primary-button" onClick={() => review(item, "approved")}>{w("approve")}</button>
              <button type="button" className="secondary-button" onClick={() => review(item, "rejected")}>{w("reject")}</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
