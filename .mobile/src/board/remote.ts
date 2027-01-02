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

/** The Name Picker's draw (`tool:spin`), by the web's own rules (resources/js/utils/names.js). */
export type Draw = { prize: number | null; names: string; at: number; ends: number; seconds: number; picked: string[]; view: "wheel" | "names" };
const noDraw: Draw = { prize: null, names: "", at: 0, ends: 0, seconds: 5, picked: [], view: "wheel" };

/** More names than this cannot be read on a wheel: they run past instead. */
export const wheelLimit = 20;

/** What the wheel is drawn from: its slices around the pointer on the right, the angle at which the
    picked name rests there, and how many times it turns first. `seed` moves the stop within the slice. */
export const wheelOf = (names: string[], prize: number, seconds: number, seed: number) => {
  const step = 360 / names.length;
  // A palette length that never puts the same color on both sides of the seam.
  const colors = [4, 3, 5].find((size) => names.length % size !== 1) ?? 4;
  const half = (Math.min(step, 359.9) / 2) * (Math.PI / 180);
  const [x, y] = [100 * Math.cos(half), 100 * Math.sin(half)];
  return {
    slices: names.map((name, index) => {
      const text = name.length > 18 ? `${name.slice(0, 17)}…` : name;
      return {
        path: names.length > 1 ? `M0 0L${x} ${-y}A100 100 0 0 1 ${x} ${y}Z` : "",
        turn: index * step, text, color: index % colors, size: Math.min(13, 300 / names.length, 47 / (text.length * 0.6)),
      };
    }),
    rest: -prize * step + (((seed % 71) / 70) - 0.5) * 0.7 * Math.min(step, 60),
    turns: Math.round(3 + seconds * 0.7),
  };
};

/** The names that run past, the picked one last but one: it stops in the middle of the three in view. */
export const reelOf = (names: string[], prize: number, seconds: number, random = Math.random) => {
  const items: string[] = [];
  const steps = Math.max(12, Math.min(200, Math.round(seconds * 8)));
  const other = (not: (string | undefined)[]) => {
    const pool = names.filter((name) => !not.includes(name));
    return (pool.length ? pool : names)[Math.floor(random() * (pool.length || names.length))];
  };
  for (let i = 0; i <= steps; i += 1) items.push(other([items[i - 1], i === steps ? names[prize] : undefined]));
  return [...items, names[prize], other([names[prize]])];
};

export const draws = {
  /** The board's value; an older board sends neither the duration nor who was picked. */
  from: (v: Partial<Draw> | null): Draw => ({ ...noDraw, ends: (v?.at ?? 0) + noDraw.seconds * 1000, ...v }),
  /** Who is left, who was picked (still on the list), once the countdown ends the winner, and the names this draw was from. */
  read(v: Draw, names: string[], now: number) {
    const name = v.prize === null ? null : (lines(v.names)[v.prize] ?? null);
    const running = name !== null && now < v.ends;
    const left = [...names];
    // Two pupils with the same name count as two.
    const picked = (name === null || running ? v.picked : [...v.picked, name]).filter((one) => {
      const index = left.indexOf(one);
      if (index >= 0) left.splice(index, 1);
      return index >= 0;
    });
    const winner = name !== null && !running && picked.includes(name) ? name : null;
    // The winner's own place in the list, not that of an earlier pupil with the same name.
    const before = [...names];
    if (!running) (winner === null ? picked : picked.slice(0, -1)).forEach((one) => before.splice(before.indexOf(one), 1));
    return { left, picked, running, winner, before: running ? lines(v.names) : before };
  },
  /** The last name left needs no countdown: it is picked at once. */
  next(v: Draw, names: string[], now: number, random = Math.random): Draw {
    const { left, picked } = draws.read(v, names, now);
    return { prize: below(left.length, random), names: left.join("\n"), at: now, ends: now + (left.length > 1 ? v.seconds * 1000 : 0), seconds: v.seconds, picked, view: v.view };
  },
  reset: (v: Draw): Draw => ({ ...noDraw, seconds: v.seconds, view: v.view }),
  /** One second at a time up to ten, then five. */
  step: (seconds: number, up: boolean, min = 1) => (up ? Math.min(60, seconds < 10 ? seconds + 1 : seconds + 5) : Math.max(min, seconds <= 10 ? seconds - 1 : seconds - 5)),
};

/** Dice (`tool:dice`): the last rolls are kept newest first, each with the dice that were in it. */
export type Dice = { count: number; values: number[]; history: number[][] };
export const rollDice = (v: Dice, random = Math.random): Dice => {
  const values = [1, 2, 3].map(() => below(6, random) + 1);
  return { ...v, values, history: [values.slice(0, v.count), ...v.history].slice(0, 10) };
};

