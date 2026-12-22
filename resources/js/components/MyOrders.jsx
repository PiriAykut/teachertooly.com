import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PiReceiptDuotone } from "react-icons/pi";
import toast from "react-hot-toast";
import ConfirmDialog from "./ConfirmDialog";
import { useI18n } from "../i18n";
import { daysLeft } from "../utils/day";
import { api, formatPrice, plansClosed, refreshAccount } from "../account";
import { checkoutWords } from "../pages/checkoutWords";
import { BankDetails } from "../pages/Checkout";

// The profile's own orders and, for a running school package, its list of e-mail
// addresses: one box for every user that was bought.

function Members({ order, words, onSaved }) {
  const { t, lang } = useI18n();
  const boxes = (members) => Array.from({ length: order.seats }, (_, i) => members[i]?.email ?? "");
  const [emails, setEmails] = useState(() => boxes(order.members));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const state = Object.fromEntries(order.members.map((member) => [member.email, member.active]));

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api("/orders/members", { id: order.id, emails, locale: lang });
      onSaved(data);
      setEmails(boxes(data.orders.find((item) => item.id === order.id)?.members ?? []));
      toast.success(words("saved"));
      // The buyer's own address may be on it, or off it now.
      refreshAccount().catch(() => {});
    } catch (problem) {
      setError(problem.error === "bad_email" ? words("badEmail", { email: problem.data?.email ?? "" }) : t("acct.error"));
    }
    setBusy(false);
  };

  return (
    <form className="pay-members" onSubmit={save}>
      <h4>{words("members")}</h4>
      <p className="tool-hint">{words("membersLead")}</p>
      <div className="pay-member-list">
        {emails.map((email, i) => {
          const known = state[email.trim().toLowerCase()];
          return (
            <label key={i} className="pay-member">
              <span className="sr-only">{words("member", { n: i + 1 })}</span>
              <input className="tool-input w-full" type="email" dir="ltr" maxLength={190} placeholder={words("member", { n: i + 1 })} value={email}
                onChange={(event) => setEmails(emails.map((old, n) => (n === i ? event.target.value : old)))} />
              {known !== undefined && <span className="adm-tag" data-you={known ? undefined : ""}>{words(known ? "active" : "waiting")}</span>}
            </label>
          );
        })}
      </div>
      {error && <p className="tool-error" role="alert">{error}</p>}
      <button className="primary-button" disabled={busy}>{words("save")}</button>
    </form>
  );
}

Members.propTypes = { order: PropTypes.object.isRequired, words: PropTypes.func.isRequired, onSaved: PropTypes.func.isRequired };

export default function MyOrders() {
  const { t, lang, locale } = useI18n();
  const words = checkoutWords(lang);
  const [data, setData] = useState(null);
  const [withdraw, setWithdraw] = useState(null);

  useEffect(() => {
    api("/orders/mine").then(setData).catch(() => {});
  }, []);

  if (!data?.orders.length) return null;
  const date = (iso) => new Date(iso).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
  const status = (order) => (order.status === "approved" && !order.running ? "ended" : order.status);

  return (
    <section className="pf-card pay-orders" aria-labelledby="pay-orders">
      <h2 id="pay-orders" className="pf-card-title"><PiReceiptDuotone aria-hidden="true" />{words("orders")}</h2>
      {data.orders.map((order) => (
        <article key={order.id} className="pay-order">
          <header>
            <h3>{order.plan === "pro" ? `${words("pro")} · ${words(order.period)}` : `${words("corp")} · ${words("users", { n: order.seats })}`}</h3>
            <span className="pay-status" data-state={status(order)}>{words(status(order))}</span>
          </header>
          <p className="pf-muted">
            <span dir="ltr">{order.number}</span> · {formatPrice(order.total, locale)} · {date(order.created_at)}
            {order.running && order.end && ` · ${words("validUntil", { date: date(order.end) })} · ${words("daysLeft", { n: daysLeft(order.end) })}`}
          </p>
          {/* A school buys again here; a teacher's own Pro is renewed on the plan card. */}
          {!plansClosed && order.plan === "corporate" && order.status === "approved" && daysLeft(order.end) <= 30 && (
            <Link className="secondary-button" to={`/checkout?plan=corporate&users=${order.seats}`}>{words("renew")}</Link>
          )}
          {order.status === "pending" && (
            <>
              {order.method === "transfer"
                ? (<><p className="tool-hint">{words("transferLead")}</p><BankDetails bank={data.bank} words={words} /></>)
                : <p className="tool-hint">{words("notOpen")}</p>}
              <button type="button" className="secondary-button" onClick={() => setWithdraw(order.id)}>{words("withdraw")}</button>
            </>
          )}
          {order.running && order.plan === "corporate" && <Members order={order} words={words} onSaved={setData} />}
        </article>
      ))}
      <ConfirmDialog open={withdraw !== null} title={words("withdraw")} message={data.orders.find((o) => o.id === withdraw)?.number ?? ""}
        confirmLabel={words("withdraw")} cancelLabel={t("settings.cancel")}
        onCancel={() => setWithdraw(null)}
        onConfirm={() => {
          const id = withdraw;
          setWithdraw(null);
          api("/orders/withdraw", { id }).then(setData).catch(() => toast.error(t("acct.error")));
        }} />
    </section>
  );
}
