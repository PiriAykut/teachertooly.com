/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { PiCheckBold, PiCopyBold, PiDevicesDuotone, PiInfoBold, PiPencilSimpleBold, PiTrashDuotone } from "react-icons/pi";
import ConfirmDialog from "../components/ConfirmDialog";
import { useI18n } from "../i18n";
import { accountsEnabled } from "../account";
import { createPair, deviceTitle, joinPair, leavePair, newPairCode, refreshPair, removeDevice, renameDevice, usePair } from "../pair";

// Pairing devices: this device's 8 digit code and its QR, joining with another device's
// code, and the list of paired devices. Turkish and English, like the admin page.
const words = {
  tr: {
    title: "Cihaz eşleştirme", lead: "Eşleşen cihazlar aynı ekranı aynı anda görür.",
    show: "Kodu göster", preparing: "Kod hazırlanıyor…", none: "Henüz bağlı cihaz yok.", startLead: "Kodu diğer cihazlara girin ya da QR kodunu okutun.", join: "Bağlan", code: "8 Haneli Eşleşme Kodu", codeNote: "(Bağlanılacak Cihaz Kodu)", info: "Cihaz Bilgisi", ip: "IP Adresi", agent: "Tarayıcı Bilgisi", unknown: "Henüz bilinmiyor",
    name: "Eklenecek Cihaz Adı", namePlaceholder: "Örn. Sınıf tahtası", connect: "Bağlan", yourCode: "Cihaz Eşleşme Kodunuz", unpair: "Eşleşme Kaldır", removeAll: "Tümünü Kaldır", copy: "Kopyala", copied: "Kopyalandı", qr: "Eşleştirme QR kodu",
    devices: "Eşleşen cihazlar", owner: "Kod sahibi", me: "Bu cihaz", online: "Bağlı", offline: "Çevrimdışı", rename: "Adını değiştir", save: "Kaydet", remove: "Cihazı çıkar", removeText: "{name} eşleşmeden çıkarılır.",
    newCode: "Yeni kod al", newCodeText: "Eşleşen tüm cihazların bağlantısı silinir ve yeni bir kod verilir.", leave: "Eşleşmeden ayrıl", end: "Eşleştirmeyi bitir", endText: "Bu kod silinir ve tüm cihazların bağlantısı kesilir.", leaveText: "Bu cihaz eşleşmeden ayrılır.",
    cancel: "Vazgeç", member: "Bu cihaz bir eşleşmeye bağlı. Kodu yalnızca kod sahibi görebilir.", unnamed: "Adsız cihaz",
    note: "Tahta ve araçların içindeki işlemler eşitlenir; kamera, mikrofon, ses kaydı, PDF ve cihazdaki dosyalar eşitlenmez. Tahtanın köşesindeki ekran düğmesiyle eşitlemeyi duraklatabilirsiniz; yeniden açtığınızda o cihazın ekranı diğerlerine yansır.",
    bad_code: "Bu kodla bir eşleşme yok.", room_full: "Bu eşleşmede en çok 20 cihaz olabilir.", offlineError: "Sunucuya ulaşılamıyor.", too_many: "Çok fazla deneme. Bir dakika bekleyin.", failed: "İşlem yapılamadı. Yeniden deneyin.",
  },
  en: {
    title: "Pair devices", lead: "Paired devices see the same screen at the same time.",
    show: "Show the code", preparing: "Making the code…", none: "No device is connected yet.", startLead: "Type the code on the other devices, or scan its QR code.", join: "Connect", code: "8 Digit Pairing Code", codeNote: "(Code of the Device to Join)", info: "Device Info", ip: "IP Address", agent: "Browser Details", unknown: "Not known yet",
    name: "Name of the Device to Add", namePlaceholder: "e.g. Classroom board", connect: "Connect", yourCode: "Your Device Pairing Code", unpair: "Unpair", removeAll: "Remove All", copy: "Copy", copied: "Copied", qr: "Pairing QR code",
    devices: "Paired devices", owner: "Code owner", me: "This device", online: "Connected", offline: "Offline", rename: "Rename", save: "Save", remove: "Remove device", removeText: "{name} is removed from the pairing.",
    newCode: "Get a new code", newCodeText: "Every paired device is disconnected and a new code is made.", leave: "Leave the pairing", end: "End the pairing", endText: "This code is deleted and every device is disconnected.", leaveText: "This device leaves the pairing.",
    cancel: "Cancel", member: "This device is paired. Only the code's owner sees the code.", unnamed: "Unnamed device",
    note: "The board and what you do inside tools are mirrored; the camera, microphone, sound recording, PDF and files on a device are not. The screen button in the board's corner pauses syncing; when you turn it back on, that device's screen is shown on the others.",
    bad_code: "There is no pairing with that code.", room_full: "A pairing holds at most 20 devices.", offlineError: "The server cannot be reached.", too_many: "Too many tries. Wait a minute.", failed: "That didn't work. Try again.",
  },
};

