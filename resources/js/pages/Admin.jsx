import PropTypes from "prop-types";
import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  PiArrowDownBold, PiArrowUpBold, PiCaretLeftBold, PiCaretRightBold, PiCheckCircleFill, PiCopyBold, PiCrownSimpleFill,
  PiDiceFiveBold, PiKeyBold, PiMagnifyingGlassBold, PiShieldCheckDuotone, PiSignOutBold, PiTrashDuotone, PiUserPlusBold, PiXBold,
  PiArrowsClockwiseDuotone, PiCertificateDuotone, PiEnvelopeSimpleDuotone, PiGaugeDuotone, PiGlobeHemisphereEastDuotone, PiListMagnifyingGlassDuotone,
  PiReceiptDuotone, PiTagDuotone, PiUserListDuotone, PiUsersDuotone, PiWrenchDuotone, PiBooksDuotone, PiToggleRightDuotone,
} from "react-icons/pi";
import ConfirmDialog from "../components/ConfirmDialog";
import Modal from "../components/Modal";
import { LogoMark } from "../components/Logo";
import { useI18n } from "../i18n";
import Analytics from "./admin/Analytics";
import analyticsWords from "./admin/words";
import Licenses from "./admin/Licenses";
import Members from "./admin/Members";
import Sync from "./admin/Sync";
import Modules from "./admin/Modules";
import Materials from "./admin/Materials";
import Pricing from "./admin/Pricing";
import Orders from "./admin/Orders";
import Messages from "./admin/Messages";
import Login from "./admin/Login";
import Profile from "./admin/Profile";
import UserDetail from "./admin/UserDetail";
import { api, initialOf, signOut, useAdmin, useLoading } from "./admin/api";
import { PageLoader } from "./admin/Loader";
import { useDragScroll } from "./admin/dragScroll";
import { dayOf } from "../utils/day";

