import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import { useI18n } from "../../i18n";
import { publish, useMirror, usePair } from "../../pair";
import { useRemoteTool } from "./bus";
import { pick, useWordsOf } from "../../words";

// The life of one tool: its contents, kept on this device, undone and redone, shared with
// paired screens and within reach of a phone. A tool describes itself:
//
//   {
//     id,                       as in ../registry.js
//     words: { key: [tr, en] }, its own texts
//     initial(lang),            what it opens with the first time
//     check(saved),             gives back usable contents, or null when they make no sense
//     reduce(state, action, value),  the contents after an action; the same object: nothing changed
//     controls(state, w),       what can be pressed (./commands.js); also what the phone shows
//     quiet: [actions],         actions undo does not count (a tick of a clock, a selection)
//     secret, view(state),      contents the class may not see: only view(state) goes to screens
//                               that only watch, in the same shape as the contents
//   }
//
// What a tool holds only while it is open (a consent, a request on its way) is in reach of the
// phone too: `own` = { session, run }; controls() gets `session` third, and run(action, value)
// answers true when it has done the action itself.

const keyOf = (id) => `ftt-t-${id}`;
const STEPS = 60;

export function readTool(def, lang) {
  try {
    const saved = JSON.parse(localStorage.getItem(keyOf(def.id)))?.state;
    if (saved) {
      const good = def.check ? def.check(saved) : saved;
      if (good) return good;
    }
  } catch {
    // Unreadable or blocked: the tool starts as new.
  }
  return def.initial(lang);
}
export function writeTool(id, state) {
  try {
    localStorage.setItem(keyOf(id), JSON.stringify({ v: 1, state }));
    return true;
  } catch {
    return false;
  }
}

// Texts kept beside the tools: Turkish, and English for every other language.
// `w(key)` gives a word; `w.lang` is the language the words come in ("tr" or "en"), `w.site` the site's own.
export function useWords(words) {
  const { lang } = useI18n();
  const come = useWordsOf();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => Object.assign((key, vars) => {
    const found = words[key];
    const text = (Array.isArray(found) ? pick(found, lang) : found) ?? key;
    return vars ? text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "") : text;
  }, { lang: lang === "tr" ? "tr" : "en", site: lang }), [words, lang, come]);
}

export const useViewer = () => usePair().room?.role === "view";

export default function useTool(def, own = null) {
  const { lang, locale, dir } = useI18n();
  const w = useWords(def.words);
  const watching = useViewer();
  const [, draw] = useReducer((n) => n + 1, 0);
  const store = useRef(null);
  const fresh = (state) => ({ state, past: [], future: [], last: null, full: false });
  if (!store.current) store.current = fresh(watching ? def.initial(lang) : readTool(def, lang));
  const timer = useRef(null);
  // A screen that only watches shows the lesson's contents (without the answers); they are never
  // written over what this device had made itself, which comes back when it may take part again.
  const watched = useRef(watching);
  if (watched.current !== watching) {
    clearTimeout(timer.current);
    if (watching) writeTool(def.id, store.current.state);
    store.current = fresh(watching ? def.initial(lang) : readTool(def, lang));
    watched.current = watching;
  }

  const keep = useCallback(() => {
    clearTimeout(timer.current);
    if (watched.current) return;
    timer.current = setTimeout(() => {
      const full = !writeTool(def.id, store.current.state);
      if (full !== store.current.full) {
        store.current.full = full;
        draw();
      }
    }, 200);
  }, [def]);

  const put = useCallback((next) => {
    store.current.state = next;
    keep();
    draw();
  }, [keep]);

  const act = useCallback((action, value) => {
    const s = store.current;
    const next = def.reduce(s.state, action, value);
    if (!next || next === s.state) return;
    if (!def.quiet?.includes(action)) {
      // A drag, or a word being typed, is one step back and not fifty.
      const now = Date.now();
      if (!(s.last && s.last.action === action && now - s.last.at < 700)) s.past = [...s.past.slice(1 - STEPS), s.state];
      s.last = { action, at: now };
      s.future = [];
    }
    put(next);
  }, [def, put]);

  const step = useCallback((from, to) => {
    const s = store.current;
    if (!s[from].length) return;
    const next = s[from][s[from].length - 1];
    s[from] = s[from].slice(0, -1);
    s[to] = [...s[to], s.state];
    s.last = null;
    put(next);
  }, [put]);
  const undo = useCallback(() => step("past", "future"), [step]);
  const redo = useCallback(() => step("future", "past"), [step]);
  // Other contents altogether (a saved work, a file, an example); can be undone.
  const replace = useCallback((next) => {
    const good = def.check ? def.check(next) : next;
    if (!good) return false;
    const s = store.current;
    s.past = [...s.past.slice(1 - STEPS), s.state];
    s.future = [];
    s.last = null;
    put(good);
    return true;
  }, [def, put]);
  const reset = useCallback(() => replace(def.initial(lang)), [def, lang, replace]);

  // Closing the page or the tool right after a change still keeps it.
  useEffect(() => {
    const now = () => {
      clearTimeout(timer.current);
      if (!watched.current) writeTool(def.id, store.current.state);
    };
    window.addEventListener("pagehide", now);
    return () => {
      window.removeEventListener("pagehide", now);
      now();
    };
  }, [def]);

  const { state } = store.current;
  const take = (found) => {
    const good = def.check ? def.check(found) : found;
    if (good) put(good);
  };
  // What only the teacher's devices get goes by another name; the server never hands it to a
  // screen that only watches.
  useMirror(def.secret && !watching ? `priv:${def.id}` : `tool:${def.id}`, watching ? null : state, (found) => { if (found) take(found); });
  const shown = def.secret && !watching ? JSON.stringify(def.view(state)) : null;
  useEffect(() => {
    if (shown) publish(`tool:${def.id}`, JSON.parse(shown));
  }, [def, shown]);

  const controls = () => (watching ? [] : def.controls ? def.controls(store.current.state, w, own?.session).filter(Boolean) : []);
  useRemoteTool(def.id, (action, value) => { if (!own?.run(action, value)) act(action, value); }, controls);

  return useMemo(() => ({
    id: def.id, def, state, act, w, lang, locale, dir, watching, controls: controls(), undo, redo, reset, replace, full: store.current.full,
    canUndo: store.current.past.length > 0, canRedo: store.current.future.length > 0,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [def, state, act, w, lang, locale, dir, watching, undo, redo, reset, replace, store.current.full, store.current.past.length, store.current.future.length, own?.session]);
}
