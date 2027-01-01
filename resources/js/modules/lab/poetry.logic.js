// Metre, pauses and rhyme of a poem, line by line. What it says about rhyme is read from the
// letters: whole words that come back are certain, a suffix is guessed from the list below.
import { isVowel, syllables } from "./language";

// --- Poems: folk poems and poets long dead, and lines written for this tool ---
// scheme, redif: what the letters alone do not show.
export const poems = {
  karacaoglan: { lang: "tr", text: "Üryan geldim gene üryan giderim\nÖlmemeye elde fermanım mı var\nAzrail gelmiş de can talep eyler\nBenim can vermeye dermanım mı var" },
  elif: { lang: "tr", text: "İncecikten bir kar yağar\nTozar Elif Elif deyi\nDeli gönül abdal olmuş\nGezer Elif Elif deyi" },
  mani: { lang: "tr", text: "Bahçelerde börülce\nOynar gelin görümce\nOynasınlar bakalım\nBir araya gelince" },
  school: { lang: "tr", text: "Kalemim var elimde\nŞiirim var dilimde\nBahar gelmiş okula\nBülbül öter gülümde" },
  sea: { lang: "tr", redif: { b: 1 }, text: "Denizde bir beyaz yelken\nGün doğarken, sabah erken\nMartı konar bir direğe\nSelam verir her yüreğe" },
  free: { lang: "tr", text: "Bir kuş geçti penceremden\nSessiz\nArdında kocaman bir mavilik bıraktı\nBen ona el salladım" },
  star: { lang: "en", scheme: "aabb", text: "Twinkle, twinkle, little star,\nHow I wonder what you are!\nUp above the world so high,\nLike a diamond in the sky." },
  wind: { lang: "en", scheme: "abcb", text: "Who has seen the wind?\nNeither I nor you:\nBut when the leaves hang trembling,\nThe wind is passing through." },
};
export const poemIds = Object.keys(poems);
export const MOST_LINES = 24;
export const cleanText = (text) => (typeof text === "string" ? text : "").normalize("NFC").replace(/\r/g, "").replace(/[ \t]+/g, " ").split("\n").slice(0, 40).map((line) => line.slice(0, 90).trimStart()).join("\n").slice(0, 1600);

// --- Syllables ------------------------------------------------------------
// English has no sure rule: groups of vowels, less a silent e. "ap-ple" is as the teacher cut it.
function english(word) {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return 0;
  const groups = clean.replace(/(?:[^laeiouy]|^l|[aeiouy]l)es?$/, (end) => end.replace(/es?$/, "")).replace(/ed$/, (end, at) => (/[td]$/.test(clean.slice(0, at)) ? end : "")).match(/[aeiouy]+/g);
  return Math.max(1, groups?.length ?? 1);
}
export function partsOf(token, lang) {
  if (lang === "tr") {
    const parts = syllables(token);
    return { parts, n: [...token].filter((letter) => isVowel(letter, "tr")).length };
  }
  const parts = token.split("-").filter(Boolean);
  return parts.length > 1 ? { parts, n: parts.length } : { parts: [token], n: english(token) };
}
export const readLines = (text, lang) => {
  let stanza = 0;
  let fresh = false;
  const out = [];
  for (const raw of text.split("\n")) {
    if (!raw.trim()) fresh = out.length > 0;
    else if (out.length < MOST_LINES) {
      if (fresh) stanza += 1;
      fresh = false;
      const words = raw.trim().split(/\s+/).map((token) => ({ token, ...partsOf(token, lang) }));
      out.push({ text: words.map((one) => one.token).join(" "), words, count: words.reduce((sum, one) => sum + one.n, 0), stanza });
    }
  }
  return out;
};

// --- Metre ----------------------------------------------------------------
// The commonest number of syllables, when most lines have it; otherwise the poem is free.
export function metreOf(lines) {
  if (lines.length < 2) return null;
  const many = {};
  lines.forEach(({ count }) => { many[count] = (many[count] ?? 0) + 1; });
  const [best, times] = Object.entries(many).sort((a, b) => b[1] - a[1])[0];
  return times / lines.length > 0.6 ? Number(best) : null;
}
const usual = { 5: ["2+3", "3+2"], 6: ["3+3", "4+2", "2+4"], 7: ["4+3", "3+4"], 8: ["4+4", "5+3", "3+5"], 9: ["5+4", "4+5"], 10: ["5+5", "6+4", "4+6"], 11: ["6+5", "4+4+3"], 12: ["6+6", "7+5", "4+4+4"], 13: ["7+6", "4+4+5", "8+5"], 14: ["7+7"], 15: ["8+7"], 16: ["8+8", "4+4+4+4"] };
export const pausesFor = (metre) => usual[metre] ?? [];
// The places of a line where words end, counted in syllables.
const ends = (line) => { let sum = 0; return line.words.map((word) => { sum += word.n; return sum; }); };
export const cutsOf = (pause) => { let sum = 0; return pause.split("+").slice(0, -1).map((n) => { sum += Number(n); return sum; }); };
// A pause may not cut a word in two.
export const fits = (line, pause) => cutsOf(pause).every((cut) => ends(line).includes(cut));
export const findPause = (lines, metre) => pausesFor(metre).find((pause) => lines.filter((line) => line.count === metre).every((line) => fits(line, pause))) ?? null;

