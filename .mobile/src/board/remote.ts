// What the remote's buttons write: each function takes a tool's shared value as the board
// holds it and answers the new one (the web tools' own shapes). No React Native here.

export type Timer = { minutes: string; endsAt?: number | null; left?: number | null };
export const timer = {
  /** Milliseconds still to go. */
  left: (v: Timer, now: number) => (v.endsAt ? Math.max(0, v.endsAt - now) : (v.left ?? Number(v.minutes) * 60000)),
  set: (minutes: number): Timer => ({ minutes: String(Math.max(1, Math.min(1440, minutes))), left: null }),
  toggle: (v: Timer, now: number): Timer =>
    v.endsAt && v.endsAt > now
      ? { minutes: v.minutes, left: v.endsAt - now }
      : { minutes: v.minutes, endsAt: now + ((!v.endsAt && v.left) || Number(v.minutes) * 60000) },
  reset: (v: Timer): Timer => ({ minutes: v.minutes, left: null }),
};

export type Watch = { since: number | null; accumulated: number };
export const watch = {
  elapsed: (v: Watch, now: number) => v.accumulated + (v.since === null ? 0 : Math.max(0, now - v.since)),
  toggle: (v: Watch, now: number): Watch => (v.since === null ? { ...v, since: now } : { since: null, accumulated: watch.elapsed(v, now) }),
  reset: (): Watch => ({ since: null, accumulated: 0 }),
};

/** "Reading | 10" is a step of ten minutes; the web page reads its list the same way. */
export const lessonSteps = (text: string) =>
  text.split("\n").map((line) => {
    const [title, minutes] = line.split("|");
    const n = parseFloat((minutes ?? "").replace(",", "."));
    return { title: title.trim(), seconds: n > 0 && Number.isFinite(n) ? Math.round(Math.min(n, 240) * 60) : 0 };
  }).filter((step) => step.title);

/** `current` is the first step not ticked; `ahead` holds those ticked after it; `closed`: Finish was pressed. */
export type Lesson = { text: string; editing: boolean; current: number; ahead?: number[]; closed?: boolean; endsAt: number | null; left: number | null };
export const lesson = {
  /** Seconds left of the step in hand. Its clock is the board's own (`Date.now`). */
  left: (v: Lesson, now: number) => (v.endsAt ? (v.endsAt - now) / 1000 : (v.left ?? lessonSteps(v.text)[v.current]?.seconds ?? 0)),
  /** From the beginning, with nothing ticked. */
  restart: (v: Lesson): Lesson => ({ ...v, editing: false, current: 0, ahead: [], closed: false, endsAt: null, left: null }),
  ticked: (v: Lesson, index: number) => index < v.current || !!v.ahead?.includes(index),
  /** Ticks a step off, or back on, as pressing it on the board does. */
  check: (v: Lesson, index: number): Lesson => {
    const done = new Set(lessonSteps(v.text).map((_, i) => i).filter((i) => lesson.ticked(v, i)));
    if (!done.delete(index)) done.add(index);
    let first = 0;
    while (done.has(first)) first += 1;
    // The countdown belongs to the step that was open.
    const clock = first === v.current ? {} : { endsAt: null, left: null };
    return { ...v, ...clock, editing: false, current: first, ahead: [...done].filter((i) => i > first), closed: false };
  },
  toggle: (v: Lesson, now: number): Lesson =>
    v.endsAt ? { ...v, endsAt: null, left: Math.max(0, lesson.left(v, now)) } : { ...v, endsAt: now + Math.max(0, lesson.left(v, now)) * 1000, left: null },
};

export const lines = (text: string) => text.split("\n").map((line) => line.trim()).filter(Boolean);
export const below = (n: number, random = Math.random) => Math.floor(random() * n);
export const shuffled = <T>(items: T[], random = Math.random) => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = below(i + 1, random);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

export function groups(names: string[], mode: "count" | "size", amount: number, random = Math.random) {
  const count = mode === "count" ? Math.min(amount, names.length) : Math.max(1, Math.ceil(names.length / amount));
  const out: string[][] = Array.from({ length: count }, () => []);
  shuffled(names, random).forEach((name, index) => out[index % count].push(name));
  return out;
}

/** Flashcards: the lines written as "front: back". */
export const cardsOf = (text: string) =>
  lines(text).map((line) => {
    const at = line.indexOf(":");
    return { front: line.slice(0, Math.max(0, at)).trim(), back: line.slice(at + 1).trim() };
  }).filter((card) => card.front && card.back);

/** What a media player on the board is playing, as its `play:*` value names it. */
export type PlayRef = { video: string } | { uri: string };

export const playRef = (type: string, item: any): PlayRef | null =>
  type === "youtube" && item?.video?.id ? { video: item.video.id } : type === "spotify" && item?.item?.id ? { uri: `${item.item.kind}:${item.item.id}` } : null;

const samePlay = (value: any, ref: PlayRef) => ("video" in ref ? value?.video === ref.video : value?.uri === ref.uri);

export const play = {
  playing: (value: any, ref: PlayRef) => samePlay(value, ref) && !!value.playing,
  // No time: the player goes on or stops where it is.
  toggle: (value: any, ref: PlayRef, now: number) => ({ ...ref, playing: !play.playing(value, ref), time: null, at: now }),
  restart: (ref: PlayRef, now: number) => ({ ...ref, playing: true, time: 0, at: now }),
};

/** The owner's boards, as the web publishes them under `meta:boards`. */
export type Boards = { ids: string[]; active: string; shared: string | null; canAdd: boolean };
export type BoardAction = "show" | "add" | "delete" | "clear";
