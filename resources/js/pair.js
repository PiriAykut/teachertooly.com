import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { accountsEnabled, api, apiRaw, apiResponse, apiUpload, getAccount } from "./account";
import { cachedFile, keepFile } from "./utils/files";
import { moduleTools } from "./modules/registry";
import { getVisibility, refreshVisibility } from "./modules/visibility";

// Paired devices see the same screen. What is shared is a set of key/value entries (a
// note, a panel's place, the timer…): each device sends what it changes at once and receives
// what the others changed. The last change of an entry wins.

const MAX_VALUE = 1400000;

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Paired for this visit only.
  }
};

// This device's own identity; the secret proves later calls come from it.
const device = () => {
  let found = read("ftt-device");
  if (!found) {
    const random = () => [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, "0")).join("");
    found = { id: random(), secret: random() + random() };
    write("ftt-device", found);
  }
  return { device_id: found.id, secret: found.secret };
};
const platform = () => navigator.userAgentData?.platform || navigator.platform || "browser";
// The name the user gave this device. A web page cannot read the computer's own name.
export const getDeviceName = () => read("ftt-device-name") ?? "";
export const setDeviceName = (name) => {
  write("ftt-device-name", name || null);
  return refreshPair();
};
export const deviceTitle = () => getDeviceName() || platform();

// The one answer to "is this device paired?", for the board and the pairing page alike. Only
// having a code is not, and neither is a managed device that has been switched off.
export const isPaired = (room) => Boolean(room) && (!room.is_owner || (room.targets ?? []).some((row) => !row.managed || row.active));

// `paused`: still paired, but this device neither sends nor receives for now.
let state = { room: accountsEnabled ? read("ftt-pair") : null, online: true, live: false, paused: read("ftt-pair-paused") === true };
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};
export const getPair = () => state;
export const watchPair = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const usePair = () => useSyncExternalStore(watchPair, getPair);

// What the room holds, as JSON text per key; `outbox` is not sent yet.
const values = new Map();
const outbox = new Map();
const subscribers = new Set();
const readiness = new Set();
let since = 0;
let ready = false;
let clockOffset = 0;
let timer = null;
let busy = false;
// Counts fresh starts, so an answer to a call made before one is dropped.
let generation = 0;
// Resuming: this device's screen replaces what the room holds, instead of the reverse.
let takeover = false;
let boardTakeover = false;

// With WebSocket turned on (by the site's admin) the server says when there is something new,
// and what changes here is sent at once. Without it, or if it drops, the device keeps asking.
let socket = null;
let socketRetry = 0;
let lastTick = 0;
// A call already on its way is not pushed back, so steady changes (a drag) still go out.
let hurried = false;
// When something was last shared: while the room is in use it is asked more often.
let lastChange = 0;
let again = false;
function closeSocket() {
  const old = socket;
  socket = null;
  old?.close();
  if (state.live) set({ live: false });
}
// Asks the server soon, leaving a short gap between calls.
const GAP = 200;
function soon() {
  if (busy) {
    again = true;
    return;
  }
  if (hurried) return;
  clearTimeout(timer);
  hurried = true;
  // Changes made in the same moment go together.
  timer = setTimeout(tick, Math.max(30, GAP - (Date.now() - lastTick)));
}
function followSocket(url) {
  if (!url || typeof WebSocket === "undefined") {
    closeSocket();
    return;
  }
  if (socket || Date.now() < socketRetry) return;
  let next;
  try {
    next = new WebSocket(url);
  } catch {
    socketRetry = Date.now() + 10000;
    return;
  }
  socket = next;
  next.onopen = () => next.send(JSON.stringify(device()));
  next.onmessage = ({ data }) => {
    if (socket !== next) return;
    const message = JSON.parse(data);
    if (message.ready) set({ live: true });
    else if (message.seq > since) soon();
  };
  next.onclose = () => {
    if (socket !== next) return;
    socket = null;
    socketRetry = Date.now() + 5000;
    if (state.live) set({ live: false });
    soon();
  };
}