// The site owner's page: every account, its plan, and the few things an admin may do to
// it. Only admins get here (php artisan ftt:admin), signed in on its own screen; the API checks again.
// Its words are for one or two people, so they live here (Turkish and English) instead of
// in the thirteen language files.
const words = {
  tr: {
    groupAnalytics: "Analiz", groupManage: "Yönetim", newmembers: "Yeni üyeler", details: "Kullanıcı ayrıntıları", orders: "Siparişler", pricing: "Fiyatlar", profile: "Profil", logout: "Çıkış", sync: "Eşitleme", modules: "Modüller Ve Araçlar", materials: "Materyaller", messages: "Mesajlar", admins: "Yöneticiler", title: "Yönetim", lead: "Kullanım analizleri, araçlar ve hesaplar", lead_overview: "Sitede şu an ve seçilen aralıkta olanlar", lead_tools: "Hangi araç ne kadar kullanılıyor", lead_geography: "Ziyaretçilerin ülkeleri ve şehirleri", lead_audience: "Cihazlar, tarayıcılar, diller ve gelinen siteler", lead_newmembers: "Açılan hesaplar: gün, ay ve yıl olarak", lead_logs: "Her araç açılışı ve ziyaret, tek tek", lead_users: "Hesaplar, planları ve oturumları", lead_messages: "İletişim formundan gelenler", lead_orders: "Ödemeler ve onay bekleyen havaleler", lead_licenses: "Pro lisansları ve kurumsal paketler", lead_pricing: "Plan fiyatları ve kampanyalar", lead_sync: "Hesaplarla neyin eşitlendiği", lead_modules: "Hangi modülün ve aracın sitede görüneceği", lead_materials: "Öğretmenlerin paylaştığı ve onay bekleyen materyaller", total: "Toplam hesap", pro: "Pro hesap", week: "Son 7 günde kayıt",
    search: "Ad ya da e-posta ara", name: "Ad (isteğe bağlı)", user: "Kullanıcı", clear: "Aramayı temizle", all: "Tümü", free: "Ücretsiz", proPlan: "Pro", email: "E-posta", plan: "Plan",
    joined: "Kayıt", seen: "Son görülme", never: "Hiç", devices: "Oturum", noEnd: "Süresiz", until: "{date} tarihine kadar",
    none: "Bu aramaya uyan hesap yok.", found: "{n} hesap", sort: "{name} sütununa göre sırala",
    changePlan: "Planı değiştir", planFor: "{email} için plan", ends: "Pro ne zaman bitsin?", month: "1 ay", quarter: "3 ay", year: "1 yıl",
    endDate: "Bitiş tarihi", save: "Kaydet", cancel: "Vazgeç", close: "Kapat",
    signOut: "Tüm cihazlarda oturumu kapat", remove: "Hesabı sil", removeTitle: "Hesap silinsin mi?",
    removeText: "{email} hesabı ve sunucuda saklanan her şeyi kalıcı olarak silinir.", removeYes: "Sil",
    admin: "Yönetici", you: "Siz", failed: "İşlem yapılamadı. Yeniden deneyin.", page: "Sayfa {page} / {pages}", prev: "Önceki", next: "Sonraki",
    add: "Kullanıcı ekle", addTitle: "Yeni kullanıcı", password: "Şifre", generate: "Şifre üret", passwordHint: "En az 8 karakter. Öğretmen sonra profilinden değiştirebilir.",
    create: "Hesabı oluştur", emailTaken: "Bu e-postayla zaten bir hesap var.", weakPassword: "Şifre en az 8 karakter olmalı.",
    created: "Hesap oluşturuldu", createdLead: "Giriş bilgilerini öğretmene iletin. Şifre bir daha gösterilmez.", copy: "Bilgileri kopyala", copied: "Kopyalandı",
    reset: "Şifreyi sıfırla", resetLead: "Yeni şifreyi belirleyin. Kullanıcının tüm cihazlardaki oturumu kapanır.", newPassword: "Yeni şifre", resetDone: "Şifre sıfırlandı", resetDoneLead: "Yeni giriş bilgilerini kullanıcıya iletin. Şifre bir daha gösterilmez.",
    licenses: "Lisanslar", isAdmin: "Yönetici yetkisi ver", makeAdmin: "Yönetici yap", unAdmin: "Yöneticiliği kaldır", roleSaved: "Yetki güncellendi",
    corpPlan: "Kurumsal", seats: "Kullanıcı sayısı", note: "Açıklama (zorunlu)", noteHint: "Lisansı neden verdiğinizi yazın. Lisanslar sayfasında görünür.",
    corpHint: "Bu hesap paketin sahibi olur ve bir yer kaplar; diğer öğretmenlerin e-postalarını kendi profilinden girer.", noteNeeded: "En az 3 karakterlik bir açıklama girin.", corpSaved: "Kurumsal paket tanımlandı",
    requests: "Pro isteği", wants: "Pro istiyor", done: "Tamam", planSaved: "Plan güncellendi", signedOut: "Oturumlar kapatıldı", removed: "Hesap silindi",
  },
  en: {
    groupAnalytics: "Analytics", groupManage: "Management", newmembers: "New members", details: "User details", orders: "Orders", pricing: "Prices", profile: "Profile", logout: "Sign out", sync: "Syncing", modules: "Modules And Tools", materials: "Materials", messages: "Messages", admins: "Admins",
    title: "Admin", lead: "Usage analytics, tools and accounts", lead_overview: "What is happening now and in the chosen range", lead_tools: "Which tools are used, and how much", lead_geography: "Visitors by country and city", lead_audience: "Devices, browsers, languages and referring sites", lead_newmembers: "Accounts opened, by day, month and year", lead_logs: "Every tool opening and visit, one by one", lead_users: "Accounts, their plans and sessions", lead_messages: "Sent from the contact form", lead_orders: "Payments and transfers waiting for approval", lead_licenses: "Pro licences and school packages", lead_pricing: "Plan prices and campaigns", lead_sync: "What is synced with accounts", lead_modules: "Which modules and tools the site shows", lead_materials: "Materials teachers shared, and those waiting for approval", total: "Accounts", pro: "Pro accounts", week: "Joined in the last 7 days",
    search: "Search name or e-mail", name: "Name (optional)", user: "User", clear: "Clear search", all: "All", free: "Free", proPlan: "Pro", email: "E-mail", plan: "Plan",
    joined: "Joined", seen: "Last seen", never: "Never", devices: "Sessions", noEnd: "No end date", until: "until {date}",
    none: "No account matches.", found: "{n} accounts", sort: "Sort by {name}",
    changePlan: "Change plan", planFor: "Plan for {email}", ends: "When should Pro end?", month: "1 month", quarter: "3 months", year: "1 year",
    endDate: "End date", save: "Save", cancel: "Cancel", close: "Close",
    signOut: "Sign out on every device", remove: "Delete account", removeTitle: "Delete this account?",
    removeText: "{email} and everything stored for it on the server is deleted for good.", removeYes: "Delete",
    admin: "Admin", you: "You", failed: "That didn't work. Try again.", page: "Page {page} of {pages}", prev: "Previous", next: "Next",
    add: "Add user", addTitle: "New user", password: "Password", generate: "Make a password", passwordHint: "At least 8 characters. The teacher can change it later from their profile.",
    create: "Create account", emailTaken: "There is already an account with that e-mail.", weakPassword: "The password needs at least 8 characters.",
    created: "Account created", createdLead: "Pass these sign-in details on to the teacher. The password is not shown again.", copy: "Copy details", copied: "Copied",
    reset: "Reset password", resetLead: "Choose the new password. The user is signed out on every device.", newPassword: "New password", resetDone: "Password reset", resetDoneLead: "Pass the new sign-in details on to the user. The password is not shown again.",
    licenses: "Licences", isAdmin: "Give admin rights", makeAdmin: "Make admin", unAdmin: "Remove admin", roleSaved: "Role updated",
    corpPlan: "School", seats: "Number of users", note: "Note (required)", noteHint: "Say why this licence is given. It is shown on the Licences page.",
    corpHint: "This account owns the package and takes one place; it adds the other teachers' e-mails on its profile.", noteNeeded: "Enter a note of at least 3 characters.", corpSaved: "School package given",
    requests: "Pro requests", wants: "Wants Pro", done: "Done", planSaved: "Plan updated", signedOut: "Signed out everywhere", removed: "Account deleted",
  },
};

