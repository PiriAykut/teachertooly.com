import { useEffect, useMemo, useSyncExternalStore } from "react";
import { api, getAccount, useAccount } from "../account";
import { getPair, pairRequest, usePair } from "../pair";
import { downloadXlsx, studentTitles, xlsxBytes } from "./classFile";

// Attendance shared by the board tool and the profile page: dates, totals, the Excel files,
// and a signed-in teacher's finished days (/api/attendance/*). A "days" object is
// { "2026-12-07": { "<student line>": "p" | "a" | "l" } }.

export const marks = ["p", "a", "l"];
export const markKey = { p: "at.present", a: "at.absent", l: "at.late" };

export const dayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const fromKey = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const dotted = (key) => key.split("-").reverse().join(".");

// The days' students in the class list's order; anyone since removed comes after.
export const namesOf = (days, list) => [...new Set([...list, ...Object.values(days).flatMap((day) => Object.keys(day))])];

const rateOf = ({ p, a, l }) => (p + a + l ? (p + l) / (p + a + l) : null);
const tally = (values) => values.reduce((sum, mark) => (mark ? { ...sum, [mark]: sum[mark] + 1 } : sum), { p: 0, a: 0, l: 0 });

export function summary(days, names) {
  const dates = Object.keys(days).sort();
  const byDay = dates.map((date) => {
    const totals = tally(names.map((name) => days[date][name]));
    return { date, ...totals, rate: rateOf(totals) };
  });
  const students = names.map((name) => {
    const totals = tally(dates.map((date) => days[date][name]));
    return { name, ...totals, rate: rateOf(totals) };
  });
  const all = byDay.reduce((sum, day) => ({ p: sum.p + day.p, a: sum.a + day.a, l: sum.l + day.l }), { p: 0, a: 0, l: 0 });
  return { dates, byDay, students, ...all, rate: rateOf(all) };
}

export const percent = (rate, locale) => (rate === null ? "—" : new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(rate));

// One row per student, one column per day (dd.mm.yyyy); several days also get totals.
export async function downloadAttendance({ days, names, className, label, lang, locale, t }) {
  const { dates, students } = summary(days, names);
  const [numberTitle, nameTitle] = studentTitles(lang);
  const totals = dates.length > 1;
  const rows = [[numberTitle, nameTitle, ...dates.map(dotted), ...(totals ? [t("at.present"), t("at.absent"), t("at.late"), t("at.rate")] : [])]];
  for (const student of students) {
    const [, number = "", name = student.name] = student.name.match(/^(\d+)\s+(.+)$/) ?? [];
    rows.push([number, name, ...dates.map((date) => (days[date][student.name] ? t(markKey[days[date][student.name]]) : "")),
      ...(totals ? [student.p, student.a, student.l, percent(student.rate, locale)] : [])]);
  }
  const widths = [14, 32, ...dates.map(() => 12), ...(totals ? [8, 8, 8, 12] : [])];
  const file = [t("tool.attendance"), className, label].filter(Boolean).join(" - ").replace(/[\\/:*?"<>|]+/g, "-");
  downloadXlsx(`${file}.xlsx`, await xlsxBytes(rows, widths, 2));
}

// The finished days kept with a teacher's account. They are reached in one of two ways (a
// "source"): signed in on this device, or through the pairing, when a teacher connected this
// board and it has no sign-in of its own. This browser keeps a copy per source, and what
// could not be sent (no connection) waits here until it can.
export const accountSource = (id) => ({
  key: String(id),
  own: true,
  alive: () => getAccount().user?.id === id,
  call: (action, body) => api(`/attendance/${action}`, body),
});
const pairSource = (room) => ({
  key: `pair-${room}`,
  own: false,
  alive: () => getPair().room?.id === room,
  call: (action, body) => pairRequest("attendance", { action, ...body }),
});

export function useAttendanceSource() {
  const { user } = useAccount();
  const { room } = usePair();
  const id = user?.id ?? null;
  // A connected board belongs to whoever connected it, signed in here or not.
  const through = room && (room.manager || !id) ? room.id : null;
  return useMemo(() => (through ? pairSource(through) : id ? accountSource(id) : null), [id, through]);
}

const listeners = new Set();
const historyKey = (source) => `ftt-attendance-history-${source.key}`;
const waitingKey = (source) => `ftt-attendance-waiting-${source.key}`;
const idOf = (day) => `${day.class_id}|${day.date}`;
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
const stored = (source) => ({ days: [], account: null, klass: null, ...read(historyKey(source), {}) });

const nothing = { days: new Map(), waiting: new Set(), linked: false, account: null, klass: null };
const cache = new Map();
const snapshot = (source) => {
  if (!source) return nothing;
  const key = `${localStorage.getItem(historyKey(source))}\n${localStorage.getItem(waitingKey(source))}`;
  if (cache.get(source.key)?.key !== key) {
    const history = stored(source);
    const days = new Map(history.days.map((day) => [idOf(day), day]));
    const waiting = read(waitingKey(source), {});
    for (const [id, day] of Object.entries(waiting)) {
      if (day.remove) days.delete(id);
      else days.set(id, day);
    }
    const value = { days, waiting: new Set(Object.keys(waiting)), linked: source.own || Boolean(history.account), account: history.account, klass: history.klass };
    cache.set(source.key, { key, value });
  }
  return cache.get(source.key).value;
};

let sending = false;
let latest = null;
async function flush() {
  const source = latest;
  if (!source || sending) return;
  sending = true;
  try {
    for (;;) {
      const [id, day] = Object.entries(read(waitingKey(source), {}))[0] ?? [];
      if (!id || !source.alive()) break;
      try {
        await source.call(day.remove ? "delete" : "save", day);
      } catch (error) {
        // What the account refuses is not retried; anything else waits for later.
        if (error.error !== "bad_request" && error.error !== "full") break;
      }
      const history = stored(source);
      const others = history.days.filter((item) => idOf(item) !== id);
      write(historyKey(source), { ...history, days: day.remove ? others : [...others, day] });
      const waiting = read(waitingKey(source), {});
      // Changed again while it was being sent: the newer one stays in the queue.
      if (JSON.stringify(waiting[id]) === JSON.stringify(day)) delete waiting[id];
      write(waitingKey(source), waiting);
    }
  } finally {
    sending = false;
  }
}

async function pull(source, classId) {
  latest = source;
  await flush();
  try {
    const data = await source.call("list", { class_id: classId });
    if (!source.alive()) return;
    write(historyKey(source), { days: data.days, account: data.account ?? null, klass: data.class ?? null });
  } catch {
    // Offline: this browser's copy is used.
  }
}

export const saveToAccount = (source, day) => {
  latest = source;
  write(waitingKey(source), { ...read(waitingKey(source), {}), [idOf(day)]: day });
  flush();
};
export const removeFromAccount = (source, classId, date) => saveToAccount(source, { class_id: classId, date, remove: true });

if (typeof window !== "undefined") window.addEventListener("online", flush);

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// { days: Map("classId|date" → day), waiting: those not yet sent, linked: there is an account
// behind it, account, klass }. Asks again when `classId` or `refresh` changes.
export function useAttendanceHistory(source, classId = "", refresh = "") {
  const value = useSyncExternalStore(subscribe, () => snapshot(source));
  useEffect(() => {
    if (source) pull(source, classId);
  }, [source, classId, refresh]);
  return value;
}
