import PropTypes from "prop-types";
import { useI18n } from "../i18n";
import { formatPrice } from "../account";
import { finalPrice, lastDay, usePricing } from "../pricing";

// The price of Pro: the yearly price large, the monthly one beside it, and the saving. While
// a discount runs, the usual price is struck through.
export default function ProPrice({ className = "" }) {
  const { t, locale } = useI18n();
  const { monthly, yearly, discount } = usePricing().pro;
  const now = finalPrice(yearly, discount);
  const month = finalPrice(monthly, discount);
  const saving = Math.round((1 - now / (month * 12)) * 100);
  return (
    <div className={`pro-price ${className}`}>
      <p className="pro-price-main">
        {discount && <s className="price-old">{formatPrice(yearly, locale)}</s>}
        <b>{formatPrice(now, locale)}</b>
        <span>{t("price.perYear")}</span>
      </p>
      {discount && <p className="price-off">{t("price.off", { n: discount.percent })} · {t("price.until", { date: lastDay(discount.until, locale) })}</p>}
      <p className="pro-price-alt">
        {t("price.orMonthly", { price: formatPrice(month, locale) })}
        {saving > 0 && <span className="pro-price-save">{t("price.save", { n: saving })}</span>}
      </p>
    </div>
  );
}

ProPrice.propTypes = { className: PropTypes.string };
