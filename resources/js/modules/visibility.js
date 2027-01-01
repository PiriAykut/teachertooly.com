import { useSyncExternalStore } from "react";
import { allToolIds, infoOf, MODULES, moduleOf } from "./registry";

// Which modules and tools the site's admin has switched on. The page brings the newest answer;
// the last one is kept on the device for when there is no connection. The server checks again
// wherever it takes part (pairing, live sessions, the library, AI), so this copy only decides
// what is shown here.
//
//   { rev, modules: { board, lab, studio }, off: [tool ids] }
//
// A module that is off hides its tools without touching their own switches.

const KEY = "tt-visibility";
const API = (import.meta.env.VITE_API_URL || (typeof window === "undefined" ? "" : window.location.origin)).replace(/\/+$/, "");
const everything = { rev: 0, modules: { board: true, lab: true, studio: true }, off: [] };

// Anything unreadable counts as "nothing is switched off": a damaged copy must not lock a class out.
export const clean = (value) => {
  if (!value || typeof value !== "object") return null;
  return {
    rev: Number.isInteger(value.rev) ? value.rev : 0,
    modules: Object.fromEntries(MODULES.map((id) => [id, value.modules?.[id] !== false])),
    off: Array.isArray(value.off) ? value.off.filter((id) => typeof id === "string") : [],
    ai: value.ai === true,
  };
};

const parse = (text) => {
  try {
    return clean(JSON.parse(text));
  } catch {
    return null;
  }
};
const readKept = () => {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};
const readPage = () => (typeof document === "undefined" ? null : parse(document.querySelector('meta[name="tt-visibility"]')?.content ?? "null"));

// The page may be an old copy (offline), so the higher revision wins.
let state = (() => {
  const [page, kept] = [readPage(), readKept()];
  if (!page || !kept) return page ?? kept ?? everything;
  return kept.rev > page.rev ? kept : page;
})();

const listeners = new Set();
export const getVisibility = () => state;
export function setVisibility(next) {
  const found = clean(next);
  if (!found || JSON.stringify(found) === JSON.stringify(state)) return;
  state = found;
  try {
    localStorage.setItem(KEY, JSON.stringify(found));
  } catch {
    // Kept for this visit only.
  }
  listeners.forEach((listener) => listener());
}
export const useVisibility = () => useSyncExternalStore((listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
}, getVisibility, getVisibility);

export const moduleOn = (id, from = state) => from.modules[id] !== false;
// Shown and usable: its own switch, its module's, and that it is finished.
export const toolOn = (id, from = state) => moduleOn(moduleOf(id), from) && !from.off.includes(id) && infoOf(id)?.ready !== false
  && !(infoOf(id)?.net === "ai" && !from.ai);
export const modulesOn = (from = state) => MODULES.filter((id) => moduleOn(id, from));
export const isKnown = (id) => allToolIds.includes(id);

let asking = false;
export async function refreshVisibility() {
  if (asking || navigator.onLine === false) return;
  asking = true;
  try {
    const response = await fetch(`${API}/api/plans/visibility`, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: "{}" });
    const answer = await response.json();
    if (answer.status) setVisibility(answer.data);
  } catch {
    // No answer: the kept copy goes on.
  } finally {
    asking = false;
  }
}

// Asked when the page opens, when it is come back to, when the connection returns, and every
// two minutes. Paired devices hear of a change sooner, with their next sync (pair.js).
export function startVisibility() {
  refreshVisibility();
  const timer = setInterval(() => { if (document.visibilityState === "visible") refreshVisibility(); }, 120000);
  const seen = () => { if (document.visibilityState === "visible") refreshVisibility(); };
  window.addEventListener("online", refreshVisibility);
  document.addEventListener("visibilitychange", seen);
  return () => {
    clearInterval(timer);
    window.removeEventListener("online", refreshVisibility);
    document.removeEventListener("visibilitychange", seen);
  };
}
