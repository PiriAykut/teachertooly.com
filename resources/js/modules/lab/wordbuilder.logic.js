import { english, turkish } from "./wordbuilder.data";

// Words put together from a root and affixes, with the sound changes on the way.
// build() gives { pieces: [{ id, text, kind, front }], word, events: [{ rule, … }], means, next: [ids] }.

// --- Turkish ------------------------------------------------------------
const VOWELS = "aeıioöuü";
const HARD = "fstkçşhp"; // "fıstıkçı şahap"
const SOFT = { p: "b", ç: "c", t: "d", k: "ğ" };
const last = (word) => word.at(-1);
const vowelEnd = (word) => VOWELS.includes(last(word));
const lastVowel = (word) => [...word].reverse().find((letter) => VOWELS.includes(letter));
const softer = (word) => word.slice(0, -1) + (word.endsWith("nk") ? "g" : SOFT[last(word)]);
// A pattern's letters by the word it joins: A → a/e, I → ı/i/u/ü, D → d/t, C → c/ç.
function suit(pattern, word, front) {
  let vowel = lastVowel(word);
  if (front) vowel = { a: "e", ı: "i", o: "ö", u: "ü" }[vowel] ?? vowel;
  let out = "";
  for (const letter of pattern) {
    const before = out ? last(out) : last(word);
    if (letter === "A") vowel = "aıou".includes(vowel) ? "a" : "e";
    else if (letter === "I") vowel = { a: "ı", ı: "ı", e: "i", i: "i", o: "u", u: "u", ö: "ü", ü: "ü" }[vowel];
    if (letter === "A" || letter === "I") out += vowel;
    else if (letter === "D") out += HARD.includes(before) ? "t" : "d";
    else if (letter === "C") out += HARD.includes(before) ? "ç" : "c";
    else { out += letter; if (VOWELS.includes(letter)) vowel = letter; }
  }
  return out;
}
// [label, pattern after a consonant, pattern after a vowel, kind, group]
export const trAffixes = {
  lik: ["-lık", "lIk", "lIk", "make"], ci: ["-cı", "CI", "CI", "make"], li: ["-lı", "lI", "lI", "make"], siz: ["-sız", "sIz", "sIz", "make"], daş: ["-daş", "DAş", "DAş", "make"], ce: ["-ca", "CA", "CA", "make"], cil: ["-cıl", "CIl", "CIl", "make"],
  ler: ["-lar", "lAr", "lAr", "bend", "plural"],
  im: ["-ım", "Im", "m", "bend", "own"], in: ["-ın", "In", "n", "bend", "own"], si: ["-ı / -sı", "I", "sI", "bend", "own"], imiz: ["-ımız", "ImIz", "mIz", "bend", "own"], iniz: ["-ınız", "InIz", "nIz", "bend", "own"],
  acc: ["-ı", "I", "yI", "bend", "case"], dat: ["-a", "A", "yA", "bend", "case"], loc: ["-da", "DA", "DA", "bend", "case"], abl: ["-dan", "DAn", "DAn", "bend", "case"], gen: ["-ın (ilgi)", "In", "nIn", "bend", "case"],
  neg: ["-ma", "mA", "mA", "neg"],
  past: ["-dı", "DI", "DI", "bend", "tense"], told: ["-mış", "mIş", "mIş", "bend", "tense"], now: ["-yor", "Iyor", "yor", "bend", "tense"], will: ["-acak", "AcAk", "yAcAk", "bend", "tense"], wide: ["-r", "r", "r", "bend", "tense"],
  p1: ["Ben", "Im", "yIm", "bend", "person"], p2: ["Sen", "sIn", "sIn", "bend", "person"], p4: ["Biz", "Iz", "yIz", "bend", "person"], p5: ["Siz", "sInIz", "sInIz", "bend", "person"], p6: ["Onlar", "lAr", "lAr", "bend", "person"],
};
const afterPast = { p1: "m", p2: "n", p4: "k", p5: "nIz", p6: "lAr" };
const groupOf = (id) => trAffixes[id][4];
const order = ["plural", "own", "case"];
export const ownText = { im: "benim", in: "senin", si: "onun", imiz: "bizim", iniz: "sizin" };
function trNext(root, chain) {
  const { type, made = {} } = turkish[root];
  const bent = chain.filter((id) => groupOf(id));
  if (type === "verb") {
    if (bent.some((id) => groupOf(id) === "person")) return [];
    if (bent.length) return ["p1", "p2", "p4", "p5", "p6"];
    // The aorist has a negative of its own (gelmez, gelmem), which is not built here.
    return chain.length ? ["past", "told", "now", "will"] : ["neg", "past", "told", "now", "will", "wide"];
  }
  // "arkadaşça" says how something is done and takes no case.
  if (chain.at(-1) === "ce") return [];
  const path = chain.filter((id) => !groupOf(id)).join(".");
  const more = bent.length ? [] : Object.keys(made).filter((key) => key.split(".").length === (path ? path.split(".").length : 0) + 1 && key.startsWith(path ? `${path}.` : "")).map((key) => key.split(".").at(-1));
  const stage = bent.length ? order.indexOf(groupOf(bent.at(-1))) : -1;
  return [...more, ...Object.keys(trAffixes).filter((id) => order.indexOf(groupOf(id)) > stage)];
}
function trBuild(root, chain) {
  const data = turkish[root];
  const pieces = [{ id: "root", text: root, kind: "root" }];
  const events = [];
  let word = root;
  // The sound change is in the piece put on last.
  const change = (text) => { const old = pieces.at(-1); pieces[pieces.length - 1] = { ...old, text: text.slice(word.length - old.text.length) }; word = text; };
  chain.forEach((id, n) => {
    const before = chain[n - 1];
    const [, closed, open, kind, group] = trAffixes[id];
    const pronoun = before === "si" && group === "case";
    let pattern = vowelEnd(word) ? open : closed;
    if (pronoun) { pattern = `n${closed}`; events.push({ rule: "buffer", letter: "n" }); } else if (before === "past" && group === "person") pattern = afterPast[id];
    else if (id === "wide") pattern = { r: "r", ar: "Ar", ır: "Ir" }[data.aorist];
    else if (id === "now" && (before === "neg" || root === "başla") && /[ae]$/.test(word)) {
      const narrow = suit("I", word.slice(0, -1), data.front);
      events.push({ rule: "narrow", from: last(word), to: narrow });
      change(word.slice(0, -1) + narrow);
    } else if (vowelEnd(word) && open.length > closed.length && "yns".includes(open[0]) && group !== "person") events.push({ rule: "buffer", letter: open[0] });
    else if (vowelEnd(word) && group === "person" && open[0] === "y") events.push({ rule: "buffer", letter: "y" });
    const startsWithVowel = "AI".includes(pattern[0]);
    if (startsWithVowel && before === undefined && data.drop) {
      const cut = word.slice(0, -2) + last(word);
      events.push({ rule: "drop", letter: word.at(-2), from: word, to: cut });
      change(cut);
    } else if (startsWithVowel && SOFT[last(word)] && ((before === undefined && data.soft) || before === "lik" || before === "will")) {
      const to = softer(word);
      events.push({ rule: "soften", from: last(word), to: last(to) });
      change(to);
    }
    const text = suit(pattern, word, data.front && lastVowel(word) === "a" && before === undefined);
    if ("DC".includes(pattern[0]) && HARD.includes(last(word))) events.push({ rule: "harden", from: pattern[0] === "D" ? "d" : "c", to: text[0] });
    pieces.push({ id, text, kind });
    word += text;
  });
  if (data.front && chain.length) events.push({ rule: "front" });
  return { pieces, word, events };
}

