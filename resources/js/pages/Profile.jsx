import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  PiCheckBold, PiCloudCheckDuotone, PiDevicesDuotone, PiCrownSimpleFill, PiEnvelopeSimpleDuotone,
  PiIdentificationCardDuotone, PiKeyDuotone, PiPencilSimpleBold, PiSignOutBold, PiTrashDuotone,
  PiUserCircleDuotone,
} from "react-icons/pi";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/ConfirmDialog";
import GoPro from "../components/GoPro";
import ProPrice from "../components/ProPrice";
import CorporatePlan from "../components/CorporatePlan";
import MyOrders from "../components/MyOrders";
import AttendanceReports from "../components/AttendanceReports";
import Modal from "../components/Modal";
import { useI18n } from "../i18n";
import {
  accountsEnabled, changeEmail, changePassword, deleteAccount, forgotPassword, initialOf, limitsEnabled, refreshAccount, signOut, updateProfile, useAccount, usePlan,
} from "../account";
import { PasswordField, useSubmit } from "./Auth";
import { checkoutWords } from "./checkoutWords";
import { daysLeft } from "../utils/day";

// The signed-in teacher's own page: who they are, their plan, and the way
// out (sign out, delete the account). The name and the password are changed in small
// windows, so the page itself stays a calm summary.

function NameWindow({ user, onClose }) {
  const { t } = useI18n();
  const [name, setName] = useState(user.name ?? "");
  const { busy, error, submit } = useSubmit(async () => {
    await updateProfile({ name: name.trim() });
    toast.success(t("classes.saved"));
    onClose();
  }, { stay: true });
  return (
    <Modal title={t("auth.name")} onClose={onClose}>
      <form className="adm-form" onSubmit={submit}>
        <label className="auth-field">
          <span className="sr-only">{t("auth.name")}</span>
          <input className="tool-input w-full" type="text" required maxLength={80} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
          <span className="tool-hint">{t("auth.nameHint")}</span>
        </label>
        {error && <p className="tool-error" role="alert">{t(error)}</p>}
        <div className="adm-dialog-foot">
          <button type="button" className="secondary-button" onClick={onClose}>{t("settings.cancel")}</button>
          <button className="primary-button" disabled={busy || !name.trim()}>{t("classes.save")}</button>
        </div>
      </form>
    </Modal>
  );
}

NameWindow.propTypes = { user: PropTypes.object.isRequired, onClose: PropTypes.func.isRequired };

function PasswordWindow({ user, onClose }) {
  const { t, lang } = useI18n();
  // For who does not know the current one (an account made with Google).
  const sendLink = () => forgotPassword(user.email, lang)
    .then(() => { toast.success(t("auth.linkSent"), { duration: 8000 }); onClose(); })
    .catch((failure) => toast.error(t(failure.error === "too_many" ? "auth.tooMany" : "acct.error")));
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const { busy, error, submit } = useSubmit(async () => {
    await changePassword(current, next);
    toast.success(t("profile.passwordChanged"));
    onClose();
  }, { stay: true });
  return (
    <Modal title={t("profile.changePassword")} onClose={onClose}>
      <form className="adm-form" onSubmit={submit}>
        <PasswordField value={current} onChange={setCurrent} label={t("profile.currentPassword")} autoComplete="current-password" />
        <button type="button" className="auth-link -mt-2 self-end" onClick={sendLink}>{t("auth.forgot")}</button>
        <div>
          <PasswordField value={next} onChange={setNext} label={t("auth.newPassword")} autoComplete="new-password" />
          <p className="tool-hint mt-1">{t("auth.passwordHint")}</p>
        </div>
        {error && <p className="tool-error" role="alert">{t(error)}</p>}
        <div className="adm-dialog-foot">
          <button type="button" className="secondary-button" onClick={onClose}>{t("settings.cancel")}</button>
          <button className="primary-button" disabled={busy}>{t("auth.saveNew")}</button>
        </div>
      </form>
    </Modal>
  );
}

PasswordWindow.propTypes = { user: PropTypes.object.isRequired, onClose: PropTypes.func.isRequired };

