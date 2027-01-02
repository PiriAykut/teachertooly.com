import { regionName, titled, userCountry, userZone } from "./country.js";

// Every currency in use, with the coins and notes people pay with (those that are rare, old or made
// for collectors left out). Compared in January 2027 with the currencies' English Wikipedia pages.
//
//   code  worth  small unit (and how many decimals, when not two)  coins  notes  countries
//
// `worth`: how many digits more than a US dollar a price has (100 yen are about a dollar: 2).
// "-" for the small unit: prices have no decimals, no coin smaller than 1 is used.
const rows = `
AED 0 fils .25,.5,1 5,10,20,50,100,200,500,1000 AE
AFN 1 - 1,2,5 10,20,50,100,500,1000 AF
ALL 1 - 5,10,20,50,100 200,500,1000,2000,5000 AL
AMD 2 - 10,20,50,100,200,500 1000,2000,5000,10000,20000,50000 AM
AOA 2 - 10,20,50,100,200 200,500,1000,2000,5000 AO
ARS 3 - 1,2,5,10 100,200,500,1000,2000,10000,20000 AR
AUD 0 c .05,.1,.2,.5,1,2 5,10,20,50,100 AU,KI,NR,TV,CC,CX,NF,HM
AWG 0 c .05,.1,.25,.5,1,2.5,5 10,25,50,100,200 AW
AZN 0 q .01,.03,.05,.1,.2,.5 1,5,10,20,50,100 AZ
BAM 0 f .05,.1,.2,.5,1,2,5 10,20,50,100 BA
BBD 0 c .01,.05,.1,.25,1 2,5,10,20,50,100 BB
BDT 2 - 1,2,5 2,5,10,20,50,100,200,500,1000 BD
BHD 0 fils3 .005,.01,.025,.05,.1 .5,1,5,10,20 BH
BIF 3 - 10,50 100,500,1000,2000,5000,10000 BI
BMD 0 c .01,.05,.1,.25,1 2,5,10,20,50,100 BM
BND 0 sen .05,.1,.2,.5 1,5,10,50,100,500,1000 BN
BOB 0 c .1,.2,.5,1,2,5 10,20,50,100,200 BO
BRL 0 c .05,.1,.25,.5,1 2,5,10,20,50,100,200 BR
BSD 0 c .05,.1,.15,.25 1,3,5,10,20,50,100 BS
BTN 1 - 1 1,5,10,20,50,100,500,1000 BT
BWP 1 t .05,.1,.25,.5,1,2,5 10,20,50,100,200 BW
BYN 0 k .01,.02,.05,.1,.2,.5,1,2 5,10,20,50,100,200 BY
BZD 0 c .01,.05,.1,.25,.5,1 2,5,10,20,50,100 BZ
CAD 0 ¢ .05,.1,.25,1,2 5,10,20,50,100 CA
CDF 3 - - 50,100,200,500,1000,5000,10000,20000 CD
CHF 0 ct .05,.1,.2,.5,1,2,5 10,20,50,100,200,1000 CH,LI
CLP 2 - 10,50,100,500 1000,2000,5000,10000,20000 CL
CNY 0 fen .1,.5,1 1,5,10,20,50,100 CN
COP 3 - 50,100,200,500,1000 2000,5000,10000,20000,50000,100000 CO
CRC 2 - 10,25,50,100,500 1000,2000,5000,10000,20000 CR
CUP 1 - 1,3,5 1,3,5,10,20,50,100,200,500,1000 CU
CVE 1 - 5,10,20,50,100 200,500,1000,2000,5000 CV
CZK 1 - 1,2,5,10,20,50 100,200,500,1000,2000,5000 CZ
DJF 2 - 5,10,20,50,100,250,500 1000,2000,5000,10000 DJ
DKK 0 øre .5,1,2,5,10,20 50,100,200,500 DK,FO,GL
DOP 1 - 1,5,10,25 50,100,200,500,1000,2000 DO
DZD 2 - 5,10,20,50,100,200 500,1000,2000 DZ
EGP 1 pt .25,.5,1 1,5,10,20,50,100,200 EG
ERN 1 c .01,.05,.1,.25,.5,1 1,5,10,20,50,100 ER
ETB 2 s .05,.1,.25,.5,1 5,10,50,100,200 ET
EUR 0 c .01,.02,.05,.1,.2,.5,1,2 5,10,20,50,100,200 DE,FR,IT,ES,NL,BE,AT,PT,GR,IE,FI,SK,SI,HR,BG,EE,LV,LT,LU,MT,CY,ME,XK,AD,MC,SM,VA,AX,BL,GF,GP,MF,MQ,PM,RE,TF,YT
FJD 0 c .05,.1,.2,.5,1,2 5,10,20,50,100 FJ
FKP 0 p .01,.02,.05,.1,.2,.5,1,2 5,10,20,50 FK
GBP 0 p .01,.02,.05,.1,.2,.5,1,2 5,10,20,50 GB,GG,IM,JE,GS
GEL 0 t .05,.1,.2,.5,1,2 5,10,20,50,100 GE
GHS 1 p .1,.2,.5,1,2 5,10,20,50,100,200 GH
GIP 0 p .01,.02,.05,.1,.2,.5,1,2 5,10,20,50 GI
GMD 1 b .25,.5,1 5,10,20,50,100,200 GM
GNF 3 - - 100,500,1000,2000,5000,10000,20000 GN
GTQ 0 c .05,.1,.25,.5,1 1,5,10,20,50,100,200 GT
GYD 2 - 1,5,10 20,50,100,500,1000,2000,5000 GY
HKD 0 ¢ .1,.2,.5,1,2,5,10 10,20,50,100,500,1000 HK
HNL 1 c .05,.1,.2,.5 1,2,5,10,20,50,100,200,500 HN
HTG 2 - 1,5 10,25,50,100,250,500 HT
HUF 2 - 5,10,20,50,100,200 500,1000,2000,5000,10000,20000 HU
IDR 4 - 100,200,500,1000 1000,2000,5000,10000,20000,50000,100000 ID
ILS 0 ag .1,.5,1,2,5,10 20,50,100,200 IL,PS
INR 1 - 1,2,5,10,20 10,20,50,100,200,500 IN
IQD 3 - - 250,500,1000,5000,10000,25000 IQ
IRR 6 - 1000,2000,5000 10000,20000,50000,100000,500000,1000000,2000000,5000000 IR
ISK 2 - 1,5,10,50,100 500,1000,2000,5000,10000 IS
JMD 2 - 1,5,10,20 50,100,500,1000,2000,5000 JM
JOD 0 qirsh .05,.1,.25,.5 1,5,10,20,50 JO
JPY 2 - 1,5,10,50,100,500 1000,2000,5000,10000 JP
KES 2 - 1,5,10,20 50,100,200,500,1000 KE
KGS 1 - 1,3,5,10 20,50,100,200,500,1000,5000 KG
KHR 3 - - 100,200,500,1000,2000,5000,10000,20000,50000 KH
KMF 2 - 25,50,100,250 500,1000,2000,5000,10000 KM
KPW 2 - - 100,200,500,1000,2000,5000 KP
KRW 3 - 10,50,100,500 1000,5000,10000,50000 KR
KWD 0 fils3 .005,.01,.02,.05,.1 .25,.5,1,5,10,20 KW
KYD 0 c .01,.05,.1,.25 1,5,10,25,50,100 KY
KZT 2 - 5,10,20,50,100,200 500,1000,2000,5000,10000,20000 KZ
LAK 4 - - 500,1000,2000,5000,10000,20000,50000,100000 LA
LBP 4 - - 5000,10000,20000,50000,100000 LB
LKR 2 - 1,2,5,10,20 20,50,100,500,1000,2000,5000 LK
LRD 2 - 5,10 20,50,100,500,1000 LR
LSL 1 s .1,.2,.5,1,2,5 10,20,50,100,200 LS
LYD 0 dh3 .05,.1,.25,.5 1,5,10,20,50 LY
MAD 0 c .5,1,2,5,10 20,50,100,200 MA,EH
MDL 1 - 1,2,5,10 20,50,100,200,500,1000 MD
MGA 3 - 10,20,50 100,200,500,1000,2000,5000,10000,20000 MG
MKD 1 - 1,2,5,10,50 10,50,100,200,500,1000,2000 MK
MMK 3 - - 50,100,200,500,1000,5000,10000 MM
MNT 3 - - 10,20,50,100,500,1000,5000,10000,20000 MN
MOP 0 avos .1,.5,1,5 10,20,50,100,500,1000 MO
MRU 1 - 1,2,5,10,20 20,50,100,200,500,1000 MR
MUR 1 c .2,.5,1,5,10,20 25,50,100,200,500,1000,2000 MU
MVR 1 l .5,1,2 5,10,20,50,100,500,1000 MV
MWK 3 - 10,20,50 100,200,500,1000,2000,5000 MW
MXN 1 ¢ .5,1,2,5,10 20,50,100,200,500,1000 MX
MYR 0 sen .05,.1,.2,.5 1,5,10,20,50,100 MY
MZN 1 c .5,1,2,5,10 20,50,100,200,500,1000 MZ
NAD 1 c .1,.5,1,5,10 10,20,50,100,200 NA
NGN 3 - 1,2 5,10,20,50,100,200,500,1000 NG
NIO 1 c .25,.5,1,5 10,20,50,100,200,500,1000 NI
NOK 1 - 1,5,10,20 50,100,200,500,1000 NO,SJ,BV
NPR 2 - 1,2 5,10,20,50,100,500,1000 NP
NZD 0 c .1,.2,.5,1,2 5,10,20,50,100 NZ,CK,NU,PN,TK
OMR 0 bz3 .005,.01,.025,.05 .1,.5,1,5,10,20,50 OM
PAB 0 c .01,.05,.1,.25,.5,1 - -
PEN 0 c .1,.2,.5,1,2,5 10,20,50,100,200 PE
PGK 0 t .05,.1,.2,.5,1 2,5,10,20,50,100 PG
PHP 1 ¢ .25,1,5,10,20 20,50,100,200,500,1000 PH
PKR 2 - 1,2,5,10 10,20,50,100,500,1000,5000 PK
PLN 0 gr .01,.02,.05,.1,.2,.5,1,2,5 10,20,50,100,200,500 PL
PYG 3 - 50,100,500,1000 2000,5000,10000,20000,50000,100000 PY
QAR 0 dh .25,.5 1,5,10,50,100,200,500 QA
RON 0 b .05,.1,.5 1,5,10,20,50,100,200,500 RO
RSD 1 - 1,2,5,10,20 10,20,50,100,200,500,1000,2000,5000 RS
RUB 1 - 1,2,5,10 50,100,200,500,1000,2000,5000 RU
RWF 3 - 5,10,20,50,100 500,1000,2000,5000 RW
SAR 0 h .05,.1,.25,.5,1,2 5,10,50,100,200,500 SA
SBD 0 c .1,.2,.5,1,2 5,10,20,50,100 SB
SCR 1 c .05,.1,.25,1,5,10 25,50,100,500 SC
SDG 2 - - 10,20,50,100,200,500,1000,2000 SD
SEK 1 - 1,2,5,10 20,50,100,200,500,1000 SE
SGD 0 ¢ .05,.1,.2,.5,1 2,5,10,50,100 SG
SHP 0 p .01,.02,.05,.1,.2,.5,1,2 5,10,20 SH
SLE 1 c .1,.25,.5 1,2,5,10,20 SL
SOS 2 - - 500,1000,5000,10000 SO
SRD 1 c .05,.1,.25,1,2.5 5,10,20,50,100,200,500 SR
SSP 3 - 1,2 5,10,20,50,100,500,1000 SS
STN 1 c .1,.2,.5,1,2 5,10,20,50,100,200 ST
SYP 2 - - 10,25,50,100,200,500 SY
SZL 1 c .1,.2,.5,1,2,5 10,20,50,100,200 SZ
THB 1 st .25,.5,1,2,5,10 20,50,100,500,1000 TH
TJS 0 d .5,1,3,5 10,20,50,100,200,500 TJ
TMT 0 t .1,.2,.5,1,2 1,5,10,20,50,100 TM
TND 0 mil3 .05,.1,.2,.5,1,2,5 5,10,20,50 TN
TOP 0 s .05,.1,.2,.5,1 2,5,10,20,50,100 TO
TRY 1 kr .05,.1,.25,.5,1,5 5,10,20,50,100,200 TR
TTD 0 c .05,.1,.25 1,5,10,20,50,100 TT
TWD 1 - 1,5,10,50 100,500,1000 TW
TZS 3 - 50,100,200,500 1000,2000,5000,10000 TZ
UAH 1 k .5,1,2,5,10 20,50,100,200,500,1000 UA
UGX 3 - 100,200,500,1000 1000,2000,5000,10000,20000,50000 UG
USD 0 ¢ .01,.05,.1,.25,.5,1 1,5,10,20,50,100 US,PR,EC,SV,PA,TL,GU,AS,MP,VI,VG,TC,BQ,FM,MH,PW,IO,UM
UYU 1 - 1,2,5,10 20,50,100,200,500,1000,2000 UY
UZS 4 - 100,200,500,1000 2000,5000,10000,20000,50000,100000,200000 UZ
VES 2 c .5,1 5,10,20,50,100,200,500 VE
VND 4 - - 1000,2000,5000,10000,20000,50000,100000,200000,500000 VN
VUV 2 - 5,10,20,50,100 200,500,1000,2000,5000,10000 VU
WST 0 s .1,.2,.5,1,2 5,10,20,50,100 WS
XAF 2 - 5,10,25,50,100,500 500,1000,2000,5000,10000 CM,CF,CG,GA,GQ,TD
XCD 0 c .05,.1,.25,1 2,5,10,20,50,100 AG,AI,DM,GD,KN,LC,MS,VC
XCG 0 c .01,.05,.1,.25,.5,1,5 10,20,50,100,200 CW,SX
XOF 2 - 5,10,25,50,100,200,250,500 500,1000,2000,5000,10000 SN,CI,ML,BF,BJ,NE,TG,GW
XPF 2 - 5,10,20,50,100,200 500,1000,5000,10000 NC,PF,WF
YER 2 - 5,10,20 50,100,200,250,500,1000 YE
ZAR 1 c .1,.2,.5,1,2,5 10,20,50,100,200 ZA
ZMW 1 n .05,.1,.5,1 2,5,10,20,50,100,200,500 ZM
ZWG 1 - 1,2,5 10,20,50 ZW`;

