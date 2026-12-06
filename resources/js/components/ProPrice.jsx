import PropTypes from "prop-types";
import { useI18n } from "../i18n";
import { formatPrice, proPrices, yearlySaving } from "../account";

// The price of Pro: the yearly price large, the monthly one beside it, and the saving.
export default function ProPrice({ className = "" }) {
  const { t, locale } = useI18n();
  return (
    <div className={`pro-price ${className}`}>
      <p className="pro-price-main">
        <b>{formatPrice(proPrices.yearly, locale)}</b>
        <span>{t("price.perYear")}</span>
      </p>
      <p className="pro-price-alt">
        {t("price.orMonthly", { price: formatPrice(proPrices.monthly, locale) })}
        <span className="pro-price-save">{t("price.save", { n: yearlySaving() })}</span>
      </p>
    </div>
  );
}

ProPrice.propTypes = { className: PropTypes.string };
