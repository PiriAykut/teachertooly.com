// Whole numbers below ten million in words.
const TR = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TR10 = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
const EN = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const EN10 = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

const tr3 = (n) => [n >= 100 && `${n >= 200 ? `${TR[Math.floor(n / 100)]} ` : ""}yüz`, TR10[Math.floor(n / 10) % 10], TR[n % 10]].filter(Boolean).join(" ");
const en2 = (n) => (n < 20 ? EN[n] : `${EN10[Math.floor(n / 10)]}${n % 10 ? `-${EN[n % 10]}` : ""}`);
const en3 = (n) => [n >= 100 && `${EN[Math.floor(n / 100)]} hundred`, n >= 100 && n % 100 && "and", en2(n % 100)].filter(Boolean).join(" ");

export function inWords(n, lang) {
  if (n === 0) return lang === "tr" ? "sıfır" : "zero";
  const [millions, thousands, rest] = [Math.floor(n / 1e6), Math.floor(n / 1000) % 1000, n % 1000];
  if (lang === "tr") return [millions && `${tr3(millions)} milyon`, thousands && (thousands === 1 ? "bin" : `${tr3(thousands)} bin`), tr3(rest)].filter(Boolean).join(" ");
  const last = rest && rest < 100 && n > 1000 ? `and ${en3(rest)}` : en3(rest);
  return [millions && `${en3(millions)} million`, thousands && `${en3(thousands)} thousand`, last].filter(Boolean).join(" ");
}
