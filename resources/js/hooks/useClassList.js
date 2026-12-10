import { useSyncExternalStore } from "react";
import { accountsEnabled, api, getAccount, useAccount, isFull, proWarning } from "../account";

// One class list for every tool (Name Picker, Group Maker), remembered on this device.
// Editing it in one open panel updates the others straight away.
const storageKey = "ftt-names";
const listeners = new Set();

let current = (() => {
  try {
    return localStorage.getItem(storageKey) || "";
  } catch {
    return "";
  }
})();

const setClassList = (value) => {
  current = value;
  try {
    localStorage.setItem(storageKey, value);
  } catch {
    // Private mode or full storage: the list simply isn't remembered.
  }
  listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// A signed-in teacher's own classes: each has a name and its students. Unlike the working
// list above (which the tools edit, and which the free plan clears when the page is
// closed) they are kept with the account on the server (/api/classes/list and /save), so they
// are there on every device. This browser keeps a copy per account, so the page works at
// once and a shared classroom computer never shows one teacher's classes to another.
// One class is the active one: its students are what the board starts from.
const rosterKey = (user) => `ftt-roster-${user.id}`;
const empty = { classes: [], active: null };
const newId = () => Math.random().toString(36).slice(2, 10);
const readRoster = (user) => {
  try {
    const raw = user ? localStorage.getItem(rosterKey(user)) : null;
    if (!raw) return empty;
    // Before there were several classes, the one list was kept as plain text.
    if (!raw.trimStart().startsWith("{")) return { classes: [{ id: "first", name: "", names: raw }], active: "first" };
    const data = JSON.parse(raw);
    const classes = Array.isArray(data.classes) ? data.classes.filter((item) => item && typeof item.names === "string") : [];
    return { classes, active: classes.some((item) => item.id === data.active) ? data.active : classes[0]?.id ?? null };
  } catch {
    return empty;
  }
};
// One snapshot per change, so React sees the same object until something is saved.
let rosterCache = { key: null, raw: null, value: empty };
const rosterOf = (user) => {
  let raw = null;
  try {
    raw = user ? localStorage.getItem(rosterKey(user)) : null;
  } catch {
    // Blocked storage: no classes.
  }
  const key = user ? rosterKey(user) : null;
  if (rosterCache.key !== key || rosterCache.raw !== raw) rosterCache = { key, raw, value: readRoster(user) };
  return rosterCache.value;
};
// Sends the classes to the account, a moment after the last change. Until the account has
// them they are marked as waiting, so they survive being offline and closing the page.
const waitingKey = (user) => `ftt-roster-waiting-${user.id}`;
const isWaiting = (user) => localStorage.getItem(waitingKey(user)) !== null;
let pushTimer = null;
const sendRoster = async (user) => {
  if (getAccount().user?.id !== user.id) return;
  // Without Pro the classes stay on this device, until the page is closed.
  if (!isFull(getAccount().user)) {
    localStorage.removeItem(waitingKey(user));
    return proWarning();
  }
  const mark = localStorage.getItem(waitingKey(user));
  const { classes, active } = rosterOf(user);
  try {
    await api("/classes/save", { classes, active });
  } catch (error) {
    // No connection: try again later. Anything the account refuses is not retried.
    if (error.error === "offline" || error.error === "too_many") return;
  }
  if (localStorage.getItem(waitingKey(user)) === mark) localStorage.removeItem(waitingKey(user));
};
const pushRoster = (user) => {
  try {
    localStorage.setItem(waitingKey(user), `${Date.now()}-${newId()}`);
  } catch {
    // Not remembered: it is still sent now.
  }
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => sendRoster(user), 600);
};
const flushRoster = () => {
  const { user } = getAccount();
  if (user && navigator.onLine !== false && isWaiting(user)) sendRoster(user);
};
const writeRoster = (user, roster, push = true) => {
  try {
    if (roster.classes.length) localStorage.setItem(rosterKey(user), JSON.stringify(roster));
    else localStorage.removeItem(rosterKey(user));
  } catch {
    // Not remembered.
  }
  listeners.forEach((listener) => listener());
  if (push) pushRoster(user);
};
// Brings the account's classes into this browser. Classes made here before they were
// kept on the server (and none there yet) are sent up instead.
async function pullRoster() {
  const { user } = getAccount();
  if (!user || !isFull(user)) return;
  // Changes still waiting here go up first; the server's older copy must not replace them.
  if (isWaiting(user)) return sendRoster(user);
  try {
    const server = await api("/classes/list");
    if (getAccount().user?.id !== user.id) return;
    if (server.version > 0) writeRoster(user, { classes: server.classes, active: server.active }, false);
    else if (rosterOf(user).classes.length) pushRoster(user);
  } catch {
    // Offline: this browser's copy is used.
  }
}
const activeOf = (roster) => roster.classes.find((item) => item.id === roster.active) ?? null;

