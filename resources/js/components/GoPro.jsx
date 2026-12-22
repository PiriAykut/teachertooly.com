import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { PiArrowRightBold, PiCrownSimpleFill } from "react-icons/pi";
import { useI18n } from "../i18n";
import { plansClosed, proUrl, useAccount, usePlan } from "../account";

// The way to Pro, wherever it is offered: the payment page, which asks a visitor to sign
// in first. With an outside checkout link (VITE_PRO_URL) a signed-in teacher goes there.
export default function GoPro({ className = "pro-button", onLeave }) {
  const { t } = useI18n();
  const { user } = useAccount();
  const { isPro } = usePlan();
  if (plansClosed) return null;
  if (isPro) return <p className="pro-have">{t("pro.have")}</p>;
  const content = (
    <>
      <PiCrownSimpleFill aria-hidden="true" />
      {t("acct.goPro")}
      <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
    </>
  );
  if (proUrl && user) {
    return (
      <a className={className} href={`${proUrl}${proUrl.includes("?") ? "&" : "?"}email=${encodeURIComponent(user.email)}`} target="_blank" rel="noreferrer">
        {content}
      </a>
    );
  }
  return <Link to="/checkout?plan=pro" className={className} onClick={onLeave}>{content}</Link>;
}

GoPro.propTypes = { className: PropTypes.string, onLeave: PropTypes.func };