export const isReady = () => Boolean(state.room) && !state.paused && ready;
// True once after resuming: the board in view is the one to share.
export const takeBoard = () => {
  const found = boardTakeover;
  boardTakeover = false;
  return found;
};
// The server's clock, so both devices count a timer down to the same moment.
export const serverNow = () => Date.now() + clockOffset;
export const has = (key) => values.has(key);
export const cached = (key) => {
  const text = values.get(key);
  return text === undefined || text === null ? text : JSON.parse(text);
};
export const keys = () => [...values.keys()];
const encode = (value) => (value === null ? null : JSON.stringify(value));

export function publish(key, value) {
  if (!isReady() || state.room.role === "view") return;
  const text = encode(value);
  if (values.get(key) === text || (text === null && !values.has(key))) return;
  // Too large to share (a very big picture): it stays on this device.
  if (text && text.length > MAX_VALUE) return;
  values.set(key, text);
  outbox.set(key, text);
  lastChange = Date.now();
  // Not while the server cannot be reached: the retry sends it.
  if (state.online) soon();
}
// Notes how this device holds a value it received, without sending it back.
export function adopt(key, value) {
  if (!outbox.has(key)) values.set(key, encode(value));
}
// Runs each time the room has been read from the start.
export function onReady(listener) {
  readiness.add(listener);
  return () => readiness.delete(listener);
}
export function onRemote(subscriber) {
  subscribers.add(subscriber);
  return () => subscribers.delete(subscriber);
}

const reset = () => {
  closeSocket();
  values.clear();
  outbox.clear();
  since = 0;
  ready = false;
  takeover = false;
  boardTakeover = false;
  generation += 1;
};

// A device that joins takes the other device's lists and settings while paired. What it had
// is put aside first and comes back when it leaves.
const toolKeys = ["aquarium", "attendance", "badges", "bingo", "calendar", "categoryquiz", "chart", "classroom", "crossword", "day", "flashcards", "hangman", "lessonflow", "matching", "mathpad", "metronome", "namecity", "names", "pdfviewer", "picturereveal", "puzzle", "puzzle-pic", "randomnames", "slides", "word", "excel", "table", "timetable", "weather-place", "wordsearch", "wordwheel"].map((name) => `ftt-${name}`).concat(moduleTools.map(({ id }) => `ftt-t-${id}`));
function keepOwn(room) {
  const kept = read("ftt-pair-backup");
  if (room && !room.is_owner && !kept) {
    write("ftt-pair-backup", Object.fromEntries(toolKeys.map((key) => [key, localStorage.getItem(key)])));
  } else if (!room && kept) {
    for (const [key, value] of Object.entries(kept)) {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    }
    write("ftt-pair-backup", null);
  }
}

function takeRoom(room) {
  try {
    keepOwn(room);
  } catch {
    // Blocked or full storage: nothing is put aside.
  }
  if ((room?.id ?? null) !== (state.room?.id ?? null)) {
    reset();
    write("ftt-pair-board", null);
    // A new pairing starts out syncing.
    write("ftt-pair-paused", null);
    set({ paused: false });
  }
  // With nobody left to sync with there is nothing to keep paused.
  if (room && state.paused && !isPaired(room)) {
    write("ftt-pair-paused", null);
    reset();
    takeover = true;
    set({ paused: false });
  }
  write("ftt-pair", room);
  set({ room });
  if (!room) closeSocket();
  clearTimeout(timer);
  if (room) timer = setTimeout(tick, 0);
}

// Other tabs of this browser are the same device, so the server does not send them what
// this tab sent: the tabs tell each other.
const tabs = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("ftt-pair");

// Entries from elsewhere; what this tab has not sent yet stays as it is here.
function receive(entries, silent = false) {
  const changed = [];
  for (const { key, value } of entries) {
    if (outbox.has(key) || values.get(key) === value) continue;
    values.set(key, value);
    changed.push({ key, value: value === null ? null : JSON.parse(value) });
  }
  if (changed.length) lastChange = Date.now();
  if (changed.length && !silent) subscribers.forEach((subscriber) => subscriber(changed));
}

