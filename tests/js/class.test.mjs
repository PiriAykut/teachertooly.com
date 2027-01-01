// The thinking behind the class tools and the language lab.
//   node --test tests/js/class.test.mjs
import "./globals.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { daily, dailyQuestions, kindsOfDay, wrap } from "../../resources/js/modules/board/dailyquestion.data.js";
import * as board from "../../resources/js/modules/board/logic.js";
import { alphabets, glyphNames, glyphOf, judge } from "../../resources/js/modules/lab/handwriting.data.js";
import * as language from "../../resources/js/modules/lab/language.js";
import { readySlots, slotIds } from "../../resources/js/modules/lab/storymaker.data.js";
import { cleanQuestion, problemOf } from "../../resources/js/modules/studio/questions.js";
import { load } from "./bundle.mjs";

// useClassList looks for changes of the list every now and then; here nothing waits for that.
const { setInterval } = globalThis;
globalThis.setInterval = (...args) => {
  const timer = setInterval(...args);
  timer.unref?.();
  return timer;
};
const tools = ["board/Dailyquestion", "board/Moodcheck", "board/Participation", "lab/Dictionary", "lab/Handwriting", "lab/Readingspeed", "lab/Sentences", "lab/Speech", "lab/Storymaker"];
const defs = await load(tools.map((path) => `export { def as ${path.split("/")[1]} } from "./modules/${path}.jsx";`).join("\n"));

test("Turkish words are cut into their syllables", () => {
  for (const word of ["ka-lem", "sa-at", "Türk-çe", "İs-tan-bul", "kont-rol", "e-lekt-rik", "öğ-ret-men", "bil-gi-sa-yar", "a-i-le", "ı-lık", "çift-çi", "yağ-mur", "a-ğaç", "renk", "kır-mı-zı", "Ö-mer", "rüz-gâr", "şi-ir"]) assert.deepEqual(language.syllables(word.replaceAll("-", "")), word.split("-"));
  assert.deepEqual(language.syllables("ps"), ["ps"]);
  assert.deepEqual(language.syllables(""), []);
});
test("the teacher's own cut comes first; English is never guessed", () => {
  assert.deepEqual(language.splitWord("ap-ple", "en"), ["ap", "ple"]);
  assert.deepEqual(language.splitWord("apple", "en"), ["apple"]);
  assert.deepEqual(language.splitWord("bu-gün", "tr"), ["bu", "gün"]);
  assert.deepEqual(language.splitWord("kalem", "tr"), ["ka", "lem"]);
});
test("sentences", () => {
  assert.deepEqual(language.wordsOf("  Kedi  uyudu mu? "), { words: ["Kedi", "uyudu", "mu"], end: "?" });
  assert.ok(language.sameSentence("Irmak ılık.", "ırmak ILIK", "tr"));
  assert.ok(!language.sameSentence("Kedi süt içti", "Süt kedi içti", "tr"));
});
test("reading", () => {
  assert.equal(language.countWords("Ali – okula gitti.  Sonra\nuyudu!"), 5);
  assert.equal(language.wordsAMinute(90, 60), 90);
  assert.equal(language.wordsAMinute(30, 15), 120);
  assert.equal(language.wordsAMinute(5, 0), 0);
  assert.deepEqual(language.linesOf("Bir. İki!\n\nÜç mü? Dört"), ["Bir.", "İki!", "Üç mü?", "Dört"]);
  assert.deepEqual(language.heardWords("Bugün hava çok güzel.", "bugün hava güzel", "tr"), [true, true, false, true]);
  assert.deepEqual(language.heardWords("Merhaba", "", "tr"), [false]);
});
test("reading speed: the time stands at its limit, the last word read counts", () => {
  const def = defs.Readingspeed;
  const now = Date.now();
  let s = { ...def.initial("tr"), limit: 1, started: now - 90000 };
  s = def.reduce(s, "end");
  assert.equal(s.elapsed, 60000);
  s = def.reduce(s, "last", 40);
  s = def.reduce(s, "save", " Ada ");
  assert.deepEqual([s.readers[0].name, s.readers[0].words, s.readers[0].seconds], ["Ada", 40, 60]);
  assert.deepEqual(def.view(s).readers, []);
  assert.deepEqual(def.reduce(s, "dropAll").readers, []);
});

