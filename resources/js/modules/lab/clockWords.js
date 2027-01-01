// The time as it is said. Minutes of the day in, words out.

const NAME = ["on iki", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz", "on", "on bir"];
// "üçü beş geçiyor", "üçe beş var"
const PAST = ["on ikiyi", "biri", "ikiyi", "üçü", "dördü", "beşi", "altıyı", "yediyi", "sekizi", "dokuzu", "onu", "on biri"];
const TO = ["on ikiye", "bire", "ikiye", "üçe", "dörde", "beşe", "altıya", "yediye", "sekize", "dokuza", "ona", "on bire"];
const UNITS = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TENS = ["", "on", "yirmi", "otuz", "kırk", "elli"];
const small = (n) => [TENS[Math.floor(n / 10)], UNITS[n % 10]].filter(Boolean).join(" ");
const EN = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const enSmall = (n) => (n < 20 ? EN[n] : `twenty${n > 20 ? `-${EN[n - 20]}` : ""}`);

export function sayTime(time, lang) {
  const hour = Math.floor(time / 60) % 12;
  const next = (hour + 1) % 12;
  const m = time % 60;
  if (lang === "tr") {
    if (m === 0) return `Saat ${NAME[hour]}`;
    if (m === 30) return hour === 0 ? "Saat yarım (on iki buçuk)" : `Saat ${NAME[hour]} buçuk`;
    if (m < 30) return `Saat ${PAST[hour]} ${m === 15 ? "çeyrek" : small(m)} geçiyor`;
    return `Saat ${TO[next]} ${m === 45 ? "çeyrek" : small(60 - m)} var`;
  }
  const minutes = (n) => (n === 15 ? "quarter" : n % 5 ? `${enSmall(n)} minute${n === 1 ? "" : "s"}` : enSmall(n));
  const text = m === 0 ? `${EN[hour]} o’clock` : m === 30 ? `half past ${EN[hour]}` : m < 30 ? `${minutes(m)} past ${EN[hour]}` : `${minutes(60 - m)} to ${EN[next]}`;
  return text[0].toUpperCase() + text.slice(1);
}
export const digital = (time, full = true) => {
  const hour = Math.floor(time / 60) % (full ? 24 : 12);
  return `${full ? String(hour).padStart(2, "0") : hour || 12}:${String(time % 60).padStart(2, "0")}`;
};
// From one time of the day to the next time it is the other.
export const between = (from, to) => (to - from + 1440) % 1440;
