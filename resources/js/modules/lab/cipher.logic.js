// Caesar's cipher and Morse code, in the Turkish alphabet of 29 letters or the English one of 26.
export const alphabets = { tr: [..."ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ"], en: [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"] };
export const upper = (text, lang) => text.toLocaleUpperCase(lang === "tr" ? "tr" : "en");
// Each letter moved on by `by` places; what is no letter of the alphabet stays.
export function caesar(text, by, lang) {
  const letters = alphabets[lang];
  return [...upper(text, lang)].map((letter) => { const at = letters.indexOf(letter); return at < 0 ? letter : letters[(((at + by) % letters.length) + letters.length) % letters.length]; }).join("");
}
// International Morse code with the letters added for Turkish.
const shared = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", Y: "-.--", Z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.", ".": ".-.-.-", ",": "--..--", "?": "..--.." };
export const codes = {
  tr: { ...shared, Ç: "-.-..", Ğ: "--.-.", I: "..", İ: ".-..-", Ö: "---.", Ş: ".--..", Ü: "..--" },
  en: { ...shared, I: "..", Q: "--.-", W: ".--", X: "-..-" },
};
export const toMorse = (text, lang) => [...upper(text, lang)].map((letter) => ({ letter, code: codes[lang][letter] ?? null }));
export const fromMorse = (keyed, lang) => keyed.trim().split(" ").filter(Boolean).map((code) => Object.keys(codes[lang]).find((letter) => codes[lang][letter] === code) ?? "?").join("");
// When each sign sounds, in dot lengths: a dash is 3, the gaps 1 within a letter, 3 between letters, 7 between words.
export function morseTimes(text, lang) {
  const signs = [];
  let at = 0;
  toMorse(text, lang).forEach(({ letter, code }, n) => {
    if (letter === " ") { at += signs.length ? 4 : 0; return; }
    if (!code) return;
    for (const sign of code) { const long = sign === "-" ? 3 : 1; signs.push({ n, at, long }); at += long + 1; }
    at += 2;
  });
  return { signs, long: signs.length ? signs.at(-1).at + signs.at(-1).long : 0 };
}
export const phrases = {
  tr: ["BİLGİ GÜÇTÜR", "YARIN PİKNİĞE GİDİYORUZ", "HAZİNE AĞACIN ALTINDA", "SAKLA SAMANI GELİR ZAMANI", "DAMLAYA DAMLAYA GÖL OLUR", "KİTAP EN İYİ DOSTTUR", "GÖKYÜZÜNE BAK", "ÇÖZDÜN TEBRİKLER"],
  en: ["KNOWLEDGE IS POWER", "MEET ME AT THE OLD TREE", "THE TREASURE IS UNDER THE BRIDGE", "PRACTICE MAKES PERFECT", "LOOK AT THE STARS", "A BOOK IS A GOOD FRIEND", "WELL DONE YOU SOLVED IT"],
};
export const signals = { tr: ["SOS", "MERHABA", "OKUL", "DENİZ", "GÜNEŞ", "KEDİ", "YILDIZ"], en: ["SOS", "HELLO", "SCHOOL", "OCEAN", "SUN", "CAT", "STAR"] };
