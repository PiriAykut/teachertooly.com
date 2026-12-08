import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { api, getAccount, isFull, useAccount } from "../account";
import { getPair, pairRequest, usePair } from "../pair";

// What a teacher's account keeps per class and day: attendance and the aquarium (`kind`,
// the /api/<kind>/* addresses). It is reached in one of two ways (a "source"): signed in on
// this device, or through the pairing, when a teacher connected this board and it has no
// sign-in of its own. This browser keeps a copy per source, and what could not be sent (no
// connection) waits here until it can.
export const accountSource = (id, kind) => ({
  kind,
  key: String(id),
  own: true,
  alive: () => getAccount().user?.id === id,
  call: (action, body) => api(`/${kind}/${action}`, body),
});
const pairSource = (room, kind) => ({
  kind,
  key: `pair-${room}`,
  own: false,
  alive: () => getPair().room?.id === room,
  call: (action, body) => pairRequest(kind, { action, ...body }),
});

export function useDaySource(kind) {
  const { user } = useAccount();
  const { room } = usePair();
  const id = user?.id ?? null;
  // A connected board belongs to whoever connected it, signed in here or not.
  const through = room && (room.manager || !id) ? room.id : null;
  return useMemo(() => (through ? pairSource(through, kind) : id ? accountSource(id, kind) : null), [id, through, kind]);
}

const listeners = new Set();
const historyKey = (source) => `ftt-${source.kind}-history-${source.key}`;
const waitingKey = (source) => `ftt-${source.kind}-waiting-${source.key}`;
// A removal without a date is every day of the class.
const idOf = (day) => `${day.class_id}|${day.date ?? "*"}`;
const apply = (days, id, day) => {
  if (!day.remove) days.set(id, day);
  else if (day.date) days.delete(id);
  else for (const key of [...days.keys()]) if (key.startsWith(`${day.class_id}|`)) days.delete(key);
};
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Full or blocked storage: it is only not remembered.
  }
  listeners.forEach((listener) => listener());
};
// `account` and `klass` are only known through a pairing: whose it is, and which class.
// `at` is when the account was last read.
const stored = (source) => ({ days: [], account: null, klass: null, at: 0, ...read(historyKey(source), {}) });

const nothing = { days: new Map(), waiting: new Set(), linked: false, account: null, klass: null, at: 0 };
const cache = new Map();
const snapshot = (source) => {
  if (!source) return nothing;
  const name = historyKey(source);
  const key = `${localStorage.getItem(name)}\n${localStorage.getItem(waitingKey(source))}`;
  if (cache.get(name)?.key !== key) {
    const history = stored(source);
    const days = new Map(history.days.map((day) => [idOf(day), day]));
    const waiting = read(waitingKey(source), {});
    for (const [id, day] of Object.entries(waiting)) apply(days, id, day);
    const value = { days, waiting: new Set(Object.keys(waiting)), linked: source.own || Boolean(history.account), account: history.account, klass: history.klass, at: history.at };
    cache.set(name, { key, value });
  }
  return cache.get(name).value;
};

const sending = new Set();
const latest = new Map(); // kind → the source in use
async function flush(source) {
  const name = waitingKey(source);
  if (sending.has(name)) return;
  sending.add(name);
  try {
    for (;;) {
      const [id, day] = Object.entries(read(name, {}))[0] ?? [];
      if (!id || !source.alive()) break;
      try {
        await source.call(day.remove ? "delete" : "save", day);
      } catch (error) {
        // What the account refuses is not retried; anything else waits for later.
        // Without Pro it stays on this device only.
        if (!["bad_request", "full", "pro_required"].includes(error.error)) break;
      }
      const history = stored(source);
      const days = new Map(history.days.map((item) => [idOf(item), item]));
      apply(days, id, day);
      write(historyKey(source), { ...history, days: [...days.values()] });
      const waiting = read(name, {});
      // Changed again while it was being sent: the newer one stays in the queue.
      if (JSON.stringify(waiting[id]) === JSON.stringify(day)) delete waiting[id];
      write(name, waiting);
    }
  } finally {
    sending.delete(name);
  }
}

async function pull(source, classId) {
  latest.set(source.kind, source);
  await flush(source);
  // Without Pro the account's records are not brought over what is marked here.
  if (source.own && !isFull()) return;
  try {
    const data = await source.call("list", { class_id: classId });
    if (!source.alive()) return;
    write(historyKey(source), { days: data.days, account: data.account ?? null, klass: data.class ?? null, at: Date.now() });
  } catch {
    // Offline: this browser's copy is used.
  }
}

export const saveDay = (source, day) => {
  latest.set(source.kind, source);
  const waiting = read(waitingKey(source), {});
  // Emptying a class replaces whatever of it was still waiting; the order of the rest is kept.
  for (const id of Object.keys(waiting)) {
    if (id === idOf(day) || (day.remove && !day.date && id.startsWith(`${day.class_id}|`))) delete waiting[id];
  }
  write(waitingKey(source), { ...waiting, [idOf(day)]: day });
  flush(source);
};
export const removeDay = (source, classId, date) => saveDay(source, { class_id: classId, ...(date ? { date } : {}), remove: true });

if (typeof window !== "undefined") window.addEventListener("online", () => latest.forEach(flush));

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// { days: Map("classId|date" → day), waiting: those not yet sent, linked: there is an account
// behind it, account, klass, at, loading }. Asks again when `classId` or `refresh` changes.
export function useDayHistory(source, classId = "", refresh = "") {
  const value = useSyncExternalStore(subscribe, () => snapshot(source));
  const [loading, setLoading] = useState(Boolean(source));
  useEffect(() => {
    let current = true;
    setLoading(Boolean(source));
    if (source) pull(source, classId).finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [source, classId, refresh]);
  return useMemo(() => ({ ...value, loading }), [value, loading]);
}
