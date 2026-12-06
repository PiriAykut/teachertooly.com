// The native inbox (modules/share-inbox). Android only for now; elsewhere it is empty.
import { requireOptionalNativeModule } from "expo";
import { useEffect, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { API_URL, credentials, engine } from "../runtime";
import { processInbox, retry, type Inbox, type Record } from "./process";

const native = requireOptionalNativeModule("ShareInbox");

const inbox: Inbox = {
  list: () => (native?.list() ?? []).map((json: string) => JSON.parse(json) as Record),
  save: (record) => native?.save(record.id, JSON.stringify(record)),
  remove: (id) => native?.remove(id),
  text: (id) => native?.text(id) ?? null,
  picture: async (id, limit) => (native ? await native.picture(id, limit) : null),
  // Native: the file goes from disk to the server without passing through JavaScript.
  upload: async (id) => {
    let answer: any;
    try {
      const { device_id, secret } = credentials();
      answer = JSON.parse(await native.upload(id, `${API_URL.replace(/\/+$/, "")}/api/pair/upload`, device_id, secret));
    } catch {
      throw { error: "offline" };
    }
    if (!answer.status) throw { error: answer.message || "failed" };
    return answer.data.file as string;
  },
};

/** Opens the phone's file chooser; the chosen PDF arrives in the inbox like a share. */
export const pickPdf = () => native?.pickPdf();

let records: Record[] = [];
let snapshot = "[]";
const listeners = new Set<() => void>();
const arrivals = new Set<() => void>();
const known = new Set<string>();

function read() {
  const next = inbox.list().sort((a, b) => b.createdAt - a.createdAt);
  const text = JSON.stringify(next);
  const arrived = next.some((r) => !r.status && !known.has(r.id));
  next.forEach((r) => known.add(r.id));
  if (text !== snapshot) {
    snapshot = text;
    records = next;
    listeners.forEach((l) => l());
  }
  if (arrived) arrivals.forEach((l) => l());
}

async function scan() {
  read();
  await processInbox(inbox, engine);
  read();
}

export const useShares = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => records,
  );

export const sendShare = (record: Record, asLink?: boolean) => {
  retry(inbox, record, asLink);
  void scan();
};
export const removeShare = (id: string) => {
  inbox.remove(id);
  read();
};

/** Watches the inbox while the app is in front; `onArrive` runs when something new was shared. */
export function useShareInbox(onArrive: () => void) {
  useEffect(() => {
    arrivals.add(onArrive);
    const run = () => AppState.currentState === "active" && void scan().catch(() => {});
    run();
    const watch = AppState.addEventListener("change", run);
    // A share can arrive without the app leaving the front, and sending finishes later.
    const timer = setInterval(run, 1500);
    return () => {
      arrivals.delete(onArrive);
      watch.remove();
      clearInterval(timer);
    };
  }, [onArrive]);
}
