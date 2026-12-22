import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import ConfirmDialog from "../../components/ConfirmDialog";
import { api } from "./api";
import { LoaderRow } from "./Loader";
import { useI18n } from "../../i18n";

// Every Pro licence: what is running, what ends soon, what ended and who gave it.
const words = {
  tr: {
    active: "Etkin", expiring: "30 gün içinde bitecek", expired: "Süresi dolan", cancelled: "İptal / değiştirilen", all: "Tümü",
    search: "Lisans anahtarı, ad ya da e-posta ara", key: "Lisans", user: "Kullanıcı", state: "Durum", start: "Başlangıç", end: "Bitiş", noEnd: "Süresiz",
    source: "Veren", admin: "Panel", hook: "Ödeme", console: "Sunucu", order: "Sipariş", corp: "Kurumsal paket", cancel: "İptal et", cancelTitle: "Lisans iptal edilsin mi?",
    cancelText: "{email} için bu lisans kapanır; başka etkin lisansı yoksa ücretsiz plana döner.", keep: "Vazgeç", empty: "Lisans yok.", failed: "İşlem yapılamadı. Yeniden deneyin.",
    found: "{n} lisans", page: "Sayfa {page} / {pages}", prev: "Önceki", next: "Sonraki", hint: "Yeni Pro lisansı ya da kurumsal paket, Kullanıcılar sekmesindeki “Plan” düğmesiyle verilir.",
    trial: "Deneme (15 gün)", "corp-admin": "Kurumsal paket", byAdmin: "Admin ekledi", note: "Açıklama", packages: "Admin tarafından eklenen kurumsal paketler", seats: "Kullanıcı", owner: "Paket sahibi", by: "Ekleyen",
    proTitle: "Pro kısıtlamaları", proOn: "Açık: ücretsiz hesaplar kayıt, eşleştirme ve çoklu cihaz kullanamaz; yeni üyeler {n} gün Pro dener.", proOff: "Kapalı: herkes Pro özelliklerini kullanır.", saved: "Kaydedildi", plansClosed: "Paketler şu an kapalı: bu ayar ne olursa olsun herkes Pro özelliklerini kullanır.",
    onTitle: "Pro kısıtlamaları açılsın mı?", onText: "Pro lisansı olmayan hesaplar hemen kısıtlanır: kayıt ve eşleştirme kapanır, yalnızca son giriş yapılan cihazdaki oturum açık kalır.", turnOn: "Aç",
  },
  en: {
    active: "Active", expiring: "Ending in 30 days", expired: "Expired", cancelled: "Cancelled / replaced", all: "All",
    search: "Search licence key, name or e-mail", key: "Licence", user: "User", state: "State", start: "Start", end: "End", noEnd: "No end",
    source: "Given by", admin: "Panel", hook: "Payment", console: "Server", order: "Order", corp: "School package", cancel: "Cancel licence", cancelTitle: "Cancel this licence?",
    cancelText: "This licence of {email} is closed; without another active one they go back to the free plan.", keep: "Keep it", empty: "No licences.", failed: "That didn't work. Try again.",
    found: "{n} licences", page: "Page {page} of {pages}", prev: "Previous", next: "Next", hint: "A new Pro licence or school package is given with the “Plan” button on the Users tab.",
    trial: "Trial (15 days)", "corp-admin": "School package", byAdmin: "Added by an admin", note: "Note", packages: "School packages added by an admin", seats: "Users", owner: "Package owner", by: "Added by",
    proTitle: "Pro restrictions", proOn: "On: free accounts cannot save, pair or use several devices; new members try Pro for {n} days.", proOff: "Off: everyone has the Pro features.", saved: "Saved", plansClosed: "The plans are closed now: whatever this says, everyone has the Pro features.",
    onTitle: "Switch Pro restrictions on?", onText: "Accounts without a Pro licence are limited at once: saving and pairing close, and only the device signed in last stays signed in.", turnOn: "Switch on",
  },
};

