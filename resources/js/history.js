import { accountsEnabled, api, getAccount } from "./account";

// What a signed-in teacher used in the tools: the address of a video or a page, the name of
// a file. The file itself never goes to the server. Entries wait on the device until the
// API can be reached, like the usage log.

const queueKey = "ftt-history";
const newId = () => (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);

let memory = [];
const readQueue = () => {
  try {
    return JSON.parse(localStorage.getItem(queueKey)) ?? [];
  } catch {
    return memory;
  }
};
const writeQueue = (queue) => {
  memory = queue.slice(-200);
  try {
    localStorage.setItem(queueKey, JSON.stringify(memory));
  } catch {
    // Kept for this visit only.
  }
};

let sending = false;
export async function sendHistory() {
  const { user } = getAccount();
  if (sending || !user || navigator.onLine === false) return;
  // Only what this account did; another's waits until they sign in again.
  const batch = readQueue().filter((entry) => entry.user === user.id).slice(0, 50);
  if (!batch.length) return;
  sending = true;
  const sent = new Set(batch);
  const done = () => {
    const keys = new Set([...sent].map((entry) => `${entry.uid}|${entry.name}`));
    writeQueue(readQueue().filter((entry) => !keys.has(`${entry.uid}|${entry.name}`)));
  };
  try {
    await api("/analytics/history_add", { items: batch.map(({ uid, tool, kind, name, link, file, at }) => ({ uid, tool, kind, name, link, file, at })) });
    done();
  } catch (error) {
    // A batch the API cannot read would only block the ones after it.
    if (error.error === "bad_request") done();
  } finally {
    sending = false;
  }
}

let timer = null;
const queue = (entry) => {
  writeQueue([...readQueue().filter((other) => other.uid !== entry.uid), entry]);
  clearTimeout(timer);
  timer = setTimeout(sendHistory, 1500);
};

// This visit's entries by address, so a name learned later (a video's title) can be set.
const byLink = new Map();

// `file` is the name of the copy kept on this device, if there is one.
export function remember(tool, kind, name, { link = null, file = null } = {}) {
  const { user } = getAccount();
  if (!accountsEnabled || !user) return;
  const entry = {
    uid: newId(), user: user.id, tool, kind, at: new Date().toISOString(),
    name: String(name).trim().slice(0, 200) || kind,
    link: link && link.length <= 2000 ? link : null,
    file,
  };
  if (entry.link) byLink.set(entry.link, entry);
  queue(entry);
}

export function rename(link, name) {
  const entry = byLink.get(link);
  const title = String(name ?? "").trim().slice(0, 200);
  if (!entry || !title || entry.name === title) return;
  const next = { ...entry, name: title };
  byLink.set(link, next);
  queue(next);
}

export const youTubeLink = (id, start = 0) => `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}` : ""}`;

if (typeof window !== "undefined") {
  window.addEventListener("online", sendHistory);
  window.addEventListener("ftt-signed-in", sendHistory);
  setTimeout(sendHistory, 4000);
}