async function tick() {
  clearTimeout(timer);
  hurried = false;
  if (!state.room || state.paused) return;
  if (busy) {
    timer = setTimeout(tick, 300);
    return;
  }
  busy = true;
  const roomId = state.room.id;
  const started = generation;
  lastTick = Date.now();
  again = false;
  const batch = [];
  let size = 0;
  for (const [key, value] of outbox) {
    if (batch.length === 200 || (batch.length && size + (value?.length ?? 0) > 3000000)) break;
    batch.push({ key, value });
    size += value?.length ?? 0;
  }
  const hidden = document.visibilityState === "hidden";
  let wait = hidden ? 5000 : 1000;
  try {
    const data = await api("/pair/sync", { ...device(), device_name: getDeviceName(), room: roomId, since, all: !ready, changes: batch });
    if (state.room?.id !== roomId || generation !== started) return;
    batch.forEach(({ key, value }) => {
      if (outbox.get(key) === value) outbox.delete(key);
    });
    clockOffset = data.now - Date.now();
    since = data.seq;
    const began = !ready && !data.more;
    if (began) ready = true;
    receive(data.changes, takeover);
    if (began) {
      const force = takeover;
      takeover = false;
      boardTakeover = force;
      // Syncing again: sounds may come from here once more.
      publish(awayKey(), null);
      readiness.forEach((listener) => listener(force));
    }
    if (batch.length) tabs?.postMessage({ room: roomId, entries: batch });
    if (!state.online) set({ online: true });
    // The owner changed what this device may do.
    if (data.role && data.role !== state.room.role) {
      const room = { ...state.room, role: data.role };
      write("ftt-pair", room);
      set({ room });
      // It may see other things from now on: everything is read again.
      reset();
      wait = GAP;
      return;
    }
    // The admin switched something on or off: ask which.
    if (Number.isInteger(data.tools) && data.tools > getVisibility().rev) refreshVisibility();
    followSocket(data.socket);
    // The socket brings news, so asking is only a safety net (and says "still here").
    if (state.live) wait = 10000;
    else if (!hidden && Date.now() - lastChange < 20000) wait = 400;
    if (data.more || outbox.size || again) wait = GAP;
  } catch (error) {
    if (error.error === "not_paired") {
      takeRoom(null);
      // Signed in, the account may have another room for this device by now.
      if (getAccount().token) refreshPair().catch(() => {});
    }
    // A manager connected this device, or let it go: learn which room it is in now.
    else if (error.error === "room_changed") await refreshPair().catch(() => {});
    else {
      if (state.online) set({ online: false });
      wait = 3000;
    }
  } finally {
    busy = false;
    if (state.room && !state.paused) {
      clearTimeout(timer);
      hurried = false;
      timer = setTimeout(tick, wait);
    }
  }
}

// While paused nothing reaches this device, so the others stop leaving the sound to it.
const awayKey = () => `sound:away-${state.room.me}`;

// Pausing keeps the pairing. Resuming reads the room quietly, then sends this screen.
export function setPaused(paused) {
  if (!state.room || paused === state.paused) return;
  write("ftt-pair-paused", paused || null);
  clearTimeout(timer);
  closeSocket();
  if (!paused) {
    reset();
    takeover = true;
  } else if (ready && state.room.role !== "view") {
    api("/pair/sync", { ...device(), device_name: getDeviceName(), room: state.room.id, since, changes: [{ key: awayKey(), value: "true" }] }).catch(() => {});
  }
  set({ paused });
  if (!paused) timer = setTimeout(tick, 0);
}

// The body of an answer, saying how much has arrived when its length is known.
async function received(response, onPart) {
  const size = Number(response.headers.get("Content-Length"));
  if (!onPart || !size || !response.body) return new Uint8Array(await response.arrayBuffer());
  const reader = response.body.getReader();
  const pieces = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    pieces.push(value);
    got += value.length;
    onPart(Math.min(1, got / size));
  }
  return new Uint8Array(await new Blob(pieces).arrayBuffer());
}

