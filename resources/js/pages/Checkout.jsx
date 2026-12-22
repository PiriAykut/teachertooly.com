import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { PiBankDuotone, PiCheckCircleFill, PiCreditCardDuotone } from "react-icons/pi";
import { FaApple } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { useI18n } from "../i18n";
import { accountsEnabled, api, formatPrice, plansClosed, useAccount } from "../account";
import { checkoutWords } from "./checkoutWords";
import SearchSelect from "../components/SearchSelect";
import { FREE_MONTHS_SHOWN, finalPrice, freeMonths, usePricing } from "../pricing";
import FreeNotice from "../components/FreeNotice";

// Buying Pro or the school package: choose a way to pay and give the billing address.
// No card number is asked here: when a payment provider is connected, its own secure page
// takes it.

const COUNTRIES = ("AD AE AF AG AI AL AM AO AR AS AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NG NI NL NO NP NR NZ OM PA PE PF PG PH PK PL PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WS XK YE YT ZA ZM ZW").split(" ");

// Turkey's provinces, for the list shown when the country is Turkey.
const PROVINCES = "Adana,Adıyaman,Afyonkarahisar,Ağrı,Aksaray,Amasya,Ankara,Antalya,Ardahan,Artvin,Aydın,Balıkesir,Bartın,Batman,Bayburt,Bilecik,Bingöl,Bitlis,Bolu,Burdur,Bursa,Çanakkale,Çankırı,Çorum,Denizli,Diyarbakır,Düzce,Edirne,Elazığ,Erzincan,Erzurum,Eskişehir,Gaziantep,Giresun,Gümüşhane,Hakkâri,Hatay,Iğdır,Isparta,İstanbul,İzmir,Kahramanmaraş,Karabük,Karaman,Kars,Kastamonu,Kayseri,Kırıkkale,Kırklareli,Kırşehir,Kilis,Kocaeli,Konya,Kütahya,Malatya,Manisa,Mardin,Mersin,Muğla,Muş,Nevşehir,Niğde,Ordu,Osmaniye,Rize,Sakarya,Samsun,Siirt,Sinop,Sivas,Şanlıurfa,Şırnak,Tekirdağ,Tokat,Trabzon,Tunceli,Uşak,Van,Yalova,Yozgat,Zonguldak".split(",");

const EMPTY = { name: "", country: "", line1: "", line2: "", postal: "", district: "", city: "", company: "", tax_office: "", tax_number: "" };

function guessCountry() {
  if (Intl.DateTimeFormat().resolvedOptions().timeZone === "Europe/Istanbul") return "TR";
  const region = (navigator.language.split("-")[1] ?? "").toUpperCase();
  return COUNTRIES.includes(region) ? region : "";
}

function countryNames(locale) {
  let names = null;
  try {
    names = new Intl.DisplayNames([locale], { type: "region" });
  } catch {
    // An old browser: the codes themselves.
  }
  return COUNTRIES.map((code) => [code, names?.of(code) ?? code]).sort((a, b) => a[1].localeCompare(b[1], locale));
}

