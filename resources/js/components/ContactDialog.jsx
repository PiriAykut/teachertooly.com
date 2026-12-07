import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import Modal from "./Modal";
import { api, useAccount } from "../account";
import { CONTACT_EMAIL } from "../contact";
import { useI18n } from "../i18n";

// The contact form on the board. Anyone may write; a signed-in teacher also sees what they
// wrote before, how far it has got and the answers.

// Kept while the window is closed, so a tap outside it loses nothing.
let draft = { subject: "", message: "" };

export default function ContactDialog({ onClose, start }) {
  const { t, locale, lang } = useI18n();
  const { user } = useAccount();
  const [view, setView] = useState("write");
  const [form, setForm] = useState({ name: user?.name ?? "", email: user?.email ?? "", website: "", ...draft, ...start });
  const [state, setState] = useState(null); // "sending" | "sent" | an error's key
  const [messages, setMessages] = useState(null);

  const change = (key) => (event) => {
    const next = { ...form, [key]: event.target.value };
    draft = { subject: next.subject, message: next.message };
    setForm(next);
  };

  useEffect(() => {
    if (view !== "mine" || !user) return;
    setMessages(null);
    api("/contact/mine").then((data) => setMessages(data.messages)).catch(() => setMessages(false));
  }, [view, user]);

  const send = async (event) => {
    event.preventDefault();
    setState("sending");
    try {
      await api("/contact/send", { ...form, locale: lang });
      draft = { subject: "", message: "" };
      setForm({ ...form, subject: "", message: "" });
      setState("sent");
    } catch (problem) {
      setState(problem.error === "too_many" ? "many" : ["bad_request", "bad_email"].includes(problem.error) ? "invalid" : "failed");
    }
  };

  const date = (iso) => new Date(iso).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
  const field = (key, extra) => (
    <label className="auth-field">
      <span className="field-label">{t(`land.contact.${key}`)}</span>
      <input className="tool-input w-full" required value={form[key]} onChange={change(key)} {...extra} />
    </label>
  );

  return (
    <Modal title={t("land.contact.title")} onClose={onClose}>
      {user && (
        <div className="adm-filter mb-3" role="group" aria-label={t("land.contact.title")}>
          {["write", "mine"].map((id) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => { setView(id); setState(null); }}>{t(`contact.${id}`)}</button>
          ))}
        </div>
      )}
      {view === "write" ? (
        <form className="adm-form" onSubmit={send}>
          <p className="pf-muted">
            {t("land.contact.lead")}{" "}
            <a className="font-semibold text-brand-700 underline" dir="ltr" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
          {field("name", { maxLength: 80, autoComplete: "name" })}
          {field("email", { type: "email", maxLength: 190, autoComplete: "email", dir: "ltr", readOnly: Boolean(user) })}
          {field("subject", { maxLength: 150 })}
          <label className="auth-field">
            <span className="field-label">{t("land.contact.message")}</span>
            <textarea className="tool-input w-full py-2" rows={5} required maxLength={5000} dir="auto" value={form.message} onChange={change("message")} />
          </label>
          {/* A field people never see: only robots fill it. */}
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={change("website")}
            style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" }} />
          {state === "sent" && <p className="text-sm font-semibold text-green-700" role="status">{t("land.contact.sent")}</p>}
          {["many", "invalid", "failed"].includes(state) && <p className="tool-error" role="alert">{t(`land.contact.${state}`)}</p>}
          <button className="primary-button w-full" disabled={state === "sending"}>{t("land.contact.send")}</button>
        </form>
      ) : (
        <div className="max-h-[60vh] space-y-3 overflow-auto">
          {messages === false && <p className="tool-error" role="alert">{t("acct.error")}</p>}
          {messages?.length === 0 && <p className="pf-muted">{t("contact.none")}</p>}
          {messages && messages.map((item) => (
            <article key={item.id} className="rounded-xl bg-slate-50 p-3">
              <header className="flex items-start justify-between gap-2">
                <h3 className="min-w-0 break-words font-bold text-slate-900" dir="auto">{item.subject}</h3>
                <span className="adm-tag shrink-0" data-you={item.status === "answered" ? undefined : ""}>{t(`contact.${item.status}`)}</span>
              </header>
              <p className="text-xs text-slate-500">{date(item.created_at)}</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm" dir="auto">{item.message}</p>
              {item.replies.map((reply) => (
                <div key={reply.id} className="mt-2 border-s-4 border-brand-600 ps-3">
                  <p className="text-xs font-semibold text-slate-500">{t("contact.answer")} · {date(reply.created_at)}</p>
                  <p className="whitespace-pre-wrap break-words text-sm" dir="auto">{reply.body}</p>
                </div>
              ))}
            </article>
          ))}
        </div>
      )}
    </Modal>
  );
}

ContactDialog.propTypes = {
  onClose: PropTypes.func.isRequired,
  // A subject and message to begin with.
  start: PropTypes.shape({ subject: PropTypes.string, message: PropTypes.string }),
};
