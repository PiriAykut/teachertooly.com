import PropTypes from "prop-types";
import { PiGiftDuotone } from "react-icons/pi";
import { useI18n } from "../i18n";
import { freeUntil } from "../account";
import { lastDay } from "../pricing";

// Shown where prices would be while the admin has the packages closed: everything is free,
// and until when, if the site may say so.
export default function FreeNotice({ className = "" }) {
  const { t, locale } = useI18n();
  return (
    <div className={`free-notice ${className}`}>
      <PiGiftDuotone aria-hidden="true" />
      <p>
        <b>{t("plans.allFree")}</b>
        <span>{t("plans.allFreeLead")}</span>
        {freeUntil && <span className="price-off">{t("price.until", { date: lastDay(freeUntil, locale) })}</span>}
      </p>
    </div>
  );
}

FreeNotice.propTypes = { className: PropTypes.string };
