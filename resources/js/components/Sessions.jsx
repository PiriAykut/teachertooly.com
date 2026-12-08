/* eslint-disable react/prop-types */
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { PiDeviceMobileDuotone, PiDevicesDuotone, PiMonitorDuotone, PiSignOutBold, PiSpinnerGapBold } from "react-icons/pi";
import ConfirmDialog from "./ConfirmDialog";
import { api } from "../account";
import { useI18n } from "../i18n";
import { systemOf } from "../utils/agent";

// Where the account is signed in. Ending a session here signs that device out.
const words = {
  tr: {
    title: "Açık oturumlar", lead: "Hesabınızla giriş yapılan cihazlar. Hepsi aynı ekranı eşitler; oturumu kapatırsanız o cihazdan da çıkış yapılır.",
    me: "Bu Cihaz", end: "Oturumu kapat", endText: "{name} cihazından çıkış yapılır.", cancel: "Vazgeç", ended: "Oturum kapatıldı", failed: "İşlem yapılamadı. Yeniden deneyin.",
    ip: "IP", last: "Son kullanım", unnamed: "Bilinmeyen cihaz", app: "Mobil uygulama", loading: "Yükleniyor…",
  },
  en: {
    title: "Signed-in devices", lead: "Devices signed in to your account. They all share the same screen; ending a session signs that device out.",
    me: "This device", end: "Sign out", endText: "{name} is signed out.", cancel: "Cancel", ended: "Session ended", failed: "That didn't work. Try again.",
    ip: "IP", last: "Last used", unnamed: "Unknown device", app: "Mobile app", loading: "Loading…",
  },
};

export const sessionTitle = (lang) => (words[lang] ?? words.en).title;

export default function Sessions() {
  const { lang, locale } = useI18n();
  const w = useCallback((key) => (words[lang] ?? words.en)[key], [lang]);
  const [sessions, setSessions] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api("/authprivate/sessions").then((data) => setSessions(data.sessions)).catch(() => setFailed(true));
  }, []);
  // The card is on the page from the start, so nothing appears out of nowhere.
  if (!sessions) {
    return (
      <section className="pf-card pair-card mt-4 w-full" aria-labelledby="pf-sessions" aria-busy={!failed}>
        <h2 id="pf-sessions" className="pf-card-title"><PiDevicesDuotone aria-hidden="true" />{w("title")}</h2>
        <p className="pf-muted flex items-center justify-center gap-2 py-6" role="status">
          {!failed && <PiSpinnerGapBold className="animate-spin text-2xl" aria-hidden="true" />}
          {w(failed ? "failed" : "loading")}
        </p>
      </section>
    );
  }

  // A browser says what it is; the phone app only says its system.
  const system = (row) => [systemOf(row.user_agent) || row.platform, row.user_agent?.startsWith("TeacherTooly") && w("app")].filter(Boolean).join(" · ") || w("unnamed");
  const when = (iso) => (iso ? new Date(iso).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" }) : "");
  const end = (row) => api("/authprivate/end", { id: row.id })
    .then((data) => { setSessions(data.sessions); toast.success(w("ended")); })
    .catch(() => toast.error(w("failed")));

  return (
    <section className="pf-card pair-card mt-4 w-full" aria-labelledby="pf-sessions">
      <h2 id="pf-sessions" className="pf-card-title"><PiDevicesDuotone aria-hidden="true" />{w("title")} ({sessions.length})</h2>
      <p className="pf-muted">{w("lead")}</p>
      <ul className="pair-devices w-full">
        {sessions.map((row) => {
          const Icon = /Android|iPhone|iOS/.test(`${row.user_agent} ${row.platform}`) ? PiDeviceMobileDuotone : PiMonitorDuotone;
          return (
            <li key={row.id} className="pair-device flex-wrap">
              <Icon className="shrink-0 text-2xl" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <b dir="auto">
                  {row.name || system(row)}
                  {row.current && <span className="ms-2 inline-block rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white">{w("me")}</span>}
                </b>
                <small dir="auto">{[row.name && system(row), row.ip && `${w("ip")} ${row.ip}`, `${w("last")}: ${when(row.last_used)}`].filter(Boolean).join(" · ")}</small>
              </span>
              {!row.current && (
                <button type="button" className="secondary-button pair-unpair" onClick={() => setConfirm(row)}>
                  <PiSignOutBold className="rtl-flip" aria-hidden="true" />
                  {w("end")}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <ConfirmDialog open={Boolean(confirm)} title={w("end")} message={confirm ? w("endText").replace("{name}", confirm.name || system(confirm)) : ""}
        confirmLabel={w("end")} cancelLabel={w("cancel")}
        onCancel={() => setConfirm(null)}
        onConfirm={() => { const row = confirm; setConfirm(null); end(row); }} />
    </section>
  );
}
