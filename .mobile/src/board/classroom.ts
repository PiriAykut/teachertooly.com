// Attendance and the aquarium: both are kept per class and day, on the board and with the
// teacher's account (/api/attendance/*, /api/aquarium/*). No React Native here.

export type Klass = { id: string; name: string };
export type Mark = "p" | "a" | "l";
export type Marks = Record<string, Mark>;
export type Food = Record<string, number>;
export type AttendanceDay = { class_id: string; class_name?: string; date: string; marks: { name: string; mark: Mark }[] };
export type AquariumDay = { class_id: string; class_name?: string; date: string; foods: { name: string; food: number }[] };

export const dayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const fromKey = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const shiftDay = (key: string, by: number) => {
  const date = fromKey(key);
  date.setDate(date.getDate() + by);
  return dayKey(date);
};

// Food needed to reach each level, as on the board.
const levels = [0, 3, 8, 15, 25, 40];
export const levelOf = (food: number) => levels.filter((need) => food >= need).length;
/** "12 Ada Yılmaz" is shown as "Ada Yılmaz". */
export const shortName = (name: string) => name.replace(/^\d+\s+/, "");

/** One day's food after giving `by` to a pupil (a negative number takes it back). */
export function feed(day: Food, name: string, by: number): Food {
  const next = { ...day };
  const food = (next[name] ?? 0) + by;
  if (food > 0) next[name] = food;
  else delete next[name];
  return next;
}
export const totalsOf = (days: Record<string, Food>) => {
  const sum: Food = {};
  for (const day of Object.values(days)) for (const [name, n] of Object.entries(day)) sum[name] = (sum[name] ?? 0) + n;
  return sum;
};
/** Pupils with food, the most first; equal food shares a place. */
export function ranked(names: string[], food: Food) {
  const rows = names.map((name) => ({ name, food: food[name] ?? 0 })).filter((row) => row.food > 0).sort((a, b) => b.food - a.food);
  return rows.map((row) => ({ ...row, place: rows.findIndex((other) => other.food === row.food) + 1 }));
}

/** How often each pupil was there over the finished days; late counts as there. */
export function summary(days: Record<string, Marks>, names: string[]) {
  const dates = Object.keys(days);
  let there = 0;
  let marked = 0;
  const students = names.map((name) => {
    const count = { p: 0, a: 0, l: 0 };
    for (const date of dates) {
      const mark = days[date][name];
      if (mark) count[mark] += 1;
    }
    there += count.p + count.l;
    marked += count.p + count.a + count.l;
    return { name, ...count };
  });
  return { dates, students, rate: marked ? there / marked : null };
}

type Options = {
  kind: "attendance" | "aquarium";
  api: <T>(path: string, body: Record<string, unknown>) => Promise<T>;
  store: { get(key: string): string | null; set(key: string, value: string | null): void };
  /** The signed-in teacher; each has their own copy and queue on the phone. */
  who: () => string | null;
};
type Entry = { class_id: string; date?: string; remove?: boolean };

// The account's days, with a copy on the phone and a queue for what could not be sent yet.
export function createDays<D extends { class_id: string; date: string }>({ kind, api, store, who }: Options) {
  let version = 0;
  const listeners = new Set<() => void>();
  const emit = () => {
    version += 1;
    listeners.forEach((l) => l());
  };
  const read = <V>(key: string, start: V): V => JSON.parse(store.get(key) ?? "null") ?? start;
  const write = (key: string, value: unknown) => {
    store.set(key, JSON.stringify(value));
    emit();
  };
  const history = (user: string) => `days:${kind}:${user}`;
  const queue = (user: string) => `waiting:${kind}:${user}`;
  // A removal without a date is every day of the class.
  const idOf = (entry: Entry) => `${entry.class_id}|${entry.date ?? "*"}`;
  const apply = (days: Map<string, D>, entry: Entry) => {
    if (!entry.remove) days.set(idOf(entry), entry as D);
    else if (entry.date) days.delete(idOf(entry));
    else for (const key of [...days.keys()]) if (key.startsWith(`${entry.class_id}|`)) days.delete(key);
  };
  const copy = (user: string) => new Map(read<D[]>(history(user), []).map((day) => [idOf(day), day]));

  let sending: Promise<void> | null = null;
  async function send() {
    for (;;) {
      const user = who();
      if (!user) return;
      const [id, entry] = Object.entries(read<Record<string, Entry>>(queue(user), {}))[0] ?? [];
      if (!entry) return;
      try {
        await api(`/${kind}/${entry.remove ? "delete" : "save"}`, entry as unknown as Record<string, unknown>);
      } catch (error: any) {
        // What the account refuses is not retried; anything else waits for later.
        // Without Pro it stays on the phone only.
        if (!["bad_request", "full", "pro_required"].includes(error?.error)) return;
      }
      if (who() !== user) return;
      const days = copy(user);
      apply(days, entry);
      write(history(user), [...days.values()]);
      const waiting = read<Record<string, Entry>>(queue(user), {});
      // Changed again while it was being sent: the newer one stays in the queue.
      if (JSON.stringify(waiting[id]) === JSON.stringify(entry)) delete waiting[id];
      write(queue(user), waiting);
    }
  }
  const flush = () => (sending ??= send().finally(() => (sending = null)));

  function change(entry: Entry) {
    const user = who();
    if (!user) return Promise.resolve();
    const waiting = read<Record<string, Entry>>(queue(user), {});
    for (const id of Object.keys(waiting)) {
      if (id === idOf(entry) || (entry.remove && !entry.date && id.startsWith(`${entry.class_id}|`))) delete waiting[id];
    }
    write(queue(user), { ...waiting, [idOf(entry)]: entry });
    return flush();
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    version: () => version,
    flush,
    /** Reads the account again; offline the phone's copy stays. */
    async load() {
      await flush();
      const user = who();
      if (!user) return;
      try {
        const data = await api<{ days: D[] }>(`/${kind}/list`, {});
        if (who() === user) write(history(user), data.days);
      } catch {
        // Offline.
      }
    },
    /** One class's days by date, including what still waits to be sent. */
    days(classId: string): Record<string, D> {
      const user = who();
      if (!user) return {};
      const all = copy(user);
      for (const entry of Object.values(read<Record<string, Entry>>(queue(user), {}))) apply(all, entry);
      return Object.fromEntries([...all.values()].filter((day) => day.class_id === classId).map((day) => [day.date, day]));
    },
    isWaiting: (classId: string, date: string) => !!who() && `${classId}|${date}` in read(queue(who()!), {}),
    save: (day: D) => change(day),
    remove: (class_id: string, date?: string) => change({ class_id, ...(date ? { date } : {}), remove: true }),
  };
}
