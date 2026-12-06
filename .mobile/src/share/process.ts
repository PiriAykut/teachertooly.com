// A share's life: waiting → queued → sent. The record stays on the phone until the teacher
// deletes it (or it is old history). No React Native here: it runs under node tests.
import { newLink, newMedia, newNote, noteColors } from "../board/items.ts";
import { MAX_VALUE, type Engine } from "../sync/engine.ts";
import { classify, type Shared } from "./classify.ts";

export type Status = "waiting" | "ask" | "queued" | "sent" | "failed";
export type Record = Shared & {
  id: string;
  createdAt: number;
  status?: Status;
  room?: number;
  key?: string;
  /** The teacher chose a link card instead of showing the page. */
  asLink?: boolean;
  /** The teacher said an old share belongs on this board. */
  confirmed?: boolean;
  /** The server's name for a file already uploaded to `room`. */
  uploaded?: string;
  /** Not before this time: the upload found no server. */
  retryAt?: number;
};

export type Inbox = {
  list(): Record[];
  save(record: Record): void;
  remove(id: string): void;
  text(id: string): string | null;
  picture(id: string, limit: number): Promise<string | null>;
  /** Sends the file to the room and answers its name there; fails with { error }. */
  upload(id: string): Promise<string>;
};

const HOUR = 3600000;
const KEEP_SENT = 50;
const lists = { video: "media", web: "media", music: "media", pdf: "media", note: "notes", link: "links", image: "images" } as const;

export const shareOf = (inbox: Inbox, record: Record) => {
  const share = classify(record, record.file ? inbox.text(record.id) : null);
  return record.asLink && "url" in share ? { kind: "link" as const, url: share.url, title: share.title } : share;
};

async function send(inbox: Inbox, engine: Engine, record: Record, now: number): Promise<Status> {
  const share = shareOf(inbox, record);
  const room = engine.state().room!;
  if (share.kind === "unknown") return "failed";
  const gone = () => !inbox.list().some((r) => r.id === record.id);
  // The pairing may have changed, or the share been deleted, while something slow ran.
  const stale = () => gone() || engine.state().room?.id !== record.room;

  const list = lists[share.kind];
  // The key is chosen and saved first, so trying again writes the same item, never a second one.
  if (!record.key?.startsWith(`${list}:`) || record.room !== room.id) {
    inbox.save(Object.assign(record, { key: engine.reserve(list), room: room.id, uploaded: undefined }));
  }
  const there = engine.items(list).filter((item) => item.key !== record.key);
  const n = there.length;
  let value: unknown;
  if (share.kind === "note") value = newNote(share.text, noteColors[0], n);
  else if (share.kind === "link") value = newLink(share.url, share.title, n);
  else if (share.kind === "video") value = newMedia({ type: "youtube", url: share.url, video: share.video }, share.title, there);
  else if (share.kind === "music") value = newMedia({ type: "spotify", url: share.url, item: share.item }, share.title, there);
  else if (share.kind === "web") value = newMedia({ type: "web", url: share.url }, share.title, there);
  else if (share.kind === "pdf") {
    if (!record.uploaded) {
      if (engine.state().paused || now < (record.retryAt ?? 0)) return "waiting";
      try {
        const uploaded = await inbox.upload(record.id);
        if (stale()) return "waiting";
        inbox.save(Object.assign(record, { uploaded }));
      } catch (error: any) {
        if (!["offline", "too_many", "not_paired"].includes(error?.error)) return "failed";
        if (!gone()) inbox.save(Object.assign(record, { retryAt: now + 30000 }));
        return "waiting";
      }
    }
    value = newMedia({ type: "pdf", file: record.uploaded!, name: share.title, page: 1, zoom: 0 }, share.title, engine.items(list).filter((item) => item.key !== record.key));
  } else {
    const data = await inbox.picture(record.id, MAX_VALUE - 200);
    if (!data) return "failed";
    if (stale()) return "waiting";
    value = { x: 160 + (n % 5) * 40, y: 140 + (n % 5) * 40, size: 320, data };
  }
  return engine.publish(record.key!, value) ? "queued" : "failed";
}

let running: Promise<void> | null = null;

async function pass(inbox: Inbox, engine: Engine, now: number) {
  const records = inbox.list().sort((a, b) => a.createdAt - b.createdAt);
  for (const record of records) {
    const room = engine.state().room;
    const before = record.status;
    let status: Status = record.status ?? "waiting";
    if (status === "queued") {
      // A pairing that ended took its queue with it: the share waits again.
      if (!room || room.id !== record.room) status = "waiting";
      else if (!engine.isPending(record.key!)) status = "sent";
    } else if (status === "waiting" || status === "ask") {
      if (!room) status = "waiting";
      // After an hour the board paired now may be another class's.
      else if (!record.confirmed && now - record.createdAt > HOUR) status = "ask";
      else {
        try {
          status = await send(inbox, engine, record, now);
        } catch {
          status = "failed";
        }
      }
    }
    // Deleted by the teacher meanwhile: do not write it back.
    if (status !== before && inbox.list().some((r) => r.id === record.id)) inbox.save(Object.assign(record, { status }));
  }
  const sent = records.filter((r) => r.status === "sent");
  for (const old of sent.slice(0, Math.max(0, sent.length - KEEP_SENT))) inbox.remove(old.id);
}

/** Moves every share on as far as it can go; one pass at a time. */
export function processInbox(inbox: Inbox, engine: Engine, now = Date.now()) {
  running ??= pass(inbox, engine, now).finally(() => (running = null));
  return running;
}

/** Send, try again or send again; `asLink` turns a page into a link card. */
export function retry(inbox: Inbox, record: Record, asLink = record.asLink) {
  const { status, key, room, uploaded, retryAt, ...rest } = record;
  // Sending again after it arrived makes a new item; before that it keeps its key.
  inbox.save({ ...rest, ...(status === "sent" || asLink !== record.asLink ? {} : { key, room, uploaded }), asLink, confirmed: true, status: "waiting" });
}
