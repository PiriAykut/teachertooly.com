import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { api } from "./api";
import Loader from "./Loader";
import { useI18n } from "../../i18n";

// How paired devices learn about each other's changes. They pick a change up within a few
// seconds, without reloading.
const words = {
  tr: {
    title: "Cihaz eşitleme yöntemi",
    polling: "Yoklama (yalnızca PHP)", pollingText: "Cihazlar saniyede bir sunucuya sorar. Ek bir işlem gerektirmez.",
    websocket: "WebSocket (anlık)", websocketText: "Sunucu değişikliği hemen haber verir. Sunucuda sürekli çalışan bir komut gerekir.",
    running: "WebSocket sunucusu çalışıyor", stopped: "WebSocket sunucusu çalışmıyor. Cihazlar bu sürede yoklamayla eşitlenir. Başlatma komutu:",
    address: "Cihazların bağlandığı adres", saved: "Kaydedildi", failed: "İşlem yapılamadı. Yeniden deneyin.", refresh: "Durumu yenile",
  },
  en: {
    title: "How devices sync",
    polling: "Polling (PHP only)", pollingText: "Devices ask the server once a second. Nothing extra to run.",
    websocket: "WebSocket (live)", websocketText: "The server tells devices at once. It needs a command that keeps running on the server.",
    running: "The WebSocket server is running", stopped: "The WebSocket server is not running. Until it does, devices keep syncing by polling. Start it with:",
    address: "Address devices connect to", saved: "Saved", failed: "That didn't work. Try again.", refresh: "Check again",
  },
};

export default function Sync() {
  const { lang } = useI18n();
  const w = (key) => (words[lang] ?? words.en)[key];
  const [data, setData] = useState(null);

  const failed = () => toast.error(w("failed"));
  const load = () => api("/admin/sync_settings").then(setData).catch(failed);
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const save = (method) => api("/admin/sync_settings_save", { method }).then((next) => { setData(next); toast.success(w("saved")); }).catch(failed);

  if (!data) return <Loader />;
  return (
    <section className="mt-4 max-w-2xl">
      <fieldset className="space-y-3">
        <legend className="mb-3 text-lg font-semibold text-slate-950">{w("title")}</legend>
        {["polling", "websocket"].map((method) => (
          <label key={method} className="surface flex cursor-pointer items-start gap-3 rounded-2xl p-4">
            <input type="radio" name="sync-method" className="mt-1" checked={data.method === method} onChange={() => save(method)} />
            <span>
              <span className="block font-semibold text-slate-950">{w(method)}</span>
              <span className="block text-slate-600">{w(`${method}Text`)}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <p className="mt-4 text-slate-700" role="status">{w(data.running ? "running" : "stopped")}</p>
      {!data.running && <code className="mt-1 block rounded-xl bg-slate-100 p-3" dir="ltr">php artisan ftt:socket</code>}
      <p className="mt-2 text-sm text-slate-500">{w("address")}: <span dir="ltr">{data.url}</span></p>
      <button type="button" className="secondary-button mt-3" onClick={load}>{w("refresh")}</button>
    </section>
  );
}
