import { serverNow } from "../../pair";
import { asked, cleanQuestion, letter, problemOf, trimmed, TYPES } from "./questions";
import { hash, rng, shuffle } from "./seeded";
import { pick } from "../../words";

// What the games and the quiz share while questions are being asked. Plain functions.

// The question that is on the screen, as the class may see it: `q` without its answer, `right`
// (the whole question) only once the answer is open.
export const nowOf = (q, seed, open = false) => (q ? { q: asked(q, rng(seed + hash(q.id))), right: open ? trimmed(q) : null } : null);

// A question as another device sent it, already without its answer.
const lists = { choice: ["options"], multi: ["options"], blank: ["pieces"], match: ["left", "right", "keys"], order: ["items", "keys"], sort: ["groups", "items", "keys"], label: ["spots"] };
export function cleanNow(now) {
  if (!now || typeof now !== "object" || !now.q || !TYPES.includes(now.q.type) || typeof now.q.text !== "string") return null;
  const { image, ...q } = now.q;
  if (!(lists[q.type] ?? []).every((key) => Array.isArray(q[key]) && q[key].length <= 60)) return null;
  const right = now.right ? cleanQuestion(now.right) : null;
  return { q: { ...q, ...(typeof image === "string" && image.startsWith("data:image/") ? { image } : {}) }, right: right && trimmed(right) };
}

// An answer in any of the forms questions.js reads; null: none yet.
export function cleanAnswer(value) {
  const one = (x) => (typeof x === "boolean" || Number.isInteger(x) ? x : typeof x === "string" ? x.slice(0, 2000) : null);
  return Array.isArray(value) ? value.slice(0, 40).map((x) => one(x)) : one(value);
}
// Nobody touched the order: what is on the screen is the answer.
export const given = (now, value) => (now.q.type === "order" && !(Array.isArray(value) && value.length) ? now.q.keys : value);
export const hasAnswer = (value) => (Array.isArray(value) ? value.some((one) => one !== null && one !== "") : value !== null && value !== undefined && value !== "");

// The questions that can be asked: unfinished ones are left out.
export const askable = (questions) => questions.filter((q) => !problemOf(q));

// The same question with its options in another order.
export function withMixedOptions(q, seed) {
  if (q.type !== "choice" && q.type !== "multi") return q;
  const order = shuffle(rng(seed + hash(q.id)), q.options.map((_, n) => n).filter((n) => q.options[n].trim()));
  const options = order.map((n) => q.options[n]);
  return q.type === "choice" ? { ...q, options, answer: order.indexOf(q.answer) } : { ...q, options, answers: q.answers.map((n) => order.indexOf(n)).filter((n) => n >= 0).sort() };
}
// "B" for the option on paper; the short form of an answer key.
export const shortAnswer = (q) => (q.type === "choice" ? letter(q.answer) : q.type === "multi" ? q.answers.map(letter).join(", ") : null);

// --- Clock: { ends: moment or null, left: seconds kept while it stands } ---
export const clockStart = (seconds) => ({ ends: serverNow() + seconds * 1000, left: seconds });
export const clockStop = (clock) => ({ ends: null, left: secondsLeft(clock) });
export const clockSet = (seconds) => ({ ends: null, left: seconds });
export const secondsLeft = (clock) => (clock.ends === null ? clock.left : Math.max(0, Math.round((clock.ends - serverNow()) / 100) / 10));
// The moment has passed (a little early, so that the timer that asks is not too soon).
export const clockOver = (clock) => clock.ends !== null && clock.ends - serverNow() < 60;
export const goodClock = (clock) => Boolean(clock) && (clock.ends === null || Number.isFinite(clock.ends)) && Number.isFinite(clock.left) && clock.left >= 0;

// --- Teams: [{ name, score }] ---
export const makeTeams = (count, lang, old = []) => Array.from({ length: count }, (_, n) => old[n] ?? { name: pick(["{n}. Takım", "Team {n}"], lang).replace("{n}", n + 1), score: 0 });
export const goodTeams = (teams, min, max) => Array.isArray(teams) && teams.length >= min && teams.length <= max && teams.every((team) => typeof team?.name === "string" && team.name.length <= 40 && Number.isFinite(team.score));
export const addScore = (teams, n, by) => teams.map((team, at) => (at === n ? { ...team, score: team.score + by } : team));
export const nameTeam = (teams, value) => (Number.isInteger(value?.n) && teams[value.n] && typeof value.name === "string" ? teams.map((team, n) => (n === value.n ? { ...team, name: value.name.slice(0, 40) } : team)) : teams);
// The best teams: more than one when they are level.
export const winners = (teams) => {
  const best = Math.max(...teams.map((team) => team.score));
  return teams.filter((team) => team.score === best);
};

// --- Text on paper ---
// A text in pieces that may go on over the page: its paragraphs, and very long ones cut after a sentence.
export function paragraphs(text, longest = 1400) {
  return text.split(/\n+/).map((one) => one.trim()).filter(Boolean).flatMap((one) => {
    const out = [""];
    for (const sentence of one.match(/[^.!?…]+[.!?…]*["”’)]*\s*|[.!?…]+/g) ?? [one]) {
      for (let rest = sentence; rest; rest = rest.slice(longest)) {
        if (out[out.length - 1] && out[out.length - 1].length + rest.length > longest) out.push("");
        out[out.length - 1] += rest.slice(0, longest);
      }
    }
    return out.map((part, n) => ({ text: part.trim(), first: n === 0 }));
  });
}