// Signing in on a board with no names on it puts the teacher's active class there.
if (accountsEnabled) {
  const fill = () => {
    const names = activeOf(rosterOf(getAccount().user))?.names;
    if (names && !current.trim()) setClassList(names);
  };
  fill();
  pullRoster().then(fill);
  window.addEventListener("online", flushRoster);
  setInterval(flushRoster, 20000);
  window.addEventListener("ftt-signed-in", () => {
    fill();
    pullRoster().then(fill);
  });
}

export function useRoster() {
  const { user } = useAccount();
  const roster = useSyncExternalStore(subscribe, () => rosterOf(user));
  const active = activeOf(roster);
  const change = (next) => user && writeRoster(user, next);
  return {
    enabled: accountsEnabled,
    signedIn: Boolean(user),
    classes: roster.classes,
    active,
    // The active class's students, as the tools know them.
    saved: active?.names ?? null,
    // Saves the names into the active class (making a first class when there is none).
    save: (text) => {
      if (active) change({ ...roster, classes: roster.classes.map((item) => (item.id === active.id ? { ...item, names: text } : item)) });
      else change({ classes: [{ id: newId(), name: "", names: text }], active: null });
    },
    load: () => active && setClassList(active.names),
    // A new class, with its students if they are already written (the "new class" page).
    add: (name, names = "") => {
      const id = newId();
      change({ classes: [...roster.classes, { id, name, names }], active: roster.active ?? id });
      return id;
    },
    update: (id, patch) => change({ ...roster, classes: roster.classes.map((item) => (item.id === id ? { ...item, ...patch } : item)) }),
    // Several classes changed in one step ({ [id]: patch }), e.g. a student moved from one
    // class to another. The board follows when its own class's students change.
    apply: (patches) => {
      const classes = roster.classes.map((item) => (patches[item.id] ? { ...item, ...patches[item.id] } : item));
      change({ ...roster, classes });
      const onBoard = classes.find((item) => item.id === roster.active);
      if (onBoard && patches[onBoard.id]?.names !== undefined) setClassList(onBoard.names);
    },
    remove: (id) => {
      const classes = roster.classes.filter((item) => item.id !== id);
      change({ classes, active: roster.active === id ? classes[0]?.id ?? null : roster.active });
    },
    // Makes a class the board's class and puts its students on the board; `patch` saves
    // changes to that class in the same step.
    use: (id, patch = {}) => {
      const found = roster.classes.find((item) => item.id === id);
      if (!found) return;
      const next = { ...found, ...patch };
      change({ classes: roster.classes.map((item) => (item.id === id ? next : item)), active: id });
      setClassList(next.names);
    },
  };
}

export const parseNames = (text) => text.split("\n").map((name) => name.trim()).filter(Boolean);

// A student's line is "number name" when the teacher gave a school number (as the Excel
// import writes it), otherwise just the name.
export const splitStudent = (line) => {
  const found = line.trim().match(/^(\d+)\s+(.+)$/s);
  return found ? { no: found[1], name: found[2].trim() } : { no: "", name: line.trim() };
};
export const joinStudent = ({ no, name }) => (no ? `${no} ${name.trim()}` : name.trim());

export default function useClassList() {
  const names = useSyncExternalStore(subscribe, () => current);
  return [names, setClassList];
}
