/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { PiCopyBold, PiFlagBold, PiLinkBold, PiPencilSimpleBold, PiPlusBold, PiTrashBold } from "react-icons/pi";
import "./live.css";
import { accountsEnabled, api, useAccount } from "../../account";
import Modal from "../../components/Modal";
import { useI18n } from "../../i18n";
import { AskButton, Choice, Controls, Field, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { listWorks, saveWork } from "../kit/works";
import { moduleOf } from "../registry";
import { shareUrl, takeShared, uidIn } from "./shared";

const words = {
  view: ["Görünüm", "View"], all: ["Herkese Açık", "Public"], mine: ["Benim Materyallerim", "My Materials"], search: ["Ara", "Search"], level: ["Sınıf Düzeyi", "Grade Level"], any: ["Hepsi", "All"], grade: ["{n}. Sınıf", "Grade {n}"], preschool: ["Okul Öncesi", "Preschool"],
  add: ["Materyal Ekle", "Add Material"], edit: ["Düzenle", "Edit"], title: ["Başlık", "Title"], description: ["Açıklama", "Description"], subject: ["Ders", "Subject"], author: ["Görünecek Ad (İsteğe Bağlı)", "Shown Name (Optional)"],
  work: ["Kayıtlı Çalışma", "Saved Work"], choose: ["Seçin", "Choose"], noWorks: ["Önce bir aracı açıp çalışmanızı “Kayıtlı Çalışmalar” bölümüne kaydedin; sonra buradan paylaşabilirsiniz.", "First open a tool and save your work under “Saved Works”; then you can share it here."],
  visibility: ["Kimler Görebilir", "Who Can See It"], private: ["Yalnızca Ben", "Only Me"], link: ["Bağlantısı Olanlar", "Anyone With The Link"], public: ["Herkes", "Everyone"], publicHint: ["Herkese açık materyaller yayınlanmadan önce incelenir.", "Public materials are reviewed before they are listed."],
  rights: ["Bu materyali paylaşma hakkım var ve içinde öğrenci adı ya da kişisel bilgi yok.", "I have the right to share this material, and it holds no student names or personal information."], save: ["Kaydet", "Save"],
  take: ["Kopyasını Al", "Take A Copy"], taken: ["Kopya, aracın “Kayıtlı Çalışmalar” listesine eklendi.", "The copy was added to the tool's “Saved Works”."], copyLink: ["Bağlantıyı Kopyala", "Copy Link"], linkCopied: ["Bağlantı kopyalandı.", "Link copied."], remove: ["Sil", "Delete"], removeAsk: ["“{name}” kütüphaneden silinsin mi? Bu geri alınamaz.", "Delete “{name}” from the library? This can't be undone."],
  report: ["Bildir", "Report"], reportWhy: ["Sorun nedir?", "What is wrong?"], reported: ["Bildiriminiz alındı. Teşekkürler.", "Your report was received. Thank you."], send: ["Gönder", "Send"], openLink: ["Paylaşılan Bağlantıyı Aç", "Open Shared Link"], badLink: ["Bu bir materyal bağlantısı değil.", "This is not a material's link."],
  empty: ["Henüz materyal yok.", "There are no materials yet."], emptySearch: ["Aramanıza uyan materyal yok.", "No material matches your search."], login: ["Saklamak ve paylaşmak için giriş yapın. Herkese açık materyallere bakmak ve kopya almak için hesap gerekmez.", "Sign in to keep and share materials. Browsing and copying public ones needs no account."], signIn: ["Giriş Yap", "Sign In"],
  offline: ["Kütüphane internet ister. Bağlantınızı kontrol edip yeniden deneyin.", "The library needs the internet. Check your connection and try again."], again: ["Yeniden Dene", "Try Again"], loading: ["Yükleniyor…", "Loading…"], more: ["Daha Fazla", "Load More"], saved: ["Kaydedildi.", "Saved."],
  waiting: ["İncelemede", "In Review"], approved: ["Yayında", "Listed"], rejected: ["Yayınlanmadı", "Not Listed"], not_found: ["Bu materyal artık paylaşılmıyor.", "This material is no longer shared."], too_large: ["Çalışma kütüphane için çok büyük. Görselleri azaltın.", "This work is too large for the library. Use fewer pictures."], too_many: ["Kütüphaneniz dolu.", "Your library is full."],
  tool_off: ["Kütüphane şu anda kapalı.", "The library is switched off at the moment."], failed: ["Bir sorun oldu. Yeniden deneyin.", "Something went wrong. Try again."], copies: ["{n} kopya", "{n} copies"], by: ["Hazırlayan: {name}", "By {name}"],
};
const LEVELS = ["0", ...Array.from({ length: 12 }, (_, n) => String(n + 1))];
const levelName = (w, id) => (id === "0" ? w("preschool") : w("grade", { n: id }));

// Only what is being looked at is kept; the materials themselves are on the server.
export const def = {
  id: "library",
  words,
  initial: () => ({ view: "all", level: "" }),
  check: (s) => ({ view: s.view === "mine" ? "mine" : "all", level: LEVELS.includes(s.level) ? s.level : "" }),
  reduce(s, action, value) {
    if (action === "view" && ["all", "mine"].includes(value) && value !== s.view) return { ...s, view: value };
    if (action === "level" && (value === "" || LEVELS.includes(value)) && value !== s.level) return { ...s, level: value };
    return s;
  },
  controls: (s, w) => [
    { id: "view", type: "choice", label: w("view"), value: s.view, options: ["all", "mine"].map((id) => ({ id, label: w(id) })) },
    s.view === "all" && { id: "level", type: "choice", label: w("level"), value: s.level, options: [{ id: "", label: w("any") }, ...LEVELS.map((id) => ({ id, label: levelName(w, id) }))] },
  ],
};

function Editor({ item, w, lang, toolName, onClose, onSaved }) {
  const [works, setWorks] = useState(null);
  const [form, setForm] = useState({ title: "", description: "", level: "", subject: "", author: "", visibility: "private", ...Object.fromEntries(Object.entries(item).filter(([, value]) => value !== null)), work: "" });
  const [rights, setRights] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { listWorks().then((list) => setWorks(list.filter((one) => !one.deleted && moduleOf(one.tool)))); }, []);
  const put = (key) => (value) => setForm((old) => ({ ...old, [key]: value }));
  const work = works?.find((one) => one.id === form.work);
  const shared = form.visibility !== "private";
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const data = work ? work.state : (await api("/library/get", { uid: item.uid })).data;
      const clean = Object.fromEntries(["title", "description", "level", "subject", "author"].map((key) => [key, form[key].trim() || null]));
      await api("/library/save", { ...(item.uid ? { uid: item.uid } : {}), ...clean, tool: work?.tool ?? item.tool, language: item.language ?? lang, data, visibility: form.visibility, ...(shared ? { rights } : {}) });
      toast.success(w("saved"));
      onSaved();
    } catch ({ error: why }) {
      setError(words[why] ? why : "failed");
      setBusy(false);
    }
  };
  return (
    <Modal title={w(item.uid ? "edit" : "add")} onClose={onClose}>
      {works && !works.length && !item.uid ? <p className="kit-empty">{w("noWorks")}</p> : (
        <form className="lv-form" onSubmit={save}>
          <Field label={w("work")}>
            <select className="tool-input" value={form.work} required={!item.uid} onChange={(event) => { const next = works.find((one) => one.id === event.target.value); setForm((old) => ({ ...old, work: event.target.value, title: old.title || next?.name || "" })); }}>
              <option value="">{item.uid ? toolName(item.tool) : w("choose")}</option>
              {works?.filter((one) => !item.uid || one.tool === item.tool).map((one) => <option key={one.id} value={one.id}>{`${toolName(one.tool)} · ${one.name}`}</option>)}
            </select>
          </Field>
          <TextField label={w("title")} value={form.title} max={120} required onChange={put("title")} />
          <TextField label={w("description")} value={form.description} max={500} area rows={2} onChange={put("description")} />
          <TextField label={w("subject")} value={form.subject} max={40} onChange={put("subject")} />
          <Choice label={w("level")} value={form.level} options={[{ id: "", label: w("any") }, ...LEVELS.map((id) => ({ id, label: levelName(w, id) }))]} onChange={put("level")} />
          <TextField label={w("author")} value={form.author} max={80} onChange={put("author")} />
          <Choice label={w("visibility")} value={form.visibility} options={["private", "link", "public"].map((id) => ({ id, label: w(id) }))} onChange={put("visibility")} />
          {form.visibility === "public" && <p className="tool-hint">{w("publicHint")}</p>}
          {shared && <label className="lv-check"><input type="checkbox" checked={rights} onChange={(event) => setRights(event.target.checked)} />{w("rights")}</label>}
          {error && <p className="tool-error" role="alert">{w(error)}</p>}
          <div className="adm-dialog-foot"><button type="submit" className="primary-button" disabled={busy || !form.title.trim() || (!item.uid && !work) || (shared && !rights)}>{w("save")}</button></div>
        </form>
      )}
    </Modal>
  );
}