export function BankDetails({ bank, words }) {
  const rows = [["bank", bank.bank_name], ["holder", bank.bank_holder], ["iban", bank.bank_iban], ["swift", bank.bank_swift], ["note", bank.bank_note]].filter(([, value]) => value);
  if (!bank.bank_iban) return <p className="pf-muted">{words("noBank")}</p>;
  return (
    <dl className="pay-bank">
      {rows.map(([key, value]) => (
        <div key={key}>
          <dt>{words(key)}</dt>
          <dd dir={key === "iban" || key === "swift" ? "ltr" : "auto"}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

BankDetails.propTypes = { bank: PropTypes.object.isRequired, words: PropTypes.func.isRequired };

export default function Checkout() {
  const { t, lang, locale } = useI18n();
  const words = checkoutWords(lang);
  const { user } = useAccount();
  const [params, setParams] = useSearchParams();
  const plan = params.get("plan") === "corporate" ? "corporate" : "pro";
  const wanted = params.get("period") === "monthly" && plan === "pro" ? "monthly" : "yearly";
  const seats = plan === "corporate" ? Math.max(1, Number(params.get("users")) || 10) : 1;

  const pricing = usePricing();
  const [info, setInfo] = useState(null); // { quote, methods, bank }, or false when it failed
  const [method, setMethod] = useState("");
  const [billing, setBilling] = useState(EMPTY);
  const [tax, setTax] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);

  useEffect(() => {
    if (!user || plansClosed) return undefined;
    let stale = false;
    api("/orders/quote", { plan, period: wanted, seats }).then((data) => {
      if (stale) return;
      setInfo(data);
      setMethod((chosen) => (data.methods.includes(chosen) ? chosen : data.methods[0] ?? ""));
      // Filled in once: what was typed here is not written over.
      setBilling((typed) => (typed.country ? typed : { ...EMPTY, name: user.name ?? "", country: guessCountry(), ...(data.billing ?? {}) }));
      if (data.billing?.tax_number) setTax(true);
    }).catch(() => { if (!stale) setInfo(false); });
    return () => { stale = true; };
  }, [user?.id, plan, wanted, seats]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!accountsEnabled) return <Navigate to="/board" replace />;

  const money = (amount) => formatPrice(amount, locale);
  // What the yearly plan gives away against twelve months of the monthly one.
  const monthly = finalPrice(pricing.pro.monthly, pricing.pro.discount);
  const yearlyNow = info?.quote?.plan === "pro" && info.quote.period === "yearly" ? info.quote.total : finalPrice(pricing.pro.yearly, pricing.pro.discount);
  const freeNote = freeMonths(yearlyNow, monthly) >= FREE_MONTHS_SHOWN ? t("price.monthsFree", { n: FREE_MONTHS_SHOWN }) : "";
  const back = encodeURIComponent(`/checkout?plan=${plan}${plan === "corporate" ? `&users=${seats}` : ""}`);

  const send = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const { company, tax_office: office, tax_number: number, ...address } = billing;
    try {
      const data = await api("/orders/create", {
        plan, period: info.quote.period, seats: info.quote.seats, method, billing: tax ? { ...address, company, tax_office: office, tax_number: number } : address,
      });
      setDone(data);
      window.scrollTo(0, 0);
    } catch (problem) {
      setError({ bad_billing: words("badBilling"), bad_method: words("badMethod"), too_many_pending: words("tooMany") }[problem.error] ?? t("acct.error"));
    }
    setBusy(false);
  };

  const field = (key, extra = {}, required = true) => (
    <label className="auth-field">
      <span className="field-label">{words(key === "tax_office" ? "taxOffice" : key === "tax_number" ? "taxNumber" : key)}</span>
      <input className="tool-input w-full" dir="auto" required={required} value={billing[key]}
        onChange={(event) => setBilling({ ...billing, [key]: event.target.value })} {...extra} />
    </label>
  );
  const choose = (key, options) => (
    // Not a <label> around it: a press in the open list would count as a press on the box.
    <div className="auth-field">
      <label className="field-label" htmlFor={`pay-${key}`}>{words(key)}</label>
      <SearchSelect id={`pay-${key}`} required placeholder={words("choose")} options={options} value={billing[key]}
        onChange={(value) => setBilling((typed) => ({ ...typed, [key]: value }))} />
    </div>
  );
  const way = (id, children) => info.methods.includes(id) && (
    <button type="button" className={id === "apple_pay" || id === "google_pay" ? "pay-express" : "pay-way"} aria-pressed={method === id}
      onClick={() => setMethod(id)}>
      {children}
    </button>
  );

  return (
    <div className="pay">
      <Helmet>
        <title>{`${words("title")} | TeacherTooly`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      {!plansClosed && <h1 className="pay-title">{words("title")}</h1>}

      {plansClosed ? (
        <section className="pf-card pay-narrow">
          <FreeNotice />
          <Link className="primary-button justify-center" to="/board">{t("about.openBoard")}</Link>
        </section>
      ) : !user ? (
        <section className="pf-card pay-narrow">
          <p>{words("needAccount")}</p>
          <div className="pay-actions">
            <Link className="primary-button" to={`/register?next=${back}`}>{t("auth.register")}</Link>
            <Link className="secondary-button" to={`/login?next=${back}`}>{t("acct.signIn")}</Link>
          </div>
        </section>
      ) : done ? (
        <section className="pf-card pay-narrow pay-done" role="status">
          <PiCheckCircleFill aria-hidden="true" />
          <h2>{words("received")}</h2>
          <p>{words("orderNo")}: <b dir="ltr">{done.order.number}</b></p>
          <p>{words("total")}: <b>{money(done.order.total)}</b></p>
          {done.order.method === "transfer" ? (
            <>
              <p className="pf-muted">{words("transferLead")}</p>
              <BankDetails bank={done.bank} words={words} />
            </>
          ) : (
            <p className="pay-warn">{words("notOpen")}</p>
          )}
          <Link className="primary-button justify-center" to="/profile">{words("toProfile")}</Link>
        </section>
      ) : info === false ? (
        <p className="tool-error" role="alert">{t("acct.error")}</p>
      ) : !info ? (
        <p className="pf-muted" role="status">…</p>
      ) : (
        <div className="pay-grid">
          <section className="pf-card pay-summary">
            <h2 className="pf-card-title">{words(plan === "pro" ? "pro" : "corp")}</h2>
            {plan === "pro" ? (
              <>
                {/* A choice only when the admin has both periods open. */}
                {info.periods.length > 1 ? (
                  <div className="adm-filter" role="group" aria-label={words("pro")}>
                    {info.periods.map((id) => (
                      <button key={id} type="button" aria-pressed={info.quote.period === id} onClick={() => setParams({ plan, period: id }, { replace: true })}>
                        {words(id)}{id === "yearly" && freeNote && <span className="pay-free"> · {freeNote}</span>}
                      </button>
                    ))}
                  </div>
                ) : <p className="pf-muted">{words(info.quote.period)}{info.quote.period === "yearly" && freeNote && <span className="pay-free"> · {freeNote}</span>}</p>}
                {info.quote.period === "yearly" && monthly > 0 && <p className="pf-muted">{t("price.monthlyRef", { price: money(monthly) })}</p>}
              </>
            ) : (
              <p className="pf-muted">{words("users", { n: info.quote.seats })} · {money(info.quote.unit_price)} {words("perUser")}</p>
            )}
            <p className="pay-total">
              <span>{words("total")}</span>
              {info.quote.unit_price < info.quote.usual_price && <s className="price-old">{money(info.quote.usual_price * info.quote.seats)}</s>}
              <b>{money(info.quote.total)}</b>
            </p>
          </section>

          {info.methods.length === 0 ? (
            <p className="pf-card">{words("closed")}</p>
          ) : (
            <form className="pf-card adm-form" onSubmit={send}>
              {(info.methods.includes("apple_pay") || info.methods.includes("google_pay")) && (
                <>
                  <p className="field-label">{words("payWith")}</p>
                  <div className="pay-expresses">
                    {way("apple_pay", <><FaApple aria-hidden="true" /><span>Apple Pay</span></>)}
                    {way("google_pay", <><FcGoogle aria-hidden="true" /><span>Google Pay</span></>)}
                  </div>
                  {(info.methods.includes("card") || info.methods.includes("transfer")) && <p className="pay-or"><span>{words("or")}</span></p>}
                </>
              )}
              {way("card", <><PiCreditCardDuotone aria-hidden="true" />{words("card")}</>)}
              {way("transfer", <><PiBankDuotone aria-hidden="true" />{words("transfer")}</>)}
              {method === "card" && <p className="tool-hint">{words("cardLater")}</p>}
              {method === "transfer" && (
                <>
                  <BankDetails bank={info.bank} words={words} />
                  {info.bank.bank_iban && <p className="tool-hint">{words("transferNext")}</p>}
                </>
              )}

              <h2 className="pf-card-title mt-3">{words("billing")}</h2>
              {field("name", { autoComplete: "name", maxLength: 120 })}
              {choose("country", countryNames(locale))}
              {field("line1", { autoComplete: "address-line1", maxLength: 190 })}
              {field("line2", { autoComplete: "address-line2", maxLength: 190 }, false)}
              <div className="pay-pair">
                {field("postal", { autoComplete: "postal-code", maxLength: 20 })}
                {field("district", { autoComplete: "address-level2", maxLength: 80 })}
              </div>
              {billing.country === "TR"
                ? choose("city", PROVINCES.map((name) => [name, name]))
                : field("city", { autoComplete: "address-level1", maxLength: 80 }, false)}
              <label className="pay-check">
                <input type="checkbox" checked={tax} onChange={(event) => setTax(event.target.checked)} />
                {words("taxAdd")}
              </label>
              {tax && (
                <>
                  {field("company", { autoComplete: "organization", maxLength: 150 }, false)}
                  <div className="pay-pair">
                    {field("tax_office", { maxLength: 80 }, false)}
                    {field("tax_number", { maxLength: 30, dir: "ltr" })}
                  </div>
                </>
              )}
              {error && <p className="tool-error" role="alert">{error}</p>}
              <button className="primary-button pay-submit" disabled={busy || !method}>{words("subscribe")}</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
