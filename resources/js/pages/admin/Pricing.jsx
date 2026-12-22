/* eslint-disable react/prop-types */
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { PiPencilSimpleBold, PiPlusBold, PiTrashDuotone } from "react-icons/pi";
import ConfirmDialog from "../../components/ConfirmDialog";
import { formatPrice } from "../../account";
import { useI18n } from "../../i18n";
import { api } from "./api";
import Loader from "./Loader";

// The plans' prices, each from a start day until the next one, and discounts that run
// between two days.
const words = {
  tr: {
    pro: "Pro paketi", corporate: "Kurumsal paket", discounts: "İndirimler", start: "Başlangıç tarihi", end: "Bitiş tarihi (dahil)",
    monthly: "Aylık fiyat ($)", yearly: "Yıllık fiyat ($)", minUsers: "Seçilebilecek en az kullanıcı (en az 3)", maxUsers: "Seçilebilecek en fazla kullanıcı", upto: "Kaç kullanıcıya kadar", andMore: "ve üzeri", unit: "Kişi başı yıllık ($)",
    addTier: "Kademe ekle", removeTier: "Kademeyi sil", save: "Kaydet", saved: "Kaydedildi", cancel: "Vazgeç", edit: "Düzenle", remove: "Sil",
    priceHint: "Fiyat, başlangıç tarihinden bir sonraki tarihli fiyata kadar geçerlidir. Aynı tarihle kaydetmek o kaydı değiştirir.",
    discountHint: "İndirim yalnızca iki tarih arasında görünür. Aynı güne birden çok indirim denk gelirse en yükseği uygulanır.",
    now: "Bugün geçerli", builtIn: "Henüz fiyat girilmedi: varsayılan fiyatlar gösteriliyor.", active: "Yürürlükte", upcoming: "Gelecek", past: "Geçmiş",
    name: "İndirim adı", percent: "İndirim oranı (%)", applies: "Geçerli olduğu paket", all: "Tüm paketler", empty: "Kayıt yok.",
    removePrice: "Bu fiyat silinsin mi?", removeDiscount: "Bu indirim silinsin mi?", removeText: "Silinen kayıt geri gelmez.",
    plansTitle: "Paketleri Kapat", plansOpen: "Paketler satışta. Fiyatlar sitede görünüyor.", plansClosed: "Paketler süresiz kapalı. Sitede yalnızca ücretsiz bilgisi görünüyor.", plansClosedUntil: "Paketler {date} günü sonuna kadar kapalı. Sitede yalnızca ücretsiz bilgisi görünüyor.",
    plansHint: "Kapalıyken fiyatlar ve satın alma siteden kalkar, tüm özellikler herkese açılır. Alınmış paketler geçerliliğini korur. Paketler yeniden açılınca, Lisanslar sayfasındaki Pro kısıtlamaları açıksa yeniden uygulanır.",
    closeUntil: "Kapalı Kalacağı Son Gün (İsteğe Bağlı)", closeUntilHint: "Boş bırakılırsa siz açana kadar kapalı kalır.", showDate: "Tarihi Sitede Göster", showDateHint: "İşaretlenirse sitede “… tarihine kadar” yazar, işaretlenmezse tarih hiç görünmez.", closePlans: "Paketleri Kapat", openPlans: "Paketleri Aç", update: "Güncelle", stateOpen: "Satışta", stateClosed: "Kapalı",
    bad_tiers: "Kademelerin kullanıcı sayıları artarak gitmeli.", bad_request: "Alanları kontrol edin.", failed: "İşlem yapılamadı. Yeniden deneyin.",
  },
  en: {
    pro: "Pro plan", corporate: "School plan", discounts: "Discounts", start: "Starts on", end: "Last day",
    monthly: "Monthly price ($)", yearly: "Yearly price ($)", minUsers: "Fewest users that can be chosen (3 or more)", maxUsers: "Most users that can be chosen", upto: "Up to how many users", andMore: "and more", unit: "Per user a year ($)",
    addTier: "Add a step", removeTier: "Remove step", save: "Save", saved: "Saved", cancel: "Cancel", edit: "Edit", remove: "Delete",
    priceHint: "A price holds from its start day until the next dated price. Saving with the same day replaces it.",
    discountHint: "A discount shows only between its two days. When several cover a day, the largest applies.",
    now: "In force today", builtIn: "No price entered yet: the built-in prices are shown.", active: "In force", upcoming: "Coming", past: "Past",
    name: "Discount name", percent: "Discount (%)", applies: "Plan it applies to", all: "All plans", empty: "Nothing yet.",
    removePrice: "Delete this price?", removeDiscount: "Delete this discount?", removeText: "It cannot be brought back.",
    plansTitle: "Close The Plans", plansOpen: "The plans are on sale. Prices are shown on the site.", plansClosed: "The plans are closed with no end date. The site only says that it is free.", plansClosedUntil: "The plans are closed until the end of {date}. The site only says that it is free.",
    plansHint: "While closed, prices and buying leave the site and every feature is open to everyone. Plans already bought stay valid. When the plans open again, the Pro restrictions on the Licences page apply again if they are on.",
    closeUntil: "Last Closed Day (Optional)", closeUntilHint: "Left empty, they stay closed until you open them.", showDate: "Show The Date On The Site", showDateHint: "When ticked the site says “until …”; otherwise no date is shown.", closePlans: "Close The Plans", openPlans: "Open The Plans", update: "Update", stateOpen: "On Sale", stateClosed: "Closed",
    bad_tiers: "The steps' user numbers must go up.", bad_request: "Please check the fields.", failed: "That didn't work. Try again.",
  },
};

