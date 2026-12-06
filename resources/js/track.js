import { accountsEnabled, getAccount } from "./account";

// Usage log: which tool was opened and for how long, by visitors with and without an
// account. Events are queued on the device first and sent when the API can be reached,
// so nothing on the board ever waits for the network. Nothing typed into a tool is sent.

const API = (import.meta.env.VITE_API_URL || window.location.origin).replace(/\/+$/, "");
const queueKey = "ftt-track";
const newId = () => (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);

const stored = (storage, key) => {
  try {
    let value = storage.getItem(key);
    if (!value) storage.setItem(key, (value = newId()));
    return value;
  } catch {
    return newId();
  }
};

let memory = [];
const readQueue = () => {
  try {
    return JSON.parse(localStorage.getItem(queueKey)) ?? [];
  } catch {
    return memory;
  }
};
// The newest 500 are enough for a long time offline.
const writeQueue = (queue) => {
  memory = queue.slice(-500);
  try {
    localStorage.setItem(queueKey, JSON.stringify(memory));
  } catch {
    // Kept for this visit only.
  }
};

let sending = false;
async function flush() {
  if (sending || navigator.onLine === false) return;
  const queue = readQueue();
  if (!queue.length) return;
  sending = true;
  try {
    const { token, user } = getAccount();
    // One batch holds events of one kind: made while signed in, or not.
    const member = Boolean(user) && queue[0].user === user.id;
    const batch = queue.filter((item) => (Boolean(user) && item.user === user.id) === member).slice(0, 100);
    const response = await fetch(`${API}/api/track/events`, {
      method: "POST",
      keepalive: true,
      headers: { Accept: "application/json", "Content-Type": "application/json", ...(member ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({
        visitor_id: stored(localStorage, "ftt-visitor"),
        session_id: stored(sessionStorage, "ftt-visit"),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        langcode: document.documentElement.lang,
        screen: `${window.screen.width}x${window.screen.height}`,
        referrer: document.referrer ? new URL(document.referrer).hostname : null,
        events: batch.map(({ uid, tool, event, at, duration }) => ({ uid, tool, event, at, duration })),
      }),
    });
    const answer = await response.json();
    // A batch the API cannot read would only block the ones after it.
    if (answer.status || answer.message === "bad_request") {
      const sent = new Set(batch.map((item) => item.uid));
      writeQueue(readQueue().filter((item) => !sent.has(item.uid)));
    }
  } catch {
    // No answer: they wait.
  } finally {
    sending = false;
  }
}

let timer = null;
const record = (tool, event, extra = {}) => {
  if (!accountsEnabled) return;
  writeQueue([...readQueue(), { uid: newId(), tool, event, at: new Date().toISOString(), user: getAccount().user?.id ?? null, ...extra }]);
  clearTimeout(timer);
  timer = setTimeout(flush, 2000);
};

const opened = new Map();
export const trackOpen = (tool) => {
  opened.set(tool, Date.now());
  record(tool, "open");
};
// Only for tools opened during this visit (not ones restored with a saved board).
export const trackClose = (tool) => {
  const since = opened.get(tool);
  if (!since) return;
  opened.delete(tool);
  record(tool, "close", { duration: Math.min(86400, Math.round((Date.now() - since) / 1000)) });
};

export function startTracking() {
  if (!accountsEnabled) return;
  try {
    if (!sessionStorage.getItem("ftt-visit")) record("visit", "view");
  } catch {
    record("visit", "view");
  }
  stored(sessionStorage, "ftt-visit");
  setInterval(flush, 30000);
  window.addEventListener("online", flush);
  window.addEventListener("pagehide", () => {
    [...opened.keys()].forEach(trackClose);
    flush();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
  flush();
}