// The files this room is known to hold, so that each is sent once.
const roomHas = (name) => {
  const kept = read("ftt-room-files");
  return kept?.room === state.room?.id && kept.names.includes(name);
};
const noteRoomFile = (name) => {
  const kept = read("ftt-room-files");
  const names = kept?.room === state.room?.id ? kept.names : [];
  write("ftt-room-files", { room: state.room?.id, names: [name, ...names].slice(0, 40) });
};

// A file another device added to the board. Kept here too, so the board still opens it
// after the pairing ends.
export async function fetchFile(file, onPart) {
  const found = await cachedFile(file);
  if (found) return found;
  if (!state.room) throw { error: "not_paired" };
  const response = await apiResponse("/pair/file", { ...device(), file });
  const type = response.headers.get("Content-Type") ?? "";
  if (!response.ok || type.startsWith("application/json")) throw { error: "not_found" };
  const data = await received(response, onPart);
  await keepFile(file, data);
  noteRoomFile(file);
  return data;
}

// Counts joining, leaving and the like, so a device list asked for before one of them cannot
// arrive late and undo it.
let actions = 0;
const call = async (action, body = {}) => {
  const asked = action === "info" ? actions : ++actions;
  const data = await api(`/pair/${action}`, { ...device(), device_name: getDeviceName(), ...body });
  if (action === "info" && asked !== actions) return state.room;
  takeRoom(data.room);
  return data.room;
};
// A call to another part of the API as this device (live sessions).
export const deviceRequest = (path, body = {}) => api(path, { ...body, ...device() });
export const refreshPair = () => call("info", { title: deviceTitle() });
// A call made as this device that changes nothing about the pairing itself.
export const pairRequest = (action, body = {}) => api(`/pair/${action}`, { ...device(), ...body });
// The same for files; `body` may be a FormData.
export const pairRaw = (action, body = {}, more = {}) => {
  const fields = { ...device(), ...more };
  if (!(body instanceof FormData)) return apiRaw(`/pair/${action}`, { ...body, ...fields });
  Object.entries(fields).forEach(([key, value]) => body.set(key, value));
  return apiRaw(`/pair/${action}`, body);
};
// Sends a PDF or an office file to the room; gives back the name the others ask for.
export async function sendFile(blob, name = "file", onPart) {
  const body = new FormData();
  body.append("file", blob, name);
  Object.entries(device()).forEach(([key, value]) => body.set(key, value));
  const answer = await apiUpload("/pair/upload", body, onPart);
  if (!answer.status) throw { error: answer.message || "failed" };
  await keepFile(answer.data.file, blob);
  noteRoomFile(answer.data.file);
  return answer.data.file;
}

// A tool's file must be in the room too: one opened before pairing, or whose sending failed,
// is sent by the device that has it, and the others get its new name.
export function useRoomFile(file, setFile) {
  const { room, paused } = usePair();
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    setFailed(false);
    if (!room || paused || !file) return undefined;
    let off = false;
    // A moment first: a device that has just joined is about to be given the others' file.
    const timer = setTimeout(async () => {
      if (roomHas(file)) return;
      const bytes = await cachedFile(file);
      if (!bytes || off) return;
      try {
        const sent = await sendFile(new Blob([bytes]), `file.${file.split(".").pop()}`);
        if (!off) setFile(sent);
      } catch {
        if (!off) setFailed(true);
      }
    }, 2500);
    return () => {
      off = true;
      clearTimeout(timer);
    };
    // Only joining or leaving a room matters, not each device list refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.id, paused, file, tries]);
  return { failed, retry: () => setTries((n) => n + 1) };
}
export const createPair = (title) => call("create", { title });
export const joinPair = (code, title) => call("join", { code, title, manage: true });
export const setActive = (id, active) => call("active", { id, active });
// What a connected device may do: "full", or "view" for a screen that only shows the lesson.
export const setDeviceRole = (id, role) => call("role", { id, role });
export const releasePair = () => call("release");
export const renameDevice = (id, title) => call("rename", { id, title });
export const removeDevice = (id) => call("remove", { id });
export const newPairCode = () => call("new_code");
export const leavePair = () => call("leave");

