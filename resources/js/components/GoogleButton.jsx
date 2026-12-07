import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { googleClient, loginWithGoogle } from "../account";
import { useI18n } from "../i18n";

// "Sign in / Sign up with Google" for the sign-in and register pages. What people see is the
// site's own button (same size and shape as the other buttons, with the colored G); Google's
// button is placed over it, invisible and the same size, so the click is Google's. Shown only
// when the server has a client ID (FTT_GOOGLE_CLIENT_ID); the pages work the same without it.
const SCRIPT = "https://accounts.google.com/gsi/client";

const loadScript = () => new Promise((resolve, reject) => {
  if (window.google?.accounts?.id) return resolve();
  const existing = document.querySelector(`script[src="${SCRIPT}"]`);
  const script = existing ?? Object.assign(document.createElement("script"), { src: SCRIPT, async: true });
  script.addEventListener("load", resolve, { once: true });
  script.addEventListener("error", reject, { once: true });
  if (!existing) document.head.appendChild(script);
});

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export default function GoogleButton({ mode = "signIn", onDone }) {
  const { t, lang } = useI18n();
  const box = useRef(null);
  const [error, setError] = useState(false);
  // "choosing": Google's account window is open. "signing": the account is chosen and the site
  // is signing in.
  const [stage, setStage] = useState("idle");
  const root = useRef(null);
  const done = useRef(onDone);
  done.current = onDone;
  const client = googleClient();

  // Google does not say when the teacher closes its window without choosing, so "choosing"
  // ends when they are back on the page (focus or a press elsewhere), or after a minute.
  useEffect(() => {
    if (stage !== "choosing") return undefined;
    const stop = () => setStage((now) => (now === "choosing" ? "idle" : now));
    let soon;
    // Chosen accounts arrive just after the window closes: wait a moment first.
    const back = () => { soon = setTimeout(stop, 2000); };
    const press = (event) => { if (!root.current?.contains(event.target)) stop(); };
    const late = setTimeout(stop, 60000);
    window.addEventListener("focus", back);
    document.addEventListener("pointerdown", press, true);
    return () => {
      clearTimeout(soon);
      clearTimeout(late);
      window.removeEventListener("focus", back);
      document.removeEventListener("pointerdown", press, true);
    };
  }, [stage]);

  useEffect(() => {
    if (!client) return undefined;
    let gone = false;
    loadScript().then(() => {
      if (gone || !box.current) return;
      window.google.accounts.id.initialize({
        client_id: client,
        // Where the browser can (Chrome), the account is chosen in its own modal dialog on
        // this page; elsewhere Google opens its small window.
        use_fedcm_for_button: true,
        callback: ({ credential }) => {
          setError(false);
          setStage("signing");
          loginWithGoogle(credential, lang).then(() => done.current(), () => {
            setError(true);
            setStage("idle");
          });
        },
      });
      // Google's button is at most 400 px wide: it covers the site's button, which is as wide.
      const width = Math.min(400, Math.round(box.current.offsetWidth)) || 280;
      window.google.accounts.id.renderButton(box.current, { type: "standard", theme: "outline", size: "large", text: "continue_with", width, locale: lang,
        click_listener: () => {
          setError(false);
          setStage("choosing");
        },
      });
    }).catch(() => {});
    return () => { gone = true; };
  }, [client, lang]);

  if (!client) return null;
  return (
    <div className="google-auth" ref={root}>
      <div className="google-btn" data-stage={stage} aria-busy={stage !== "idle"}>
        {stage === "idle" ? <GoogleG /> : <span className="google-spin" role="progressbar" />}
        <span>{t(mode === "signUp" ? "auth.googleSignUp" : "auth.googleSignIn")}</span>
        <div ref={box} className="google-btn-cover" aria-hidden={false} />
      </div>
      {error && <p className="tool-error" role="alert">{t("acct.error")}</p>}
      <span className="google-sep" aria-hidden="true" />
    </div>
  );
}

GoogleButton.propTypes = { mode: PropTypes.oneOf(["signIn", "signUp"]), onDone: PropTypes.func.isRequired };
