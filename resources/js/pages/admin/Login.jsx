import { useState } from "react";
import { PiShieldCheckDuotone } from "react-icons/pi";
import { useI18n } from "../../i18n";
import { signIn } from "./api";

const words = {
  tr: { title: "Yönetim girişi", email: "E-posta", password: "Şifre", enter: "Giriş yap", wrong_login: "E-posta ya da şifre yanlış.", too_many: "Çok fazla deneme. Birkaç dakika sonra yeniden deneyin.", offline: "Sunucuya ulaşılamıyor.", failed: "Giriş yapılamadı." },
  en: { title: "Admin sign-in", email: "E-mail", password: "Password", enter: "Sign in", wrong_login: "Wrong e-mail or password.", too_many: "Too many tries. Wait a few minutes.", offline: "The server can't be reached.", failed: "Could not sign in." },
};

// The panel's own sign-in: e-mail and password only.
export default function Login() {
  const { lang } = useI18n();
  const w = words[lang] ?? words.en;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signIn(email.trim(), password);
    } catch (failure) {
      setError(w[failure.error] ?? w.failed);
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl">
        <header className="flex items-center gap-3">
          <PiShieldCheckDuotone aria-hidden="true" className="h-9 w-9 text-brand-600" />
          <h1 className="text-xl font-bold text-slate-950">{w.title}</h1>
        </header>
        <label className="block">
          <span className="field-label">{w.email}</span>
          <input className="tool-input w-full" type="email" autoComplete="username" required autoFocus dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="block">
          <span className="field-label">{w.password}</span>
          <input className="tool-input w-full" type="password" autoComplete="current-password" required dir="ltr" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        {error && <p className="tool-error" role="alert">{error}</p>}
        <button className="primary-button w-full" disabled={busy}>{w.enter}</button>
      </form>
    </main>
  );
}
