import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import ConfirmDialog from "../../components/ConfirmDialog";
import Modal from "../../components/Modal";
import { api } from "./api";
import { LoaderRow } from "./Loader";
import UserDetail from "./UserDetail";
import { useI18n } from "../../i18n";

// What people wrote in the landing page's contact form: read it, answer it by e-mail,
// close it or delete it.
const words = {
  tr: {
    member: "Üye", account: "Hesap", freePlan: "Ücretsiz", joined: "Kayıt", lastSeen: "Son görülme", devices: "Açık oturum", details: "Kullanıcı ayrıntıları", visitorNote: "Giriş yapmadan yazılmış.", new: "Yeni", open: "Okundu", answered: "Yanıtlandı", closed: "Kapatıldı", all: "Tümü", search: "Ad, e-posta, konu ya da metin ara",
    from: "Gönderen", subject: "Konu", state: "Durum", date: "Tarih", empty: "Mesaj yok.", failed: "İşlem yapılamadı. Yeniden deneyin.",
    read: "Aç", reply: "Yanıtınız", send: "E-postayla yanıtla", sending: "Gönderiliyor…", sent: "Yanıt gönderildi",
    mailFailed: "E-posta gönderilemedi; yanıt kaydedilmedi. Sunucunun posta ayarlarını denetleyin.",
    close: "Kapat (işlem bitti)", reopen: "Yeniden aç", markNew: "Okunmadı yap", remove: "Sil", removeTitle: "Mesaj silinsin mi?",
    removeText: "{email} adresinden gelen mesaj ve yanıtları kalıcı olarak silinir.", keep: "Vazgeç", saved: "Kaydedildi", removed: "Mesaj silindi",
    found: "{n} mesaj", page: "Sayfa {page} / {pages}", prev: "Önceki", next: "Sonraki",
  },
  en: {
    member: "Member", account: "Account", freePlan: "Free", joined: "Joined", lastSeen: "Last seen", devices: "Sessions", details: "User details", visitorNote: "Written without signing in.", new: "New", open: "Read", answered: "Answered", closed: "Closed", all: "All", search: "Search name, e-mail, subject or text",
    from: "From", subject: "Subject", state: "State", date: "Date", empty: "No messages.", failed: "That didn't work. Try again.",
    read: "Open", reply: "Your answer", send: "Answer by e-mail", sending: "Sending…", sent: "Answer sent",
    mailFailed: "The e-mail could not be sent, so the answer was not saved. Check the server's mail settings.",
    close: "Close (done)", reopen: "Reopen", markNew: "Mark unread", remove: "Delete", removeTitle: "Delete this message?",
    removeText: "The message from {email} and its answers are deleted for good.", keep: "Cancel", saved: "Saved", removed: "Message deleted",
    found: "{n} messages", page: "Page {page} of {pages}", prev: "Previous", next: "Next",
  },
};