const Field = ({ label, ...input }) => (
  <label className="auth-field">
    <span className="field-label">{label}</span>
    <input className="tool-input w-full" required {...input} />
  </label>
);
const money = { type: "number", min: "0.01", step: "0.01", inputMode: "decimal" };

// A plan's price form. It starts from the price in force, ready to be given a new day.
function PriceForm({ w, plan, initial, onSave }) {
  const [form, setForm] = useState(initial);
  useEffect(() => setForm(initial), [initial]);
  const set = (patch) => setForm({ ...form, ...patch });
  const tier = (i, patch) => set({ tiers: form.tiers.map((row, n) => (n === i ? { ...row, ...patch } : row)) });
  const addTier = () => {
    const before = form.tiers.at(-2)?.upto || 0;
    const open = form.tiers.at(-1);
    set({ tiers: [...form.tiers.slice(0, -1), { upto: Number(before) + 5, price: open.price }, open] });
  };

  return (
    <form className="adm-form" onSubmit={(event) => { event.preventDefault(); onSave("price_save", { ...form, plan }); }}>
      <Field label={w("start")} type="date" value={form.start_date} onChange={(event) => set({ start_date: event.target.value })} />
      {plan === "pro" ? (
        <>
          <Field label={w("monthly")} {...money} value={form.monthly} onChange={(event) => set({ monthly: event.target.value })} />
          <Field label={w("yearly")} {...money} value={form.yearly} onChange={(event) => set({ yearly: event.target.value })} />
        </>
      ) : (
        <>
          <Field label={w("minUsers")} type="number" min="3" max="1000" value={form.min_users} onChange={(event) => set({ min_users: event.target.value })} />
          <Field label={w("maxUsers")} type="number" min={form.min_users || 3} max="1000" value={form.max_users} onChange={(event) => set({ max_users: event.target.value })} />
          {form.tiers.map((row, i) => {
            const last = i === form.tiers.length - 1;
            return (
              <div key={i} className="adm-tier">
                {last ? (
                  <label className="auth-field">
                    <span className="field-label">{w("upto")}</span>
                    <input className="tool-input w-full" disabled value={`${Number(form.tiers[i - 1]?.upto || 0) + 1} ${w("andMore")}`} />
                  </label>
                ) : (
                  <Field label={w("upto")} type="number" min="1" max="1000" value={row.upto} onChange={(event) => tier(i, { upto: event.target.value })} />
                )}
                <Field label={w("unit")} {...money} value={row.price} onChange={(event) => tier(i, { price: event.target.value })} />
                <button type="button" className="secondary-button px-3" disabled={last} title={w("removeTier")} aria-label={w("removeTier")}
                  onClick={() => set({ tiers: form.tiers.filter((_, n) => n !== i) })}>
                  <PiTrashDuotone aria-hidden="true" />
                </button>
              </div>
            );
          })}
          <button type="button" className="secondary-button" disabled={form.tiers.length >= 20} onClick={addTier}><PiPlusBold aria-hidden="true" />{w("addTier")}</button>
        </>
      )}
      <button className="primary-button">{w("save")}</button>
    </form>
  );
}