test("jobs: nobody has two in a turn, everybody gets one in time, and not the same for ever", () => {
  const jobs = [{ id: "a", count: 2 }, { id: "b", count: 1 }, { id: "c", count: 1 }];
  const slots = board.slotsOf(jobs);
  assert.equal(slots.length, 4);
  for (const size of [4, 6, 7, 8, 16, 25]) {
    const names = Array.from({ length: size }, (_, n) => `n${n}`);
    const had = names.map(() => []);
    for (let turn = 0; turn < size * 4; turn += 1) {
      const who = board.jobsFor(names, slots, turn);
      assert.equal(new Set(who).size, 4);
      who.forEach((n, at) => had[n].push(slots[at].id));
    }
    const counts = had.map((list) => list.length);
    assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, `${size}: ${counts}`);
    assert.ok(had.every((list) => new Set(list).size > 1), `${size}`);
  }
  assert.deepEqual(board.jobsFor([], slots, 0), [null, null, null, null]);
  assert.equal(board.jobsFor(["x", "y", "z", "w", "v"], slots, 0, { "a-0": 4 })[0], 4);
  assert.equal(board.standIn([0, 1, 2], 0, 5), 3);
  assert.equal(board.standIn([0, 1], 0, 2), null);
});
test("days", () => {
  assert.ok(board.isDay("2028-02-29"));
  for (const bad of ["2027-02-29", "2027-13-01", "2027-1-1", "", null, 5]) assert.ok(!board.isDay(bad), String(bad));
  assert.equal(board.daysBetween("2027-03-20", "2027-04-05"), 16);
  assert.equal(board.addDays("2027-12-31", 1), "2028-01-01");
  assert.ok(board.isWeekend("2027-01-02") && !board.isWeekend("2027-01-04"));
});
test("stations: every group is at every station, and the clock catches up", () => {
  for (const [groups, stations] of [[4, 4], [3, 5], [5, 3], [1, 2]]) {
    for (let g = 0; g < groups; g += 1) assert.equal(new Set(Array.from({ length: board.roundsOf(groups, stations) }, (_, r) => board.stationOf(g, r, stations))).size, stations);
  }
  const s = { groups: [1, 2, 3], stations: [1, 2, 3], phase: "work", round: 0, minutes: 1, move: 30, auto: true, ends: 1000, left: null };
  assert.equal(board.advance(s, 999), s);
  assert.deepEqual([board.advance(s, 1000).phase, board.advance(s, 1000).ends], ["move", 31000]);
  const next = board.advance(s, 31000);
  assert.deepEqual([next.phase, next.round, next.ends], ["work", 1, 91000]);
  assert.deepEqual([board.advance(s, 1e9).phase, board.advance(s, 1e9).round, board.advance(s, 1e9).ends], ["done", 2, null]);
  const waits = board.advance({ ...s, auto: false }, 31000);
  assert.deepEqual([waits.round, waits.ends, waits.left], [1, null, 60000]);
});
test("taking part: one of those with fewest turns is named", () => {
  for (const r of [0, 0.5, 0.99]) {
    assert.ok([1, 3].includes(board.suggest([2, 0, 1, 0], [], null, () => r)));
    assert.equal(board.suggest([2, 0, 1, 0], [], 1, () => r), 3);
    assert.equal(board.suggest([2, 0, 1, 0], [1, 3], null, () => r), 2);
  }
  assert.equal(board.suggest([0], [], 0), 0);
  assert.equal(board.suggest([0], [0], null), null);
});
test("scores and groups", () => {
  assert.deepEqual(board.placesOf([5, 9, 9, 1]), [3, 1, 1, 4]);
  const names = Array.from({ length: 11 }, (_, n) => `n${n}`);
  const groups = board.deal(names, 4);
  assert.deepEqual(groups.flat().sort(), [...names].sort());
  assert.ok(Math.max(...groups.map((g) => g.length)) - Math.min(...groups.map((g) => g.length)) <= 1);
});
test("the jar holds its balls, whatever the goal", () => {
  for (let goal = 5; goal <= 100; goal += 1) {
    const { r, spots } = board.packJar(goal, 200, 240);
    assert.equal(spots.length, goal);
    for (const [n, a] of spots.entries()) {
      assert.ok(a.x >= r - 0.01 && a.x <= 200 - r + 0.01 && a.y >= r - 0.02 && a.y <= 240 - r + 0.01, `goal ${goal}`);
      for (const b of spots.slice(n + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 2 * r - 0.01, `goal ${goal}`);
    }
  }
});

test("questions of the day are whole in both languages", () => {
  for (const lang of ["tr", "en"]) {
    const all = dailyQuestions(lang);
    assert.equal(all.length, daily.length);
    for (const q of all) assert.ok(!problemOf(q) && cleanQuestion(q), q.text);
    for (const kind of kindsOfDay) assert.ok(dailyQuestions(lang, kind).length >= 5, kind);
  }
  assert.deepEqual([wrap(-1, 5), wrap(5, 5)], [4, 0]);
});
test("no answer leaves before it is shown", () => {
  const def = defs.Dailyquestion;
  let s = def.initial("tr");
  for (let n = 0; n < daily.length; n += 1) {
    const view = def.view(s);
    assert.equal(view.right, null);
    for (const key of ["answer", "answers", "sample", "note"]) assert.ok(view.q[key] === undefined, `${view.q.text}: ${key}`);
    assert.ok(def.view(def.reduce(s, "open", true)).right);
    s = def.reduce(s, "next");
  }
});
test("what a class screen is not told", () => {
  const mood = { ...defs.Moodcheck.initial("tr") };
  mood.counts = mood.counts.map((_, n) => n + 1);
  assert.ok(defs.Moodcheck.view(mood).counts.every((n) => n === 0));
  assert.deepEqual(defs.Moodcheck.view({ ...mood, show: true }).counts, mood.counts);
  const part = defs.Participation.initial("tr");
  const text = JSON.stringify(defs.Participation.view(part));
  assert.ok(part.names.every((name) => !text.includes(`"${name}"`)));
  const order = defs.Sentences.initial("tr");
  const seen = defs.Sentences.view(order);
  assert.deepEqual([seen.items[order.at].keys, seen.items[order.at].alts], [{ words: {}, parts: {} }, []]);
  const book = defs.Dictionary.reduce(defs.Dictionary.initial("tr"), "mode", "quiz");
  const quiz = defs.Dictionary.view(book);
  assert.equal(quiz.quiz.id, null);
  assert.ok(quiz.quiz.ask && quiz.items.every((one) => !one.meaning));
  for (const [def, view] of [[defs.Moodcheck, defs.Moodcheck.view(mood)], [defs.Participation, defs.Participation.view(part)], [defs.Sentences, seen], [defs.Dictionary, quiz]]) assert.ok(def.check(JSON.parse(JSON.stringify(view))), def.id);
});
test("dictionary practice goes on after words are changed", () => {
  const def = defs.Dictionary;
  let s = def.reduce(def.initial("en"), "mode", "quiz");
  for (let n = 0; n < 40; n += 1) {
    const at = s.quiz.options.indexOf(s.quiz.id);
    assert.ok(at >= 0 && new Set(s.quiz.options).size === 4);
    s = def.reduce(s, `pick:${at}`);
    assert.equal(s.right, n + 1);
    const old = s.quiz.id;
    s = def.reduce(s, "next");
    assert.notEqual(s.quiz.id, old);
  }
  s = def.reduce(s, "items", s.items.filter((one) => one.id !== s.quiz.id));
  assert.ok(def.check(s) && s.items.some((one) => one.id === s.quiz.id));
  assert.equal(def.reduce(s, "items", s.items.slice(0, 1)).quiz, null);
});

test("every letter and digit can be written, inside its lines", () => {
  for (const list of [alphabets.tr.small, alphabets.tr.big, alphabets.en.small, alphabets.en.big, alphabets.digits]) for (const char of list) assert.ok(glyphNames.includes(char), char);
  assert.deepEqual([alphabets.tr.small.length, alphabets.tr.big.length], [29, 29]);
  for (const char of glyphNames) {
    const { width, strokes } = glyphOf(char);
    for (const [x, y] of strokes.flat()) assert.ok(x >= 0 && x <= width && y >= -27 && y <= 141, `${char} ${x} ${y}`);
  }
});
test("tracing: kind to a shaky hand, not to another letter", () => {
  const shaky = (points) => points.map(([x, y], n) => [Math.round(x + 6 * Math.sin(n)), Math.round(y + 6 * Math.cos(n * 1.7))]);
  for (const char of glyphNames) {
    const { strokes } = glyphOf(char);
    assert.equal(judge(char, strokes), "good", char);
    assert.equal(judge(char, strokes.map(shaky)), "good", `${char}, shaky`);
    if (strokes.length > 1) assert.notEqual(judge(char, strokes.slice(0, -1)), "good", `${char}, a stroke short`);
  }
  assert.equal(judge("L", [[...glyphOf("L").strokes[0]].reverse()]), "start");
  // A ring may be begun anywhere.
  assert.equal(judge("O", [[...glyphOf("O").strokes[0]].reverse()]), "good");
  for (const [asked, drawn] of [["O", "X"], ["a", "k"], ["7", "L"], ["I", "O"], ["S", "Z"], ["İ", "I"], ["ç", "c"], ["Ö", "O"]]) assert.notEqual(judge(asked, glyphOf(drawn).strokes), "good", `${drawn} for ${asked}`);
  assert.equal(judge("a", []), null);
});
test("handwriting: a name keeps only what can be written", () => {
  const def = defs.Handwriting;
  const s = def.reduce(def.initial("tr"), "text", "Ayşe 3-B!");
  assert.equal(s.text, "Ayşe3B");
  assert.equal(def.reduce(s, "text", "?!"), s);
});

test("stories: kept cards stay, drawn ones change", () => {
  const def = defs.Storymaker;
  for (const lang of ["tr", "en"]) for (const id of slotIds) assert.ok(new Set(readySlots(lang)[id]).size >= 8, id);
  let s = def.reduce(def.initial("tr"), "lock:place", true);
  for (let n = 0; n < 20; n += 1) {
    const next = def.reduce(s, "spin");
    assert.equal(next.picks.place, s.picks.place);
    assert.notEqual(next.picks.hero, s.picks.hero);
    assert.ok(!next.moved.includes("place"));
    s = next;
  }
  assert.deepEqual(def.reduce(s, "list:hero", ["  ", ""]).lists.hero, readySlots("tr").hero);
  assert.deepEqual(def.reduce(s, "list:hero", ["Ali ", ""]).lists.hero, ["Ali"]);
});
test("speech: a shorter text keeps its place inside", () => {
  const def = defs.Speech;
  let s = def.initial("tr");
  s = def.reduce(s, "line", language.linesOf(s.text).length - 1);
  s = def.reduce(s, "text", "Tek cümle.");
  assert.equal(s.at, 0);
  assert.ok(def.check(s) && s.order === null);
});
