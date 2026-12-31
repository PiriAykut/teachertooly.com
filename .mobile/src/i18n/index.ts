// The web's languages. Until the teacher picks one, the phone's language is used.
import { getLocales } from "expo-localization";
import { useSyncExternalStore } from "react";
import { store } from "../runtime";
import { appWords } from "./app";
import { cityLetters, languages, toolGroups, toolSearch, webWords } from "./web.generated";

export { languages, toolGroups };
export type Lang = keyof typeof webWords;
export type Word = keyof typeof appWords.en | keyof typeof webWords.en;

const known = (id: string | null | undefined): id is Lang => !!id && id in webWords;
const device = (): Lang => {
  // Android still reports Indonesian under its old code on some versions.
  const found = getLocales().map((l) => (l.languageCode === "in" ? "id" : l.languageCode)).find(known);
  return found ?? "en";
};

let picked = known(store.get("lang")) ? (store.get("lang") as Lang) : null;
let lang: Lang = picked ?? device();
const listeners = new Set<() => void>();

export const setLanguage = (next: Lang | null) => {
  picked = next;
  store.set("lang", next);
  lang = next ?? device();
  listeners.forEach((l) => l());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const useLanguage = () => {
  useSyncExternalStore(subscribe, () => `${lang} ${picked}`);
  const dir = languages.some((l) => l.id === lang && "dir" in l) ? ("rtl" as const) : ("ltr" as const);
  return { lang, picked, dir };
};
export const currentLanguage = () => lang;
/** The letters Name-City draws from in the phone's language. */
export const drawLetters = () => cityLetters[lang];
/** What a tool can be searched by, beside its name. */
export const searchWords = (tool: string) => toolSearch[lang][tool] ?? "";

export const t = (key: Word, values: Record<string, string | number> = {}) => {
  const words: Record<string, string> = { ...webWords[lang], ...appWords[lang] };
  return Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, String(value)), words[key]);
};
export const errorText = (error: any) =>
  t((error?.error === "offline" ? "offlineError" : ["bad_code", "room_full", "too_many", "login_required", "pro_required", "busy", "wrong_login"].includes(error?.error) ? error.error : "failed") as Word);
