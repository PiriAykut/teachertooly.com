import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PiBuildingsDuotone, PiChartBarDuotone, PiCrownSimpleFill, PiDevicesDuotone, PiEnvelopeSimpleDuotone, PiReceiptDuotone, PiUserCheckDuotone, PiUserCircleDuotone, PiXBold } from "react-icons/pi";
import { api, useAccount } from "../account";
import { useI18n } from "../i18n";
import { checkoutWords } from "../pages/checkoutWords";
import analyticsWords from "../pages/analyticsWords";
import { sessionTitle } from "./Sessions";

// The menu behind the board's avatar: the blocks of the profile page. Each one opens the
// page at that block (the address ends in the id of its heading).
export default function ProfileMenu({ onClose, onLeave }) {
  const { t, lang } = useI18n();
  const { user } = useAccount();
  // Orders are a block only for who has one.
  const [ordered, setOrdered] = useState(false);
  useEffect(() => {
    api("/orders/mine").then((data) => setOrdered(Boolean(data?.orders?.length))).catch(() => {});
  }, []);

  const blocks = [
    ["pf-account", PiUserCircleDuotone, t("acct.title")],
    ["pf-plan", PiCrownSimpleFill, t("profile.plan")],
    ["corp-title", PiBuildingsDuotone, t("plans.corp")],
    ["pf-attendance", PiUserCheckDuotone, t("at.reports")],
    ordered && ["pay-orders", PiReceiptDuotone, checkoutWords(lang)("orders")],
    ["pf-sessions", PiDevicesDuotone, sessionTitle(lang)],
    ["pf-contact", PiEnvelopeSimpleDuotone, t("land.contact.title")],
  ].filter(Boolean);

  return (
    <section className="board-popover w-[min(18rem,calc(100%-1.5rem))]" data-popover data-anchor="top-right" aria-label={t("profile.title")}>
      <div className="popover-heading">
        <h2 className="min-w-0 truncate">{user?.name || user?.email}</h2>
        <button type="button" className="icon-button" aria-label={t("settings.close")} onClick={onClose}>
          <PiXBold aria-hidden="true" />
        </button>
      </div>
      <nav className="profile-menu">
        <Link to="/profile/analytics" onClick={() => { onClose(); onLeave(); }}>
          <PiChartBarDuotone aria-hidden="true" />{analyticsWords(lang)("title")}
        </Link>
        {blocks.map(([id, Icon, label]) => (
          <Link key={id} to={`/profile#${id}`} onClick={() => { onClose(); onLeave(); }}>
            <Icon aria-hidden="true" />{label}
          </Link>
        ))}
      </nav>
    </section>
  );
}

ProfileMenu.propTypes = { onClose: PropTypes.func.isRequired, onLeave: PropTypes.func.isRequired };
