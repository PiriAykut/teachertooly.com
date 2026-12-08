import PropTypes from "prop-types";
import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  PiArrowRightBold, PiCheckCircleFill, PiEnvelopeSimpleDuotone, PiEyeBold, PiEyeSlashBold, PiKeyDuotone,
  PiGiftDuotone, PiSquaresFourDuotone, PiUserCircleDuotone, PiUserPlusDuotone, PiUsersThreeDuotone,
} from "react-icons/pi";
import { useI18n } from "../i18n";
import { BoardPicture } from "../components/WelcomeDialog";
import GoogleButton from "../components/GoogleButton";
import { accountsEnabled, forgotPassword, limitsEnabled, login, register, resetPassword, TRIAL_DAYS, useAccount } from "../account";

// The account pages: sign in, register, forgot password and new password. They share one
// frame: a light picture of the board on one side, the form on the other.

const errorKey = {
  wrong_login: "auth.wrongLogin",
  google_failed: "acct.error",
  email_taken: "auth.emailTaken",
  bad_email: "profile.badEmail",
  weak_password: "auth.weakPassword",
  bad_link: "auth.badLink",
  wrong_password: "profile.wrongPassword",
  too_many: "auth.tooMany",
  offline: "auth.serverDown",
};

function Frame({ title, lead, Icon, children }) {
  const { t } = useI18n();
  return (
    <div className="auth-frame">
      <Helmet>
        <title>{`${title} | TeacherTooly`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      {/* A light picture of the board and what an account adds, beside the form. */}
      <aside className="auth-visual" aria-hidden="true">
        <div className="auth-visual-stage"><BoardPicture /></div>
        <ul className="auth-visual-points">
          <li><PiSquaresFourDuotone />{t("welcome.toolsTitle")}</li>
          <li><PiUsersThreeDuotone />{t("classes.guestPoint3")}</li>
          <li><PiGiftDuotone />{t("about.hl.free")}</li>
        </ul>
      </aside>
      <section className="auth-main">
        <div className="auth-box">
          <span className="auth-badge" aria-hidden="true"><Icon /></span>
          <h1 className="auth-title">{title}</h1>
          {lead && <p className="auth-lead">{lead}</p>}
          {children}
        </div>
      </section>
    </div>
  );
}

Frame.propTypes = { title: PropTypes.string.isRequired, lead: PropTypes.string, Icon: PropTypes.elementType.isRequired, children: PropTypes.node.isRequired };

export function PasswordField({ value, onChange, label, autoComplete }) {
  const { t } = useI18n();
  const [shown, setShown] = useState(false);
  return (
    <label className="auth-field">
      <span className="field-label">{label}</span>
      <span className="auth-password">
        <input className="tool-input w-full" type={shown ? "text" : "password"} required minLength={8} autoComplete={autoComplete}
          value={value} onChange={(event) => onChange(event.target.value)} />
        <button type="button" className="icon-button" aria-pressed={shown} aria-label={t(shown ? "auth.hide" : "auth.show")} title={t(shown ? "auth.hide" : "auth.show")}
          onClick={() => setShown((on) => !on)}>
          {shown ? <PiEyeSlashBold aria-hidden="true" /> : <PiEyeBold aria-hidden="true" />}
        </button>
      </span>
    </label>
  );
}

PasswordField.propTypes = { value: PropTypes.string.isRequired, onChange: PropTypes.func.isRequired, label: PropTypes.string.isRequired, autoComplete: PropTypes.string.isRequired };

function EmailField({ value, onChange }) {
  const { t } = useI18n();
  return (
    <label className="auth-field">
      <span className="field-label">{t("acct.email")}</span>
      <input className="tool-input w-full" type="email" required autoComplete="email" inputMode="email" dir="ltr"
        value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

EmailField.propTypes = { value: PropTypes.string.isRequired, onChange: PropTypes.func.isRequired };

// Runs a form's request: one at a time, with the API's error turned into a sentence.
// Most forms leave the page when they succeed; one that stays passes { stay: true }.
export function useSubmit(action, { stay = false } = {}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await action();
      if (stay) setBusy(false);
    } catch (problem) {
      setError(errorKey[problem.error] ?? "acct.error");
      setBusy(false);
    }
  };
  return { busy, error, submit };
}

// Where signing in leads: the board, or back to pairing or buying when that sent the person here.
// Nothing else is accepted, so a link cannot send people to another site.
function useNext() {
  const next = useSearchParams()[0].get("next") ?? "";
  const known = /^\/pair(\?code=\d{8})?$/.test(next) || /^\/checkout\?plan=(pro|corporate)(&users=\d{1,4})?$/.test(next);
  return { to: known ? next : "/board", search: known ? `?next=${encodeURIComponent(next)}` : "" };
}

// Pages for people who are signed out; with an account (or without an API) there is
// nothing to do here.
function useGate() {
  const { user } = useAccount();
  const { to } = useNext();
  return !accountsEnabled || user ? <Navigate to={to} replace /> : null;
}

export function Login() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { to, search } = useNext();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { busy, error, submit } = useSubmit(async () => {
    await login(email.trim(), password);
    navigate(to);
  });
  const gate = useGate();
  if (gate && !busy) return gate;
  return (
    <Frame Icon={PiUserCircleDuotone} title={t("acct.signIn")}>
      <form className="auth-form" onSubmit={submit}>
        <EmailField value={email} onChange={setEmail} />
        <PasswordField value={password} onChange={setPassword} label={t("auth.password")} autoComplete="current-password" />
        <Link to="/forgot-password" className="auth-link self-end">{t("auth.forgot")}</Link>
        {error && <p className="tool-error" role="alert">{t(error)}</p>}
        <button className="primary-button auth-submit" disabled={busy}>
          {t("acct.signIn")}
          <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
        </button>
      </form>
      <GoogleButton mode="signIn" onDone={() => navigate(to)} />
      <p className="auth-switch">{t("auth.noAccount")} <Link to={`/register${search}`} className="auth-link">{t("auth.register")}</Link></p>
    </Frame>
  );
}