// The side menu: what is measured, then what is managed.
const MENU = [
  { id: "groupAnalytics", items: [["overview", PiGaugeDuotone], ["tools", PiWrenchDuotone], ["geography", PiGlobeHemisphereEastDuotone], ["audience", PiUsersDuotone], ["newmembers", PiUserPlusBold], ["logs", PiListMagnifyingGlassDuotone]] },
  { id: "groupManage", items: [["users", PiUserListDuotone], ["messages", PiEnvelopeSimpleDuotone], ["orders", PiReceiptDuotone], ["licenses", PiCertificateDuotone], ["pricing", PiTagDuotone], ["modules", PiToggleRightDuotone], ["materials", PiBooksDuotone], ["sync", PiArrowsClockwiseDuotone]] },
];
const TABS = MENU.flatMap((group) => group.items.map(([id]) => id));

// A password that is easy to read out: no look-alike letters or digits.
const makePassword = () => {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const picks = crypto.getRandomValues(new Uint32Array(12));
  return [...picks].map((n) => letters[n % letters.length]).join("");
};
// YYYY-MM-DD some months from today.
const monthsAhead = (months) => {
  const day = new Date();
  day.setMonth(day.getMonth() + months);
  return dayOf(day);
};

// Why a licence is given: asked every time one is given by hand.
function NoteField({ w, note, onNote }) {
  return (
    <label className="auth-field">
      <span className="field-label">{w("note")}</span>
      <textarea className="tool-input w-full" rows={2} required minLength={3} maxLength={500} value={note} onChange={(event) => onNote(event.target.value)} />
      <span className="tool-hint">{w("noteHint")}</span>
    </label>
  );
}

NoteField.propTypes = { w: PropTypes.func.isRequired, note: PropTypes.string.isRequired, onNote: PropTypes.func.isRequired };

// Free or Pro (or, for an existing account, a school package), and the day it ends.
function PlanFields({ w, plan, until, onPlan, onUntil, corporate = false }) {
  return (
    <>
      <div className="adm-seg" role="group" aria-label={w("plan")}>
        <button type="button" aria-pressed={plan === "free"} onClick={() => onPlan("free")}>{w("free")}</button>
        <button type="button" aria-pressed={plan === "pro"} onClick={() => onPlan("pro")}><PiCrownSimpleFill aria-hidden="true" />{w("proPlan")}</button>
        {corporate && <button type="button" aria-pressed={plan === "corporate"} onClick={() => { onPlan("corporate"); if (!until) onUntil(monthsAhead(12)); }}>{w("corpPlan")}</button>}
      </div>
      {plan !== "free" && (
        <div className="adm-ends">
          <span className="field-label">{w("ends")}</span>
          <div className="adm-chips">
            {[["month", monthsAhead(1)], ["quarter", monthsAhead(3)], ["year", monthsAhead(12)], ...(plan === "pro" ? [["noEnd", ""]] : [])].map(([key, value]) => (
              <button key={key} type="button" aria-pressed={until === value} onClick={() => onUntil(value)}>{w(key)}</button>
            ))}
          </div>
          <input type="date" className="tool-input w-full" aria-label={w("endDate")} required={plan === "corporate"} min={dayOf(new Date())} value={until} onChange={(event) => onUntil(event.target.value)} />
        </div>
      )}
    </>
  );
}

