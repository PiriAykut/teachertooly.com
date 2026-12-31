// Shared by the word games (word search, hangman, flashcards, matching): reading the
// teacher's list, splitting words into letters in any script, and the alphabet of each
// language for keyboards and for filling a grid.

// The letters of each language, in its usual order. A word's own letters are always
// added on top, so accented or rarer letters still work.
const alphabets = {
  en: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  tr: "ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ",
  es: "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ",
  de: "ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ",
  fr: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  pt: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  id: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  ru: "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ",
  ar: "ابتثجحخدذرزسشصضطظعغفقكلمنهوي",
  ur: "ابپتٹثجچحخدڈذرڑزژسشصضطظعغفقکگلمنوہھءیے",
  hi: "अआइईउऊएऐओऔकखगघचछजझटठडढणतथदधनपफबभमयरलवशषसह",
  bn: "অআইঈউঊএঐওঔকখগঘঙচছজঝটঠডঢণতথদধনপফবভমযরলশষসহ",
  ja: "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん",
  it: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  nl: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
};

const segmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

// "कि" or "é" is one letter, even when it is written with several code points.
export const lettersOf = (text) => (segmenter ? [...segmenter.segment(text)].map((part) => part.segment) : [...text]);

export const alphabetFor = (lang) => lettersOf(alphabets[lang] ?? alphabets.en);

// Letters that start almost no words in the language, left out of Name-City's draw.
const rarelyFirst = { tr: "ĞJ", en: "QXZ", es: "ÑKWXY", de: "QXY", fr: "KQWXYZ", pt: "KWXY", id: "QXVZ", ru: "ЁЪЫЬЙ" };
export const drawLetters = (lang) => alphabetFor(lang).filter((letter) => !(rarelyFirst[lang] ?? "").includes(letter));

export const upper = (text, lang) => text.toLocaleUpperCase(lang);

// Only the letters and digits of a word, in capitals: "Güneş!" → "GÜNEŞ".
export const cleanWord = (text, lang) => upper(text, lang).replace(/[^\p{L}\p{M}\p{N}]/gu, "");

// One entry per line. "front: back" (or "=", "–", "—", " - ") splits a line in two.
const separator = /\s*(?::|=|–|—|\s-\s)\s*/;
export const parseLines = (text) => text.split("\n").map((line) => {
  const trimmed = line.trim();
  if (!trimmed) return null;
  const match = trimmed.match(separator);
  if (!match || match.index === 0) return { front: trimmed, back: "" };
  return { front: trimmed.slice(0, match.index).trim(), back: trimmed.slice(match.index + match[0].length).trim() };
}).filter(Boolean);

// A small seeded random number generator, so one seed always gives the same game.
export const randomFrom = (seed) => {
  let state = (seed * 2654435761) % 4294967296 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
};

export const shuffled = (list, random = Math.random) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// The list a game was last played with, kept on this device.
export const loadSaved = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? {};
  } catch {
    return {};
  }
};

export const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: kept for this visit only.
  }
};