/** Another move for the brain break; none comes back before all have been shown (web: utils/names.js). */
export const nextMove = (index: number, seen: number[], total: number, random = Math.random) => {
  const all = Array.from({ length: total }, (_, i) => i);
  const shown = [...new Set([...seen, index])];
  const fresh = all.filter((i) => !shown.includes(i));
  const pool = fresh.length ? fresh : all.filter((i) => i !== index);
  return { index: pool[below(pool.length, random)], seen: fresh.length ? shown : [index] };
};

/** Name-City (`tool:namecity`). Its clock is the board's own (`Date.now`). */
export type City = { text: string; seconds: number; editing: boolean; used: string[]; letter: string | null; ends: number | null; left: number | null };
export const city = {
  draw(v: City, letters: string[], now: number, random = Math.random): City {
    const fresh = letters.filter((letter) => !v.used.includes(letter));
    if (!fresh.length) return v;
    const letter = fresh[below(fresh.length, random)];
    return { ...v, editing: false, letter, used: [...v.used, letter], ends: now + v.seconds * 1000, left: null };
  },
  stop: (v: City): City => ({ ...v, ends: null, left: 0 }),
  reset: (v: City): City => ({ ...v, used: [], letter: null, ends: null, left: null }),
};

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

/** Which paired screen is heard, worked out as the web does (resources/js/soundTarget.js). */
type Screen = { id: number; title: string | null; name?: string | null; is_owner: boolean; online: boolean; role?: string; via?: string; kind?: string };
const BOARD = /tahta|pano|projek|board|panel|beamer|pizarra|lousa|tableau|lavagna|доска|سبورة|黒板|\btv\b/iu;
export const sound = {
  name: (one: Screen) => (one.via === "managed" ? one.title || one.name : one.name || one.title) || "",
  // A server from before this choice says no kind: then there is nothing to choose from.
  devices: <D extends Screen>(all: D[], away: (id: number) => boolean) => all.filter((one) => one.kind && one.kind !== "app" && one.online && !away(one.id)),
  pick(all: Screen[], chosen: unknown, away: (id: number) => boolean): number | null {
    const there = sound.devices(all, away);
    const likeness = (one: Screen) => (one.kind === "phone" ? -16 : 0) + (BOARD.test(sound.name(one)) ? 8 : 0) + (one.role === "view" ? 4 : 0) + (one.via === "managed" ? 2 : 0) + (one.is_owner ? 1 : 0);
    return there.find((one) => one.id === chosen)?.id ?? [...there].sort((a, b) => likeness(b) - likeness(a) || a.id - b.id)[0]?.id ?? null;
  },
};

/** The owner's boards, as the web publishes them under `meta:boards`. */
export type Boards = {
  ids: string[]; active: string; shared: string | null; canAdd: boolean;
  /** Board, Lab or Studio; a board from before the modules sends none of these. */
  module?: string; modules?: string[];
  /** Tools the site has switched off. */
  off?: string[];
};
export type BoardAction = "show" | "add" | "delete" | "clear" | "module";

/** What a tool of Board, Lab or Studio offers to be pressed (the web's modules/kit/commands.js). */
export type Control = {
  id: string; label: string; disabled?: boolean; main?: boolean; confirm?: string;
} & (
  | { type: "button" }
  | { type: "step"; value: number; min: number; max: number; step: number; slide?: boolean }
  | { type: "choice"; value: string | number | null; values?: (string | number)[]; options: { id: string | number; label: string }[]; /** The whole of a long list, narrowed by typing. */ all?: { id: string | number; label: string; find?: string }[] }
  | { type: "toggle"; value: boolean }
  | { type: "text"; value: string; math?: boolean }
  | { type: "look"; value: number; turns?: boolean | "only"; words?: Record<string, string> }
  /** Dragging the picture changes a value: x sideways, y up and down; "" where nothing does. */
  | { type: "pull"; parts: { id: string; x: string; y: string }[]; words?: Record<string, string> }
  | { type: "info"; value: string | number }
);
const kinds = ["button", "step", "choice", "toggle", "text", "info", "look", "pull"];
/** The controls as they came, without what this app does not know. */
export const controlsOf = (value: any): Control[] | null =>
  Array.isArray(value?.controls) ? value.controls.filter((one: any) => one && typeof one.id === "string" && kinds.includes(one.type) && (one.type !== "choice" || Array.isArray(one.options)) && (one.type !== "pull" || (Array.isArray(one.parts) && one.parts.length > 0))) : null;

/** The next value of a step control, or null at its end. */
export const stepped = (control: { value: number; min: number; max: number; step: number }, up: boolean) => {
  const next = Math.min(control.max, Math.max(control.min, Number((control.value + (up ? 1 : -1) * control.step).toFixed(6))));
  return next === control.value ? null : next;
};
/** The value at a place (0 to 1) of a control that is dragged, on its own steps. */
export const slidTo = ({ min, max, step }: { min: number; max: number; step: number }, part: number) =>
  Math.min(max, Math.max(min, Number((min + Math.round((Math.min(1, Math.max(0, part)) * (max - min)) / step) * step).toFixed(6))));
