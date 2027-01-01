// The thinking behind the language tools of Lab, apart from how they are drawn.

export const isWhole = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
export const text = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");
export const newId = () => Math.random().toString(36).slice(2, 9);
export const shuffled = (size, random = Math.random) => {
  const order = Array.from({ length: size }, (_, n) => n);
  for (let n = size - 1; n > 0; n -= 1) {
    const m = Math.floor(random() * (n + 1));
    [order[n], order[m]] = [order[m], order[n]];
  }
  return order;
};
export const isOrder = (list, size) => Array.isArray(list) && list.length === size && new Set(list).size === size && list.every((n) => isWhole(n, 0, size - 1));

// --- Syllables ----------------------------------------------------------

const trVowels = "aeıioöuüâîû";
export const isVowel = (letter, lang) => (lang === "tr" ? trVowels : "aeiou").includes(letter.toLocaleLowerCase(lang));

// Turkish: a syllable has exactly one vowel, and the last consonant before a vowel goes with
// it: ka-lem, sa-at, Türk-çe, İs-tan-bul, kont-rol.
export function syllables(word) {
  const letters = [...word.normalize("NFC")];
  const vowels = letters.flatMap((letter, n) => (isVowel(letter, "tr") ? [n] : []));
  const cuts = vowels.slice(1).map((at, n) => (at - vowels[n] === 1 ? at : at - 1));
  return [0, ...cuts].map((from, n) => letters.slice(from, cuts[n] ?? letters.length).join("")).filter(Boolean);
}
// "ap-ple" is as the teacher cut it; without a line, Turkish is cut by rule and the rest is whole.
export const splitWord = (entry, lang) => {
  const parts = entry.split("-").map((part) => part.trim()).filter(Boolean);
  return parts.length > 1 ? parts : lang === "tr" ? syllables(parts[0] ?? "") : parts;
};

// --- Sentences ----------------------------------------------------------

// The words of a sentence, and the mark at its end on its own.
export const wordsOf = (sentence) => {
  const clean = sentence.trim().replace(/\s+/g, " ");
  const end = clean.match(/[.!?…]+$/)?.[0] ?? "";
  return { words: clean.slice(0, clean.length - end.length).trim().split(" ").filter(Boolean), end };
};
const bare = (sentence, lang) => sentence.toLocaleLowerCase(lang).replace(/[^\p{L}\p{M}\p{N}' ’-]/gu, "").replace(/\s+/g, " ").trim();
export const sameSentence = (a, b, lang) => bare(a, lang) === bare(b, lang);

// --- Reading ------------------------------------------------------------

export const countWords = (passage) => passage.split(/\s+/).filter((one) => /[\p{L}\p{N}]/u.test(one)).length;
export const wordsAMinute = (words, seconds) => (seconds > 0 ? Math.round((words * 60) / seconds) : 0);

// --- Saying -------------------------------------------------------------

// Which words of a line were heard, in order: the longest run of words the two share. It says
// what the browser made out, not how well somebody speaks.
export function heardWords(line, heard, lang) {
  const a = bare(line, lang).split(" ").filter(Boolean);
  const b = bare(heard, lang).split(" ").filter(Boolean);
  const best = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) for (let j = b.length - 1; j >= 0; j -= 1) best[i][j] = a[i] === b[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const out = Array(a.length).fill(false);
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out[i] = true;
      i += 1;
      j += 1;
    } else if (best[i + 1][j] >= best[i][j + 1]) i += 1;
    else j += 1;
  }
  return out;
}
// A text to be read aloud, a sentence at a time.
export const linesOf = (passage) => passage.split("\n").flatMap((line) => line.match(/[^.!?…]+[.!?…]*["”’]?\s*|[.!?…]+/g) ?? []).map((line) => line.trim()).filter((line) => /[\p{L}\p{N}]/u.test(line));
