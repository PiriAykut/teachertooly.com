// The web's pairing protocol (freeteachertools.com/src/pair.js) for a phone: the same
// key/value entries, last write wins. Local first: every change is stored on the phone and
// shown at once, a copy of the room is kept for offline use, and the board can be filled
// before pairing (those drafts go to the room that is joined). No React Native here: it runs under node tests.

export type Device = { id: number; title: string | null; is_owner: boolean; online: boolean; role?: string; name?: string | null; via?: string; kind?: string };
/** The device at the other end of the pairing, as far as the server knows it. */
export type Peer = { code?: string | null; person: string | null; email: string | null; name: string | null; user_agent: string | null; ip: string | null; online: boolean };
export type Room = { id: number; code: string | null; is_owner: boolean; via: string; me: number; devices: Device[]; host?: Peer | null; manager?: Peer | null };
export type Change = { key: string; value: string | null };

export type Api = <T>(path: string, body: Record<string, unknown>) => Promise<T>;
export type Store = { get(key: string): string | null; set(key: string, value: string | null): void };
export type Socket = { send(data: string): void; close(): void; onopen: any; onmessage: any; onclose: any };
export type Options = {
  api: Api;
  store: Store;
  credentials: () => { device_id: string; secret: string };
  openSocket?: (url: string) => Socket;
  /** What this phone is called now; goes with every pairing call. */
  name?: () => string;
};

export const MAX_VALUE = 1400000;
const RANGE = 1000000;
const LISTS = ["texts", "stickers", "shapes", "notes", "links", "images", "media"] as const;
export type List = (typeof LISTS)[number];
const isItem = (key: string) => (LISTS as readonly string[]).includes(key.split(":")[0]);

// What a pairing remembers of a tool's last use. A tool added again starts empty, as on the
// board (SmartBoard.jsx `lastUse`), with its size and place. Records that are not the tool's own stay.
const lastUse: Record<string, string[]> = {
  ...Object.fromEntries(["flashcards", "crossword", "wordsearch", "hangman", "matching", "bingo", "wordwheel", "namecity",
    "table", "lessonflow", "chart", "mathpad", "pdfviewer", "slides", "word", "excel", "metronome", "timer", "stopwatch", "poll", "calculator"].map((id) => [id, [`tool:${id}`]])),
  categoryquiz: ["tool:quiz"],
  calendar: ["tool:calendar"],
  classroom: ["tool:seating"],
  timetable: ["tool:timetable"],
  picturereveal: ["tool:reveal"],
  puzzle: ["tool:puzzle", "tool:puzzlepic"],
  dayboard: ["tool:day"],
  classclock: ["tool:clock"],
  volumemeter: ["tool:noise"],
  randomnames: ["tool:spin"],
  groupmaker: ["tool:groups"],
  dicecoin: ["tool:dice", "tool:coin", "tool:dicecoin"],
  brainbreak: ["tool:breathe", "tool:move", "tool:break"],
  soundboard: ["tool:sound"],
  videoplayer: ["tool:video", "play:tool"],
  webembed: ["tool:web"],
  qrcode: ["tool:qr"],
  musicplayer: ["tool:music", "play:music"],
};

type Saved = { room: Room | null; outbox: Change[]; panels: [string, boolean][]; counter: number; paused: boolean };

