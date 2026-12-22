import PropTypes from "prop-types";
import { useEffect, useId, useRef, useState } from "react";
import { PiGiftDuotone, PiSquaresFourDuotone, PiShieldCheckDuotone } from "react-icons/pi";
import { useNavigate } from "react-router-dom";
import { PiArrowRightBold, PiCrownSimpleFill } from "react-icons/pi";
import { useI18n } from "../i18n";
import { accountsEnabled, formatPrice, limitsEnabled, openDialog, plansClosed, TRIAL_DAYS, useAccount } from "../account";
import FreeNotice from "./FreeNotice";
import { finalPrice, usePricing } from "../pricing";

const seenKey = "ftt-welcome-seen";

// Read once, before anything renders: a browser that has never been here has neither
// the "seen" mark nor a remembered language (which every earlier visit left behind).
const firstVisit = (() => {
  try {
    return !localStorage.getItem(seenKey) && !localStorage.getItem("ftt-language");
  } catch {
    // Storage is blocked, so it couldn't be remembered; don't greet on every visit.
    return false;
  }
})();

// Three points, each a short title and one short line.
const points = [
  { title: "welcome.toolsTitle", text: "welcome.tools", Icon: PiSquaresFourDuotone },
  { title: "about.hl.free", text: "welcome.free", Icon: PiGiftDuotone },
  { title: "about.hl.private", text: "welcome.private", Icon: PiShieldCheckDuotone },
];

// A small picture of the board: a drawing, a timer, a poll and a note above the tool dock.
// It takes its colors from the current theme, and plays as a short loop (see "Welcome
// picture" in index.css): the line is drawn, the timer runs, the poll fills up.
export const BoardPicture = () => (
  <svg className="welcome-picture" viewBox="0 0 320 168" aria-hidden="true">
    <defs>
      <pattern id="welcome-dots" width="16" height="16" patternUnits="userSpaceOnUse">
        <circle cx="8" cy="8" r="1" className="fill-slate-300" />
      </pattern>
    </defs>
    <rect x="3" y="3" width="314" height="162" rx="18" className="fill-white stroke-brand-200" strokeWidth="6" />
    <rect x="12" y="12" width="296" height="144" rx="10" fill="url(#welcome-dots)" />
    {/* A marker stroke with a star at its end. */}
    <path d="M30 78c14-26 28 22 44-4s24-22 36-6" pathLength="1" fill="none" className="welcome-stroke stroke-brand-600" strokeWidth="5" strokeLinecap="round" />
    <path d="M52 30l4.4 9 9.9 1.4-7.2 7 1.7 9.8-8.8-4.6-8.8 4.6 1.7-9.8-7.2-7 9.9-1.4z" className="welcome-star fill-sun" />
    {/* Timer */}
    <g transform="translate(160 60)">
      <circle r="34" className="fill-white stroke-slate-200" strokeWidth="6" />
      <circle r="34" pathLength="1" transform="rotate(-90)" fill="none" className="welcome-arc stroke-brand-600" strokeWidth="6" strokeLinecap="round" />
      <path d="M0 0v-20" fill="none" className="welcome-hand stroke-slate-700" strokeWidth="4" strokeLinecap="round" />
      <circle r="3.5" className="fill-slate-700" />
    </g>
    {/* Poll */}
    <g transform="translate(222 26)">
      <rect width="70" height="66" rx="10" className="fill-white stroke-slate-200" strokeWidth="2" />
      <rect x="12" y="34" width="10" height="22" rx="3" className="welcome-bar fill-brand-300" />
      <rect x="30" y="16" width="10" height="40" rx="3" className="welcome-bar fill-brand-600" style={{ animationDelay: "0.25s" }} />
      <rect x="48" y="26" width="10" height="30" rx="3" className="welcome-bar fill-sun" style={{ animationDelay: "0.5s" }} />
    </g>
    {/* Note */}
    <g className="welcome-note">
      <rect x="28" y="92" width="62" height="34" rx="6" className="fill-sun" opacity="0.9" />
      <path d="M38 104h42M38 114h28" className="stroke-sun-ink" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </g>
    {/* Tool dock */}
    <rect x="70" y="126" width="180" height="24" rx="12" className="fill-white stroke-slate-200" strokeWidth="2" />
    {[80, 104, 128, 152, 176, 200, 224].map((x) => <rect key={x} x={x} y="131" width="14" height="14" rx="5" className="fill-slate-300" />)}
    <rect x="80" y="131" width="14" height="14" rx="5" className="welcome-pick fill-brand-600" />
  </svg>
);