export const toolCommand = (tool: string, action: string, value: unknown, at: number, random = Math.random) => ({
  id: `${at.toString(36)}${random().toString(36).slice(2, 10)}`, at, tool, action, ...(value === undefined ? {} : { value }),
});

/** One movement of a closer look: everything since the gesture `g` began, in heights of the picture. */
export type LookStep = { g: string; dx: number; dy: number; by: number; turn: boolean };
const few = (v: number) => Number(v.toFixed(4));
/** Adds up a hand's movements. What follows within a second belongs to the same gesture, since the
    board may not have seen the end of the one before. */
export function follow(random = Math.random) {
  let step: LookStep = { g: "", dx: 0, dy: 0, by: 1, turn: false };
  let last = -Infinity;
  return {
    step: (): LookStep => ({ ...step, dx: few(step.dx), dy: few(step.dy), by: few(step.by) }),
    add(dx: number, dy: number, by: number, turn: boolean, now: number) {
      if (!step.g || now - last > 1000 || step.turn !== turn) step = { g: `${now.toString(36)}${random().toString(36).slice(2, 7)}`, dx: 0, dy: 0, by: 1, turn };
      last = now;
      const within = (v: number, most: number) => Math.max(-most, Math.min(most, v));
      step = { ...step, dx: within(step.dx + dx, 20), dy: within(step.dy + dy, 20), by: Math.max(0.01, Math.min(100, step.by * by)) };
    },
  };
}

/** One drag over the picture: how far since the gesture `g` began, as a part of its width (x) or height (y, upwards). */
export type PullStep = { g: string; part: string; way: "x" | "y"; by: number };
/** The way a finger goes decides once what it changes; before that there is no step. */
export function pull(part: { id: string; x: string; y: string }, now: number, random = Math.random) {
  const g = `${now.toString(36)}${random().toString(36).slice(2, 7)}`;
  let way: "x" | "y" | null = null;
  return (dx: number, dy: number, wide: number, high: number): PullStep | null => {
    if (!way) {
      if (Math.hypot(dx, dy) < 6) return null;
      way = part.x && (!part.y || Math.abs(dx) >= Math.abs(dy)) ? "x" : "y";
    }
    return { g, part: part.id, way, by: few(Math.max(-20, Math.min(20, way === "x" ? dx / wide : -dy / high))) };
  };
}

/** The sizes of a PDF page on the board (utils/pdf.js ZOOMS) and the one nearest to what a hand asks for. */
export const PDF_SIZES = [1, 1.25, 1.5, 2, 3];
export const nearestSize = (wanted: number) => PDF_SIZES.reduce((best, one, n) => (Math.abs(Math.log(one / wanted)) < Math.abs(Math.log(PDF_SIZES[best] / wanted)) ? n : best), 0);

/** A closer look at a plain picture ({ k, x, y } of the web's modules/kit/look.jsx) after a step. */
export type Look = { k: number; x: number; y: number };
export function lookAfter(from: Look, { dx, dy, by }: LookStep, wide = 1): Look {
  const k = Math.max(1, Math.min(6, from.k * by));
  const half = 0.5 / k;
  const inside = (v: number) => few(Math.max(half, Math.min(1 - half, v)));
  return { k: few(k), x: inside(from.x - dx / wide / k), y: inside(from.y - dy / k) };
}

/** What stands on a key and what it writes: "|" is where the cursor goes, "#" takes what was selected. */
export const MATH_KEYS: readonly (readonly (readonly [string, string])[])[] = [
  [["x", "x"], ["x²", "^2"], ["xⁿ", "^(#|)"], ["a/b", "(#|)/()"], ["√", "sqrt(#|)"], ["(", "("], [")", ")"], ["+", " + "], ["−", " - "], ["×", "*"], ["÷", "/"]],
  [["sin", "sin(#|)"], ["cos", "cos(#|)"], ["tan", "tan(#|)"], ["ln", "ln(#|)"], ["log", "log(#|)"], ["|x|", "abs(#|)"], ["π", "pi"], ["e", "e"]],
];
export function writeMath(text: string, from: number, to: number, piece: string) {
  const held = text.slice(from, to);
  let made = piece.replace("#", held);
  let at = made.indexOf("|");
  made = made.replace("|", "");
  // With something selected the cursor goes on to the next empty bracket, or behind it all.
  if (held && at >= 0) at = made.includes("()") ? made.indexOf("()") + 1 : made.length;
  return { text: text.slice(0, from) + made + text.slice(to), at: from + (at < 0 ? made.length : at) };
}
export function eraseMath(text: string, from: number, to: number) {
  if (from !== to) return { text: text.slice(0, from) + text.slice(to), at: from };
  const size = text.slice(0, from).match(/(?:[a-z]{2,}\(|\^\(| [+-] )$/)?.[0].length ?? 1;
  const at = Math.max(0, from - size);
  return { text: text.slice(0, at) + text.slice(from), at };
}