// --- English ------------------------------------------------------------
export const enAffixes = {
  un: ["un-", "make", true], re: ["re-", "make", true], dis: ["dis-", "make", true], mis: ["mis-", "make", true],
  er: ["-er", "make"], est: ["-est", "bend"], ful: ["-ful", "make"], less: ["-less", "make"], ly: ["-ly", "make"], ness: ["-ness", "make"], ment: ["-ment", "make"], able: ["-able", "make"], ship: ["-ship", "make"],
  s: ["-s", "bend"], ed: ["-ed", "bend"], ing: ["-ing", "bend"],
};
const enVowel = (letter) => "aeiou".includes(letter);
function enBuild(root, chain) {
  const data = english[root];
  let pieces = [{ id: "root", text: root, kind: "root" }];
  const events = [];
  let suffixes = 0;
  for (const id of chain) {
    const [label, kind, front] = enAffixes[id];
    let text = label.replace("-", "");
    if (front) { pieces = [{ id, text, kind, front: true }, ...pieces]; continue; }
    const at = pieces.length - 1;
    const stem = pieces[at].text;
    const put = (next) => { pieces = pieces.map((piece, n) => (n === at ? { ...piece, text: next } : piece)); };
    if (/[^aeiou]y$/.test(stem) && text !== "ing") {
      put(`${stem.slice(0, -1)}i`);
      events.push({ rule: "yToI" });
      if (text === "s") text = "es";
    } else if (/[^e]e$/.test(stem) && enVowel(text[0])) {
      put(stem.slice(0, -1));
      events.push({ rule: "dropE" });
    } else if (stem.endsWith("ee") && text[0] === "e") text = text.slice(1);
    else if (!suffixes && data.twice && enVowel(text[0])) {
      put(stem + last(stem));
      events.push({ rule: "double", letter: last(stem) });
    } else if (text === "s" && /(s|x|z|ch|sh)$/.test(stem)) text = "es";
    pieces.push({ id, text, kind });
    suffixes += 1;
  }
  return { pieces, word: pieces.map((piece) => piece.text).join(""), events };
}
const enNext = (root, chain) => {
  const path = chain.join(".");
  return Object.keys(english[root].made).filter((key) => key.split(".").length === chain.length + 1 && key.startsWith(path ? `${path}.` : "")).map((key) => key.split(".").at(-1));
};

// --- Both ---------------------------------------------------------------
export const rootsOf = (lang) => Object.keys(lang === "tr" ? turkish : english);
export const nextOf = (lang, root, chain) => [...new Set((lang === "tr" ? trNext : enNext)(root, chain))];
export const allowed = (lang, root, chain) => rootsOf(lang).includes(root) && Array.isArray(chain) && chain.length <= 8 && chain.every((id, n) => nextOf(lang, root, chain.slice(0, n)).includes(id));
export function build(lang, root, chain) {
  const made = (lang === "tr" ? trBuild : enBuild)(root, chain);
  const data = (lang === "tr" ? turkish : english)[root];
  const path = lang === "tr" ? chain.filter((id) => !groupOf(id) && id !== "neg") : chain;
  return { ...made, means: path.length ? data.made[path.join(".")] : data.means };
}
// A word with a few affixes, by chance.
export function randomChain(lang, root, random = Math.random) {
  let chain = [];
  for (let n = 1 + Math.floor(random() * 4); n > 0; n -= 1) {
    const next = nextOf(lang, root, chain);
    if (!next.length) break;
    chain = [...chain, next[Math.floor(random() * next.length)]];
  }
  return chain;
}
