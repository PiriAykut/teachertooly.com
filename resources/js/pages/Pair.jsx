/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { PiCheckBold, PiCopyBold, PiDevicesDuotone, PiInfoBold, PiPencilSimpleBold, PiTrashDuotone } from "react-icons/pi";
import ConfirmDialog from "../components/ConfirmDialog";
import { useI18n } from "../i18n";
import { systemOf } from "../utils/agent";
import GoPro from "../components/GoPro";
import { accountsEnabled, useAccount, isFull, openDialog } from "../account";
import { createPair, deviceTitle, getDeviceName, isPaired, joinPair, leavePair, newPairCode, refreshPair, releasePair, removeDevice, renameDevice, setActive, setDeviceName, setDeviceRole, setPaused, usePair } from "../pair";

// Pairing devices: this device's 8 digit code and its QR, joining with another device's
// code, and the list of paired devices. Turkish and English, like the admin page.
const words = {
  tr: {
    title: "Cihaz eşleştirme", lead: "Eşleşen cihazlar aynı ekranı aynı anda görür. Aynı hesapla giriş yaptığınız cihazlar kendiliğinden eşleşir.",
    show: "Kodu göster", preparing: "Kod hazırlanıyor…", none: "Henüz bağlı cihaz yok.", startLead: "Kodu diğer cihazlara girin ya da QR kodunu okutun.", join: "Bağlan", code: "8 Haneli Eşleşme Kodu", codeNote: "(Bağlanılacak Cihaz Kodu)", info: "Cihaz Bilgisi", ip: "IP Adresi", agent: "Tarayıcı Bilgisi", unknown: "Henüz bilinmiyor",
    releaseText: "Bağlı tüm cihazların bağlantısı kesilir; kodunuz değişmez.", name: "Eklenecek Cihaz Adı", namePlaceholder: "Örn. Sınıf tahtası", connect: "Bağlan", yourCode: "Cihaz Eşleşme Kodunuz", unpair: "Eşleşme Kaldır", removeAll: "Tümünü Kaldır", copy: "Kopyala", copied: "Kopyalandı", qr: "Eşleştirme QR kodu",
    devices: "Eşleşen cihazlar", owner: "Kod sahibi", me: "Bu cihaz", online: "Bağlı", offline: "Çevrimdışı", rename: "Adını değiştir", save: "Kaydet", remove: "Cihazı çıkar", removeText: "{name} eşleşmeden çıkarılır.",
    newCode: "Yeni kod al", newCodeText: "Eşleşen tüm cihazların bağlantısı silinir ve yeni bir kod verilir.", leave: "Eşleşmeden ayrıl", end: "Eşleştirmeyi bitir", endText: "Bu kod silinir ve tüm cihazların bağlantısı kesilir.", leaveText: "Bu cihaz eşleşmeden ayrılır.",
    cancel: "Vazgeç", member: "Bu cihaz bir eşleşmeye bağlı. Kodu yalnızca kod sahibi görebilir.", unnamed: "Adsız cihaz",
    note: "Tahta ve araçların içindeki işlemler eşitlenir; kamera, mikrofon, ses kaydı, PDF ve cihazdaki dosyalar eşitlenmez. Tahtanın köşesindeki ekran düğmesiyle eşitlemeyi duraklatabilirsiniz; yeniden açtığınızda o cihazın ekranı diğerlerine yansır.",
    bad_code: "Bu kodla bir eşleşme yok.", room_full: "Bu eşleşmede en çok 20 cihaz olabilir.", offlineError: "Sunucuya ulaşılamıyor.", too_many: "Çok fazla deneme. Bir dakika bekleyin.", failed: "İşlem yapılamadı. Yeniden deneyin.", login_required: "Başka bir cihaza bağlanmak için giriş yapın.",
    busy: "Bu cihaz şu anda başka bir cihazı yönetiyor ya da yönetiliyor.", managed: "Bu cihaz yönetilirken başka cihaz yönetemez.",
    active: "Aktif", passive: "Pasif", system: "Sistem", deviceName: "Cihazın adı", managedBy: "Bu cihazı yöneten", connectedTo: "Bağlı olduğunuz cihaz", usedCode: "Bağlantı kodu", person: "Kullanıcı adı", email: "E-posta", ownName: "Bu cihazın adı", ownNameHint: "Örn. UBPC. Bağlandığınız cihazlarda görünür.", saved: "Kaydedildi",
    connecting: "Bağlanılıyor…", linked: "{name} bağlandı.", joinedMe: "Bir cihaz bağlandı.", autoName: "(boş bırakılırsa otomatik verilir)",
    viewOnly: "Yalnızca İzleme", viewHint: "İzleyen ekran Board, Lab ve Studio'da sınıfın görmesi gerekeni gösterir: düzenleme yapamaz, cevaplar ve öğretmen notları ona gönderilmez. Projeksiyon için uygundur.",
    pausedNote: "Bu cihazda eşitleme duraklatıldı.", resume: "Eşitlemeyi sürdür", locked: "Cihaz yönettiğiniz için bu cihaza bağlanılamaz. Bağlanılabilmesi için aşağıdaki cihazları pasife alın.",
  },
  en: {
    title: "Pair devices", lead: "Paired devices see the same screen at the same time. Devices signed in to your account pair by themselves.",
    show: "Show the code", preparing: "Making the code…", none: "No device is connected yet.", startLead: "Type the code on the other devices, or scan its QR code.", join: "Connect", code: "8 Digit Pairing Code", codeNote: "(Code of the Device to Join)", info: "Device Info", ip: "IP Address", agent: "Browser Details", unknown: "Not known yet",
    releaseText: "Every connected device is disconnected; your code stays.", name: "Name of the Device to Add", namePlaceholder: "e.g. Classroom board", connect: "Connect", yourCode: "Your Device Pairing Code", unpair: "Unpair", removeAll: "Remove All", copy: "Copy", copied: "Copied", qr: "Pairing QR code",
    devices: "Paired devices", owner: "Code owner", me: "This device", online: "Connected", offline: "Offline", rename: "Rename", save: "Save", remove: "Remove device", removeText: "{name} is removed from the pairing.",
    newCode: "Get a new code", newCodeText: "Every paired device is disconnected and a new code is made.", leave: "Leave the pairing", end: "End the pairing", endText: "This code is deleted and every device is disconnected.", leaveText: "This device leaves the pairing.",
    cancel: "Cancel", member: "This device is paired. Only the code's owner sees the code.", unnamed: "Unnamed device",
    note: "The board and what you do inside tools are mirrored; the camera, microphone, sound recording, PDF and files on a device are not. The screen button in the board's corner pauses syncing; when you turn it back on, that device's screen is shown on the others.",
    bad_code: "There is no pairing with that code.", room_full: "A pairing holds at most 20 devices.", offlineError: "The server cannot be reached.", too_many: "Too many tries. Wait a minute.", failed: "That didn't work. Try again.", login_required: "Sign in to connect to another device.",
    busy: "That device is managing another, or is being managed.", managed: "A managed device cannot manage others.",
    active: "On", passive: "Off", system: "System", deviceName: "Device name", managedBy: "This device is managed by", connectedTo: "You are connected to", usedCode: "Connection code", person: "User name", email: "E-mail", ownName: "Name of this device", ownNameHint: "e.g. UBPC. Shown on the devices you pair with.", saved: "Saved",
    connecting: "Connecting…", linked: "{name} is connected.", joinedMe: "A device is connected.", autoName: "(left empty, it is named for you)",
    viewOnly: "View Only", viewHint: "A viewing screen shows what the class should see in Board, Lab and Studio: it can't edit, and answers and teacher notes are never sent to it. Good for a projector.",
    pausedNote: "Syncing is paused on this device.", resume: "Resume syncing", locked: "No one can connect to this device while it manages others. Switch the devices below off to allow it.",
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

// Someone else's device came to this one: it is managed now, or one entered its code.
const reached = (room) => Boolean(room) && (!room.is_owner || (room.targets ?? []).some((row) => !row.managed));

// What is on the other side: the computer, its system and address, and with `account` the
// person signed in there. `name` is what to call the computer.
function Identity({ w, who, name = who.name, account = false }) {
  return (
    <dl className="pair-info">
      {account && who.code && (
        <>
          <dt>{w("usedCode")}</dt>
          <dd dir="ltr">{who.code.slice(0, 4)} {who.code.slice(4)}</dd>
        </>
      )}
      {account && (
        <>
          <dt>{w("person")}</dt>
          <dd dir="auto">{who.person || w("unknown")}</dd>
          <dt>{w("email")}</dt>
          <dd dir="ltr">{who.email || w("unknown")}</dd>
        </>
      )}
      <dt>{w("deviceName")}</dt>
      <dd dir="auto">{name || w("unknown")}</dd>
      <dt>{w("system")}</dt>
      <dd dir="ltr">{systemOf(who.user_agent) || w("unknown")}</dd>
      <dt>{w("ip")}</dt>
      <dd dir="ltr">{who.ip || w("unknown")}</dd>
    </dl>
  );
}

function DeviceRow({ w, row, run, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(row.title ?? "");
  const [details, setDetails] = useState(false);
  return (
    <li className="pair-device flex-wrap">
      <i data-online={row.online} title={w(row.online ? "online" : "offline")} />
      {editing ? (
        <form className="flex flex-1 gap-2" onSubmit={(event) => { event.preventDefault(); setEditing(false); run(() => renameDevice(row.id, title.trim())); }}>
          <input className="tool-input min-w-0 flex-1" autoFocus maxLength={60} aria-label={w("name")} value={title} onChange={(event) => setTitle(event.target.value)} />
          <button className="primary-button" aria-label={w("save")}><PiCheckBold aria-hidden="true" /></button>
        </form>
      ) : (
        <span className="min-w-0 flex-1">
          <b>{row.title || w("unnamed")}</b>
          <small dir="auto">{w(row.online ? "online" : "offline")}</small>
        </span>
      )}
      {!editing && (
        <>
          {row.managed && (
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
              <input type="checkbox" className="h-5 w-5" checked={row.active} onChange={(event) => run(() => setActive(row.id, event.target.checked))} />
              {w(row.active ? "active" : "passive")}
            </label>
          )}
          {row.role && (
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold" title={w("viewHint")}>
              <input type="checkbox" className="h-5 w-5" checked={row.role === "view"} onChange={(event) => run(() => setDeviceRole(row.id, event.target.checked ? "view" : "full"))} />
              {w("viewOnly")}
            </label>
          )}
          <button type="button" className="secondary-button px-3" title={w("info")} aria-label={`${w("info")}: ${row.title ?? ""}`} aria-expanded={details} onClick={() => setDetails(!details)}>
            <PiInfoBold aria-hidden="true" />
          </button>
          <button type="button" className="secondary-button px-3" title={w("rename")} aria-label={`${w("rename")}: ${row.title ?? ""}`} onClick={() => { setTitle(row.title ?? ""); setEditing(true); }}>
            <PiPencilSimpleBold aria-hidden="true" />
          </button>
          <button type="button" className="secondary-button pair-unpair px-3" title={w("unpair")} aria-label={`${w("unpair")}: ${row.title ?? ""}`} onClick={() => onRemove(row)}>
            <PiTrashDuotone aria-hidden="true" />
          </button>
        </>
      )}
      <Identity w={w} who={row} name={row.title || row.name} />
      {details && (
        <dl className="pair-info">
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
  const { room, online, paused } = usePair();
  const { user } = useAccount();
  const [search] = useSearchParams();
  const [code, setCode] = useState(() => (search.get("code") ?? "").replace(/\D/g, "").slice(0, 8));
  // The code a scanned QR brought: it connects without another tap.
  const [scanned] = useState(() => (code.length === 8 ? code : null));
  const navigate = useNavigate();
  // The name given here to the device being added.
  const [title, setTitle] = useState("");
  const [ownName, setOwnName] = useState(getDeviceName);
  const [confirm, setConfirm] = useState(null); // { title, text, yes, run }
  const [busy, setBusy] = useState(false);

  // The device list is kept fresh while this page is open, quicker while the QR waits.
  const paired = Boolean(room);
  const joined = reached(room);
  // What the server said first, so only a connection made while the page is open counts.
  const before = useRef(null);
  useEffect(() => {
    if (!paired) return undefined;
    const refresh = () => refreshPair().then((found) => { before.current ??= reached(found); }).catch(() => {});
    refresh();
    const timer = setInterval(refresh, joined ? 5000 : 2000);
    return () => clearInterval(timer);
  }, [paired, joined]);
  // Someone scanned this screen's QR: on to the board, ready to use.
  useEffect(() => {
    if (!joined || before.current !== false) return;
    before.current = true;
    toast.success(w("joinedMe"), { id: "pair-joined", duration: 6000 });
    navigate("/board");
  }, [joined, navigate, w]);

  const run = async (work) => {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      // "You need Pro" has its own window.
      if (error.error === "pro_required") openDialog("need");
      else toast.error(w(error.error === "offline" ? "offlineError" : ["bad_code", "room_full", "too_many", "login_required", "busy", "managed"].includes(error.error) ? error.error : "failed"));
    } finally {
      setBusy(false);
    }
  };
  const create = () => run(() => createPair(deviceTitle()));
  const connected = useRef(false);
  useEffect(() => {
    if (!scanned || !user || connected.current || !accountsEnabled) return;
    connected.current = true;
    run(async () => {
      const found = await joinPair(scanned, "");
      const target = found?.targets?.at(-1);
      toast.success(w("linked", { name: target?.title || w("unnamed") }), { id: "pair-joined", duration: 6000 });
      navigate("/board");
    });
    // Once, when the scanned code meets a signed-in teacher.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanned, user]);
  // This device's own code is there as soon as the page opens, and stays.
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current || !accountsEnabled) return;
    asked.current = true;
    // Connecting makes this device's own code itself.
    if (!room?.code && !(scanned && user)) create();
    // Once, on opening the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const join = (event) => {
    event.preventDefault();
    run(async () => {
      await joinPair(code, title.trim());
      setCode("");
      setTitle("");
    });
  };

  const targets = room?.targets ?? [];
  const managing = targets.some((row) => row.managed && row.active);
  const askRemove = (target) => setConfirm({
    title: w("unpair"), text: w("removeText", { name: target.title || w("unnamed") }), yes: w("unpair"), run: () => removeDevice(target.id),
  });

  if (!accountsEnabled) return <Navigate to="/board" replace />;

  // Signing in comes back here, with the code a QR brought.
  const back = `?next=${encodeURIComponent(code.length === 8 ? `/pair?code=${code}` : "/pair")}`;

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
      {scanned && user && busy && <p className="pf-muted mb-3" role="status">{w("connecting")}</p>}
      {paused && isPaired(room) && (
        <p className="tool-error mb-3 flex flex-wrap items-center justify-between gap-2" role="status">
          {w("pausedNote")}
          <button type="button" className="secondary-button" onClick={() => setPaused(false)}>{w("resume")}</button>
        </p>
      )}

      <div className="grid w-full grid-cols-1 gap-4">
        <div className="grid w-full grid-cols-1 items-stretch gap-4 md:grid-cols-2">
        <section className="pf-card pair-card pair-code">
          <h2 className="pf-card-title">{w("yourCode")}</h2>
          {room?.code && (
            <>
              <p className="pf-muted">{w(managing ? "locked" : "startLead")}</p>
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
          <form className="pair-field" onSubmit={(event) => {
            event.preventDefault();
            run(async () => {
              await setDeviceName(ownName.trim());
              toast.success(w("saved"));
            });
          }}>
            <label htmlFor="pair-own-name">{w("ownName")}</label>
            <span className="flex gap-2">
              <input id="pair-own-name" className="tool-input min-w-0 flex-1" maxLength={60} value={ownName} onChange={(event) => setOwnName(event.target.value)} />
              <button className="secondary-button" disabled={busy || ownName.trim() === getDeviceName()}>{w("save")}</button>
            </span>
            <small>{w("ownNameHint")}</small>
          </form>
          {!room?.code && (busy ? <p className="pf-muted" role="status">{w("preparing")}</p> : (
            <button type="button" className="primary-button" onClick={create}>{w("show")}</button>
          ))}
        </section>

        {user && !isFull(user) ? (
          <section className={`pf-card pair-card ${scanned ? "order-first" : ""}`}>
            <h2 className="pf-card-title">{w("join")}</h2>
            <p className="pf-muted">{t("pro.need")}</p>
            <GoPro className="primary-button w-full justify-center" />
          </section>
        ) : user ? (
          <form className={`pf-card pair-card ${scanned ? "order-first" : ""}`} onSubmit={join}>
            <h2 className="pf-card-title">{w("join")}</h2>
            <label className="pair-field">
              <span>{w("code")} <small>{w("codeNote")}</small></span>
              <input className="tool-input pair-input" inputMode="numeric" dir="ltr" placeholder="0000 0000" autoComplete="off" value={code.replace(/^(\d{4})(?=\d)/, "$1 ")}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 8))} />
            </label>
            <label className="pair-field">
              <span>{w("name")} <small>{w("autoName")}</small></span>
              <input className="tool-input w-full" maxLength={60} placeholder={w("namePlaceholder")} value={title} onChange={(event) => setTitle(event.target.value)} />
            </label>
            <button className="primary-button w-full justify-center" disabled={busy || code.length !== 8 || code === room?.code || Boolean(room?.manager)}>{w("connect")}</button>
          </form>
        ) : (
          <section className={`pf-card pair-card ${scanned ? "order-first" : ""}`}>
            <h2 className="pf-card-title">{w("join")}</h2>
            <p className="pf-muted">{w("login_required")}</p>
            <Link to={`/login${back}`} className="primary-button w-full justify-center">{t("acct.signIn")}</Link>
            <Link to={`/register${back}`} className="secondary-button w-full justify-center">{t("auth.register")}</Link>
          </section>
        )}
        </div>

        {room && !room.is_owner && (
          <section className="pf-card pair-card w-full">
            <h2 className="pf-card-title">{w(room.manager ? "managedBy" : "connectedTo")}</h2>
            {room.manager || room.host ? <Identity w={w} who={room.manager ?? room.host} account /> : <p className="pf-muted">{w("member")}</p>}
            <button type="button" className="secondary-button pair-unpair" disabled={busy} onClick={() => setConfirm({ title: w("leave"), text: w("leaveText"), yes: w("leave"), run: leavePair })}>
              <PiTrashDuotone aria-hidden="true" />
              {w("leave")}
            </button>
          </section>
        )}

        {(!room || room.is_owner || targets.length > 0) && (
        <section className="pf-card pair-card w-full">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="pf-card-title !mb-0">{w("devices")} ({targets.length})</h2>
            {targets.length > 0 && (
              <button type="button" className="secondary-button pair-unpair" disabled={busy} onClick={() => setConfirm({ title: w("removeAll"), text: w("releaseText"), yes: w("removeAll"), run: releasePair })}>
                <PiTrashDuotone aria-hidden="true" />
                {w("removeAll")}
              </button>
            )}
          </div>
          {!targets.length && <p className="pf-muted">{w("none")}</p>}
          {targets.length > 0 && (
            <ul className="pair-devices w-full">
              <li className="pf-muted">{w("viewHint")}</li>
              {targets.map((row) => <DeviceRow key={row.id} w={w} row={row} run={run} onRemove={askRemove} />)}
            </ul>
          )}
        </section>
        )}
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