function EmailWindow({ user, onClose }) {
  const { t } = useI18n();
  const [email, setEmail] = useState(user.email);
  const [current, setCurrent] = useState("");
  const { busy, error, submit } = useSubmit(async () => {
    await changeEmail(email.trim(), current);
    toast.success(t("profile.emailChanged"));
    onClose();
  }, { stay: true });
  return (
    <Modal title={t("profile.changeEmail")} onClose={onClose}>
      <form className="adm-form" onSubmit={submit}>
        <label className="auth-field">
          <span className="field-label">{t("acct.email")}</span>
          <input className="tool-input w-full" type="email" required autoComplete="email" dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <PasswordField value={current} onChange={setCurrent} label={t("profile.currentPassword")} autoComplete="current-password" />
        {error && <p className="tool-error" role="alert">{t(error)}</p>}
        <div className="adm-dialog-foot">
          <button type="button" className="secondary-button" onClick={onClose}>{t("settings.cancel")}</button>
          <button className="primary-button" disabled={busy || email.trim() === user.email}>{t("classes.save")}</button>
        </div>
      </form>
    </Modal>
  );
}

EmailWindow.propTypes = { user: PropTypes.object.isRequired, onClose: PropTypes.func.isRequired };

export default function Profile() {
  const { t, locale, lang } = useI18n();
  const navigate = useNavigate();
  const { user, sync } = useAccount();
  const { isPro, limits } = usePlan();
  const [editing, setEditing] = useState(null); // "name" | "password"
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    refreshAccount().catch(() => {});
  }, []);
  if (!accountsEnabled) return <Navigate to="/board" replace />;
  if (!user) return <Navigate to="/login" replace />;

  const date = (iso) => {
    try {
      return new Date(iso).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
    } catch {
      return "";
    }
  };
  const freeWords = limits.game_words ?? 8;
  const leave = async () => {
    await signOut();
    navigate("/board");
  };

  return (
    <div className="pf">
      <Helmet>
        <title>{`${t("profile.title")} | TeacherTooly`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <header className="pf-head">
        <span className="pf-avatar" data-pro={isPro} aria-hidden="true">{initialOf(user)}</span>
        <div className="min-w-0 flex-1">
          <h1 className="pf-title">{t("profile.title")}</h1>
          <p className="pf-email" dir={user.name ? undefined : "ltr"}>{user.name || user.email}</p>
          <p className="pf-since">
            <span className="account-plan" data-pro={isPro}>{isPro && <PiCrownSimpleFill aria-hidden="true" />}{t(isPro ? "acct.pro" : "acct.free")}</span>
            {user.created_at && t("profile.since", { date: date(user.created_at) })}
          </p>
        </div>
      </header>

      <div className="pf-grid">
          <section className="pf-card pf-account" aria-labelledby="pf-account">
            <h2 id="pf-account" className="pf-card-title"><PiUserCircleDuotone aria-hidden="true" />{t("acct.title")}</h2>
            <dl className="pf-rows">
              <div className="pf-row">
                <PiIdentificationCardDuotone aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <dt>{t("auth.name")}</dt>
                  <dd>{user.name || "–"}</dd>
                </div>
                <button type="button" className="secondary-button pf-row-button" aria-label={t("auth.name")} title={t("auth.name")} onClick={() => setEditing("name")}>
                  <PiPencilSimpleBold aria-hidden="true" />
                </button>
              </div>
              <div className="pf-row">
                <PiEnvelopeSimpleDuotone aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <dt>{t("acct.email")}</dt>
                  <dd dir="ltr">{user.email}</dd>
                </div>
                <button type="button" className="secondary-button pf-row-button" aria-label={t("profile.changeEmail")} title={t("profile.changeEmail")} onClick={() => setEditing("email")}>
                  <PiPencilSimpleBold aria-hidden="true" />
                </button>
              </div>
              <div className="pf-row">
                <PiKeyDuotone aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <dt>{t("auth.password")}</dt>
                  <dd aria-hidden="true">••••••••••</dd>
                </div>
                <button type="button" className="secondary-button pf-row-button" aria-label={t("profile.changePassword")} title={t("profile.changePassword")} onClick={() => setEditing("password")}>
                  <PiPencilSimpleBold aria-hidden="true" />
                </button>
              </div>
            </dl>
          </section>

        <section className="pf-card pf-plan" data-pro={isPro} aria-labelledby="pf-plan">
          <h2 id="pf-plan" className="pf-card-title"><PiCrownSimpleFill aria-hidden="true" />{t("profile.plan")}</h2>
          <p className="pf-plan-name">{t(isPro ? "acct.pro" : "acct.free")}</p>
          {isPro ? (
            <>
              {user.pro_until && (
                <>
                  <p className="pf-muted">{t("profile.proUntil", { date: date(user.pro_until) })} · {checkoutWords(lang)("daysLeft", { n: daysLeft(user.pro_until) })}</p>
                  <Link className="secondary-button" to="/checkout?plan=pro">{checkoutWords(lang)("renew")}</Link>
                </>
              )}
              <ul className="pf-list">
                <li><PiCheckBold aria-hidden="true" />{t("plans.proKeep")}</li>
                <li><PiCheckBold aria-hidden="true" />{t("pro.f6")}</li>
                <li><PiCheckBold aria-hidden="true" />{t("pro.f1")}</li>
                <li><PiCheckBold aria-hidden="true" />{t("pro.f4")}</li>
                <li><PiCheckBold aria-hidden="true" />{t("pro.f5")}</li>
                <li><PiCheckBold aria-hidden="true" />{t("pro.f3")}</li>
              </ul>
              <p className="account-sync" data-state={sync} role="status">
                <PiCloudCheckDuotone aria-hidden="true" />
                {t(sync === "offline" ? "acct.offline" : sync === "syncing" ? "acct.syncing" : "acct.synced")}
              </p>
            </>
          ) : (
            <>
              <ul className="pf-list">
                <li><PiCheckBold aria-hidden="true" />{t("pro.lead")}</li>
                {limitsEnabled && <li data-muted=""><PiCheckBold aria-hidden="true" />{t("plans.free4", { n: freeWords })}</li>}
                {limitsEnabled && <li data-muted=""><PiCheckBold aria-hidden="true" />{t("plans.freeReset")}</li>}
                <li><PiCheckBold aria-hidden="true" />{t("roster.plan")}</li>
              </ul>
              <div className="pf-upsell">
                <p><b>{t("pro.title")}</b>{t("plans.proKeep")}</p>
                <ProPrice />
                <GoPro />
              </div>
            </>
          )}
        </section>
      </div>

      <AttendanceReports />
      <MyOrders />
      <CorporatePlan />

      <Link to="/pair" className="secondary-button pair-link">
        <PiDevicesDuotone aria-hidden="true" />
        {lang === "tr" ? "Cihaz eşleştirme (sync kodu ve QR)" : "Pair devices (sync code and QR)"}
      </Link>

      <section className="pf-exit">
        <button type="button" className="secondary-button" onClick={leave}>
          <PiSignOutBold className="rtl-flip" aria-hidden="true" />
          {t("acct.signOut")}
        </button>
        <button type="button" className="secondary-button pf-delete" title={t("profile.deleteLead")} onClick={() => setConfirm(true)}>
          <PiTrashDuotone aria-hidden="true" />
          {t("acct.delete")}
        </button>
      </section>

      {editing === "name" && <NameWindow user={user} onClose={() => setEditing(null)} />}
      {editing === "email" && <EmailWindow user={user} onClose={() => setEditing(null)} />}
      {editing === "password" && <PasswordWindow user={user} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={confirm} title={t("acct.delete")} message={`${t("profile.deleteLead")} ${t("acct.deleteConfirm")}`}
        confirmLabel={t("acct.delete")} cancelLabel={t("settings.cancel")}
        onCancel={() => setConfirm(false)}
        onConfirm={() => { setConfirm(false); deleteAccount().then(() => navigate("/board")).catch(() => {}); }} />
    </div>
  );
}
