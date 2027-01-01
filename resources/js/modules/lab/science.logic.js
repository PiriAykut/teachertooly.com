// What the science tools share and what has no picture: settings that stay within their limits,
// a clock that paired screens agree on, and "find it on the drawing" questions.

const tidy = (value) => Number(value.toFixed(6));
export const within = (value, min, max) => typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const range = (min, max, step = 1) => ({
  type: "step", min, max, step,
  good: (value) => within(value, min, max),
  fit: (value, old) => (typeof value === "number" && Number.isFinite(value) ? tidy(clamp(value, min, max)) : old),
});
export const oneOf = (...ids) => ({ type: "choice", ids, good: (value) => ids.includes(value), fit: (value, old) => (ids.includes(value) ? value : old) });
export const flag = { type: "toggle", good: (value) => typeof value === "boolean", fit: (value, old) => (typeof value === "boolean" ? value : old) };

// A tool's simple settings: { speed: range(0, 10), view: oneOf("a", "b"), lines: flag }.
export function settings(map) {
  return {
    check: (s) => Object.keys(map).every((key) => map[key].good(s[key])),
    put: (s, action, value) => {
      if (!Object.hasOwn(map, action)) return s;
      const next = map[action].fit(value, s[action]);
      return next === s[action] ? s : { ...s, [action]: next };
    },
    // The settings as controls. `names` gives an option's label where w(option) is not it.
    controls: (s, w, ids, names = {}) => ids.filter(Boolean).map((id) => {
      const { type, min, max, step, ids: options } = map[id];
      if (type === "step") return { id, type, label: w(id), value: s[id], min, max, step };
      if (type === "toggle") return { id, type, label: w(id), value: s[id] };
      return { id, type, label: w(id), value: s[id], options: options.map((one) => ({ id: one, label: names[id] ? names[id](one) : w(String(one)) })) };
    }),
  };
}

// --- Time: { at: seconds so far, since: when it was last started, or null } ---
export const stopped = (at = 0) => ({ at, since: null });
// `rate`: how much faster than real time it runs.
export const elapsed = (clock, now, rate = 1) => clock.at + (clock.since === null ? 0 : (Math.max(0, now - clock.since) / 1000) * rate);
export const started = (clock, now) => (clock.since === null ? { at: clock.at, since: now } : clock);
export const paused = (clock, now, rate = 1) => (clock.since === null ? clock : stopped(elapsed(clock, now, rate)));
export const goodClock = (clock) => within(clock.at, -1e12, 1e12) && (clock.since === null || within(clock.since, 0, 1e15));

// --- Finding things on a drawing ---------------------------------------
// { order: [ids to find], n: which one, missed: [wrong taps on this one], done, shown (by the teacher), score }
export const shuffled = (list, random = Math.random) => {
  const out = [...list];
  for (let n = out.length - 1; n > 0; n -= 1) {
    const m = Math.floor(random() * (n + 1));
    [out[n], out[m]] = [out[m], out[n]];
  }
  return out;
};
export const quizStart = (ids, count = 10) => ({ order: shuffled(ids).slice(0, count), n: 0, missed: [], done: false, shown: false, score: 0 });
export const quizOver = (quiz) => quiz.n >= quiz.order.length;
export function quizPick(quiz, id) {
  if (quizOver(quiz) || quiz.done || quiz.missed.includes(id)) return quiz;
  if (quiz.order[quiz.n] === id) return { ...quiz, done: true, score: quiz.score + (quiz.missed.length ? 0 : 1) };
  return { ...quiz, missed: [...quiz.missed, id] };
}
// Leaving one that was not found shows it first.
export function quizNext(quiz) {
  if (quizOver(quiz)) return quiz;
  if (!quiz.done) return { ...quiz, done: true, shown: true };
  return { ...quiz, n: quiz.n + 1, missed: [], done: false, shown: false };
}
export const quizGood = (quiz, ids) => quiz === null || (
  Array.isArray(quiz.order) && quiz.order.length > 0 && quiz.order.length <= 60 && quiz.order.every((id) => ids.includes(id))
  && Number.isInteger(quiz.n) && within(quiz.n, 0, quiz.order.length) && Array.isArray(quiz.missed) && quiz.missed.every((id) => ids.includes(id))
  && typeof quiz.done === "boolean" && typeof quiz.shown === "boolean" && within(quiz.score, 0, quiz.order.length)
);
