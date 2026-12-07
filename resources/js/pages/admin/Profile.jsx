import PropTypes from "prop-types";
import { useState } from "react";
import toast from "react-hot-toast";
import Modal from "../../components/Modal";
import { useI18n } from "../../i18n";
import { api } from "./api";

const words = {
  tr: {
    title: "Profil", name: "Ad", email: "E-posta", heading: "Şifre değiştir", current: "Mevcut şifre", next: "Yeni şifre (en az 8 karakter)", again: "Yeni şifre (tekrar)",
    save: "Şifreyi güncelle", cancel: "Vazgeç", saved: "Şifre güncellendi. Diğer cihazlardaki oturumlar kapatıldı.",
    mismatch: "Yeni şifreler aynı değil.", wrong_password: "Mevcut şifre yanlış.", weak_password: "Yeni şifre en az 8 karakter olmalı.", failed: "Şifre güncellenemedi.",
  },
  en: {
    title: "Profile", name: "Name", email: "E-mail", heading: "Change password", current: "Current password", next: "New password (at least 8 characters)", again: "New password (again)",
    save: "Update password", cancel: "Cancel", saved: "Password updated. Other devices were signed out.",
    mismatch: "The new passwords are not the same.", wrong_password: "The current password is wrong.", weak_password: "The new password needs at least 8 characters.", failed: "Could not update the password.",
  },
};

// The signed-in admin's own details, and their password.
export default function Profile({ user, onClose }) {
  const { lang } = useI18n();
  const w = words[lang] ?? words.en;
  const [form, setForm] = useState({ current: "", next: "", again: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (form.next !== form.again) {
      setError(w.mismatch);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api("/admin/password", { current_password: form.current, password: form.next });
      toast.success(w.saved);
      onClose();
    } catch (failure) {
      setError(w[failure.error] ?? w.failed);
      setBusy(false);
    }
  };

  const field = (key, label, autoComplete) => (
    <label className="auth-field">
      <span className="field-label">{label}</span>
      <input className="tool-input w-full" type="password" required autoComplete={autoComplete} dir="ltr" value={form[key]}
        onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
    </label>
  );

  return (
    <Modal title={w.title} onClose={onClose}>
      <form className="adm-form" onSubmit={submit}>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="font-semibold text-slate-500">{w.name}</dt>
          <dd className="min-w-0 break-words">{user.name || "–"}</dd>
          <dt className="font-semibold text-slate-500">{w.email}</dt>
          <dd className="min-w-0 break-all" dir="ltr">{user.email}</dd>
        </dl>
        <h3 className="font-bold text-slate-900">{w.heading}</h3>
        {/* Password managers save the new password under this address. */}
        <input type="email" autoComplete="username" value={user.email} readOnly hidden />
        {field("current", w.current, "current-password")}
        {field("next", w.next, "new-password")}
        {field("again", w.again, "new-password")}
        {error && <p className="tool-error" role="alert">{error}</p>}
        <div className="adm-dialog-foot">
          <button type="button" className="secondary-button" onClick={onClose}>{w.cancel}</button>
          <button className="primary-button" disabled={busy}>{w.save}</button>
        </div>
      </form>
    </Modal>
  );
}

Profile.propTypes = { user: PropTypes.object.isRequired, onClose: PropTypes.func.isRequired };
