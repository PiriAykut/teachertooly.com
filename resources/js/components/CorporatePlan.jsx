import { useState } from "react";
import { PiBuildingsDuotone } from "react-icons/pi";
import ContactDialog from "./ContactDialog";
import { useI18n } from "../i18n";
import { formatPrice } from "../account";
import { finalPrice, lastDay, unitOf, usePricing } from "../pricing";

// The school package: choose how many users, see the price per user and the total. Asking
// for it opens the contact form with the choice written in.
export default function CorporatePlan() {
  const { t, locale } = useI18n();
  const corporate = usePricing().corporate;
  const [chosen, setChosen] = useState(10);
  const [asking, setAsking] = useState(false);
  if (!corporate) return null;
  const { tiers, max_users: max, discount } = corporate;
  const users = Math.min(chosen, max);
  // The first step's price is the usual one; more users and a campaign bring it down.
  const usual = tiers[0].price;
  const unit = finalPrice(unitOf(tiers, users), discount);
  const off = Math.round((1 - unit / usual) * 100);
  const total = Math.round(unit * users * 100) / 100;
  const money = (amount) => formatPrice(amount, locale);

  return (
    <section className="pf-card corp" aria-labelledby="corp-title">
      <h2 id="corp-title" className="pf-card-title"><PiBuildingsDuotone aria-hidden="true" />{t("plans.corp")}</h2>
      <p className="pf-muted">{t("plans.corpLead")}</p>
      <label className="corp-range">
        <span>{t("plans.corpUsers")}<output>{users}</output></span>
        <input type="range" min="1" max={max} value={users} style={{ "--fill": `${max > 1 ? ((users - 1) / (max - 1)) * 100 : 100}%` }}
          onChange={(event) => setChosen(Number(event.target.value))} />
      </label>
      <div className="pro-price pro-price-center">
        <p className="pro-price-main">
          {off > 0 && <s className="price-old">{money(usual)}</s>}
          <b>{money(unit)}</b>
          <span>{t("plans.corpPerUser")}</span>
        </p>
        {off > 0 && (
          <p className="price-off">{t("price.off", { n: off })}{discount && ` · ${t("price.until", { date: lastDay(discount.until, locale) })}`}</p>
        )}
        <p className="corp-total">{t("plans.corpTotal")}: <b>{money(total)}</b></p>
      </div>
      <button type="button" className="primary-button w-full justify-center" onClick={() => setAsking(true)}>{t("plans.corpAsk")}</button>
      {asking && (
        <ContactDialog onClose={() => setAsking(false)}
          start={{ subject: t("plans.corpSubject", { n: users }), message: t("plans.corpMessage", { n: users, unit: money(unit), total: money(total) }) }} />
      )}
    </section>
  );
}
