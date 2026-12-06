import PropTypes from "prop-types";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PiArrowRightBold, PiCheckCircleFill, PiCrownSimpleFill } from "react-icons/pi";
import { useI18n } from "../i18n";
import { proUrl, requestPro, useAccount, usePlan } from "../account";

// The way to Pro, wherever it is offered. Signed out: create an account first. With a
// checkout link (VITE_PRO_URL): go and pay. Without one: leave a request, which the admin
// sees on /admin and answers by e-mail.
export default function GoPro({ className = "pro-button", onLeave }) {
  const { t } = useI18n();
  const { user } = useAccount();
  const { isPro } = usePlan();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (isPro) return <p className="pro-have">{t("pro.have")}</p>;
  if (!user) return <Link to="/register" className={className} onClick={onLeave}>{t("auth.register")}</Link>;
  if (proUrl) {
    return (
      <a className={className} href={`${proUrl}${proUrl.includes("?") ? "&" : "?"}email=${encodeURIComponent(user.email)}`} target="_blank" rel="noreferrer">
        <PiCrownSimpleFill aria-hidden="true" />
        {t("acct.goPro")}
        <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
      </a>
    );
  }
  if (user.pro_requested) return <p className="pro-requested" role="status"><PiCheckCircleFill aria-hidden="true" />{t("pro.requested")}</p>;
  return (
    <>
      <button type="button" className={className} disabled={busy}
        onClick={async () => {
          setBusy(true);
          setFailed(false);
          try {
            await requestPro();
          } catch {
            setFailed(true);
          }
          setBusy(false);
        }}>
        <PiCrownSimpleFill aria-hidden="true" />
        {t("pro.request")}
      </button>
      {failed && <p className="tool-error mt-2" role="alert">{t("acct.error")}</p>}
    </>
  );
}

GoPro.propTypes = { className: PropTypes.string, onLeave: PropTypes.func };