// --- Rhyme ----------------------------------------------------------------
// The letters of a line with the word they are in and their place in it.
const lettersOf = (text, lang) => {
  const out = [];
  let word = 0;
  [...text].forEach((ch, at) => {
    if (ch === " ") word += 1;
    else if (/\p{L}/u.test(ch)) out.push({ ch: ch.toLocaleLowerCase(lang), at, word });
  });
  return out;
};
// Suffixes change their vowels and d/t with the word they join: these count as the same.
const kind = (ch) => ({ a: "A", e: "A", ı: "I", i: "I", u: "I", ü: "I", d: "D", t: "D", c: "C", ç: "C" }[ch] ?? ch);
const suffixes = ["lArImIz", "lArInA", "lArIndA", "lArIm", "lArIn", "lArI", "lAr", "ImIz", "ImdA", "ImDA", "IndA", "ImA", "InA", "DAn", "DA", "DIr", "DIm", "DIn", "DIk", "DI", "Iyor", "IyorIm", "mIş", "mIşIm", "mAktIr", "mAz", "mAk", "ArIm", "ArIz", "ArsIn", "Ar", "sIn", "Im", "In", "sI", "Ip", "lIk", "sIz", "lI"].sort((a, b) => b.length - a.length);
const wordsOf = (letters) => { const out = []; for (const one of letters) { if (out[out.length - 1]?.word !== one.word) out.push({ word: one.word, text: "" }); out[out.length - 1].text += one.ch; } return out; };
// How many words at their ends the lines share; one word of each is always left.
function sharedWords(lists) {
  const words = lists.map((letters) => wordsOf(letters).map((one) => one.text));
  let n = 0;
  while (words.every((list) => list.length > n + 1) && words.every((list) => list[list.length - 1 - n] === words[0][words[0].length - 1 - n])) n += 1;
  return n;
}
const cutWords = (letters, n) => { const keep = wordsOf(letters).slice(0, -n || undefined).map((one) => one.word); return letters.filter((one) => keep.includes(one.word)); };
const lastWord = (letters) => letters.filter((one) => one.word === letters[letters.length - 1].word);
const shared = (lists, same = (ch) => ch) => { let n = 0; while (lists.every((list) => list.length > n) && lists.every((list) => same(list[list.length - 1 - n].ch) === same(lists[0][lists[0].length - 1 - n].ch))) n += 1; return n; };

const rhymes = (a, b) => {
  if (!a.length || !b.length) return false;
  if (sharedWords([a, b])) return true;
  const last = [lastWord(a), lastWord(b)];
  // "zilim" and "gülüm" do, "eyler" and "var" do not.
  return shared(last) >= 2 || shared(last, kind) >= 3;
};
// "abcb": lines that sound alike at the end get the same letter.
export function schemeOf(lines, lang) {
  const letters = lines.map((line) => lettersOf(line.text, lang));
  const groups = [];
  return letters.map((one) => {
    let at = groups.findIndex((list) => list.some((other) => rhymes(one, other)));
    if (at < 0) at = groups.push([]) - 1;
    groups[at].push(one);
    return "abcdefghijklmnopqrstuvwxyz"[at];
  }).join("");
}
// One rhyme: which letters are redif (the same word or suffix), which are the rhyme before it, and its kind.
// `given`: how many letters are redif, when the teacher says so.
export function rhymeOf(texts, lang, given = null) {
  const lists = texts.map((text) => lettersOf(text, lang));
  if (lists.length < 2 || lists.some((list) => !list.length)) return null;
  let stems;
  let redif;
  if (given === null) {
    const words = sharedWords(lists);
    stems = lists.map((list) => cutWords(list, words));
    const tails = stems.map(lastWord);
    const same = shared(tails, kind);
    // It is a suffix only when something before it sounds alike as well.
    const found = suffixes.find((suffix) => suffix.length < same && tails.every((tail) => tail.length > suffix.length + 1 && tail.slice(-suffix.length).map((one) => kind(one.ch)).join("") === suffix && tail[tail.length - 1 - suffix.length].ch === tails[0][tails[0].length - 1 - suffix.length].ch));
    if (found) stems = stems.map((list) => list.slice(0, -found.length));
    redif = lists.map((list, n) => list.slice(stems[n].length));
  } else {
    const n = Math.min(given, ...lists.map((list) => list.length - 1));
    stems = lists.map((list) => list.slice(0, list.length - n));
    redif = lists.map((list) => list.slice(list.length - n));
  }
  const tails = stems.map(lastWord);
  // The same word once more in every line is not a rhyme but redif; of two lines that is all there is.
  const size = shared(tails);
  const rhyme = tails.map((tail) => tail.slice(tail.length - size));
  // A long vowel (â, î, û) counts for two sounds.
  const sounds = rhyme[0].reduce((sum, { ch }) => sum + ("âîû".includes(ch) ? 2 : 1), 0);
  return {
    sounds, letters: rhyme[0].map((one) => one.ch).join(""), redif: redif[0].map((one, n) => (n && one.word !== redif[0][n - 1].word ? " " : "") + one.ch).join(""), redifSize: redif[0].length,
    type: !sounds ? (redif[0].length ? "onlyRedif" : "none") : sounds === 1 ? "yarim" : sounds === 2 ? "tam" : "zengin",
    // One of the words is, whole, the rhyme of the others.
    tunc: sounds >= 3 && tails.some((tail) => tail.length === size) && tails.some((tail) => tail.length > size),
    marks: lists.map((_, n) => ({ rhyme: rhyme[n].map((one) => one.at), redif: redif[n].map((one) => one.at) })),
  };
}
// The name of a verse of four lines.
export function patternName(four) {
  if (four.length !== 4) return null;
  const names = {};
  const plain = [...four].map((letter) => (names[letter] ??= "abcd"[Object.keys(names).length])).join("");
  return { aaba: "maniType", abab: "cross", abba: "wrapped", aabb: "straight", aaaa: "straight", aaab: "kosma", abcb: "ballad" }[plain] ?? null;
}
