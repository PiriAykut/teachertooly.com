// The texts written only in Turkish and English (the tools of Board, Lab and Studio, and what came
// with them) in the other languages. resources/js/words/<language>.json holds them by their English
// text. A language's file is fetched when that language is used; until then, and for what is missing
// in it, the English text shows.
import { useSyncExternalStore } from "react";

const files = {
  ar: () => import("./words/ar.json"), bn: () => import("./words/bn.json"), de: () => import("./words/de.json"),
  es: () => import("./words/es.json"), fr: () => import("./words/fr.json"), hi: () => import("./words/hi.json"),
  id: () => import("./words/id.json"), it: () => import("./words/it.json"), ja: () => import("./words/ja.json"),
  nl: () => import("./words/nl.json"), pt: () => import("./words/pt.json"), ru: () => import("./words/ru.json"),
  ur: () => import("./words/ur.json"),
};
const none = {};
const kept = new Map();
const told = new Set();
let current = "en";
let words = none;
let asked = Promise.resolve();

const use = (found) => { if (words === found) return; words = found; for (const run of told) run(); };
// The language the site is shown in now.
export function speakWords(lang) {
  if (lang === current && (words !== none || !files[lang])) return asked;
  current = lang;
  if (!files[lang] || kept.has(lang)) { use(kept.get(lang) ?? none); asked = Promise.resolve(); return asked; }
  use(none);
  asked = files[lang]().catch(() => files[lang]()).then(
    (found) => { kept.set(lang, found.default ?? found); if (current === lang) use(kept.get(lang)); },
    // Without a connection the texts stay English; asked for again when the connection is back.
    () => { window.addEventListener("online", () => current === lang && speakWords(lang), { once: true }); },
  );
  return asked;
}
export const wordsReady = () => asked;
// An English text in the language of the site.
export const inWords = (text) => (Object.hasOwn(words, text) ? words[text] : text);
// A text kept as [Turkish, English] or { tr, en }.
export function pick(pair, lang) {
  if (!pair) return undefined;
  const [tr, en] = Array.isArray(pair) ? pair : [pair.tr, pair.en];
  return lang === "tr" ? tr : inWords(en);
}
const listen = (run) => { told.add(run); return () => told.delete(run); };
// Draws again once the words have come.
export const useWordsOf = () => useSyncExternalStore(listen, () => words, () => words);