// At start, and again when someone signs in: an account remembers its pairing.
export function startPairing() {
  if (!accountsEnabled) return;
  if (state.room) timer = setTimeout(tick, 0);
  if (tabs) {
    tabs.onmessage = ({ data }) => {
      if (isReady() && data.room === state.room?.id) receive(data.entries);
    };
  }
  // Pairing or leaving in another tab counts here too.
  window.addEventListener("storage", (event) => {
    if (event.key === "ftt-pair-paused") {
      const paused = read("ftt-pair-paused") === true;
      if (paused === state.paused) return;
      clearTimeout(timer);
      closeSocket();
      // The tab that resumed sends its screen; this one only reads again.
      if (!paused) reset();
      set({ paused });
      if (!paused) timer = setTimeout(tick, 0);
      return;
    }
    if (event.key !== "ftt-pair") return;
    const room = read("ftt-pair");
    if ((room?.id ?? null) === (state.room?.id ?? null)) return;
    reset();
    set({ room });
    clearTimeout(timer);
    if (room) timer = setTimeout(tick, 0);
  });
  const check = () => {
    if (state.room || getAccount().token) refreshPair().catch(() => {});
  };
  check();
  window.addEventListener("ftt-signed-in", check);
  // A shared computer: signing out also lets go of managed devices and joined pairings. The
  // server has done most of it when the session ended, so ask where this device is now.
  window.addEventListener("ftt-signed-out", async () => {
    if (!state.room) return;
    try {
      if (state.room.targets?.length) await releasePair();
      const room = await refreshPair();
      if (room && !room.is_owner && room.via === "code") await leavePair();
    } catch {
      takeRoom(null);
    }
  });
}

// For a tool: `send(value)` shares it, `apply(value)` receives it (also on opening).
export function useShared(key, apply, current) {
  const latest = useRef(apply);
  latest.current = apply;
  const mine = useRef(current);
  mine.current = current;
  useEffect(() => {
    const offer = (force) => {
      if (force && mine.current) publish(key, mine.current());
    };
    readiness.add(offer);
    return () => readiness.delete(offer);
  }, [key]);
  const { room } = usePair();
  useEffect(() => {
    if (!room) return undefined;
    const value = state.paused ? null : cached(key);
    if (value) latest.current(value);
    return onRemote((changes) => {
      const found = changes.find((change) => change.key === key);
      if (found?.value) latest.current(found.value);
    });
    // Only joining or leaving a room matters, not each device list refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, room?.id]);
  return (value) => publish(key, value);
}

const renewed = new Set();
export function renewShared(key) {
  values.delete(key);
  renewed.add(key);
}

// For state that is shared exactly as it is: changes go out and come in by themselves.
// Only the pairing's owner offers what it already had; a joining device takes it.
export function useMirror(key, value, apply) {
  const send = useShared(key, apply);
  // A tool that moves is drawn many times with the same contents.
  const made = useRef(null);
  if (!made.current || made.current.value !== value) made.current = { value, text: JSON.stringify(value) };
  const { text } = made.current;
  const latest = useRef(text);
  latest.current = text;
  const opened = useRef(null);
  useEffect(() => {
    // A tool opening now (or sharing under another name from now on) takes the room's value
    // rather than replacing it with its default.
    const skip = opened.current !== key && !renewed.delete(key) && (has(key) || !state.room?.is_owner);
    opened.current = key;
    if (!skip) send(JSON.parse(text));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, text]);
  useEffect(() => {
    const offer = (force) => {
      if (force || (state.room?.is_owner && !has(key))) publish(key, JSON.parse(latest.current));
    };
    readiness.add(offer);
    return () => readiness.delete(offer);
  }, [key]);
}

// A tool's state by name: `values` as they are now, `setters` to take another device's.
export function useShare(key, values, setters) {
  useMirror(key, values, (found) => {
    for (const [name, set] of Object.entries(setters)) {
      if (found[name] !== undefined) set(found[name]);
    }
  });
}
