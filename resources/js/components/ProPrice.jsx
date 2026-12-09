import PropTypes from "prop-types";
import { useI18n } from "../i18n";
import { formatPrice } from "../account";
import { FREE_MONTHS_SHOWN, finalPrice, freeMonths, lastDay, usePricing } from "../pricing";

// The price of Pro: the yearly price large with the monthly one beside it and what the year
// gives away ("4 months free"), or only the monthly one when that is what is sold. While a discount runs, the
// usual price is struck through.
export default function ProPrice({ className = "" }) {
  const { t, locale } = useI18n();
  const { pro, periods = ["yearly"] } = usePricing();
  const { monthly, yearly, discount } = pro;
  const byYear = periods.includes("yearly");
  const now = finalPrice(byYear ? yearly : monthly, discount);
  const month = finalPrice(monthly, discount);
  const saving = Math.round((1 - now / (month * 12)) * 100);
  const free = byYear ? freeMonths(now, month) : 0;
  return (
    <div className={`pro-price ${className}`}>
      <p className="pro-price-main">
        {discount && <s className="price-old">{formatPrice(byYear ? yearly : monthly, locale)}</s>}
        <b>{formatPrice(now, locale)}</b>
        <span>{t(byYear ? "price.perYear" : "price.perMonth")}</span>
      </p>
      {discount && <p className="price-off">{t("price.off", { n: discount.percent })} · {t("price.until", { date: lastDay(discount.until, locale) })}</p>}
      {/* The monthly price is always told: as a way to pay when it is sold, else to compare with. */}
      {byYear && (
        <p className="pro-price-alt">
          {t(periods.includes("monthly") ? "price.orMonthly" : "price.monthlyRef", { price: formatPrice(month, locale) })}
          {free >= FREE_MONTHS_SHOWN ? <span className="pro-price-save">{t("price.monthsFree", { n: FREE_MONTHS_SHOWN })}</span>
            : saving > 0 && <span className="pro-price-save">{t("price.save", { n: saving })}</span>}
        </p>
      )}
    </div>
  );
}

ProPrice.propTypes = { className: PropTypes.string };