PlanFields.propTypes = {
  w: PropTypes.func.isRequired, plan: PropTypes.string.isRequired, until: PropTypes.string.isRequired,
  onPlan: PropTypes.func.isRequired, onUntil: PropTypes.func.isRequired, corporate: PropTypes.bool,
};

function AddUser({ w, lang, onClose, onAdded }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(makePassword);
  const [plan, setPlan] = useState("free");
  const [until, setUntil] = useState("");
  const [note, setNote] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [made, setMade] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { user } = await api("/admin/user_add", { name: name.trim(), email: email.trim(), password, plan, pro_until: until || null, note: note.trim(), locale: lang, is_admin: isAdmin });
      setMade({ email: user.email, password });
      onAdded();
    } catch (problem) {
      setError(problem.error === "email_taken" ? "emailTaken" : problem.error === "weak_password" ? "weakPassword" : problem.error === "note_required" ? "noteNeeded" : "failed");
    }
    setBusy(false);
  };

  if (made) {
    return (
      <Modal title={w("created")} onClose={onClose}>
        <Details w={w} lead={w("createdLead")} email={made.email} password={made.password} onClose={onClose} />
      </Modal>
    );
  }
  return (
    <Modal title={w("addTitle")} onClose={onClose}>
      <form className="adm-form" onSubmit={submit}>
        <label className="auth-field">
          <span className="field-label">{w("name")}</span>
          <input className="tool-input w-full" type="text" maxLength={80} autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="auth-field">
          <span className="field-label">{w("email")}</span>
          <input className="tool-input w-full" type="email" required dir="ltr" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="auth-field">
          <span className="field-label">{w("password")}</span>
          <span className="adm-password">
            <input className="tool-input w-full" type="text" required minLength={8} dir="ltr" autoComplete="off" spellCheck={false}
              value={password} onChange={(event) => setPassword(event.target.value)} />
            <button type="button" className="secondary-button" title={w("generate")} aria-label={w("generate")} onClick={() => setPassword(makePassword())}>
              <PiDiceFiveBold aria-hidden="true" />
            </button>
          </span>
          <span className="tool-hint">{w("passwordHint")}</span>
        </label>
        <PlanFields w={w} plan={plan} until={until} onPlan={setPlan} onUntil={setUntil} />
        {plan === "pro" && <NoteField w={w} note={note} onNote={setNote} />}
        <label className="adm-check">
          <input type="checkbox" checked={isAdmin} onChange={(event) => setIsAdmin(event.target.checked)} />
          {w("isAdmin")}
        </label>
        {error && <p className="tool-error" role="alert">{w(error)}</p>}
        <div className="adm-dialog-foot">
          <button type="button" className="secondary-button" onClick={onClose}>{w("cancel")}</button>
          <button className="primary-button" disabled={busy}>{w("create")}</button>
        </div>
      </form>
    </Modal>
  );
}

AddUser.propTypes = { w: PropTypes.func.isRequired, lang: PropTypes.string.isRequired, onClose: PropTypes.func.isRequired, onAdded: PropTypes.func.isRequired };

// The sign-in details an admin passes on, with a copy button.
function Details({ w, lead, email, password, onClose }) {
  const [copied, setCopied] = useState(false);
  const details = `${location.origin}/login\n${email}\n${password}`;
  return (
    <>
      <p className="adm-created"><PiCheckCircleFill aria-hidden="true" />{lead}</p>
      <pre className="adm-details" dir="ltr">{details}</pre>
      <div className="adm-dialog-foot">
        <button type="button" className="secondary-button" onClick={() => navigator.clipboard?.writeText(details).then(() => setCopied(true), () => {})}>
          <PiCopyBold aria-hidden="true" />
          {w(copied ? "copied" : "copy")}
        </button>
        <button type="button" className="primary-button" onClick={onClose}>{w("done")}</button>
      </div>
    </>
  );
}

Details.propTypes = { w: PropTypes.func.isRequired, lead: PropTypes.string.isRequired, email: PropTypes.string.isRequired, password: PropTypes.string.isRequired, onClose: PropTypes.func.isRequired };

