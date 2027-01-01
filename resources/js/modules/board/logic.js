// The thinking behind the class tools of Board, apart from how they are drawn.

export const newId = () => Math.random().toString(36).slice(2, 9);
export const text = (value, max = 120) => (typeof value === "string" ? value.slice(0, max) : "");
export const whole = (value, min, max, other = min) => (Number.isInteger(value) ? Math.min(max, Math.max(min, value)) : other);
export const isWhole = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
export const moment = (value) => value === null || (Number.isFinite(value) && value > 0);

export const mixed = (items, random = Math.random) => {
  const copy = [...items];
  for (let n = copy.length - 1; n > 0; n -= 1) {
    const m = Math.floor(random() * (n + 1));
    [copy[n], copy[m]] = [copy[m], copy[n]];
  }
  return copy;
};

// --- Names --------------------------------------------------------------

export const MOST_NAMES = 60;
const examples = {
  tr: ["Ada", "Ali", "Ayşe", "Berk", "Can", "Defne", "Ege", "Elif", "Emir", "İrem", "Kerem", "Mert", "Nehir", "Selin", "Umut", "Zeynep"],
  en: ["Alex", "Amy", "Ben", "Chloe", "Daniel", "Emma", "Grace", "Jack", "Leo", "Lily", "Mia", "Noah", "Olivia", "Ruby", "Sam", "Tom"],
};
export const exampleNames = (lang) => examples[lang === "tr" ? "tr" : "en"];
// A class list's lines may start with a school number; the class is shown the name alone.
export const cleanNames = (list) => (Array.isArray(list) ? list : []).map((name) => text(name, 60).trim().replace(/^\d+\s+(?=\S)/, "")).filter(Boolean).slice(0, MOST_NAMES);
export const soundNames = (list) => Array.isArray(list) && list.length <= MOST_NAMES && list.every((name) => typeof name === "string" && name.length <= 60);
// Dealt out like cards: no group is more than one larger than another.
export const deal = (names, count, random = Math.random) => {
  const out = Array.from({ length: count }, () => []);
  mixed(names, random).forEach((name, n) => out[n % count].push(name));
  return out;
};

// --- Colours of teams ---------------------------------------------------

export const hues = [
  { id: "red", color: "#dc2626", soft: "#fee2e2", ink: "#991b1b", tr: "Kırmızı", en: "Red" },
  { id: "blue", color: "#2563eb", soft: "#dbeafe", ink: "#1e40af", tr: "Mavi", en: "Blue" },
  { id: "green", color: "#15803d", soft: "#dcfce7", ink: "#166534", tr: "Yeşil", en: "Green" },
  { id: "amber", color: "#b45309", soft: "#fef3c7", ink: "#92400e", tr: "Turuncu", en: "Orange" },
  { id: "violet", color: "#7c3aed", soft: "#ede9fe", ink: "#5b21b6", tr: "Mor", en: "Purple" },
  { id: "pink", color: "#db2777", soft: "#fce7f3", ink: "#9d174d", tr: "Pembe", en: "Pink" },
  { id: "teal", color: "#0f766e", soft: "#ccfbf1", ink: "#115e59", tr: "Turkuaz", en: "Teal" },
  { id: "slate", color: "#475569", soft: "#e2e8f0", ink: "#1e293b", tr: "Gri", en: "Grey" },
];
export const hueOf = (id) => hues.find((one) => one.id === id) ?? hues[0];
export const freeHue = (used) => hues.find((one) => !used.includes(one.id)) ?? hues[used.length % hues.length];

// --- Clocks and days ----------------------------------------------------

export const clock = (seconds) => {
  const all = Math.max(0, Math.ceil(seconds));
  const two = (n) => String(n).padStart(2, "0");
  return all >= 3600 ? `${Math.floor(all / 3600)}:${two(Math.floor(all / 60) % 60)}:${two(all % 60)}` : `${Math.floor(all / 60)}:${two(all % 60)}`;
};

const DAY = 86400000;
const two = (n) => String(n).padStart(2, "0");
export const dayKey = (date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
export const isDay = (key) => {
  const found = typeof key === "string" && key.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return Boolean(found) && new Date(Date.UTC(+found[1], +found[2] - 1, +found[3])).toISOString().startsWith(key);
};
// Days are counted in UTC, where each has 24 hours: a change of the clocks cannot lose one.
const utc = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
export const dateOf = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};
export const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / DAY);
export const addDays = (key, n) => new Date(utc(key) + n * DAY).toISOString().slice(0, 10);
export const isWeekend = (key) => [0, 6].includes(new Date(utc(key)).getUTCDay());
// Mondays to Fridays from `from` (that day too) up to `to` (that day not).
export const schoolDays = (from, to) => {
  const all = daysBetween(from, to);
  if (all <= 0) return 0;
  let count = Math.floor(all / 7) * 5;
  for (let n = all - (all % 7); n < all; n += 1) if (!isWeekend(addDays(from, n))) count += 1;
  return count;
};

