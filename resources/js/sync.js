import { api, getAccount, isFull, setSyncState } from "./account";
import { setTheme } from "./theme";

// Local first: everything is saved on the device as it always was, and for a signed-in
// teacher it is brought in step with the account quietly in the background. Without a
// connection (or while the API is down) changes simply wait here. Each group is a handful of
// localStorage entries stored on the server as one document. Class lists sync by themselves
// (hooks/useClassList.js); the board itself stays on the device.

const groups = {
  settings: ["ftt-language", "ftt-theme", "ftt-dock-side", "ftt-dock-tools", "ftt-dock-tools-lab", "ftt-dock-tools-studio", "ftt-alarms"],
  classroom: ["ftt-attendance", "ftt-timetable", "ftt-lessonflow", "ftt-aquarium", "ftt-badges", "ftt-chart", "ftt-mathpad", "ftt-slides", "ftt-word", "ftt-excel"],
  games: ["ftt-crossword", "ftt-wordsearch", "ftt-hangman", "ftt-flashcards", "ftt-matching", "ftt-bingo", "ftt-wordwheel", "ftt-namecity", "ftt-categoryquiz"],
};

const snapshot = (keys) => JSON.stringify(Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)])));
const isEmpty = (text) => Object.values(JSON.parse(text)).every((value) => value === null);
// Puts the account's copy on this device and tells the open page, without reloading it.
const apply = (text) => {
  const changed = [];
  for (const [key, value] of Object.entries(JSON.parse(text))) {
    if (localStorage.getItem(key) === value) continue;
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    changed.push(key);
  }
  if (!changed.length) return;
  const theme = localStorage.getItem("ftt-theme");
  if (changed.includes("ftt-theme") && theme) setTheme(theme);
  window.dispatchEvent(new CustomEvent("ftt-synced", { detail: changed }));
};
const readMeta = () => {
  try {
    return JSON.parse(localStorage.getItem("ftt-sync")) ?? {};
  } catch {
    return {};
  }
};

let running = false;

export async function syncNow() {
  const { token, user } = getAccount();
  if (!token || !user || !isFull(user) || running || navigator.onLine === false) return;
  running = true;
  setSyncState("syncing");
  const meta = readMeta();
  try {
    for (const [name, keys] of Object.entries(groups)) {
      if (Array.isArray(user.sync_keys) && !user.sync_keys.includes(name)) continue;
      const remote = await api("/sync/get", { key: name }).then((answer) => answer.document).catch((error) => {
        if (error.error === "not_found") return null;
        throw error;
      });
      // Signed out (or in as someone else) while waiting.
      if (getAccount().token !== token) return;
      const local = snapshot(keys);
      const last = meta[name];
      // Changed here since the last sync: these changes are not to be lost.
      const dirty = last ? local !== last.snapshot : !isEmpty(local);

      if (remote && remote.version !== last?.version && !(last && dirty)) {
        // Newer on the server and nothing waiting here (or a device signing in anew).
        apply(remote.data);
        meta[name] = { version: remote.version, snapshot: remote.data };
      } else if (dirty || (remote && remote.version !== last?.version)) {
        try {
          const { document } = await api("/sync/save", { key: name, data: local, base_version: remote?.version ?? 0 });
          meta[name] = { version: document.version, snapshot: local };
        } catch (error) {
          // Another device saved in between: the next round sees its version.
          if (error.error !== "conflict") throw error;
        }
      }
      localStorage.setItem("ftt-sync", JSON.stringify(meta));
    }
    setSyncState("synced");
  } catch {
    setSyncState("offline");
  } finally {
    running = false;
  }
}

// Sync when the site opens, then every little while, when the connection comes back and
// when the tab is left or returned to.
export function startSync() {
  if (!getAccount().token) return () => {};
  syncNow();
  const timer = setInterval(syncNow, 20000);
  window.addEventListener("online", syncNow);
  document.addEventListener("visibilitychange", syncNow);
  return () => {
    clearInterval(timer);
    window.removeEventListener("online", syncNow);
    document.removeEventListener("visibilitychange", syncNow);
  };
}