// Takes every plan off the site, with or without a last day, or puts them back.
function CloseForm({ w, closing, today, day, onSave }) {
  const [until, setUntil] = useState(closing?.until ?? "");
  const [show, setShow] = useState(closing?.show_date ?? false);
  useEffect(() => {
    setUntil(closing?.until ?? "");
    setShow(closing?.show_date ?? false);
  }, [closing]);
  return (
    <section className="an-card mb-4">
      <header>
        <h2>{w("plansTitle")}</h2>
        <span className="adm-tag" data-state={closing ? "expired" : "active"}>{w(closing ? "stateClosed" : "stateOpen")}</span>
      </header>
      <p className="mb-1 text-slate-700" role="status">{closing ? (closing.until ? w("plansClosedUntil").replace("{date}", day(closing.until)) : w("plansClosed")) : w("plansOpen")}</p>
      <p className="an-hint">{w("plansHint")}</p>
      <form className="adm-form" onSubmit={(event) => { event.preventDefault(); onSave("plans_close", { closed: true, until: until || null, show_date: Boolean(until) && show }); }}>
        <label className="auth-field max-w-sm">
          <span className="field-label">{w("closeUntil")}</span>
          <input className="tool-input w-full" type="date" min={today} value={until} onChange={(event) => setUntil(event.target.value)} />
          <span className="tool-hint">{w("closeUntilHint")}</span>
        </label>
        <div>
          <label className="adm-check">
            <input type="checkbox" disabled={!until} checked={Boolean(until) && show} onChange={(event) => setShow(event.target.checked)} />
            {w("showDate")}
          </label>
          <span className="tool-hint">{w("showDateHint")}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={closing ? "secondary-button" : "primary-button"}>{w(closing ? "update" : "closePlans")}</button>
          {closing && <button type="button" className="primary-button" onClick={() => onSave("plans_close", { closed: false })}>{w("openPlans")}</button>}
        </div>
      </form>
    </section>
  );
}

const emptyDiscount = (today) => ({ name: "", percent: 10, plan: "all", start_date: today, end_date: today });