export default function Library() {
  const tool = useTool(def);
  const { state: s, w, lang, locale, watching } = tool;
  const { t } = useI18n();
  const navigate = useNavigate();
  const { user } = useAccount();
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState("");
  const [list, setList] = useState({ items: null, more: false, page: 1, error: null });
  const [editing, setEditing] = useState(null);
  const [reporting, setReporting] = useState(null);
  const [why, setWhy] = useState("");
  const [shared, setShared] = useState(null);
  const toolName = useCallback((id) => t(`tool.${id}`), [t]);
  const say = useCallback(({ error }) => toast.error(w(words[error] ? error : "failed")), [w]);
  useEffect(() => {
    const timer = setTimeout(() => setAsked(query.trim()), 400);
    return () => clearTimeout(timer);
  }, [query]);

  const mine = s.view === "mine";
  const load = useCallback(async (page = 1) => {
    if (!accountsEnabled || (mine && !user)) return setList({ items: [], more: false, page: 1, error: null });
    try {
      const found = await api(mine ? "/library/mine" : "/library/list", mine ? {} : { page, ...(asked ? { query: asked } : {}), ...(s.level ? { level: s.level } : {}) });
      setList((old) => ({ items: page > 1 ? [...old.items, ...found.items] : found.items, more: Boolean(found.more), page, error: null }));
    } catch ({ error }) {
      setList((old) => ({ ...old, items: old.items ?? [], error: words[error] ? error : "failed" }));
    }
    return undefined;
  }, [mine, user, asked, s.level]);
  useEffect(() => { load(); }, [load]);
  const open = useCallback((uid) => api("/library/get", { uid }).then(setShared, say), [say]);
  useEffect(() => {
    const uid = takeShared();
    if (uid) open(uid);
  }, [open]);

  // A copy goes to the tool's saved works: what is open in that tool is not replaced.
  const take = async (item) => {
    try {
      const found = await api("/library/get", { uid: item.uid, copy: 1 });
      const kept = await saveWork({ tool: found.tool, name: found.title, state: found.data });
      if (kept?.error) throw { error: "failed" };
      toast.success(w("taken"));
      setShared(null);
      navigate(`/${moduleOf(found.tool)}?tool=${found.tool}`);
    } catch (error) {
      say(error ?? {});
    }
  };
  const card = (item) => (
    <li key={item.uid} className="lv-card">
      <h3>{item.title}</h3>
      <p>{[toolName(item.tool), item.level && levelName(w, item.level), item.subject].filter(Boolean).join(" · ")}</p>
      {item.description && <p>{item.description}</p>}
      <p>{[item.author && w("by", { name: item.author }), new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(item.date)), item.copies > 0 && w("copies", { n: item.copies })].filter(Boolean).join(" · ")}</p>
      {item.visibility && <p><b>{w(item.visibility)}</b>{item.visibility === "public" && ` · ${w(item.review)}`}{item.note && ` · ${item.note}`}</p>}
      {!watching && (
        <footer>
          <button type="button" className="chip" onClick={() => take(item)}><PiCopyBold aria-hidden="true" />{w("take")}</button>
          {item.visibility === "link" && <button type="button" className="chip" onClick={() => navigator.clipboard.writeText(shareUrl(item.uid)).then(() => toast.success(w("linkCopied")), () => say({}))}><PiLinkBold aria-hidden="true" />{w("copyLink")}</button>}
          {item.visibility ? (
            <><button type="button" className="chip" onClick={() => setEditing(item)}><PiPencilSimpleBold aria-hidden="true" />{w("edit")}</button>
              <AskButton label={w("remove")} ask={w("removeAsk", { name: item.title })} onYes={() => api("/library/delete", { uid: item.uid }).then(() => load(), say)}><PiTrashBold aria-hidden="true" />{w("remove")}</AskButton></>
          ) : <button type="button" className="chip" onClick={() => { setWhy(""); setReporting(item); }}><PiFlagBold aria-hidden="true" />{w("report")}</button>}
        </footer>
      )}
    </li>
  );
  return (
    <div className="tool-stack kit" data-keep dir={tool.dir}>
      {!watching && <Controls tool={tool} />}
      {!mine && <TextField label={w("search")} value={query} max={80} type="search" onChange={setQuery} />}
      {!user && <p className="tool-hint">{w("login")} <Link to="/login" className="font-semibold underline">{w("signIn")}</Link></p>}
      {!watching && (
        <div className="kit-controls">
          {user && <button type="button" className="primary-button" onClick={() => setEditing({})}><PiPlusBold aria-hidden="true" />{w("add")}</button>}
          <form className="kit-row" onSubmit={(event) => { event.preventDefault(); const uid = uidIn(new FormData(event.target).get("link")); if (uid) open(uid); else toast.error(w("badLink")); }}>
            <input className="tool-input" name="link" aria-label={w("openLink")} placeholder={w("openLink")} /><button type="submit" className="chip"><PiLinkBold aria-hidden="true" />{w("openLink")}</button>
          </form>
        </div>
      )}
      {list.error && <p className="tool-error" role="alert">{w(list.error)} <button type="button" className="chip" onClick={() => load()}>{w("again")}</button></p>}
      {!list.items ? <p className="kit-empty" role="status">{w("loading")}</p> : list.items.length ? <ul className="lv-cards">{list.items.map(card)}</ul> : !list.error && <p className="kit-empty">{w(asked || s.level ? "emptySearch" : "empty")}</p>}
      {list.more && <button type="button" className="secondary-button" onClick={() => load(list.page + 1)}>{w("more")}</button>}
      {editing && <Editor item={editing} w={w} lang={lang} toolName={toolName} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); tool.act("view", "mine"); load(); }} />}
      {shared && <Modal title={w("link")} onClose={() => setShared(null)}><ul className="lv-cards">{card({ ...shared, visibility: undefined })}</ul></Modal>}
      {reporting && (
        <Modal title={w("report")} onClose={() => setReporting(null)}>
          <form className="lv-form" onSubmit={(event) => { event.preventDefault(); api("/library/report", { uid: reporting.uid, reason: why.trim() }).then(() => { toast.success(w("reported")); setReporting(null); }, say); }}>
            <TextField label={w("reportWhy")} value={why} max={300} area onChange={setWhy} />
            <div className="adm-dialog-foot"><button type="submit" className="primary-button" disabled={!why.trim()}>{w("send")}</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