// A short hello for first-time visitors: what the site is, in three short points. Shown once per browser, and again whenever the board is reset
// (`replay` counts the resets); Escape or a tap outside also closes it.
export default function WelcomeDialog({ enabled, replay }) {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const { user } = useAccount();
  // The price the admin set, for the period that is sold.
  const pricing = usePricing();
  const byYear = pricing.periods?.includes("yearly") ?? true;
  const [open, setOpen] = useState(firstVisit);
  const dialogRef = useRef(null);
  const startRef = useRef(null);
  const titleId = useId();
  const shown = open && enabled;

  useEffect(() => {
    if (replay > 0) setOpen(true);
  }, [replay]);

  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(seenKey, "1");
    } catch {
      // Not remembered; it simply closes for this visit.
    }
  };
  // Pro needs an account first: a new teacher registers (and is then offered Pro); one who
  // is already signed in sees the Pro window straight away.
  const choosePro = () => {
    close();
    if (user) openDialog("pro");
    else navigate("/register");
  };

  useEffect(() => {
    if (!shown) return;
    startRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      }
      // Keep Tab inside the window while it is open.
      if (event.key === "Tab") {
        const controls = [...dialogRef.current.querySelectorAll("button")];
        const index = controls.indexOf(document.activeElement);
        const next = event.shiftKey ? (index <= 0 ? controls.length - 1 : index - 1) : (index + 1) % controls.length;
        event.preventDefault();
        controls[next].focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [shown]);

  if (!shown) return null;

  return (
    <div className="dialog-backdrop" data-popover onPointerDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div ref={dialogRef} className="dialog welcome-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="welcome-stage"><BoardPicture /></div>
        <h2 id={titleId} className="text-balance text-2xl font-semibold tracking-tight text-slate-950">{t("welcome.title")}</h2>
        <ul className="welcome-points">
          {points.map(({ title, text, Icon }) => (
            <li key={title}>
              <span className="welcome-icon" aria-hidden="true"><Icon /></span>
              <span>
                <span className="block font-semibold leading-snug text-slate-900">{t(title)}</span>
                <span className="block text-sm leading-snug text-slate-600">{t(text)}</span>
              </span>
            </li>
          ))}
        </ul>
        {plansClosed && <FreeNotice />}
        {accountsEnabled && limitsEnabled ? (
          // Two ways in: start right away on the free plan, or go for Pro.
          <div className="welcome-plans">
            <button ref={startRef} type="button" className="welcome-plan" onClick={close}>
              <span className="welcome-plan-name">{t("acct.free")}</span>
              <span className="welcome-plan-price">{formatPrice(0, locale)}</span>
              <span className="welcome-plan-line">{t("welcome.freeLine")}</span>
              <span className="welcome-plan-line">{t("plans.freeTrial", { n: TRIAL_DAYS })}</span>
              <span className="welcome-plan-go">
                {t("welcome.startFree")}
                <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
              </span>
            </button>
            <button type="button" className="welcome-plan" data-pro="" onClick={choosePro}>
              <span className="welcome-plan-name"><PiCrownSimpleFill aria-hidden="true" />{t("acct.pro")}</span>
              <span className="welcome-plan-price">
                {formatPrice(finalPrice(pricing.pro[byYear ? "yearly" : "monthly"], pricing.pro.discount), locale)}
                <small>{t(byYear ? "price.perYear" : "price.perMonth")}</small>
              </span>
              <span className="welcome-plan-line">{t("welcome.proLine")}</span>
              <span className="welcome-plan-go">
                {t("welcome.startPro")}
                <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
              </span>
            </button>
          </div>
        ) : (
          <button ref={startRef} type="button" className="primary-button mt-1 min-h-12 w-full text-lg" onClick={close}>{t("welcome.start")}</button>
        )}
      </div>
    </div>
  );
}

WelcomeDialog.propTypes = { enabled: PropTypes.bool.isRequired, replay: PropTypes.number.isRequired };