function ResetPassword({ w, row, onClose, onReset }) {
  const [password, setPassword] = useState(makePassword);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/admin/user_password", { id: row.id, password });
      setDone(true);
      onReset();
    } catch (problem) {
      setError(problem.error === "weak_password" ? "weakPassword" : "failed");
    }
    setBusy(false);
  };
  if (done) {
    return (
      <Modal title={w("resetDone")} onClose={onClose}>
        <Details w={w} lead={w("resetDoneLead")} email={row.email} password={password} onClose={onClose} />
      </Modal>
    );
  }
  return (
    <Modal title={w("reset")} onClose={onClose}>
      <form className="adm-form" onSubmit={submit}>
        <p className="adm-for" dir="ltr">{row.email}</p>
        <p className="pf-muted -mt-2">{w("resetLead")}</p>
        <label className="auth-field">
          <span className="field-label">{w("newPassword")}</span>
          <span className="adm-password">
            <input className="tool-input w-full" type="text" required minLength={8} dir="ltr" autoComplete="off" spellCheck={false}
              value={password} onChange={(event) => setPassword(event.target.value)} />
            <button type="button" className="secondary-button" title={w("generate")} aria-label={w("generate")} onClick={() => setPassword(makePassword())}>
              <PiDiceFiveBold aria-hidden="true" />
            </button>
          </span>
        </label>
        {error && <p className="tool-error" role="alert">{w(error)}</p>}
        <div className="adm-dialog-foot">
          <button type="button" className="secondary-button" onClick={onClose}>{w("cancel")}</button>
          <button className="primary-button" disabled={busy}>{w("reset")}</button>
        </div>
      </form>
    </Modal>
  );
}

ResetPassword.propTypes = { w: PropTypes.func.isRequired, row: PropTypes.object.isRequired, onClose: PropTypes.func.isRequired, onReset: PropTypes.func.isRequired };

function PlanDialog({ w, row, onClose, onSave }) {
  const [plan, setPlan] = useState(row.plan);
  const [until, setUntil] = useState(row.pro_until ? dayOf(new Date(row.pro_until), row.timezone) : "");
  const [note, setNote] = useState("");
  const [seats, setSeats] = useState("10");
  return (
    <Modal title={w("changePlan")} onClose={onClose}>
      <form className="adm-form" onSubmit={(event) => { event.preventDefault(); onSave(plan, until, note.trim(), Number(seats)); }}>
        <p className="adm-for" dir="ltr">{row.email}</p>
        <PlanFields w={w} plan={plan} until={until} onPlan={setPlan} onUntil={setUntil} corporate />
        {plan === "corporate" && (
          <label className="auth-field">
            <span className="field-label">{w("seats")}</span>
            <input className="tool-input w-full" type="number" required min={1} max={5000} value={seats} onChange={(event) => setSeats(event.target.value)} />
            <span className="tool-hint">{w("corpHint")}</span>
          </label>
        )}
        {plan !== "free" && <NoteField w={w} note={note} onNote={setNote} />}
        <div className="adm-dialog-foot">
          <button type="button" className="secondary-button" onClick={onClose}>{w("cancel")}</button>
          <button className="primary-button">{w("save")}</button>
        </div>
      </form>
    </Modal>
  );
}

PlanDialog.propTypes = { w: PropTypes.func.isRequired, row: PropTypes.object.isRequired, onClose: PropTypes.func.isRequired, onSave: PropTypes.func.isRequired };