export default function Pricing() {
  const { lang, locale } = useI18n();
  const w = useCallback((key) => (words[lang] ?? words.en)[key] ?? key, [lang]);
  const [data, setData] = useState(null);
  const [initial, setInitial] = useState(null);
  const [discount, setDiscount] = useState(null);
  const [removing, setRemoving] = useState(null); // { action, id }

  const formOf = (row) => ({ start_date: row.start_date, ...row.data, ...(row.data.tiers ? { tiers: row.data.tiers.map((tier) => ({ upto: tier.upto ?? "", price: tier.price })) } : {}) });
  const take = useCallback((next) => {
    setData(next);
    setInitial(Object.fromEntries(["pro", "corporate"].map((plan) => [plan, formOf({ start_date: next.today, data: next.current[plan].data })])));
    setDiscount(emptyDiscount(next.today));
  }, []);
  useEffect(() => {
    api("/admin/pricing").then(take).catch(() => toast.error(w("failed")));
  }, [take, w]);

  const send = (action, body, done = "saved") => api(`/admin/${action}`, body)
    .then((next) => { take(next); if (done) toast.success(w(done)); })
    .catch((problem) => toast.error(w(["bad_tiers", "bad_request"].includes(problem.error) ? problem.error : "failed")));

  if (!data) return <Loader />;
  const day = (value) => new Date(`${value}T12:00:00`).toLocaleDateString(locale, { dateStyle: "medium" });
  const summary = (value) => (value.tiers
    ? value.tiers.map((tier, i) => `${(value.tiers[i - 1]?.upto ?? 0) + 1}${tier.upto === null ? "+" : `–${tier.upto}`}: ${formatPrice(tier.price, locale)}`).join(" · ") + ` (min ${value.min_users}, max ${value.max_users})`
    : `${w("monthly")}: ${formatPrice(value.monthly, locale)} · ${w("yearly")}: ${formatPrice(value.yearly, locale)}`);
  const tag = (state) => <span className="adm-tag" data-state={state}>{w(state)}</span>;
  const actions = (onEdit, onRemove) => (
    <td className="adm-actions">
      <button type="button" className="secondary-button adm-icon" title={w("edit")} aria-label={w("edit")} onClick={onEdit}><PiPencilSimpleBold aria-hidden="true" /></button>
      <button type="button" className="secondary-button adm-icon adm-danger" title={w("remove")} aria-label={w("remove")} onClick={onRemove}><PiTrashDuotone aria-hidden="true" /></button>
    </td>
  );

  return (
    <div className="an">
      <CloseForm w={w} closing={data.closing} today={data.today} day={day} onSave={send} />
      <p className="an-hint">{w("priceHint")}</p>
      <div className="adm-prices">
        {["pro", "corporate"].map((plan) => {
          const rows = data.prices.filter((row) => row.plan === plan);
          return (
            <section key={plan} className="an-card">
              <header><h2>{w(plan)}</h2></header>
              <p className="an-hint">{data.current[plan].id ? `${w("now")}: ${summary(data.current[plan].data)}` : w("builtIn")}</p>
              <PriceForm w={w} plan={plan} initial={initial[plan]} onSave={send} />
              {rows.length > 0 && (
                <div className="adm-table-wrap mt-3">
                  <table className="adm-table">
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.id}>
                          <td>{day(row.start_date)}<span className="block">{tag(row.state)}</span></td>
                          <td className="whitespace-normal">{summary(row.data)}</td>
                          {actions(() => setInitial({ ...initial, [plan]: formOf(row) }), () => setRemoving({ action: "price_delete", id: row.id, title: "removePrice" }))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          );
        })}
        <section className="an-card">
          <header><h2>{w("discounts")}</h2></header>
          <p className="an-hint">{w("discountHint")}</p>
          <form className="adm-form" onSubmit={(event) => { event.preventDefault(); send("discount_save", discount); }}>
            <Field label={w("name")} maxLength={80} value={discount.name} onChange={(event) => setDiscount({ ...discount, name: event.target.value })} />
            <Field label={w("percent")} type="number" min="1" max="99" value={discount.percent} onChange={(event) => setDiscount({ ...discount, percent: event.target.value })} />
            <label className="auth-field">
              <span className="field-label">{w("applies")}</span>
              <select className="tool-input w-full" value={discount.plan} onChange={(event) => setDiscount({ ...discount, plan: event.target.value })}>
                {["all", "pro", "corporate"].map((id) => <option key={id} value={id}>{w(id)}</option>)}
              </select>
            </label>
            <Field label={w("start")} type="date" value={discount.start_date} onChange={(event) => setDiscount({ ...discount, start_date: event.target.value })} />
            <Field label={w("end")} type="date" min={discount.start_date} value={discount.end_date} onChange={(event) => setDiscount({ ...discount, end_date: event.target.value })} />
            <div className="adm-dialog-foot">
              {discount.id && <button type="button" className="secondary-button" onClick={() => setDiscount(emptyDiscount(data.today))}>{w("cancel")}</button>}
              <button className="primary-button">{w("save")}</button>
            </div>
          </form>
          {!data.discounts.length && <p className="an-empty">{w("empty")}</p>}
          {data.discounts.length > 0 && (
            <div className="adm-table-wrap mt-3">
              <table className="adm-table">
                <tbody>
                  {data.discounts.map((row) => (
                    <tr key={row.id}>
                      <td className="whitespace-normal">
                        <span className="adm-name block">{row.name} · %{row.percent}</span>
                        <span className="block">{w(row.plan)}</span>
                        <span className="block">{day(row.start_date)} – {day(row.end_date)}</span>
                        {tag(row.state)}
                      </td>
                      {actions(() => setDiscount(row), () => setRemoving({ action: "discount_delete", id: row.id, title: "removeDiscount" }))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
      <ConfirmDialog open={Boolean(removing)} title={removing ? w(removing.title) : ""} message={w("removeText")} confirmLabel={w("remove")} cancelLabel={w("cancel")}
        onCancel={() => setRemoving(null)}
        onConfirm={() => { const { action, id } = removing; setRemoving(null); send(action, { id }, null); }} />
    </div>
  );
}
