import { useEffect, useState } from "react";
import { PiPlugsConnectedDuotone } from "react-icons/pi";
import toast from "react-hot-toast";
import ConfirmDialog from "./ConfirmDialog";
import { useI18n } from "../i18n";
import { api } from "../account";
import { apiWords } from "../pages/apiWords";

// The REST API keys of a school package's buyer. Shown only to somebody with a running
// package, or with keys left from one.
export default function ApiKeys() {
  const { t, lang, locale } = useI18n();
  const words = apiWords(lang);
  const [data, setData] = useState(null);
  const [name, setName] = useState("");
  // The key just made: the only time it can be read.
  const [fresh, setFresh] = useState("");
  const [busy, setBusy] = useState(false);
  const [remove, setRemove] = useState(null);

  useEffect(() => {
    api("/orders/keys").then(setData).catch(() => {});
  }, []);

  if (!data || (!data.package && !data.keys.length)) return null;
  const date = (iso) => new Date(iso).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
  const full = data.keys.length >= data.max;

  const create = async (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const next = await api("/orders/key_add", { name: name.trim() });
      setData(next);
      setFresh(next.key);
      setName("");
    } catch {
      toast.error(t("acct.error"));
    }
    setBusy(false);
  };

  const copy = () => navigator.clipboard.writeText(fresh).then(() => toast.success(words("copied"))).catch(() => toast.error(t("acct.error")));

  return (
    <section className="pf-card pay-orders" aria-labelledby="api-keys">
      <h2 id="api-keys" className="pf-card-title"><PiPlugsConnectedDuotone aria-hidden="true" />REST API</h2>
      <p className="pf-muted">{words("lead")}</p>
      <a className="font-semibold text-brand-700 underline underline-offset-2" href={`/api-docs${lang === "tr" ? "?lang=tr" : ""}`} target="_blank" rel="noreferrer">{words("docs")}</a>
      {!data.package && <p className="tool-hint">{words("inactive")}</p>}

      {fresh && (
        <div className="pay-order" role="status">
          <p className="tool-hint">{words("once")}</p>
          <div className="flex w-full flex-wrap items-center gap-2">
            <input className="tool-input min-w-0 flex-1 font-mono" dir="ltr" readOnly value={fresh} aria-label="API key" onFocus={(event) => event.target.select()} />
            <button type="button" className="secondary-button" onClick={copy}>{words("copy")}</button>
          </div>
        </div>
      )}

      {data.keys.map((key) => (
        <article key={key.id} className="pay-order">
          <header>
            <h3>{key.name}</h3>
            <span className="pf-muted font-mono" dir="ltr">{key.prefix}…</span>
          </header>
          <p className="pf-muted">
            {words("created", { date: date(key.created_at) })} · {key.last_used_at ? words("used", { date: date(key.last_used_at) }) : words("never")}
          </p>
          <button type="button" className="secondary-button" onClick={() => setRemove(key)}>{words("remove")}</button>
        </article>
      ))}
      {!data.keys.length && <p className="tool-hint">{words("none")}</p>}

      {data.package && (full ? (
        <p className="tool-hint">{words("tooMany", { n: data.max })}</p>
      ) : (
        <form className="flex flex-wrap items-center gap-2" onSubmit={create}>
          <input className="tool-input min-w-0 flex-1" maxLength={60} required placeholder={words("name")} aria-label={words("name")} value={name} onChange={(event) => setName(event.target.value)} />
          <button className="primary-button" disabled={busy}>{words("create")}</button>
        </form>
      ))}

      <ConfirmDialog open={remove !== null} title={words("remove")} message={`${remove?.name ?? ""}: ${words("removeLead")}`}
        confirmLabel={words("remove")} cancelLabel={t("settings.cancel")}
        onCancel={() => setRemove(null)}
        onConfirm={() => {
          const { id } = remove;
          setRemove(null);
          setFresh("");
          api("/orders/key_delete", { id }).then(setData).catch(() => toast.error(t("acct.error")));
        }} />
    </section>
  );
}
