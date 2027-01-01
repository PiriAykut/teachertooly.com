// Dates of history: a year, if known with a month and a day; years before the common era are
// negative (there is no year 0). Written as people write them: "1923", "29.10.1923", "MÖ 490".
const months = [["ocak", "jan"], ["şubat", "feb"], ["mart", "mar"], ["nisan", "apr"], ["mayıs", "may"], ["haziran", "jun"], ["temmuz", "jul"], ["ağustos", "aug"], ["eylül", "sep"], ["ekim", "oct"], ["kasım", "nov"], ["aralık", "dec"]];
const long = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

// "Before the common era" as each language writes it: {n} is the year.
const eras = { tr: "MÖ {n}", en: "{n} BCE", de: "{n} v. Chr.", es: "{n} a. C.", fr: "{n} av. J.-C.", pt: "{n} a.C.", it: "{n} a.C.", nl: "{n} v.Chr.", ru: "{n} до н. э.", ar: "{n} ق.م", ur: "{n} ق م", hi: "{n} ईसा पूर्व", bn: "{n} খ্রিস্টপূর্ব", id: "{n} SM", ja: "紀元前{n}年" };
const plain = (text) => String(text).toLocaleLowerCase("tr").replace(/i̇/g, "i").replace(/ı/g, "i");
const close = (text) => plain(text).replace(/[\s.]/g, "");
const beforeWords = Object.values(eras).map((era) => close(era.replace("{n}", "")));
// A date in another language's words, turned into what is read below: its era and its month's name.
let named = null;
function understood(text) {
  named ??= Object.keys(eras).flatMap((lang) => Array.from({ length: 12 }, (_, m) => [plain(monthName(m + 1, lang)), m]));
  let rest = String(text).trim();
  const japanese = rest.match(/^(紀元前)?(\d{1,5})年(\d{1,2})月(?:(\d{1,2})日)?$/);
  if (japanese) return `${japanese[4] ?? ""} ${months[japanese[3] - 1]?.[1] ?? "?"} ${japanese[2]}${japanese[1] ? " bc" : ""}`.trim();
  // "490 v. Chr.", "紀元前490年": nothing but the year and the words of an era.
  const year = rest.match(/^(\D*)(\d{1,5})(\D*)$/);
  const words = year && close(year[1] + year[3]);
  if (words && (beforeWords.includes(words) || words === "紀元前")) return `${year[2]} bc`;
  const date = rest.match(/^(\d{1,2})\.?\s+(?:de\s+)?(\D+?)\s+(?:de\s+)?(\d{1,5})(\s\D+)?$/) ?? rest.match(/^()(\D+?)\s+(?:de\s+)?(\d{1,5})(\s\D+)?$/);
  const month = date && named.find(([name]) => name === plain(date[2]).trim());
  if (!month || (date[4] && !beforeWords.includes(close(date[4])))) return rest;
  return `${date[1]} ${months[month[1]][1]} ${date[3]}${date[4] ? " bc" : ""}`.trim();
}
const monthName = (m, locale) => new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2000, m - 1, 1)));

export function parseDate(text) {
  let rest = understood(text).toLocaleLowerCase("tr").replace(/i̇/g, "i");
  const before = /(^|\s)(m\.?ö\.?|b\.?c\.?(e\.?)?)(\s|$)/.test(rest);
  rest = rest.replace(/(^|\s)(m\.?ö\.?|m\.?s\.?|b\.?c\.?(e\.?)?|a\.?d\.?|c\.?e\.?)(?=\s|$)/g, " ").trim();
  let y;
  let m = null;
  let d = null;
  let found = rest.match(/^(-?\d{1,5})$/);
  if (found) y = Number(found[1]);
  else if ((found = rest.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{3,4})$/))) [d, m, y] = [Number(found[1]), Number(found[2]), Number(found[3])];
  else if ((found = rest.match(/^(\d{3,4})-(\d{1,2})-(\d{1,2})$/))) [y, m, d] = [Number(found[1]), Number(found[2]), Number(found[3])];
  else if ((found = rest.match(/^(?:(\d{1,2})\s+)?([a-zçğıöşü]+)\.?\s+(?:(\d{1,2}),\s*)?(\d{1,5})$/))) {
    const word = found[2].replace(/ı/g, "i");
    m = months.findIndex(([tr, en]) => found[2].startsWith(tr.slice(0, 3)) || word.startsWith(en) || word.startsWith(tr.slice(0, 3).replace(/ı/g, "i"))) + 1;
    if (!m) return null;
    [d, y] = [Number(found[1] ?? found[3]) || null, Number(found[4])];
  } else return null;
  if (before) y = -Math.abs(y);
  if (!y || Math.abs(y) > 20000 || (m !== null && (m < 1 || m > 12)) || (d !== null && (d < 1 || d > long[m - 1]))) return null;
  return { y, m, d };
}
// As a number to put in order and to scale: 1 BCE and 1 CE are one year apart.
export const dateValue = ({ y, m, d }) => (y < 0 ? y + 1 : y) + ((m ?? 1) - 1) / 12 + ((d ?? 1) - 1) / 372;
export function writeDate({ y, m, d }, lang, locale = lang) {
  const year = y < 0 ? (eras[lang] ?? eras.en).replace("{n}", -y) : String(y);
  if (!m) return year;
  if (lang === "ja") return `${y < 0 ? year : `${y}年`}${m}月${d ? `${d}日` : ""}`;
  const name = monthName(m, locale);
  return d ? `${d} ${name} ${year}` : `${name} ${year}`;
}
export const sortEvents = (events) => [...events].sort((a, b) => dateValue(a.from) - dateValue(b.from) || (a.id < b.id ? -1 : 1));
// How long after the one before, in words' numbers: { years } or { months }.
export const gap = (a, b) => dateValue(b) - dateValue(a);

// From one date to another, without saying a shared month or year twice.
export function writeSpan(from, to, lang, locale = lang) {
  if (from.y !== to.y || !from.m || !to.m) return `${writeDate(from, lang, locale)} – ${writeDate(to, lang, locale)}`;
  const last = writeDate(to, lang, locale);
  if (from.m === to.m) return from.d && to.d ? `${from.d}–${last}` : last;
  const first = writeDate(from, lang, locale).replace(new RegExp(` ${writeDate({ y: from.y }, lang)}$`), "");
  return `${first} – ${last}`;
}

// Round years for an axis between two values: where each stands, and the year.
export function ticks(from, to, most = 8) {
  const raw = Math.max(1, (to - from) / most);
  const ten = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * ten).find((v) => v >= raw);
  const out = [];
  for (let y = Math.floor(from / step) * step; y <= to; y += step) {
    const year = y || 1;
    const v = year < 0 ? year + 1 : year;
    if (v >= from && v <= to) out.push({ v, y: year });
  }
  return out;
}