export function Register() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const { to, search } = useNext();
  const [name, setName] = useState("");
  // An invitation's link carries the address it was sent to.
  const invited = useSearchParams()[0].get("email") ?? "";
  const [email, setEmail] = useState(invited);
  const [password, setPassword] = useState("");
  const { busy, error, submit } = useSubmit(async () => {
    await register(name.trim(), email.trim(), password, lang);
    navigate(to);
  });
  const gate = useGate();
  if (gate && !busy) return gate;
  return (
    <Frame Icon={PiUserPlusDuotone} title={t("auth.registerTitle")} lead={limitsEnabled ? `${t("auth.leadFree")} ${t("plans.freeTrial", { n: TRIAL_DAYS })}.` : t("acct.lead")}>
      <form className="auth-form" onSubmit={submit}>
        <label className="auth-field">
          <span className="field-label">{t("auth.name")}</span>
          <input className="tool-input w-full" type="text" required maxLength={80} autoComplete="name" autoFocus
            value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <EmailField value={email} onChange={setEmail} />
        <PasswordField value={password} onChange={setPassword} label={t("auth.password")} autoComplete="new-password" />
        <p className="tool-hint -mt-2">{t("auth.passwordHint")}</p>
        {error && <p className="tool-error" role="alert">{t(error)}</p>}
        <button className="primary-button auth-submit" disabled={busy}>
          {t("auth.register")}
          <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
        </button>
      </form>
      <GoogleButton mode="signUp" onDone={() => navigate(to)} />
      <p className="auth-switch">{t("auth.haveAccount")} <Link to={`/login${search}`} className="auth-link">{t("acct.signIn")}</Link></p>
    </Frame>
  );
}

export function ForgotPassword() {
  const { t, lang } = useI18n();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, error, submit } = useSubmit(async () => {
    await forgotPassword(email.trim(), lang);
    setSent(true);
  });
  const gate = useGate();
  if (gate) return gate;
  return (
    <Frame Icon={PiEnvelopeSimpleDuotone} title={t("auth.forgotTitle")} lead={sent ? undefined : t("auth.forgotLead")}>
      {sent ? (
        <div className="auth-done" role="status">
          <PiEnvelopeSimpleDuotone aria-hidden="true" />
          <p>{t("auth.linkSent")}</p>
        </div>
      ) : (
        <form className="auth-form" onSubmit={submit}>
          <EmailField value={email} onChange={setEmail} />
          {error && <p className="tool-error" role="alert">{t(error)}</p>}
          <button className="primary-button auth-submit" disabled={busy}>{t("auth.sendLink")}</button>
        </form>
      )}
      <p className="auth-switch"><Link to="/login" className="auth-link">{t("auth.backToLogin")}</Link></p>
    </Frame>
  );
}

export function ResetPassword() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const email = params.get("email") ?? "";
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const { busy, error, submit } = useSubmit(async () => {
    await resetPassword(email, token, password);
    setDone(true);
    setTimeout(() => navigate("/"), 1400);
  });
  if (!accountsEnabled) return <Navigate to="/board" replace />;
  return (
    <Frame Icon={PiKeyDuotone} title={t("auth.resetTitle")} lead={email || undefined}>
      {done ? (
        <div className="auth-done" role="status">
          <PiCheckCircleFill aria-hidden="true" />
          <p>{t("auth.resetDone")}</p>
        </div>
      ) : !email || !token ? (
        <p className="tool-error" role="alert">{t("auth.badLink")}</p>
      ) : (
        <form className="auth-form" onSubmit={submit}>
          <PasswordField value={password} onChange={setPassword} label={t("auth.newPassword")} autoComplete="new-password" />
          <p className="tool-hint -mt-2">{t("auth.passwordHint")}</p>
          {error && <p className="tool-error" role="alert">{t(error)}</p>}
          <button className="primary-button auth-submit" disabled={busy}>{t("auth.saveNew")}</button>
        </form>
      )}
      {!done && <p className="auth-switch"><Link to="/forgot-password" className="auth-link">{t("auth.forgot")}</Link></p>}
    </Frame>
  );
}
