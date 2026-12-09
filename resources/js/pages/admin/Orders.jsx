/* eslint-disable react/prop-types */
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import ConfirmDialog from "../../components/ConfirmDialog";
import { formatPrice } from "../../account";
import { useI18n } from "../../i18n";
import { daysLeft } from "../../utils/day";
import { api } from "./api";
import Loader from "./Loader";

// Orders waiting for the money (bank transfers have a view of their own), and the ways to
// pay: which of the four are open and the account a transfer goes to.
const words = {
  tr: {
    transfers: "Havale/EFT talepleri", all: "Tüm siparişler", settings: "Ödeme ayarları", pending: "Onay bekleyen", approved: "Onaylanan", rejected: "Reddedilen", cancelled: "İptal", any: "Hepsi",
    pro: "Pro", corporate: "Kurumsal", users: "{n} kullanıcı", monthly: "aylık", yearly: "yıllık", apple_pay: "Apple Pay", google_pay: "Google Pay", card: "Kredi kartı", transfer: "Havale/EFT", admin: "Admin ekledi",
    approve: "Onayla", reject: "Reddet", revoke: "İptal et", ended: "Süresi doldu", billing: "Fatura bilgileri", members: "Kurum kullanıcıları ({n})", waiting: "kayıt bekliyor", until: "{date} tarihine kadar", left: "{n} gün kaldı",
    approveTitle: "Sipariş onaylansın mı?", approveText: "Ödemenin hesaba geçtiğinden emin olun. Paket hemen açılır ve alıcıya e-posta gider.",
    rejectTitle: "Sipariş reddedilsin mi?", rejectText: "Paket açılmaz.", cancelTitle: "Onaylı sipariş iptal edilsin mi?", cancelText: "Bu siparişle açılan Pro lisansları kapanır.",
    empty: "Sipariş yok.", page: "Sayfa {page} / {pages}", prev: "Önceki", next: "Sonraki", close: "Vazgeç", done: "Kaydedildi", failed: "İşlem yapılamadı. Yeniden deneyin.",
    methods: "Ödeme sayfasında açık yöntemler", bank: "Havale/EFT hesabı", bank_name: "Banka adı", bank_holder: "Hesap adı (hesap sahibi)", bank_iban: "IBAN", bank_swift: "SWIFT / BIC kodu", bank_note: "Ek not (İsteğe bağlı)", save: "Kaydet",
    periods: "Satışa açık süreler (Pro)", monthlyPeriod: "Aylık", yearlyPeriod: "Yıllık", periodsHint: "Lisans bitişi seçilen süreye göre hesaplanır: onaydan itibaren 1 ay veya 1 yıl. Kurumsal paket her zaman yıllıktır.",
    integration: "Kart, Apple Pay ve Google Pay için ödeme kuruluşu henüz bağlı değil: bu yöntemlerle gelen siparişlerde ücret çekilmez, onay sizden beklenir.",
    noIban: "IBAN girilmedi: alıcıya banka bilgisinin e-postayla gönderileceği yazılır.",
  },
  en: {
    transfers: "Bank transfers", all: "All orders", settings: "Payment settings", pending: "Waiting", approved: "Approved", rejected: "Rejected", cancelled: "Cancelled", any: "Any",
    pro: "Pro", corporate: "School", users: "{n} users", monthly: "monthly", yearly: "yearly", apple_pay: "Apple Pay", google_pay: "Google Pay", card: "Credit card", transfer: "Bank transfer", admin: "Added by an admin",
    approve: "Approve", reject: "Reject", revoke: "Cancel", ended: "Ended", billing: "Billing details", members: "School users ({n})", waiting: "waiting for sign-up", until: "until {date}", left: "{n} days left",
    approveTitle: "Approve this order?", approveText: "Make sure the money has arrived. The package opens at once and the buyer gets an e-mail.",
    rejectTitle: "Reject this order?", rejectText: "The package is not opened.", cancelTitle: "Cancel this approved order?", cancelText: "The Pro licences this order opened are closed.",
    empty: "No orders.", page: "Page {page} of {pages}", prev: "Previous", next: "Next", close: "Back", done: "Saved", failed: "That didn't work. Try again.",
    methods: "Methods open on the payment page", bank: "Account for transfers", bank_name: "Bank name", bank_holder: "Account name (holder)", bank_iban: "IBAN", bank_swift: "SWIFT / BIC code", bank_note: "Extra note (optional)", save: "Save",
    periods: "Periods on sale (Pro)", monthlyPeriod: "Monthly", yearlyPeriod: "Yearly", periodsHint: "A licence ends by the period chosen: 1 month or 1 year from approval. The school package is always yearly.",
    integration: "No payment provider is connected for cards, Apple Pay and Google Pay yet: nothing is charged for those orders and they wait for your approval.",
    noIban: "No IBAN entered: the buyer is told the bank details will be e-mailed.",
  },
};
const METHODS = ["apple_pay", "google_pay", "card", "transfer"];
const PERIODS = ["monthly", "yearly"];
const BANK = ["bank_name", "bank_holder", "bank_iban", "bank_swift", "bank_note"];

