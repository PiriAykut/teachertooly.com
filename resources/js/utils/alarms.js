import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { startEffect } from "./sounds";

// The clock's alarms, kept on this device. Each one rings at its time of day, every day or
// only on school days, with the sound the teacher picked. The board listens all the time
// (not only while the clock is open), rings for a short while and then falls silent.

const storageKey = "ftt-alarms";
const listeners = new Set();
export const alarmSounds = ["ring", "dingdong", "westminster", "bell", "gong", "whistle", "timeup", "attention"];
// How long an alarm rings before it stops by itself.
export const RING_SECONDS = 20;

const read = () => {
  try {
    const list = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(list) ? list.filter((item) => item && /^\d\d:\d\d$/.test(item.time)) : [];
  } catch {
    return [];
  }
};
let current = read();

const write = (list) => {
  current = [...list].sort((a, b) => a.time.localeCompare(b.time));
  try {
    localStorage.setItem(storageKey, JSON.stringify(current));
  } catch {
    // Not remembered.
  }
  listeners.forEach((listener) => listener());
};
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
// Sync brought them from the account.
window.addEventListener("ftt-synced", () => {
  current = read();
  listeners.forEach((listener) => listener());
});
// Another tab changed them.
window.addEventListener("storage", (event) => {
  if (event.key === storageKey) {
    current = read();
    listeners.forEach((listener) => listener());
  }
});

export function useAlarms() {
  const alarms = useSyncExternalStore(subscribe, () => current);
  return {
    alarms,
    add: (alarm) => write([...current, { id: Math.random().toString(36).slice(2, 9), on: true, days: "all", sound: "ring", label: "", ...alarm }]),
    update: (id, patch) => write(current.map((item) => (item.id === id ? { ...item, ...patch } : item))),
    remove: (id) => write(current.filter((item) => item.id !== id)),
  };
}

const pad = (n) => String(n).padStart(2, "0");
const timeOf = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;
const dueOn = (alarm, date) => alarm.on && (alarm.days !== "school" || (date.getDay() >= 1 && date.getDay() <= 5));

// The next alarm from now (today or tomorrow), for the clock's caption.
export function nextAlarm(alarms, now = new Date()) {
  const minutes = now.getHours() * 60 + now.getMinutes();
  let best = null;
  for (let day = 0; day < 8 && !best; day += 1) {
    const date = new Date(now);
    date.setDate(now.getDate() + day);
    const options = alarms.filter((alarm) => dueOn(alarm, date))
      .map((alarm) => ({ alarm, at: Number(alarm.time.slice(0, 2)) * 60 + Number(alarm.time.slice(3)) }))
      .filter(({ at }) => day > 0 || at > minutes)
      .sort((a, b) => a.at - b.at);
    if (options.length) best = { ...options[0].alarm, day };
  }
  return best;
}

// Watches the time and rings. Returns the alarm ringing now (or null) and a way to silence it.
export function useAlarmRinger() {
  const { alarms } = useAlarms();
  const [ringing, setRinging] = useState(null);
  const fired = useRef(new Set());
  const loop = useRef(null);
  const cutoff = useRef(null);
  const sound = useRef(null);

  // Silences at once: the sound playing now is cut, not left to finish.
  const stop = () => {
    clearTimeout(loop.current);
    clearTimeout(cutoff.current);
    sound.current?.stop();
    sound.current = null;
    setRinging(null);
  };

  useEffect(() => {
    const check = () => {
      const now = new Date();
      const time = timeOf(now);
      const due = alarms.find((alarm) => alarm.time === time && dueOn(alarm, now));
      if (!due) return;
      const key = `${due.id}-${now.toDateString()}-${time}`;
      if (fired.current.has(key)) return;
      fired.current.add(key);
      stop();
      // Each sound plays to its end, then again after a short pause; after RING_SECONDS
      // everything stops, even in the middle of a sound.
      const ring = () => {
        sound.current = startEffect(alarmSounds.includes(due.sound) ? due.sound : "bell");
        loop.current = setTimeout(ring, ((sound.current.length || 2) + 0.4) * 1000);
      };
      setRinging(due);
      ring();
      cutoff.current = setTimeout(stop, RING_SECONDS * 1000);
    };
    check();
    const id = setInterval(check, 1000);
    return () => clearInterval(id);
  }, [alarms]);

  useEffect(() => () => {
    clearTimeout(loop.current);
    clearTimeout(cutoff.current);
    sound.current?.stop();
  }, []);

  return { ringing, stop };
}