export default function Licenses() {
  const { lang, locale } = useI18n();
  const w = useCallback((key, values = {}) => Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, value), (words[lang] ?? words.en)[key] ?? key), [lang]);
  const [state, setState] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [pro, setPro] = useState(null);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    api("/admin/pro_settings").then(setPro).catch(() => {});
  }, []);
  const savePro = (active) => api("/admin/pro_settings_save", { active }).then((next) => { setPro(next); toast.success(w("saved")); }).catch(() => toast.error(w("failed")));

  const load = useCallback(() => {
    api("/admin/licenses", { state, search: search.trim(), page }).then(setData).catch(() => toast.error(w("failed")));
  }, [state, search, page, w]);
  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  // A licence ends at the end of a day where the teacher is, so dates are shown in their zone.
  const date = (iso, timeZone) => new Date(iso).toLocaleDateString(locale, { dateStyle: "medium", ...(timeZone ? { timeZone } : {}) });

  return (
    <div className="an">
      {pro && (
        <label className="adm-switch surface mb-4 flex cursor-pointer items-start gap-3 rounded-2xl p-4">
          {/* Switching on limits accounts at once, so it is asked about first. */}
          <input type="checkbox" className="mt-1" checked={pro.active} onChange={() => (pro.active ? savePro(false) : setAsking(true))} />
          <span>
            <span className="block font-semibold text-slate-950">{w("proTitle")}</span>
            <span className="block text-slate-600">{w(pro.active ? "proOn" : "proOff", { n: pro.trial_days })}</span>
            {pro.closed && <span className="block font-semibold text-slate-800">{w("plansClosed")}</span>}
          </span>
        </label>
      )}
      <ConfirmDialog open={asking} title={w("onTitle")} message={w("onText")} confirmLabel={w("turnOn")} cancelLabel={w("keep")}
        onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); savePro(true); }} />
      <dl className="an-stats">
        {["active", "expiring", "expired", "cancelled"].map((key) => (
          <div key={key} className="adm-stat"><dt>{w(key)}</dt><dd>{data?.stats[key] ?? "–"}</dd></div>
        ))}
      </dl>
      <div className="an-filters">
        <input type="text" inputMode="search" className="tool-input an-search" placeholder={w("search")} aria-label={w("search")} value={search}
          onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        <div className="adm-filter" role="group" aria-label={w("state")}>
          {["", "active", "expiring", "expired", "cancelled"].map((value) => (
            <button key={value} type="button" aria-pressed={state === value} onClick={() => { setState(value); setPage(1); }}>{w(value || "all")}</button>
          ))}
        </div>
      </div>
      <p className="an-hint">{w("hint")}</p>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr>{["key", "user", "state", "start", "end", "source", "note"].map((key) => <th key={key}>{w(key)}</th>)}<th aria-label="…" /></tr></thead>
          <tbody>
            {!data && <LoaderRow cols={8} />}
            {data && !data.licenses.length && <tr><td colSpan={8} className="adm-empty">{w("empty")}</td></tr>}
            {data?.licenses.map((row) => (
              <tr key={row.id}>
                <td dir="ltr"><code>{row.key}</code></td>
                <td>{row.name && <span className="adm-name block">{row.name}</span>}<span dir="ltr">{row.email}</span></td>
                <td><span className="adm-tag" data-state={row.state}>{w(row.state)}</span></td>
                <td>{date(row.start, row.timezone)}</td>
                <td>{row.end ? date(row.end, row.timezone) : w("noEnd")}</td>
                <td>
                  {w(row.source)}
                  {row.by_admin && <span className="adm-tag ms-1">{w("byAdmin")}</span>}
                  {row.given_by && <small className="an-hint block" dir="ltr">{row.given_by}</small>}
                </td>
                <td>{row.note || "–"}</td>
                <td className="adm-actions">
                  {(row.state === "active" || row.state === "expiring") && (
                    <button type="button" className="secondary-button adm-danger" onClick={() => setCancelling(row)}>{w("cancel")}</button>
                  )}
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
      {data?.packages.length > 0 && (
        <>
          <h2 className="mt-6 mb-2 text-lg font-semibold text-slate-950">{w("packages")}</h2>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr>{["owner", "seats", "state", "start", "end", "by", "note"].map((key) => <th key={key}>{w(key)}</th>)}</tr></thead>
              <tbody>
                {data.packages.map((row) => (
                  <tr key={row.id}>
                    <td><span dir="ltr">{row.email}</span><small className="an-hint block" dir="ltr">{row.number}</small></td>
                    <td dir="ltr">{row.used} / {row.seats}</td>
                    <td><span className="adm-tag" data-state={row.running ? "active" : "expired"}>{w(row.running ? "active" : "expired")}</span></td>
                    <td>{date(row.start)}</td>
                    <td>{date(row.end)}</td>
                    <td><span className="adm-tag">{w("byAdmin")}</span><small className="an-hint block" dir="ltr">{row.given_by}</small></td>
                    <td>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <ConfirmDialog open={Boolean(cancelling)} title={w("cancelTitle")} message={w("cancelText", { email: cancelling?.email ?? "" })}
        confirmLabel={w("cancel")} cancelLabel={w("keep")} onCancel={() => setCancelling(null)}
        onConfirm={() => {
          const { id } = cancelling;
          setCancelling(null);
          api("/admin/license_cancel", { id }).then(load).catch(() => toast.error(w("failed")));
        }} />
    </div>
  );
}