function Settings({ w }) {
  const [form, setForm] = useState(null);
  const load = (data) => setForm({ methods: data.methods, periods: data.periods, ...data.bank });
  useEffect(() => {
    api("/admin/payments").then(load).catch(() => toast.error(w("failed")));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!form) return <Loader />;
  const save = (event) => {
    event.preventDefault();
    api("/admin/payments_save", form).then((data) => { load(data); toast.success(w("done")); }).catch(() => toast.error(w("failed")));
  };
  return (
    <form className="pf-card adm-form max-w-xl" onSubmit={save}>
      <h3 className="pf-card-title">{w("methods")}</h3>
      {METHODS.map((id) => (
        <label key={id} className="adm-check">
          <input type="checkbox" checked={form.methods.includes(id)}
            onChange={(event) => setForm({ ...form, methods: event.target.checked ? [...form.methods, id] : form.methods.filter((m) => m !== id) })} />
          {w(id)}
        </label>
      ))}
      <p className="tool-hint">{w("integration")}</p>
      <h3 className="pf-card-title mt-3">{w("periods")}</h3>
      {PERIODS.map((id) => (
        <label key={id} className="adm-check">
          {/* One of the two always stays open. */}
          <input type="checkbox" checked={form.periods.includes(id)} disabled={form.periods.length === 1 && form.periods.includes(id)}
            onChange={(event) => setForm({ ...form, periods: event.target.checked ? [...form.periods, id] : form.periods.filter((p) => p !== id) })} />
          {w(`${id}Period`)}
        </label>
      ))}
      <p className="tool-hint">{w("periodsHint")}</p>
      <h3 className="pf-card-title mt-3">{w("bank")}</h3>
      {BANK.map((name) => (
        <label key={name} className="auth-field">
          <span className="field-label">{w(name)}</span>
          <input className="tool-input w-full" maxLength={190} dir={name === "bank_iban" || name === "bank_swift" ? "ltr" : "auto"} value={form[name] ?? ""}
            onChange={(event) => setForm({ ...form, [name]: event.target.value })} />
        </label>
      ))}
      {form.methods.includes("transfer") && !form.bank_iban && <p className="tool-error">{w("noIban")}</p>}
      <button className="primary-button justify-center">{w("save")}</button>
    </form>
  );
}

function List({ w, transfers, onCounts }) {
  const { locale } = useI18n();
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [asking, setAsking] = useState(null); // { id, number, action }

  const load = useCallback(() => {
    api("/admin/orders", { status, method: transfers ? "transfer" : "", page })
      .then((answer) => { setData(answer); onCounts(answer.transfers); })
      .catch(() => toast.error(w("failed")));
  }, [status, transfers, page]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(load, [load]);

  const date = (iso) => new Date(iso).toLocaleDateString(locale, { dateStyle: "medium" });
  const decide = () => {
    const { id, action } = asking;
    setAsking(null);
    api("/admin/order_decide", { id, action }).then(() => toast.success(w("done"))).catch(() => toast.error(w("failed"))).finally(load);
  };
  const ask = (order, action) => setAsking({ id: order.id, number: order.number, action });
  const billing = (b) => [b.name, b.company, [b.line1, b.line2].filter(Boolean).join(", "), [b.postal, b.district, b.city, b.country].filter(Boolean).join(" "),
    [b.tax_office, b.tax_number].filter(Boolean).join(" · ")].filter(Boolean);

  return (
    <>
      <div className="adm-filter mb-3" role="group">
        {["pending", "approved", "rejected", "cancelled", ""].map((id) => (
          <button key={id || "any"} type="button" aria-pressed={status === id} onClick={() => { setStatus(id); setPage(1); }}>{w(id || "any")}</button>
        ))}
      </div>
      {!data && <Loader />}
      {data?.orders.length === 0 && <p className="pf-muted">{w("empty")}</p>}
      <div className="grid gap-3">
        {data?.orders.map((order) => (
          <article key={order.id} className="pf-card pay-order !border-0 !pt-5">
            <header>
              <h3 dir="ltr">{order.number} · {formatPrice(order.total, locale)}</h3>
              <span className="pay-status" data-state={order.status}>{w(order.status === "approved" && !order.running ? "ended" : order.status)}</span>
            </header>
            <p className="break-all font-semibold" dir="ltr">{order.email}</p>
            <p className="pf-muted">
              {order.plan === "pro" ? `${w("pro")}, ${w(order.period)}` : `${w("corporate")}, ${w("users", { n: order.seats })}`}
              {" · "}{w(order.method)} · {date(order.created_at)}
              {order.status === "approved" && order.end && ` · ${w("until", { date: date(order.end) })}`}
              {order.running && order.end && ` · ${w("left", { n: daysLeft(order.end) })}`}
            </p>
            <details>
              <summary className="cursor-pointer font-semibold">{w("billing")}</summary>
              {billing(order.billing).map((line) => <p key={line} className="text-sm" dir="auto">{line}</p>)}
            </details>
            {order.members.length > 0 && (
              <details>
                <summary className="cursor-pointer font-semibold">{w("members", { n: order.members.length })}</summary>
                {order.members.map((member) => <p key={member.email} className="break-all text-sm" dir="ltr">{member.email}{!member.active && ` (${w("waiting")})`}</p>)}
              </details>
            )}
            <div className="flex flex-wrap gap-2">
              {order.status === "pending" && (
                <>
                  <button type="button" className="primary-button" onClick={() => ask(order, "approve")}>{w("approve")}</button>
                  <button type="button" className="secondary-button" onClick={() => ask(order, "reject")}>{w("reject")}</button>
                </>
              )}
              {order.running && <button type="button" className="secondary-button" onClick={() => ask(order, "cancel")}>{w("revoke")}</button>}
            </div>
          </article>
        ))}
      </div>
      {data && data.pages > 1 && (
        <div className="mt-3 flex items-center justify-center gap-3">
          <button type="button" className="secondary-button" disabled={page <= 1} onClick={() => setPage(page - 1)}>{w("prev")}</button>
          <span>{w("page", { page: data.page, pages: data.pages })}</span>
          <button type="button" className="secondary-button" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>{w("next")}</button>
        </div>
      )}
      <ConfirmDialog open={asking !== null} title={asking ? w(`${asking.action}Title`) : ""} message={asking ? `${asking.number}: ${w(`${asking.action}Text`)}` : ""}
        confirmLabel={asking ? w(asking.action === "cancel" ? "revoke" : asking.action) : ""} cancelLabel={w("close")}
        onCancel={() => setAsking(null)} onConfirm={decide} />
    </>
  );
}

export default function Orders() {
  const { lang } = useI18n();
  const w = (key, values = {}) => Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, value), (words[lang] ?? words.en)[key] ?? key);
  const [view, setView] = useState("transfers");
  const [waiting, setWaiting] = useState(0);

  return (
    <section>
      <div className="adm-seg mb-4" role="group">
        {["transfers", "all", "settings"].map((id) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
            {w(id)}{id === "transfers" && waiting > 0 && ` (${waiting})`}
          </button>
        ))}
      </div>
      {view === "settings" ? <Settings w={w} /> : <List key={view} w={w} transfers={view === "transfers"} onCounts={setWaiting} />}
    </section>
  );
}