export function createEngine({ api, store, credentials, openSocket, name }: Options) {
  const about = (): Record<string, string> => (name ? { device_name: name() } : {});
  const saved: Saved = { room: null, outbox: [], panels: [], counter: 0, paused: false, ...JSON.parse(store.get("pair") ?? "{}") };
  let room = saved.room;
  let paused = saved.paused;
  let counter = saved.counter;
  const outbox = new Map<string, string | null>(saved.outbox.map((c) => [c.key, c.value]));
  // Open/close wishes: applied to the newest `panels` list, never replacing it blindly.
  const wishes = new Map<string, boolean>(saved.panels);
  // The room as last seen, one store entry per key so a change rewrites only that one.
  const cached = new Set<string>(JSON.parse(store.get("cache") ?? "[]"));
  const values = new Map<string, string | null>();
  for (const key of cached) values.set(key, store.get(`v:${key}`));
  for (const [key, value] of outbox) values.set(key, value);
  // Keys met during a full read; cached ones the server no longer has are dropped after it.
  const seen = new Set<string>();
  const listeners = new Set<() => void>();
  let since = 0;
  // The server's clock minus this phone's.
  let offset = 0;
  let ready = false;
  let online = true;
  // The board joined is showing a manager's board for now.
  let away = false;
  let running = false;
  let busy = false;
  let generation = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let socket: Socket | null = null;
  let live = false;
  let retryAt = 0;
  let last = 0;
  let version = 0;

  const emit = () => {
    version += 1;
    listeners.forEach((l) => l());
  };
  const persist = () =>
    store.set("pair", JSON.stringify({ room, paused, counter, panels: [...wishes], outbox: [...outbox].map(([key, value]) => ({ key, value })) } satisfies Saved));

  const put = (key: string, value: string | null) => {
    values.set(key, value);
    store.set(`v:${key}`, value);
    if (cached.has(key) === (value !== null)) return;
    if (value === null) cached.delete(key);
    else cached.add(key);
    store.set("cache", JSON.stringify([...cached]));
  };

  const closeSocket = () => {
    const old = socket;
    socket = null;
    live = false;
    old?.close();
  };
  const forget = () => {
    closeSocket();
    since = 0;
    ready = false;
    away = false;
    seen.clear();
    generation += 1;
  };

  function schedule(wait: number) {
    clearTimeout(timer);
    if (running && room && !paused) timer = setTimeout(tick, wait);
  }
  // Soon, but never more than twice a second (the server limits requests per device).
  const soon = () => schedule(Math.max(40, 500 - (Date.now() - last)));

  /** Items waiting without a room get ids of this device's range in the room joined. */
  function adopt(me: number) {
    const drafts = [...outbox].filter(([key]) => isItem(key));
    for (const [key] of drafts) {
      outbox.delete(key);
      put(key, null);
      values.delete(key);
    }
    for (const [key, value] of drafts) {
      if (value === null) continue;
      const next = `${key.split(":")[0]}:${me * RANGE + ++counter}`;
      outbox.set(next, value);
      put(next, value);
    }
  }

  /** `kicked`: the pairing was lost without this phone asking for it. */
  function takeRoom(next: Room | null, kicked = false) {
    if ((next?.id ?? null) !== (room?.id ?? null)) {
      const joining = !room;
      // Own items that never reached the lost room stay here as drafts.
      const unsent = kicked && !next && room ? [...outbox].filter(([key, value]) => value !== null && Math.floor(Number(key.split(":")[1]) / RANGE) === room!.me) : [];
      forget();
      if (joining) adopt(next!.me);
      else {
        // What belonged to the old room must not appear in another one.
        for (const key of [...cached]) put(key, null);
        values.clear();
        outbox.clear();
        wishes.clear();
        for (const [key, value] of unsent) {
          outbox.set(key, value);
          put(key, value);
        }
      }
      paused = false;
    }
    room = next;
    persist();
    emit();
    if (room) schedule(0);
    else {
      clearTimeout(timer);
      closeSocket();
    }
  }

  const panels = (): string[] => {
    const text = values.get("panels");
    let list: string[] = text ? JSON.parse(text) : [];
    for (const [id, open] of wishes) {
      if (open && !list.includes(id)) list = [...list, id];
      if (!open) list = list.filter((p) => p !== id);
    }
    return list;
  };

  function follow(url: string | null) {
    if (!url || !openSocket) return closeSocket();
    if (socket || Date.now() < retryAt) return;
    let next: Socket;
    try {
      next = openSocket(url);
    } catch {
      retryAt = Date.now() + 10000;
      return;
    }
    socket = next;
    next.onopen = () => next.send(JSON.stringify(credentials()));
    next.onmessage = ({ data }: { data: string }) => {
      if (socket !== next) return;
      const message = JSON.parse(data);
      if (message.ready) {
        live = true;
        emit();
      } else if (message.seq > since) soon();
    };
    next.onclose = () => {
      if (socket !== next) return;
      socket = null;
      live = false;
      retryAt = Date.now() + 5000;
      emit();
      soon();
    };
  }

  async function tick() {
    clearTimeout(timer);
    if (!room || paused) return;
    if (busy) return schedule(300);
    busy = true;
    last = Date.now();
    const roomId = room.id;
    const started = generation;
    const batch: Change[] = [];
    let size = 0;
    for (const [key, value] of outbox) {
      if (batch.length === 200 || (batch.length && size + (value?.length ?? 0) > 3000000)) break;
      batch.push({ key, value });
      size += value?.length ?? 0;
    }
    let wait = 1000;
    try {
      const data = await api<{ away?: boolean; now?: number; seq: number; more: boolean; socket: string | null; changes: Change[] }>("/pair/sync", {
        ...credentials(), ...about(), room: roomId, since, all: !ready, changes: batch,
      });
      if (room?.id !== roomId || generation !== started) return;
      for (const { key, value } of batch) if (outbox.get(key) === value) outbox.delete(key);
      if (data.now) offset = data.now - Date.now();
      since = data.seq;
      away = !!data.away;
      // What is still waiting to be sent stays as it is here.
      for (const { key, value } of data.changes) {
        if (!ready) seen.add(key);
        if (!outbox.has(key)) put(key, value);
      }
      if (!ready) for (const { key } of batch) seen.add(key);
      if (!data.more && !ready) {
        for (const key of [...values.keys()]) {
          if (seen.has(key) || outbox.has(key)) continue;
          put(key, null);
          values.delete(key);
        }
        seen.clear();
        ready = true;
      }
      if (ready && wishes.size) {
        const text = JSON.stringify(panels());
        wishes.clear();
        if (values.get("panels") !== text) {
          put("panels", text);
          outbox.set("panels", text);
        }
      }
      online = true;
      persist();
      emit();
      follow(data.socket);
      if (live) wait = 10000;
      if (data.more || outbox.size) wait = live ? 500 : 100;
    } catch (error: any) {
      if (error?.error === "not_paired") takeRoom(null, true);
      // The board was connected elsewhere, or let go: learn which room this phone is in now.
      else if (error?.error === "room_changed") await call("info", { remote: true, ...(name ? { title: name() } : {}) }, true).catch(() => {});
      else {
        online = false;
        wait = 3000;
        emit();
      }
    } finally {
      busy = false;
      // A room taken meanwhile starts right away.
      schedule(generation === started ? wait : 0);
    }
  }

  /** Stores and queues one entry; false when it is too large to share. */
  function publish(key: string, value: unknown): boolean {
    const text = value === null ? null : JSON.stringify(value);
    if (text && text.length > MAX_VALUE) return false;
    put(key, text);
    // A draft removed before pairing leaves nothing to send.
    if (text === null && !room) outbox.delete(key);
    else outbox.set(key, text);
    persist();
    emit();
    soon();
    return true;
  }

  const call = async (action: string, body: Record<string, unknown> = {}, kicked = false) => {
    const data = await api<{ room: Room | null }>(`/pair/${action}`, { ...credentials(), ...about(), ...body });
    takeRoom(data.room, kicked);
    return data.room;
  };

  /** The next free id of this device's own range. */
  function reserve(list: List): string {
    const base = (room?.me ?? 0) * RANGE;
    let next = counter + 1;
    for (const key of values.keys()) {
      const [name, id] = key.split(":");
      const n = Number(id) - base;
      if (name === list && n >= next && n < RANGE) next = n + 1;
    }
    counter = next;
    persist();
    return `${list}:${base + next}`;
  }

  return {
    reserve,
    /** Still waiting to reach the server. */
    isPending: (key: string) => outbox.has(key),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    version: () => version,
    /** The server's clock, so a timer ends at the same moment on every device. */
    serverNow: () => Date.now() + offset,
    state: () => ({ room, paused, online, away, ready, live, pending: outbox.size + wishes.size }),
    start() {
      running = true;
      schedule(0);
    },
    stop() {
      running = false;
      clearTimeout(timer);
      closeSocket();
    },
    tick,
    setPaused(next: boolean) {
      paused = next;
      // Resuming reads the whole room again; what waits in the outbox is still sent.
      if (!next) forget();
      else closeSocket();
      persist();
      emit();
      schedule(0);
    },
    join: (code: string, title: string) => call("join", { code, title }),
    // `remote`: the phone only joins the account's board, it has none of its own to offer.
    refresh: (title: string) => call("info", { title, remote: true }, true),
    leave: () => call("leave"),
    /** Ends the pairing here when the server cannot be told. */
    drop: () => takeRoom(null),
    rename: (title: string) => call("rename", { title }),
    get<T = any>(key: string): T | null {
      const text = values.get(key);
      return text ? (JSON.parse(text) as T) : null;
    },
    items<T = any>(list: List): { key: string; value: T }[] {
      return [...values]
        .filter(([key, text]) => key.startsWith(`${list}:`) && text !== null)
        .map(([key, text]) => ({ key, value: JSON.parse(text as string) as T }));
    },
    publish,
    /** Adds a board item under an id of this device's own range. */
    add(list: List, value: unknown): string | null {
      const key = reserve(list);
      return publish(key, value) ? key : null;
    },
    remove: (key: string) => publish(key, null),
    panels,
    setPanel(id: string, open: boolean) {
      if (open && !panels().includes(id)) {
        for (const key of [...(lastUse[id] ?? []), `panel:${id}`]) if (room || values.get(key)) publish(key, null);
      }
      wishes.set(id, open);
      persist();
      emit();
      soon();
    },
  };
}

export type Engine = ReturnType<typeof createEngine>;
