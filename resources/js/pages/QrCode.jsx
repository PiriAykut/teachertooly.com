import { useEffect, useState } from "react";
import { PiDownloadSimpleBold, PiPencilSimpleBold, PiQrCodeBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import { useShare } from "../pair";
import { remember } from "../history";
import { hostOf, normalizeUrl } from "../utils/url";

// The QR library is loaded only when this tool is used.
const makeQr = async (text, dark) => {
  const { default: QRCode } = await import("qrcode");
  return QRCode.toDataURL(text, { width: 1024, margin: 2, errorCorrectionLevel: "M", color: { dark, light: "#ffffff" } });
};

export default function QrCode() {
  const { t } = useI18n();
  const { dark } = useTheme();
  const [text, setText] = useState("");
  const [shown, setShown] = useState(null);
  const [image, setImage] = useState(null);
  const [error, setError] = useState(false);
  useShare("tool:qr", { text, shown }, { text: setText, shown: setShown });

  useEffect(() => {
    if (!shown) return;
    let cancelled = false;
    makeQr(shown, dark).then((url) => { if (!cancelled) setImage(url); }).catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [shown, dark]);

  if (!shown) {
    return (
      <form className="tool-stack" onSubmit={(event) => {
        event.preventDefault();
        if (!text.trim()) return;
        setImage(null);
        setError(false);
        setShown(text.trim());
        // Only addresses are remembered; other text typed here stays on the device.
        const link = /\s/.test(text.trim()) ? null : normalizeUrl(text);
        if (link) remember("qrcode", "qr", hostOf(link), { link });
      }}>
        <label className="tool-stack">
          <span className="field-label">{t("qr.label")}</span>
          <textarea className="tool-input resize-y" rows={3} autoFocus maxLength={800} value={text}
            placeholder={t("qr.placeholder")} onChange={(event) => setText(event.target.value)} />
        </label>
        <p className="text-sm text-slate-500">{t("qr.help")}</p>
        <button className="primary-button" disabled={!text.trim()}>
          <PiQrCodeBold aria-hidden="true" />
          {t("qr.make")}
        </button>
      </form>
    );
  }

  return (
    <div className="tool-stack">
      <div className="qr-frame">
        {image
          ? <img src={image} alt={t("qr.alt", { text: shown })} className="block h-auto w-full" />
          : <p className="py-16 text-center text-slate-500">{error ? t("qr.error") : "…"}</p>}
      </div>
      <p className="break-all text-center text-base font-medium text-slate-700">{shown}</p>
      <div className="tool-actions">
        <button type="button" className="primary-button" onClick={() => setShown(null)}>
          <PiPencilSimpleBold aria-hidden="true" />
          {t("qr.edit")}
        </button>
        {image && (
          <a className="secondary-button px-3" href={image} download="qr-code.png" aria-label={t("qr.download")} title={t("qr.download")}>
            <PiDownloadSimpleBold aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}
