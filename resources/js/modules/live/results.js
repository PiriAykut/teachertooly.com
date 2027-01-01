import { mark } from "../studio/questions";

// What the teacher's device makes of the answers that came in. Plain functions, tested by themselves.

const closed = ["choice", "multi", "truefalse"];
export const optionsOf = (q, yes, no) => (q.type === "truefalse" ? [yes, no] : q.options ?? []);

// How often each option was given; for other questions: right, partly, wrong.
export function tallyOf(q, values, lang) {
  if (q.type === "truefalse") return [values.filter((one) => one === true).length, values.filter((one) => one === false).length];
  if (closed.includes(q.type)) return q.options.map((_, n) => values.filter((one) => one === n || (Array.isArray(one) && one.includes(n))).length);
  if (q.type === "open") return [values.length];
  const shares = values.map((one) => mark(q, one, lang));
  return [shares.filter((one) => one >= 1).length, shares.filter((one) => one > 0 && one < 1).length, shares.filter((one) => !one).length];
}
export const isRight = (q, n) => (q.type === "truefalse" ? q.answer === (n === 0) : q.type === "choice" ? q.answer === n : q.type === "multi" && q.answers.includes(n));
export const counted = (q) => closed.includes(q.type);

// Everybody's points: [{ name, points, shares: [1, .5, null…] }], the best first. The last answer
// of a round counts. `rounds`: the name each question was asked under.
export function tableOf(questions, rounds, people, answers, lang) {
  const given = new Map(answers.map((one) => [`${one.person}|${one.round}`, one.value]));
  return people.filter((one) => one.state === "in").map(({ id, name }) => {
    const shares = questions.map((q, n) => (given.has(`${id}|${rounds[n]}`) ? mark(q, given.get(`${id}|${rounds[n]}`), lang) ?? 0 : null));
    const points = shares.reduce((sum, share, n) => sum + (share ?? 0) * questions[n].points, 0);
    return { name, points: Math.round(points * 100) / 100, shares };
  }).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
}

// Words that are the same but for capitals and spaces are one: [{ key, text, n }], most first.
export function wordsOf(texts, lang) {
  const found = new Map();
  for (const raw of texts) {
    const text = String(raw ?? "").normalize("NFC").replace(/\s+/g, " ").trim().slice(0, 30);
    const key = text.toLocaleLowerCase(lang);
    if (!key) continue;
    const old = found.get(key);
    if (old) old.n += 1;
    else found.set(key, { key, text, n: 1 });
  }
  return [...found.values()].sort((a, b) => b.n - a.n || a.key.localeCompare(b.key));
}

// Sums written out in a text that are wrong: ["7 × 8 = 54"]. Only plain "a op b = c".
export function wrongSums(text) {
  const wrong = [];
  const number = "(-?\\d+(?:[.,]\\d+)?)";
  // Not part of a longer sum, nor a fraction's or a date's piece.
  for (const match of String(text).matchAll(new RegExp(`(?<![\\d.,/+\\-−×x*÷:=)]\\s*)${number}\\s*([+\\-−×x*÷:])\\s*${number}\\s*=\\s*${number}(?![\\d/]|[.,]\\d|\\s*[+\\-−×x*÷:/])`, "g"))) {
    const [a, b, c] = [match[1], match[3], match[4]].map((one) => Number(one.replace(",", ".")));
    const is = { "+": a + b, "-": a - b, "−": a - b, "×": a * b, x: a * b, "*": a * b, "÷": a / b, ":": a / b }[match[2]];
    const places = (match[4].split(/[.,]/)[1] ?? "").length;
    if (Math.abs(is - c) > 0.5 * 10 ** -places + 1e-9) wrong.push(match[0]);
  }
  return wrong;
}
