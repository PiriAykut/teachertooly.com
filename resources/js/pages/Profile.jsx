import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  PiCameraBold, PiCheckBold, PiImageDuotone, PiTrashBold, PiUploadSimpleBold, PiCloudCheckDuotone, PiDevicesDuotone, PiCrownSimpleFill, PiEnvelopeSimpleDuotone,
  PiCaretRightBold, PiChartBarDuotone, PiIdentificationCardDuotone, PiKeyDuotone, PiPencilSimpleBold, PiSignOutBold, PiTrashDuotone,
  PiUserCircleDuotone,
} from "react-icons/pi";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/ConfirmDialog";
import GoPro from "../components/GoPro";
import ProPrice from "../components/ProPrice";
import FreeNotice from "../components/FreeNotice";
import CorporatePlan from "../components/CorporatePlan";
import MyOrders from "../components/MyOrders";
import ApiKeys from "../components/ApiKeys";
import Sessions from "../components/Sessions";
import StoreBadges from "../components/StoreBadges";
import AttendanceReports from "../components/AttendanceReports";
import ContactDialog from "../components/ContactDialog";
import useHashFocus from "../hooks/useHashFocus";
import Modal from "../components/Modal";
import { useI18n } from "../i18n";
import {
  accountsEnabled, avatarOf, changeAvatar, removeAvatar, changeEmail, changePassword, deleteAccount, forgotPassword, initialOf, limitsEnabled, plansClosed, refreshAccount, TRIAL_DAYS, signOut, updateProfile, useAccount, usePlan,
} from "../account";
import { PasswordField, useSubmit } from "./Auth";
import { checkoutWords } from "./checkoutWords";
import analyticsWords from "./analyticsWords";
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
  const [uploading, setUploading] = useState(false);
  useHashFocus();
  const photo = (work) => {
    setUploading(true);
    work.catch(() => toast.error(t("profile.photoFailed"))).finally(() => setUploading(false));
  };
  // The file chooser behind both the round picture and the "upload" button.
  const picker = {
    type: "file", className: "sr-only", accept: "image/jpeg,image/png,image/webp", disabled: uploading, "aria-label": t("profile.photo"),
    onChange: (event) => {
      const file = event.target.files[0];
      event.target.value = "";
      if (file) photo(changeAvatar(file));
    },
  };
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
        <label className="pf-photo" title={t("profile.photo")} data-busy={uploading}>
          <span className="pf-avatar" data-pro={isPro} aria-hidden="true">
            {user.avatar ? <img src={avatarOf(user)} alt="" /> : initialOf(user)}
          </span>
          <span className="pf-photo-badge" aria-hidden="true"><PiCameraBold /></span>
          <input {...picker} />
        </label>
        <div className="min-w-0 flex-1">
          <h1 className="pf-title">{t("profile.title")}</h1>
          <p className="pf-email" dir={user.name ? undefined : "ltr"}>{user.name || user.email}</p>
          <p className="pf-since">
            <span className="account-plan" data-pro={isPro}>{isPro && <PiCrownSimpleFill aria-hidden="true" />}{t(isPro ? "acct.pro" : "acct.free")}</span>
            {user.created_at && t("profile.since", { date: date(user.created_at) })}
          </p>
        </div>
      </header>

      <Link id="pf-analytics" to="/profile/analytics" className="pf-card pf-analytics">
        <span className="pf-analytics-icon" aria-hidden="true"><PiChartBarDuotone /></span>
        <span className="min-w-0 flex-1">
          <b>{analyticsWords(lang)("title")}</b>
          <span className="pf-muted">{analyticsWords(lang)("doorLead")}</span>
        </span>
        <PiCaretRightBold className="rtl-flip" aria-hidden="true" />
      </Link>

          <section className="pf-card pf-account" aria-labelledby="pf-account">
            <h2 id="pf-account" className="pf-card-title"><PiUserCircleDuotone aria-hidden="true" />{t("acct.title")}</h2>
            <dl className="pf-rows">
              <div className="pf-row">
                <PiImageDuotone aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <dt>{t("profile.photoTitle")}</dt>
                  <dd>{user.avatar ? <img className="pf-thumb" src={avatarOf(user)} alt="" /> : "–"}</dd>
                </div>
                <label className="secondary-button pf-upload" data-icon={Boolean(user.avatar)} title={t(user.avatar ? "profile.photo" : "profile.photoUpload")}>
                  <PiUploadSimpleBold aria-hidden="true" />{!user.avatar && t("profile.photoUpload")}
                  <input {...picker} />
                </label>
                {user.avatar && (
                  <button type="button" className="secondary-button pf-row-button" aria-label={t("profile.photoRemove")} title={t("profile.photoRemove")} disabled={uploading} onClick={() => photo(removeAvatar())}>
                    <PiTrashBold aria-hidden="true" />
                  </button>
                )}
              </div>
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

      {/* The teacher's plan and the school package, side by side as on the landing page. */}
      <div className="pf-grid pf-plans">
        <section className="pf-card pf-plan" data-pro={isPro} aria-labelledby="pf-plan">
          <h2 id="pf-plan" className="pf-card-title"><PiCrownSimpleFill aria-hidden="true" />{t("profile.plan")}</h2>
          <p className="pf-plan-name">{t(isPro ? "acct.pro" : "acct.free")}</p>
          {isPro ? (
            <>
              {user.pro_until && (
                <>
                  <p className="pf-muted">{t("profile.proUntil", { date: date(user.pro_until) })} · {checkoutWords(lang)("daysLeft", { n: daysLeft(user.pro_until) })}</p>
                  {!plansClosed && <Link className="secondary-button" to="/checkout?plan=pro">{checkoutWords(lang)("renew")}</Link>}
                </>
              )}
              <ul className="pf-list">
                <li><PiCheckBold aria-hidden="true" />{t("plans.proKeep")}</li>
                <li><PiCheckBold aria-hidden="true" />{t("pro.f6")}</li>
                {limitsEnabled && <li><PiCheckBold aria-hidden="true" />{t("pro.f7")}</li>}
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
          ) : plansClosed ? (
            <>
              <FreeNotice />
              <ul className="pf-list">
                {["plans.proKeep", "pro.f6", "pro.f7", "pro.f1", "pro.f4", "pro.f5"].map((key) => <li key={key}><PiCheckBold aria-hidden="true" />{t(key)}</li>)}
              </ul>
            </>
          ) : (
            <>
              <ul className="pf-list">
                <li><PiCheckBold aria-hidden="true" />{t("pro.lead")}</li>
                {limitsEnabled && <li data-muted=""><PiCheckBold aria-hidden="true" />{t("plans.free4", { n: freeWords })}</li>}
                {limitsEnabled && <li data-muted=""><PiCheckBold aria-hidden="true" />{t("plans.freeReset")}</li>}
                {limitsEnabled && <li data-muted=""><PiCheckBold aria-hidden="true" />{t("plans.freeOne")}</li>}
                {limitsEnabled && <li><PiCheckBold aria-hidden="true" />{t("plans.freeTrial", { n: TRIAL_DAYS })}</li>}
                {!limitsEnabled && <li><PiCheckBold aria-hidden="true" />{t("roster.plan")}</li>}
              </ul>
              <div className="pf-upsell">
                <p><b>{t("pro.title")}</b>{t("plans.proKeep")}</p>
                <ProPrice />
                <GoPro />
              </div>
            </>
          )}
        </section>
        <CorporatePlan />
      </div>

      <AttendanceReports />
      <MyOrders />
      <ApiKeys />

      <Sessions />

      <ContactDialog />

      <StoreBadges className="pf-stores" />

      <section className="pf-exit">
        <Link to="/pair" className="secondary-button">
          <PiDevicesDuotone aria-hidden="true" />
          {t("land.pair.cta")}
        </Link>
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