export default function Admin() {
  const { lang, locale } = useI18n();
  const w = useCallback((key, values = {}) => Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, value), { ...(analyticsWords[lang] ?? analyticsWords.en), ...(words[lang] ?? words.en) }[key] ?? key), [lang]);
  // The tab is kept in the address, so e-mails can link to it (/admin?tab=messages).
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get("tab")) ? params.get("tab") : "overview";
  const setTab = (id) => setParams({ tab: id }, { replace: true });
  const session = useAdmin();
  useDragScroll();
  const loading = useLoading();
  const [profile, setProfile] = useState(false);
  const [person, setPerson] = useState(null);
  const user = session?.user;
  const [search, setSearch] = useState("");
  const [plan, setPlan] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [adding, setAdding] = useState(false);
  const [planning, setPlanning] = useState(null);
  const [resetting, setResetting] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [roling, setRoling] = useState(null);
  const allowed = Boolean(session);
  // A kept session may have ended: the API is asked once, and refusal shows the sign-in.
  useEffect(() => { if (allowed) api("/admin/me").catch(() => {}); }, [allowed]);

  const load = useCallback(async () => {
    try {
      setData(await api("/admin/users", { page, sort, search: search.trim(), plan }));
      setError(false);
    } catch {
      setError(true);
    }
  }, [page, sort, search, plan]);
  useEffect(() => {
    if (!allowed) return undefined;
    // Typing in the search box asks once the admin pauses.
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [allowed, load]);

  // On narrow screens the menu scrolls sideways: the open page's entry is brought into view.
  useEffect(() => {
    document.querySelector('.adm-nav [aria-current="page"]')?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [tab, allowed]);

  if (!allowed) return <Login />;

  const act = async (request, doneKey) => {
    try {
      await request();
      toast.success(w(doneKey));
      await load();
    } catch {
      toast.error(w("failed"));
    }
  };
  // Pro ends at the end of a day where the teacher is, so that date is shown in their zone.
  const date = (iso, timeZone) => new Date(iso).toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric", ...(timeZone ? { timeZone } : {}) });
  const ago = (iso) => {
    const minutes = Math.round((new Date(iso) - Date.now()) / 60000);
    const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    if (Math.abs(minutes) < 60) return format.format(minutes, "minute");
    if (Math.abs(minutes) < 60 * 24) return format.format(Math.round(minutes / 60), "hour");
    if (Math.abs(minutes) < 60 * 24 * 30) return format.format(Math.round(minutes / 1440), "day");
    return date(iso);
  };
  const filter = (value) => { setPlan(value); setPage(1); };
  const stats = data?.stats;
  // A column heading that sorts: a second press turns the order round.
  const heading = (name, first, second) => {
    const active = sort === first || sort === second;
    return (
      <th aria-sort={active ? (sort === first ? "descending" : "ascending") : undefined}>
        <button type="button" className="adm-sort" data-active={active} title={w("sort", { name: w(name) })}
          onClick={() => { setSort(sort === first && second ? second : first); setPage(1); }}>
          {w(name)}
          {active && (sort === first ? <PiArrowDownBold aria-hidden="true" /> : <PiArrowUpBold aria-hidden="true" />)}
        </button>
      </th>
    );
  };

  return (
    <div className="adm-shell">
      <Helmet>
        <title>{`${w(tab)} · ${w("title")} | TeacherTooly`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      {/* The side menu: on narrow screens it lies along the top and scrolls sideways. */}
      <aside className="adm-side">
        <a href="/board" className="adm-brand">
          <LogoMark className="h-9 w-9" />
          <span><b>TeacherTooly</b><small>{w("title")}</small></span>
        </a>
        <nav className="adm-nav" aria-label={w("title")}>
          {MENU.map((group) => (
            <div key={group.id} className="adm-nav-group" role="group" aria-label={w(group.id)}>
              <p aria-hidden="true">{w(group.id)}</p>
              {group.items.map(([id, Icon]) => (
                <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}>
                  <Icon aria-hidden="true" />
                  <span>{w(id)}</span>
                  {id === "users" && stats?.requests > 0 && <b title={w("requests")}>{stats.requests}</b>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="adm-me">
          <button type="button" className="adm-me-who" title={w("profile")} onClick={() => setProfile(true)}>
            <span className="adm-avatar" aria-hidden="true">{initialOf(user)}</span>
            <span className="min-w-0">
              <b>{user.name || w("profile")}</b>
              <small dir="ltr">{user.email}</small>
            </span>
          </button>
          <button type="button" className="adm-me-out" title={w("logout")} aria-label={w("logout")} onClick={signOut}>
            <PiSignOutBold className="rtl-flip" aria-hidden="true" />
          </button>
        </div>
      </aside>

      <main className="adm adm-main" aria-busy={loading} data-busy={loading ? "" : undefined}>
      {loading && <PageLoader />}
      <header className="adm-head">
        <div className="min-w-0 flex-1">
          <h1>{w(tab)}</h1>
          <p>{w(`lead_${tab}`)}</p>
        </div>
        {/* A page puts its own top-corner buttons here (the analytics pages: refresh). */}
        <div id="adm-head-actions" className="adm-head-actions" />
        {tab === "users" && (
          <button type="button" className="primary-button adm-add" onClick={() => setAdding(true)}>
            <PiUserPlusBold aria-hidden="true" />
            {w("add")}
          </button>
        )}
      </header>

      {!["users", "newmembers", "messages", "orders", "licenses", "pricing", "sync", "modules", "materials"].includes(tab) && <Analytics tab={tab} />}
      {tab === "newmembers" && <Members />}
      {tab === "sync" && <Sync />}
      {tab === "modules" && <Modules />}
      {tab === "materials" && <Materials />}
      {tab === "messages" && <Messages />}
      {tab === "licenses" && <Licenses />}
      {tab === "orders" && <Orders />}
      {tab === "pricing" && <Pricing />}

      {tab === "users" && (<>
      <dl className="adm-stats">
        {[["total", stats?.total], ["pro", stats?.pro], ["week", stats?.week]].map(([key, value]) => (
          <div key={key} className="adm-stat" data-kind={key}>
            <dt>{w(key)}</dt>
            <dd>{value ?? "–"}</dd>
          </div>
        ))}
      </dl>

      <div className="adm-bar">
        <label className="adm-search">
          <PiMagnifyingGlassBold aria-hidden="true" />
          <input type="text" inputMode="search" className="tool-input w-full" placeholder={w("search")} aria-label={w("search")} value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
          {search && (
            <button type="button" className="adm-clear" aria-label={w("clear")} title={w("clear")} onClick={() => { setSearch(""); setPage(1); }}>
              <PiXBold aria-hidden="true" />
            </button>
          )}
        </label>
        <div className="adm-filter" role="group" aria-label={w("plan")}>
          {[["", "all", stats?.total], ["free", "free", stats && stats.total - stats.pro], ["pro", "proPlan", stats?.pro], ["requested", "requests", stats?.requests], ["admin", "admins", stats?.admins]].map(([value, key, count]) => (
            <button key={key} type="button" aria-pressed={plan === value} data-alert={value === "requested" && count > 0 ? "" : undefined} onClick={() => filter(value)}>
              {w(key)}
              {count !== undefined && <span>{count}</span>}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="tool-error mb-3" role="alert">{w("failed")}</p>}

      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              {heading("user", "email", "email_desc")}
              <th>{w("plan")}</th>
              {heading("joined", "newest", "oldest")}
              {heading("seen", "seen")}
              <th>{w("devices")}</th>
              <th>{w("location")}</th>
              <th aria-label="…" />
            </tr>
          </thead>
          <tbody>
            {!data && [0, 1, 2, 3].map((line) => (
              <tr key={line} aria-hidden="true">{[0, 1, 2, 3, 4, 5, 6].map((cell) => <td key={cell}><span className="adm-skeleton" /></td>)}</tr>
            ))}
            {data && !data.users.length && <tr><td colSpan={7} className="adm-empty">{w("none")}</td></tr>}
            {data?.users.map((row) => (
              <tr key={row.id}>
                <td>
                  <button type="button" className="adm-user w-full text-start" title={w("details")} aria-label={`${w("details")}: ${row.email}`} onClick={() => setPerson(row.id)}>
                    <span className="adm-avatar" data-pro={row.plan === "pro"} aria-hidden="true">{initialOf(row)}</span>
                    <span className="min-w-0">
                      {row.name && <span className="adm-name">{row.name}</span>}
                      <span className="adm-email" data-sub={row.name ? "" : undefined} dir="ltr">{row.email}</span>
                    </span>
                    {row.is_admin && <span className="adm-tag">{w("admin")}</span>}
                    {row.id === user.id && <span className="adm-tag" data-you="">{w("you")}</span>}
                  </button>
                </td>
                <td>
                  <button type="button" className="adm-plan" title={w("changePlan")} aria-label={`${w("changePlan")}: ${row.email}`} onClick={() => setPlanning(row)}>
                    <span className="account-plan" data-pro={row.plan === "pro"}>
                      {row.plan === "pro" && <PiCrownSimpleFill aria-hidden="true" />}
                      {w(row.plan === "pro" ? "proPlan" : "free")}
                    </span>
                    {row.plan === "pro" && <small>{row.pro_until ? w("until", { date: date(row.pro_until, row.timezone) }) : w("noEnd")}</small>}
                    {row.pro_requested_at && <small className="adm-wants">{w("wants")} · {ago(row.pro_requested_at)}</small>}
                  </button>
                </td>
                <td>{row.created_at ? date(row.created_at) : "–"}</td>
                <td>{row.last_seen ? ago(row.last_seen) : w("never")}</td>
                <td>{row.devices}</td>
                <td>
                  {[row.city, row.country_code && new Intl.DisplayNames([locale], { type: "region" }).of(row.country_code)].filter(Boolean).join(", ") || "–"}
                  {row.last_ip && <small className="an-hint block" dir="ltr">{row.last_ip}</small>}
                </td>
                <td className="adm-actions">
                  <button type="button" className="secondary-button adm-icon" title={w("changePlan")} aria-label={`${w("changePlan")}: ${row.email}`} onClick={() => setPlanning(row)}>
                    <PiCrownSimpleFill aria-hidden="true" />
                  </button>
                  <button type="button" className="secondary-button adm-icon" aria-pressed={row.is_admin} disabled={row.id === user.id}
                    title={w(row.is_admin ? "unAdmin" : "makeAdmin")} aria-label={`${w(row.is_admin ? "unAdmin" : "makeAdmin")}: ${row.email}`}
                    onClick={() => setRoling(row)}>
                    <PiShieldCheckDuotone aria-hidden="true" />
                  </button>
                  <button type="button" className="secondary-button adm-icon" title={w("reset")} aria-label={`${w("reset")}: ${row.email}`} onClick={() => setResetting(row)}>
                    <PiKeyBold aria-hidden="true" />
                  </button>
                  <button type="button" className="secondary-button adm-icon" title={w("signOut")} aria-label={`${w("signOut")}: ${row.email}`} disabled={!row.devices}
                    onClick={() => act(() => api("/admin/user_signout", { id: row.id }), "signedOut")}>
                    <PiSignOutBold className="rtl-flip" aria-hidden="true" />
                  </button>
                  <button type="button" className="secondary-button adm-icon adm-danger" title={w("remove")} aria-label={`${w("remove")}: ${row.email}`} disabled={row.is_admin}
                    onClick={() => setRemoving(row)}>
                    <PiTrashDuotone aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data && (
        <div className="adm-foot">
          <span>{w("found", { n: data.found })}</span>
          {data.pages > 1 && (
            <span className="adm-pages">
              <button type="button" className="secondary-button adm-icon" aria-label={w("prev")} disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>
                <PiCaretLeftBold className="rtl-flip" aria-hidden="true" />
              </button>
              {w("page", { page: data.page, pages: data.pages })}
              <button type="button" className="secondary-button adm-icon" aria-label={w("next")} disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)}>
                <PiCaretRightBold className="rtl-flip" aria-hidden="true" />
              </button>
            </span>
          )}
        </div>
      )}

      </>)}

      {person && <UserDetail id={person} onClose={() => setPerson(null)} />}
      {profile && <Profile user={user} onClose={() => setProfile(false)} />}
      {adding && <AddUser w={w} lang={lang} onClose={() => setAdding(false)} onAdded={load} />}
      {resetting && <ResetPassword w={w} row={resetting} onClose={() => setResetting(null)} onReset={load} />}
      {planning && (
        <PlanDialog w={w} row={planning} onClose={() => setPlanning(null)}
          onSave={(nextPlan, until, note, seats) => {
            const { id } = planning;
            setPlanning(null);
            if (nextPlan === "corporate") act(() => api("/admin/corporate_grant", { id, seats, pro_until: until, note }), "corpSaved");
            else act(() => api("/admin/user_plan", { id, plan: nextPlan, pro_until: nextPlan === "pro" ? until || null : null, note }), "planSaved");
          }} />
      )}
      <ConfirmDialog open={Boolean(roling)} title={w(roling?.is_admin ? "unAdmin" : "makeAdmin")} message={roling?.email ?? ""}
        confirmLabel={w(roling?.is_admin ? "unAdmin" : "makeAdmin")} cancelLabel={w("cancel")}
        onCancel={() => setRoling(null)}
        onConfirm={() => { const { id, is_admin: was } = roling; setRoling(null); act(() => api("/admin/user_role", { id, is_admin: !was }), "roleSaved"); }} />
      <ConfirmDialog open={Boolean(removing)} title={w("removeTitle")} message={w("removeText", { email: removing?.email ?? "" })}
        confirmLabel={w("removeYes")} cancelLabel={w("cancel")}
        onCancel={() => setRemoving(null)}
        onConfirm={() => { const { id } = removing; setRemoving(null); act(() => api("/admin/user_delete", { id }), "removed"); }} />
      </main>
    </div>
  );
}