const isNone = (text) => text === "-";
// Amounts are in the smallest unit (kuruş, cent, yen) so that they always add up.
//   { digits, one: how many small units make 1, small, sign, worth, coins, notes, countries }
export const CURRENCIES = Object.fromEntries(rows.trim().split("\n").map((row) => {
  const [id, worth, unit, coins, notes, countries] = row.split(" ");
  const digits = isNone(unit) ? 0 : unit.endsWith("3") ? 3 : 2;
  const one = 10 ** digits;
  const list = (text) => (isNone(text) ? [] : text.split(",").map((v) => Math.round(Number(v) * one)));
  return [id, { digits, one, small: isNone(unit) ? "" : unit.replace("3", ""), worth: Number(worth), coins: list(coins), notes: list(notes), countries: isNone(countries) ? [] : countries.split(",") }];
}));
export const currencyIds = Object.keys(CURRENCIES);
export const currencyOf = (country) => currencyIds.find((id) => CURRENCIES[id].countries.includes(country)) ?? null;
// Offered first where only a few fit (an older phone app).
export const COMMON = ["USD", "EUR", "GBP", "TRY", "JPY", "CNY", "INR", "RUB", "SAR", "BRL", "CHF"];

// --- In words and signs, as Intl writes them ------------------------------
const made = new Map();
const kept = (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key); };
export const moneyFormat = (locale, id, least = CURRENCIES[id].digits, most = CURRENCIES[id].digits) => kept(`${locale} ${id} ${least} ${most}`, () => new Intl.NumberFormat(locale, { style: "currency", currency: id, currencyDisplay: "narrowSymbol", minimumFractionDigits: least, maximumFractionDigits: most }));
// "₺", "$", "zł"; a currency without a sign of its own has its code.
export const signOf = (id) => kept(id, () => moneyFormat("en", id).formatToParts(1).find(({ type }) => type === "currency").value.replace(/\s/g, ""));
export const currencyName = (id, locale) => {
  const names = kept(`names ${locale}`, () => { try { return new Intl.DisplayNames([locale, "en"], { type: "currency" }); } catch { return null; } });
  return titled(names?.of(id) ?? id, locale);
};
// The choice of a currency as a control (modules/kit/commands.js): found by its name, code, sign or a
// country that uses it ("Almanya" finds the euro).
export const currencyChoice = (id, label, value, lang) => ({
  id, type: "choice", label, value, search: true, few: COMMON,
  options: kept(`options ${lang}`, () => {
    const order = new Intl.Collator(lang);
    return currencyIds.map((one) => ({ id: one, label: `${currencyName(one, lang)} (${one})`, find: [signOf(one), ...CURRENCIES[one].countries.map((country) => regionName(country, lang))].join(" ") })).sort((a, b) => order.compare(a.label, b.label));
  }),
});
// The currency where this device is.
export const userCurrency = (lang) => (userZone() === "Asia/Famagusta" ? "TRY" : currencyOf(userCountry(lang)) ?? "USD");
