// What the teacher's device makes of the students' answers, and the sieve before anything is shown.
import "./globals.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./bundle.mjs";

const { tableOf, tallyOf, wordsOf, wrongSums, doubtful, cleanDrawing, pathOf, uidIn, cleanQuestion, quiz, box, cloud, board, ticket, ideaText, csvOf, feedback } = await load([
  'export * from "./modules/live/results.js"; export { doubtful, cleanDrawing, pathOf } from "./modules/live/core.js"; export { uidIn } from "./modules/live/shared.js";',
  'export { cleanQuestion } from "./modules/studio/questions.js"; export { csvOf } from "./modules/live/parts.jsx"; export { def as quiz } from "./modules/live/Livequiz.jsx"; export { def as box } from "./modules/live/Questionbox.jsx";',
  'export { def as cloud } from "./modules/live/Wordcloud.jsx"; export { def as board } from "./modules/live/Studentboard.jsx"; export { def as ticket } from "./modules/live/Exitticket.jsx"; export { def as feedback } from "./modules/live/Quickfeedback.jsx"; export { ideaText } from "./modules/live/Aiassistant.jsx";',
].join("\n"));
const q = (raw) => cleanQuestion({ id: "q", points: 1, ...raw });
const choice = q({ type: "choice", text: "a", options: ["x", "y", "z"], answer: 1, points: 2 });
const number = q({ type: "number", text: "b", answer: 3.5, tolerance: 0 });

test("answers are counted by kind", () => {
  assert.deepEqual(tallyOf(choice, [1, 1, 0], "en"), [1, 2, 0]);
  assert.deepEqual(tallyOf(q({ type: "truefalse", text: "c", answer: true }), [true, false, true], "en"), [2, 1]);
  assert.deepEqual(tallyOf(number, ["3,5", "4", "3.5"], "tr"), [2, 0, 1]);
});
test("the table adds points, keeps rounds and people apart", () => {
  const people = [{ id: 1, name: "Ada", state: "in" }, { id: 2, name: "Can", state: "in" }, { id: 3, name: "Ece", state: "waiting" }];
  const answers = [{ person: 1, round: "r-0", value: 1 }, { person: 1, round: "r-1", value: "3,5" }, { person: 2, round: "r-0", value: 0 }, { person: 2, round: "old-1", value: "3.5" }];
  assert.deepEqual(tableOf([choice, number], ["r-0", "r-1"], people, answers, "tr"), [{ name: "Ada", points: 3, shares: [1, 1] }, { name: "Can", points: 0, shares: [0, null] }]);
});
test("the class never gets the answers early", () => {
  let s = quiz.reduce(quiz.initial("tr"), "begin");
  s = { ...s, live: { code: "123456", here: 2, table: [{ name: "Ada" }], tally: [1, 0], top: [{ name: "Ada", points: 1 }] } };
  const seen = JSON.stringify(quiz.check(JSON.parse(JSON.stringify(quiz.view(s)))));
  for (const secret of ["Ada", "answer", "tally", "note"]) assert.ok(!seen.includes(`"${secret}"`), secret);
  assert.ok(quiz.view(s).shown.q.options.length);
  assert.ok(quiz.view(quiz.reduce(s, "reveal")).shown.full);
});
test("nothing unapproved leaves the question box or the cloud", () => {
  let s = { ...box.initial("en"), on: true, live: { items: [{ id: 1, text: "Why?" }, { id: 2, text: "secret" }] } };
  assert.equal(box.view(s).live.items.length, 0);
  s = box.reduce(s, "approve", 1);
  assert.deepEqual(box.view(s).live.items.map((one) => one.id), [1]);
  let c = { ...cloud.initial("en"), on: true, live: { words: wordsOf(["Sun", "sun ", "shit", "Rain"], "en") } };
  assert.deepEqual(cloud.view(c).shown, []);
  c = cloud.reduce(c, "approveAll");
  assert.deepEqual(cloud.view(c).shown.map(({ key, n }) => [key, n]), [["sun", 2], ["rain", 1]]);
  c = cloud.reduce(c, "ok", false);
  assert.ok(!cloud.view(c).shown.some((one) => one.key === "shit"));
});
test("whose drawing, and what was written on a ticket, stays with the teacher", () => {
  const s = board.reduce(board.initial("en"), "pick", { person: 5, name: "Ada", drawing: { s: [[0, 8, 1, 2, 3, 4]] } });
  assert.ok(!JSON.stringify(board.view(s)).includes("Ada"));
  assert.ok(JSON.stringify(board.view(board.reduce(s, "names", true))).includes("Ada"));
  const t = { ...ticket.initial("en"), results: true, live: { n: 1, sheets: [{ name: "Ada", mood: 0, answers: ["hello"] }], moods: [1, 0, 0], tallies: [] } };
  assert.ok(!/Ada|hello/.test(JSON.stringify(ticket.view(t))));
  assert.equal(feedback.view({ ...feedback.initial("en"), hidden: true, hand: [3, 1, 0], live: { tally: [1, 2, 3] } }).live.tally, undefined);
});
test("the sieve", () => {
  for (const text of ["bu çok salak", "me@example.com", "0532 123 45 67", "www.x.com"]) assert.ok(doubtful(text), text);
  for (const text of ["Klasik müzik", "fotosentez", "1923", "Scunthorpe", "sıkıştırma"]) assert.ok(!doubtful(text), text);
});
test("drawings are checked", () => {
  assert.equal(cleanDrawing({ s: [[0, 8, "x", 1]] }), null);
  assert.equal(pathOf([0, 8, 5, 6]), "M5 6L5 6");
});
test("wrong sums are found, right ones and dates are not", () => {
  assert.deepEqual(wrongSums("7 × 8 = 54 ama 7 × 8 = 56, 0,1 + 0,2 = 0,3; 10 : 4 = 2,5; 1/2 + 1/2 = 1; 2 + 3 + 4 = 9; 10 ÷ 3 = 3,33"), ["7 × 8 = 54"]);
  assert.deepEqual(wrongSums("12 - 5 = 8"), ["12 - 5 = 8"]);
});
test("small things", () => {
  const uid = "A".repeat(24);
  assert.equal(uidIn(`https://teachertooly.com/studio?tool=library&material=${uid}`), uid);
  assert.equal(uidIn("https://x.com/abc"), null);
  assert.equal(ideaText([{ text: "a", parent: -1 }, { text: "b", parent: 0 }, { text: "c", parent: 3 }, { text: "d", parent: 2 }]), "- a\n  - b\n- c\n- d");
  assert.ok(csvOf([["=1+1", "-5"]]).includes(`"'=1+1";"-5"`));
});
