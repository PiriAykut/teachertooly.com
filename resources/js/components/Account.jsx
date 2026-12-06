import PropTypes from "prop-types";
import { useEffect, useRef } from "react";
import { PiCheckCircleFill, PiCrownSimpleFill, PiLockSimpleFill, PiXBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import GoPro from "./GoPro";
import ProPrice from "./ProPrice";
import {
  accountsEnabled, closeDialog, limitsEnabled, openDialog, refreshAccount, useAccount, usePlan,
} from "../account";
import { startSync } from "../sync";

// What a teacher sees of accounts on the board: the Pro window
// and the small "Pro" note that the word games show when the free plan cuts a list short.
// Signing in and registering have their own pages (pages/Auth.jsx).

function Window({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey, true);
    ref.current?.querySelector("input, button:not(.icon-button)")?.focus();
    return () => document.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (
    <div className="dialog-backdrop" data-popover onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={ref} className="dialog account-dialog" role="dialog" aria-modal="true" aria-label={title}>
        <button type="button" className="icon-button account-dialog-close" aria-label="×" onClick={onClose}><PiXBold aria-hidden="true" /></button>
        {children}
      </div>
    </div>
  );
}

ProWindow.propTypes = { promo: PropTypes.bool };
Window.propTypes = { title: PropTypes.string.isRequired, onClose: PropTypes.func.isRequired, children: PropTypes.node.isRequired };

function ProWindow({ promo = false }) {
  const { t } = useI18n();
  const { limits } = usePlan();
  return (
    <Window title={t("pro.title")} onClose={closeDialog}>
      <span className="account-dialog-icon" data-pro="" aria-hidden="true"><PiCrownSimpleFill /></span>
      <h2 className="account-dialog-title">{t("pro.title")}</h2>
      <p className="account-dialog-text">{t(promo ? "settings.autosaveFree" : "pro.lead")}</p>
      <ProPrice className="pro-price-center" />
      <ul className="pro-list">
        {promo && <li><PiCheckCircleFill aria-hidden="true" />{t("plans.proKeep")}</li>}
        {["f6", "f1", "f2", "f4", "f5", "f3"].map((id) => (
          <li key={id}><PiCheckCircleFill aria-hidden="true" />{t(`pro.${id}`, { n: limits.game_words ?? 8 })}</li>
        ))}
      </ul>
      <GoPro className="primary-button w-full" onLeave={closeDialog} />
    </Window>
  );
}

// Mounted once on the board: runs sync and shows whichever account window is open.
export function AccountHost() {
  const { dialog, token } = useAccount();
  useEffect(() => {
    if (!accountsEnabled || !token) return undefined;
    refreshAccount().catch(() => {});
    return startSync();
  }, [token]);
  if (!accountsEnabled) return null;
  return dialog === "pro" || dialog === "promo" ? <ProWindow promo={dialog === "promo"} /> : null;
}

// Shown by a word game when the free plan leaves some of the teacher's lines out.
export function ProNote({ total }) {
  const { t } = useI18n();
  const { wordLimit } = usePlan();
  if (!limitsEnabled || wordLimit === null || total <= wordLimit) return null;
  return (
    <button type="button" className="pro-note" onClick={() => openDialog("pro")}>
      <PiLockSimpleFill aria-hidden="true" />
      <span>{t("pro.limit", { n: wordLimit })}</span>
      <b>{t("acct.goPro")}</b>
    </button>
  );
}

ProNote.propTypes = { total: PropTypes.number.isRequired };