export default function Messages() {
  const { lang, locale } = useI18n();
  const w = useCallback((key, values = {}) => Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, value), (words[lang] ?? words.en)[key] ?? key), [lang]);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [message, setMessage] = useState(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [person, setPerson] = useState(null);

  const load = useCallback(() => {
    api("/admin/messages", { status, search: search.trim(), page }).then(setData).catch(() => toast.error(w("failed")));
  }, [status, search, page, w]);
  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const date = (iso) => new Date(iso).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });

  // Asks the API, shows the message it answers with and reads the list again.
  const run = async (path, body, doneKey) => {
    setBusy(true);
    setError(null);
    try {
      const answer = await api(path, body);
      setMessage(answer.message);
      if (doneKey) toast.success(w(doneKey));
      load();
      return true;
    } catch (problem) {
      setError(problem.error === "mail_failed" ? "mailFailed" : "failed");
      toast.error(w(problem.error === "mail_failed" ? "mailFailed" : "failed"));
      return false;
    } finally {
      setBusy(false);
    }
  };
  const show = (id) => { setReply(""); run("/admin/message", { id }); };
  const send = async (event) => {
    event.preventDefault();
    if (await run("/admin/message_reply", { id: message.id, body: reply }, "sent")) setReply("");
  };
  const mark = (next) => run("/admin/message_status", { id: message.id, status: next }, "saved");

  return (
    <div className="an">
      <dl className="an-stats">
        {["new", "open", "answered", "closed"].map((key) => (
          <div key={key} className="adm-stat"><dt>{w(key)}</dt><dd>{data?.stats[key] ?? "–"}</dd></div>
        ))}
      </dl>
      <div className="an-filters">
        <input type="text" inputMode="search" className="tool-input an-search" placeholder={w("search")} aria-label={w("search")} value={search}
          onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        <div className="adm-filter" role="group" aria-label={w("state")}>
          {["", "new", "open", "answered", "closed"].map((value) => (
            <button key={value} type="button" aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1); }}>{w(value || "all")}</button>
          ))}
        </div>
      </div>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr>{["from", "subject", "state", "date"].map((key) => <th key={key}>{w(key)}</th>)}<th aria-label="…" /></tr></thead>
          <tbody>
            {!data && <LoaderRow cols={5} />}
            {data && !data.messages.length && <tr><td colSpan={5} className="adm-empty">{w("empty")}</td></tr>}
            {data?.messages.map((row) => (
              <tr key={row.id}>
                <td><span className="adm-name block">{row.name}</span><span dir="ltr">{row.email}</span>{row.member && <span className="adm-tag ms-2">{w("member")}</span>}</td>
                <td style={{ maxWidth: "26rem" }}>
                  <span className={row.status === "new" ? "block font-bold" : "block"} dir="auto">{row.subject}</span>
                  <small className="an-hint block truncate" dir="auto">{row.preview}</small>
                </td>
                <td><span className="adm-tag" data-state={row.status}>{w(row.status)}</span></td>
                <td>{date(row.created_at)}</td>
                <td className="adm-actions">
                  <button type="button" className="secondary-button" onClick={() => show(row.id)}>{w("read")}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && (
        <div className="adm-foot">
          <span>{w("found", { n: data.found })}</span>
          {data.pages > 1 && (
            <span className="adm-pages">
              <button type="button" className="secondary-button" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>{w("prev")}</button>
              {w("page", { page: data.page, pages: data.pages })}
              <button type="button" className="secondary-button" disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)}>{w("next")}</button>
            </span>
          )}
        </div>
      )}

      {message && (
        <Modal title={message.subject} onClose={() => setMessage(null)}>
          <form className="adm-form" onSubmit={send}>
            <p className="adm-for">{message.name} · <span dir="ltr">{message.email}</span></p>
            <p className="an-hint -mt-2">{date(message.created_at)} · {w(message.status)} · {message.locale} · <span dir="ltr">{message.ip}</span></p>
            {message.account ? (
              <div className="rounded-xl bg-slate-50 p-3 text-sm">
                <p className="font-bold text-slate-900">{w("account")}: {message.account.name || "–"} · <span dir="ltr">{message.account.email}</span></p>
                <p className="an-hint">
                  {message.account.plan === "pro" ? "Pro" : w("freePlan")} · {w("joined")}: {message.account.created_at ? date(message.account.created_at) : "–"} · {w("lastSeen")}: {message.account.last_seen ? date(message.account.last_seen) : "–"} · {w("devices")}: {message.account.devices}
                </p>
                <p className="an-hint">{[message.account.city, message.account.country_code, message.account.last_ip].filter(Boolean).join(" · ")}</p>
                <button type="button" className="secondary-button mt-2" onClick={() => { setPerson(message.account.id); setMessage(null); }}>{w("details")}</button>
              </div>
            ) : <p className="an-hint">{w("visitorNote")}</p>}
            <p className="max-h-52 overflow-auto whitespace-pre-wrap break-words" dir="auto">{message.message}</p>
            {message.replies.map((item) => (
              <div key={item.id} className="border-s-4 ps-3" style={{ borderColor: "#1d5fd1" }}>
                <p className="an-hint">{item.by} · {date(item.created_at)}</p>
                <p className="max-h-40 overflow-auto whitespace-pre-wrap break-words" dir="auto">{item.body}</p>
              </div>
            ))}
            <label className="auth-field">
              <span className="field-label">{w("reply")}</span>
              <textarea className="tool-input w-full py-2" rows={5} required maxLength={10000} dir="auto" value={reply} onChange={(event) => setReply(event.target.value)} />
            </label>
            {error && <p className="tool-error" role="alert">{w(error)}</p>}
            <div className="adm-dialog-foot flex-wrap">
              <button type="button" className="secondary-button adm-danger" disabled={busy} onClick={() => { setRemoving(message); setMessage(null); }}>{w("remove")}</button>
              <button type="button" className="secondary-button" disabled={busy} onClick={() => mark("new")}>{w("markNew")}</button>
              <button type="button" className="secondary-button" disabled={busy} onClick={() => mark(message.status === "closed" ? "open" : "closed")}>
                {w(message.status === "closed" ? "reopen" : "close")}
              </button>
              <button className="primary-button" disabled={busy || !reply.trim()}>{w(busy ? "sending" : "send")}</button>
            </div>
          </form>
        </Modal>
      )}
      {person && <UserDetail id={person} onClose={() => setPerson(null)} />}
      <ConfirmDialog open={Boolean(removing)} title={w("removeTitle")} message={w("removeText", { email: removing?.email ?? "" })}
        confirmLabel={w("remove")} cancelLabel={w("keep")} onCancel={() => setRemoving(null)}
        onConfirm={() => {
          const { id } = removing;
          setRemoving(null);
          api("/admin/message_delete", { id }).then(() => { toast.success(w("removed")); load(); }).catch(() => toast.error(w("failed")));
        }} />
    </div>
  );
}