// --- Scores -------------------------------------------------------------

// Places as in sport: equal points share a place, and the next one is skipped (1, 1, 3).
export const placesOf = (scores) => scores.map((score) => 1 + scores.filter((other) => other > score).length);

// --- Classroom jobs -----------------------------------------------------

export const slotsOf = (jobs) => jobs.flatMap((job) => Array.from({ length: job.count }, (_, n) => ({ job, n, id: `${job.id}-${n}` })));
// Who does what in a turn: the next children in the list each time. After the whole list has
// had its turn the jobs move on, by a step that takes each child through all of them.
const common = (a, b) => (b ? common(b, a % b) : a);
export const jobsFor = (names, slots, turn, swaps = {}) => {
  const n = names.length;
  const s = slots.length;
  if (!n || !s) return slots.map(() => null);
  let step = 0;
  while (common(n + step, s) !== 1) step += 1;
  const cycle = step * Math.floor((turn * s) / n);
  const out = Array(s).fill(null);
  for (let j = 0; j < s; j += 1) out[(j + cycle) % s] = (turn * s + j) % n;
  return out.map((who, at) => (Number.isInteger(swaps[slots[at].id]) && swaps[slots[at].id] < n ? swaps[slots[at].id] : who));
};
// Somebody is away: the next child who has no job in this turn.
export const standIn = (taken, from, count) => {
  for (let step = 1; step < count; step += 1) {
    const who = (from + step) % count;
    if (!taken.includes(who)) return who;
  }
  return null;
};

// --- Stations -----------------------------------------------------------

// Each group's station in a round: everybody moves on by one.
export const stationOf = (group, round, stations) => (group + round) % stations;
// Groups and stations for which nobody has to stand still or share: as many rounds as the
// larger of the two, so that every group is at every station.
export const roundsOf = (groups, stations) => Math.max(groups, stations);

// Moves the clock of the rotation past every moment that has gone by. It counts from the
// moment a part should have ended, never from now: so two devices reach the same answer.
export function advance(s, now) {
  let next = s;
  while (next.ends !== null && next.ends <= now) {
    const last = next.round >= roundsOf(next.groups.length, next.stations.length) - 1;
    if (next.phase === "work" && last) next = { ...next, phase: "done", ends: null, left: null };
    else if (next.phase === "work" && next.move > 0) next = { ...next, phase: "move", ends: next.ends + next.move * 1000 };
    else next = { ...next, phase: "work", round: next.round + 1, ends: next.ends + next.minutes * 60000 };
    if (next.phase === "work" && !next.auto) next = { ...next, ends: null, left: next.minutes * 60000 };
  }
  return next;
}

// --- Taking part --------------------------------------------------------

// Somebody who has had fewest turns, at random; not the one just named, nor who is away.
export function suggest(counts, away, last, random = Math.random) {
  const here = counts.map((_, n) => n).filter((n) => !away.includes(n));
  const others = here.filter((n) => n !== last);
  const pool = others.length ? others : here;
  if (!pool.length) return null;
  const fewest = Math.min(...pool.map((n) => counts[n]));
  const first = pool.filter((n) => counts[n] === fewest);
  return first[Math.floor(random() * first.length)];
}

// --- The jar ------------------------------------------------------------

// Places for `goal` balls in a jar `width` by `height`, bottom row first, each row in the
// hollows of the one below. The balls are as large as the jar lets them be.
export function packJar(goal, width, height) {
  let r = Math.min(width, height) / 4;
  const rows = (radius) => {
    const across = Math.floor((width + 0.01) / (2 * radius));
    if (across < 1) return null;
    const shifted = Math.floor((width - radius + 0.01) / (2 * radius));
    const down = Math.floor((height - 2 * radius + 0.01) / (radius * Math.sqrt(3))) + 1;
    return { across, shifted, down, room: Math.ceil(down / 2) * across + Math.floor(down / 2) * shifted };
  };
  while (rows(r).room < goal) r *= 0.985;
  const { across, shifted } = rows(r);
  const spots = [];
  // Two rows together are half a ball wider when the shifted one has as many.
  const margin = (width - across * 2 * r - (shifted === across ? r : 0)) / 2;
  for (let row = 0; spots.length < goal; row += 1) {
    const count = row % 2 ? shifted : across;
    const start = margin + r + (row % 2 ? r : 0);
    // From the middle outwards, as things heap up.
    const order = Array.from({ length: count }, (_, n) => n).sort((a, b) => Math.abs(a - (count - 1) / 2) - Math.abs(b - (count - 1) / 2));
    for (const n of order) if (spots.length < goal) spots.push({ x: start + n * 2 * r, y: height - r - row * r * Math.sqrt(3) });
  }
  return { r, spots };
}