function QrImage({ code, label }) {
  const [image, setImage] = useState(null);
  useEffect(() => {
    let cancelled = false;
    import("qrcode")
      .then(({ default: QRCode }) => QRCode.toDataURL(`${window.location.origin}/pair?code=${code}`, { width: 512, margin: 2 }))
      .then((url) => { if (!cancelled) setImage(url); });
    return () => { cancelled = true; };
  }, [code]);
  return image ? <img className="pair-qr" src={image} alt={label} /> : <div className="pair-qr" />;
}

function DeviceRow({ w, row, me, isOwner, run, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(row.title ?? "");
  const mine = row.id === me;
  const [details, setDetails] = useState(false);
  return (
    <li className="pair-device">
      <i data-online={row.online || mine} title={w(row.online || mine ? "online" : "offline")} />
      {editing ? (
        <form className="flex flex-1 gap-2" onSubmit={(event) => { event.preventDefault(); setEditing(false); run(() => renameDevice(row.id, title.trim())); }}>
          <input className="tool-input min-w-0 flex-1" autoFocus maxLength={60} aria-label={w("name")} value={title} onChange={(event) => setTitle(event.target.value)} />
          <button className="primary-button" aria-label={w("save")}><PiCheckBold aria-hidden="true" /></button>
        </form>
      ) : (
        <span className="min-w-0 flex-1">
          <b>{row.title || w("unnamed")}</b>
          <small>{[row.is_owner && w("owner"), mine && w("me"), !mine && w(row.online ? "online" : "offline")].filter(Boolean).join(" · ")}</small>
        </span>
      )}
      {!editing && isOwner && (
        <button type="button" className="secondary-button px-3" title={w("info")} aria-label={`${w("info")}: ${row.title ?? ""}`} aria-expanded={details} onClick={() => setDetails(!details)}>
          <PiInfoBold aria-hidden="true" />
        </button>
      )}
      {!editing && (isOwner || mine) && (
        <>
          <button type="button" className="secondary-button px-3" title={w("rename")} aria-label={`${w("rename")}: ${row.title ?? ""}`} onClick={() => { setTitle(row.title ?? ""); setEditing(true); }}>
            <PiPencilSimpleBold aria-hidden="true" />
          </button>
          <button type="button" className="secondary-button pair-unpair px-3" title={w("unpair")} aria-label={`${w("unpair")}: ${row.title ?? ""}`} onClick={() => onRemove(row)}>
            <PiTrashDuotone aria-hidden="true" />
          </button>
        </>
      )}
      {details && (
        <dl className="pair-info">
          <dt>{w("ip")}</dt>
          <dd dir="ltr">{row.ip || w("unknown")}</dd>
          <dt>{w("agent")}</dt>
          <dd dir="ltr">{row.user_agent || w("unknown")}</dd>
        </dl>
      )}
    </li>
  );
}

export default function Pair() {
  const { lang, t } = useI18n();
  const w = useCallback((key, values = {}) => Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, value), (words[lang] ?? words.en)[key] ?? key), [lang]);
  const { room, online } = usePair();
  const [search] = useSearchParams();
  const [code, setCode] = useState(() => (search.get("code") ?? "").replace(/\D/g, "").slice(0, 8));
  const [title, setTitle] = useState(deviceTitle);
  const [confirm, setConfirm] = useState(null); // { title, text, yes, run }
  const [busy, setBusy] = useState(false);

  // The device list is kept fresh while this page is open.
  const paired = Boolean(room);
  useEffect(() => {
    if (!paired) return undefined;
    const refresh = () => refreshPair().catch(() => {});
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, [paired]);

  const run = async (work) => {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      toast.error(w(error.error === "offline" ? "offlineError" : ["bad_code", "room_full", "too_many"].includes(error.error) ? error.error : "failed"));
    } finally {
      setBusy(false);
    }
  };
  const create = () => run(() => createPair(title.trim()));
  // The code is there as soon as the page opens; not when a QR code brought the device here
  // to join another one.
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current || !accountsEnabled) return;
    asked.current = true;
    if (!room && !search.get("code")) create();
    // Once, on opening the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const join = (event) => {
    event.preventDefault();
    const go = () => run(() => joinPair(code, title.trim()));
    // Joining elsewhere ends this device's own pairing: ask when others are in it.
    if (room?.is_owner && room.devices.length > 1) setConfirm({ title: w("join"), text: w("endText"), yes: w("connect"), run: () => joinPair(code, title.trim()) });
    else go();
  };

  // Ending this device's pairing leaves it with a fresh code of its own.
  const startOver = async () => {
    await leavePair();
    await createPair(title.trim());
  };
  const askStartOver = (heading) => setConfirm({ title: heading, text: w(room.is_owner ? "endText" : "leaveText"), yes: heading, run: startOver });
  const askRemove = (target) => (target.id === room.me ? askStartOver(w("unpair")) : setConfirm({
    title: w("unpair"), text: w("removeText", { name: target.title || w("unnamed") }), yes: w("unpair"), run: () => removeDevice(target.id),
  }));

  // The list is of the others: this device is not one of them.
  const others = room?.devices.filter((row) => row.id !== room.me) ?? [];

  if (!accountsEnabled) return <Navigate to="/board" replace />;

  return (
    <div className="pair">
      <Helmet>
        <title>{`${w("title")} | TeacherTooly`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <header className="adm-head flex-wrap">
        <PiDevicesDuotone aria-hidden="true" />
        <div className="min-w-[13rem] flex-1">
          <h1>{w("title")}</h1>
          <p>{w("lead")}</p>
        </div>
      </header>
      {!online && <p className="tool-error mb-3" role="alert">{w("offlineError")}</p>}

      <div className="grid w-full gap-4">
        <div className="grid w-full items-stretch gap-4 md:grid-cols-2">
        <section className="pf-card pair-card pair-code">
          <h2 className="pf-card-title">{w("yourCode")}</h2>
          {room?.code && (
            <>
              <p className="pf-muted">{w("startLead")}</p>
              <p className="pair-digits" dir="ltr">{room.code.slice(0, 4)} {room.code.slice(4)}</p>
              <QrImage code={room.code} label={w("qr")} />
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" className="secondary-button" onClick={() => navigator.clipboard?.writeText(room.code).then(() => toast.success(w("copied")))}>
                  <PiCopyBold aria-hidden="true" />
                  {w("copy")}
                </button>
                <button type="button" className="secondary-button" onClick={() => setConfirm({ title: w("newCode"), text: w("newCodeText"), yes: w("newCode"), run: newPairCode })}>{w("newCode")}</button>
              </div>
            </>
          )}
          {room && !room.code && <p className="pf-muted">{w("member")}</p>}
          {!room && (busy ? <p className="pf-muted" role="status">{w("preparing")}</p> : (
            <button type="button" className="primary-button" onClick={create}>{w("show")}</button>
          ))}
        </section>

        <form className="pf-card pair-card" onSubmit={join}>
          <h2 className="pf-card-title">{w("join")}</h2>
          <label className="pair-field">
            <span>{w("code")} <small>{w("codeNote")}</small></span>
            <input className="tool-input pair-input" inputMode="numeric" dir="ltr" placeholder="0000 0000" autoComplete="off" value={code.replace(/^(\d{4})(?=\d)/, "$1 ")}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 8))} />
          </label>
          <label className="pair-field">
            <span>{w("name")}</span>
            <input className="tool-input w-full" maxLength={60} placeholder={w("namePlaceholder")} value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <button className="primary-button w-full justify-center" disabled={busy || code.length !== 8 || code === room?.code}>{w("connect")}</button>
        </form>
        </div>

        <section className="pf-card pair-card w-full">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="pf-card-title !mb-0">{w("devices")} ({others.length})</h2>
            {room && (
              <button type="button" className="secondary-button pair-unpair" disabled={busy} onClick={() => askStartOver(w("removeAll"))}>
                <PiTrashDuotone aria-hidden="true" />
                {w("removeAll")}
              </button>
            )}
          </div>
          {!others.length && <p className="pf-muted">{w("none")}</p>}
          {others.length > 0 && (
            <ul className="pair-devices w-full">
              {others.map((row) => (
                <DeviceRow key={row.id} w={w} row={row} me={room.me} isOwner={room.is_owner} run={run} onRemove={askRemove} />
              ))}
            </ul>
          )}
        </section>
      </div>
      <p className="pf-muted mt-4">
        {w("note")} <Link to="/privacy" className="underline">{t("privacy.link")}</Link>
      </p>

      <ConfirmDialog open={Boolean(confirm)} title={confirm?.title ?? ""} message={confirm?.text ?? ""} confirmLabel={confirm?.yes ?? ""} cancelLabel={w("cancel")}
        onCancel={() => setConfirm(null)}
        onConfirm={() => { const action = confirm.run; setConfirm(null); run(action); }} />
    </div>
  );
}
