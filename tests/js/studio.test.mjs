// Studio: the question engine, and the makers of sums, sudokus and mazes.
import "./globals.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./bundle.mjs";

const { q, m, s, z, rngs } = await load(`
  import * as q from "./modules/studio/questions.js"; import * as m from "./modules/studio/sums.js"; import * as s from "./modules/studio/sudokuMaker.js";
  import * as z from "./modules/studio/mazeMaker.js"; import * as rngs from "./modules/studio/seeded.js"; export { q, m, s, z, rngs };`);
const { asked, blankQuestion, cleanQuestion, cleanQuestions, mark, numberOf, piecesOf, problemOf, readLines, trimmed, TYPES } = q;
const ask = (type, rest) => cleanQuestion({ ...blankQuestion(type), text: "?", ...rest });

test("mark: every type", () => {
  const choice = ask("choice", { options: ["a", "b", "c"], answer: 1 });
  assert.deepEqual([1, 0, null, undefined].map((one) => mark(choice, one)), [1, 0, 0, 0]);
  const multi = ask("multi", { options: ["a", "b", "c", "d"], answers: [0, 2] });
  assert.deepEqual([[0, 2], [0], [0, 1], [0, 1, 2, 3], [0, 0], []].map((one) => mark(multi, one)), [1, 0.5, 0, 0, 0.5, 0]);
  const truth = ask("truefalse", { answer: false });
  assert.deepEqual([false, true, null].map((one) => mark(truth, one)), [1, 0, 0]);
  const short = ask("short", { answers: ["Buz", "donmuş su", ""] });
  assert.deepEqual(["buz", " BUZ. ", "donmuş   su", "", "su"].map((one) => mark(short, one, "tr")), [1, 1, 1, 0, 0]);
  const number = ask("number", { answer: 3.5, tolerance: 0.1 });
  assert.deepEqual(["3,5", "3.5", "3.6", "3,7", "7/2", "", "x"].map((one) => mark(number, one)), [1, 1, 1, 0, 1, 0, 0]);
  const big = ask("number", { answer: 12500 });
  assert.deepEqual(["12500", "12.500", "12,500", "12 500", "12,5"].map((one) => mark(big, one)), [1, 1, 1, 1, 0]);
  const blank = ask("blank", { text: "Su [100] derecede [kaynar|buharlaşır]." });
  assert.deepEqual([["100", "buharlaşır"], ["100", ""], [], null].map((one) => mark(blank, one, "tr")), [1, 0.5, 0, 0]);
  const match = ask("match", { pairs: [{ a: "1", b: "x" }, { a: "2", b: "y" }, { a: "", b: "" }, { a: "3", b: "x" }] });
  // Two pairs with the same right side: either of them will do. The empty row is not asked.
  assert.equal(mark(match, [2, 1, 0]), 1);
  assert.equal(asked(match).left.length, 3);
  assert.equal(mark(match, [1, 1, 1]), 1 / 3);
  const order = ask("order", { items: ["a", "", "b", "c"] });
  assert.equal(mark(order, [0, 1, 2]), 1);
  assert.equal(mark(order, [1, 0, 2]), 1 / 3);
  const sort = ask("sort", { groups: ["A", "B"], items: [{ text: "x", group: 0 }, { text: "y", group: 1 }] });
  assert.deepEqual([[0, 1], [0, 0], [null, 1]].map((one) => mark(sort, one)), [1, 0.5, 0.5]);
  const label = ask("label", { image: "data:image/png;base64,AAAA", spots: [{ x: 0.1, y: 0.1, text: "Kök" }, { x: 0.5, y: 2, text: "Gövde" }] });
  assert.equal(mark(label, ["kök", "yaprak"], "tr"), 0.5);
  assert.equal(label.spots[1].y, 1);
  assert.equal(mark(ask("open", {}), "a long answer"), null);
});
test("Turkish capitals", () => {
  const q1 = ask("short", { answers: ["ışık"] });
  assert.equal(mark(q1, "IŞIK", "tr"), 1);
  assert.equal(mark(q1, "İŞİK", "tr"), 0);
  const q2 = ask("short", { answers: ["İstanbul"] });
  assert.equal(mark(q2, "istanbul", "tr"), 1);
  assert.equal(mark(ask("short", { answers: ["INK"] }), "ink", "en"), 1);
});
test("numberOf and piecesOf", () => {
  assert.deepEqual(["-2", "−2", "1/4", ".5", " 1 000 "].map(numberOf), [-2, -2, 0.25, 0.5, 1000]);
  assert.ok(["", "a", "1/0", "1.2.3", "--1"].every((text) => Number.isNaN(numberOf(text))));
  assert.deepEqual(piecesOf("[a|b] ve [ ] x"), [{ answers: ["a", "b"] }, { text: " ve [ ] x" }]);
  assert.deepEqual(piecesOf("x [a] [b]"), [{ text: "x " }, { answers: ["a"] }, { text: " " }, { answers: ["b"] }]);
  assert.deepEqual(piecesOf(""), []);
});
test("readLines", () => {
  const read = readLines("2 + 3 = 5\nBaşkent? = *Ankara | İzmir\nÇift? = *2 | 3 | *4\nDünya yuvarlaktır = DOĞRU\nSu [100] derecede kaynar.\nNeden?\n\n  = boş\nx = | ", "tr");
  assert.deepEqual(read.map((one) => one.type), ["short", "choice", "multi", "truefalse", "blank", "open"]);
  assert.deepEqual([read[0].text, read[0].answers, read[1].answer, read[2].answers, read[3].answer], ["2 + 3", ["5"], 0, [0, 2], true]);
  assert.ok(read.slice(0, 5).every((one) => problemOf(one) === null));
});
test("cleanQuestion: garbage", () => {
  for (const bad of [null, 1, "x", [], {}, { type: "nope" }, { type: "choice" }, { type: "choice", options: ["a"] }, { type: "sort", groups: ["a"] }]) assert.equal(cleanQuestion(bad), null);
  for (const type of TYPES) {
    const made = cleanQuestion({ type, text: 5, points: "x", options: [1, {}, null], answers: [9, "a", -1, 0], answer: {}, tolerance: "-3", pairs: [null, 7], items: [null, "a", 4], groups: [1, 2], spots: [null, { x: "a" }], image: "javascript:alert(1)", sample: [], tags: [1, "a"], note: {}, hint: 4, id: 7 });
    assert.ok(made, type);
    assert.deepEqual(cleanQuestion(JSON.parse(JSON.stringify(made))), made);
    assert.ok(!made.image);
    assert.doesNotThrow(() => { problemOf(made); mark(made, null); mark(made, [1, 2, "x"]); mark(made, {}); asked(made); trimmed(made); q.answerText(made, "y", "n"); });
  }
  assert.deepEqual(cleanQuestions("x"), []);
});
test("asked: no answers, and mixed", () => {
  const order = ask("order", { items: ["a", "b"] });
  for (let n = 0; n < 30; n += 1) assert.notDeepEqual(asked(order, rngs.rng(n)).items, ["a", "b"]);
  for (const one of [ask("choice", { options: ["a", "b"], answer: 1 }), ask("short", { answers: ["secret"] }), ask("blank", { text: "x [secret]" }), ask("number", { answer: 42 }), ask("open", { sample: "secret" })]) {
    const seen = { ...asked({ ...one, hint: "secret", note: "secret" }), id: "" };
    assert.ok(!("answer" in seen) && !("answers" in seen) && !/secret|42/.test(JSON.stringify(seen)), one.type);
  }
});

test("sums: right, and as asked for", () => {
  const value = (sum) => ({ add: sum.a + sum.b, sub: sum.a - sum.b, mul: sum.a * sum.b, div: (sum.a - (sum.rest ?? 0)) / sum.b })[sum.op];
  for (const topic of m.TOPICS) for (const level of [1, 2, 3, 4, 5]) for (const negative of [false, true]) for (const seed of [1, 77, 4242]) {
    const options = { topic, level, negative, rest: "any", carry: "any", places: 2 };
    const sums = m.makeSums(options, seed, 40);
    assert.equal(sums.length, 40);
    assert.deepEqual(m.makeSums(options, seed, 40), sums);
    for (const sum of sums) {
      const say = JSON.stringify({ topic, level, sum });
      if (sum.text) {
        const plain = sum.text.replace(/²/g, "**2").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
        assert.equal(new Function(`return ${plain}`)(), sum.answer, say);
        assert.ok(Number.isInteger(sum.answer) && sum.answer >= 0, say);
      } else if (sum.fraction) {
        const [[a, b], [c, d], [n, e]] = [sum.fa, sum.fb, sum.fraction];
        const right = { add: a / b + c / d, sub: a / b - c / d, mul: (a * c) / (b * d), div: (a * d) / (b * c) }[sum.op];
        assert.ok(Math.abs(right - n / e) < 1e-9 && e > 0 && m.gcd(n, e) === 1, say);
        if (!negative) assert.ok(n >= 0, say);
      } else {
        assert.equal(value(sum), sum.answer, say);
        if (sum.op === "div") assert.ok((sum.rest ?? 0) < sum.b && Number.isInteger(sum.answer), say);
        if (!negative) assert.ok(sum.a >= 0 && sum.b >= 0 && sum.answer >= 0, say);
      }
    }
  }
  for (const level of [2, 3, 4, 5]) for (const topic of ["add", "sub"]) {
    const over = (sum) => (sum.op === "add" ? m.carries(sum.a, sum.b) : m.borrows(sum.a, sum.b));
    assert.ok(m.makeSums({ topic, level, carry: "no" }, 5, 30).every((sum) => !over(sum)), `${topic} ${level} no`);
    assert.ok(m.makeSums({ topic, level, carry: "yes" }, 5, 30).every(over), `${topic} ${level} yes`);
  }
  for (const level of [1, 2, 3, 4, 5]) assert.ok(m.makeSums({ topic: "div", level, rest: "yes" }, 9, 30).every((sum) => sum.rest > 0));
  assert.ok(m.makeSums({ topic: "add", level: 1 }, 3, 30).every((sum) => sum.answer <= 10));
  assert.ok(m.makeSums({ topic: "add", level: 3, missing: true }, 3, 30).every((sum) => sum.hide));
  assert.deepEqual([m.written(125, 1, ","), m.written(-5, 2), m.written(7), m.written(120, 2)], ["12,5", "−0.05", "7", "1.20"]);
  assert.deepEqual(m.mixedOf([7, 4]), [1, 3, 4]);
  assert.equal(m.mixedOf([8, 4]), null);
});

test("sudoku: one solution", () => {
  for (const size of [4, 6, 9]) for (const level of s.LEVELS) for (const seed of size === 9 ? [1, 2, 3, 4] : [1, 2, 3, 4, 5, 6, 7, 8]) {
    const { puzzle, solution } = s.makeSudoku(size, level, seed);
    const found = s.solve(puzzle, size, 3);
    assert.equal(found.count, 1, `${size} ${level} ${seed}`);
    assert.deepEqual(found.first, solution);
    assert.equal(s.clashes(solution, size).size, 0);
    assert.ok(solution.every((n) => n >= 1 && n <= size));
    assert.ok(puzzle.every((n, at) => n === 0 || n === solution[at]));
  }
  assert.notDeepEqual(s.makeSudoku(9, "easy", 1).solution, s.makeSudoku(9, "easy", 2).solution);
  assert.equal(s.clashes([1, 1, 0, 0, ...new Array(12).fill(0)], 4).size, 2);
});

test("maze: always a way through, and one only", () => {
  for (const shape of z.SHAPES) for (const level of z.MAZE_LEVELS) for (const seed of [1, 9, 500]) {
    const maze = z.makeMaze(shape, level, seed);
    const inside = maze.cells.flatMap((on, n) => (on ? [n] : []));
    const doors = inside.reduce((sum, n) => sum + z.neighbours(maze, n).length, 0) / 2;
    // A tree: every cell joined, no round trips.
    const seen = new Set([maze.start]);
    for (const n of seen) for (const next of z.neighbours(maze, n)) seen.add(next);
    assert.equal(seen.size, inside.length, `${shape} ${level}`);
    assert.equal(doors, inside.length - 1);
    const path = z.solveMaze(maze);
    assert.equal(path[0], maze.start);
    assert.equal(path.at(-1), maze.end);
    assert.ok(path.length > maze.side / 2);
    for (let n = 1; n < path.length; n += 1) assert.ok(z.neighbours(maze, path[n - 1]).includes(path[n]));
  }
});

// --- The tools themselves, and what a screen that only watches gets ---
localStorage.setItem("ftt-pair", JSON.stringify({ role: "view", is_owner: false, targets: [] }));
const names = ["Quiz", "Answercards", "Worksheet", "Mathsheet", "Readingtext", "Sudoku", "Maze", "Writingsheet", "Printcards", "Teamquiz", "Memory", "Wordtaboo", "Whoami", "Treasure", "Escaperoom", "Mathrace", "Certificate", "Lessonplanner"];
const app = await load([
  'import React from "react"; React.useSyncExternalStore = (subscribe, get) => get(); React.useLayoutEffect = React.useEffect;',
  'export { renderToString } from "react-dom/server"; export { createElement } from "react"; export { MemoryRouter } from "react-router-dom"; export { I18nProvider } from "./i18n.jsx"; export { getPair } from "./pair.js";',
  ...names.map((name) => `import T${name}, * as M${name} from "./modules/studio/${name}.jsx";`),
  `export const tools = { ${names.map((name) => `${name}: { Tool: T${name}, all: M${name} }`).join(", ")} };`,
  'export { fitText, pagesOf } from "./modules/studio/cardmaker.js"; export { paragraphs } from "./modules/studio/session.js"; export { readySets } from "./modules/studio/sets.data.js"; export { freeName } from "./modules/kit/works.js";',
].join("\n"));
const defOf = (name) => app.tools[name].all.def;
const draw = (Tool) => app.renderToString(app.createElement(app.MemoryRouter, null, app.createElement(app.I18nProvider, null, app.createElement(Tool))));
const run = (def, state, steps) => steps.reduce((now, [action, value]) => def.reduce(now, action, value), state);

test("watching screens draw what they are sent, and no answers are in it", () => {
  assert.equal(app.getPair().room?.role, "view");
  const secrets = {
    Quiz: ["Jüpiter'in çapı", "[Ankara]", '"answer":1'], Worksheet: ["Jüpiter'in çapı", "[Ankara]", '"answer":1', '"answer":56'], Readingtext: ["cesaret ve sabır ister", "answer\":1"], Teamquiz: ["Merkür", "zıt anlamlısı"], Memory: ['"icon"'],
    Whoami: ["Mimar Sinan", "Nasreddin"], Treasure: ["korsan", "Pusula"], Escaperoom: ["BİLİM", "Örüntü"], Certificate: ["Mert Demir", "Zeynep"], Answercards: ['"answer":'],
  };
  const w = (def) => Object.assign((key) => def.words[key][0], { lang: "tr" });
  for (const name of names) {
    const def = defOf(name);
    let state = def.initial("tr");
    const start = state;
    for (let n = 0; n < 40; n += 1) {
      const seen = JSON.parse(JSON.stringify(def.secret ? def.view(state) : state));
      assert.ok(def.check(seen), `${name}: a watching screen refuses its contents`);
      localStorage.setItem(`ftt-t-${def.id}`, JSON.stringify({ v: 1, state: seen }));
      const html = draw(app.tools[name].Tool);
      assert.ok(html.length > 100 && !html.includes("kit-bar"), `${name}: drawn while watching`);
      const controls = def.controls(state, w(def)).filter((item) => item && !item.disabled && item.type !== "info");
      const item = controls[(n * 7) % controls.length];
      if (item) state = def.reduce(state, item.id, item.type === "choice" ? item.options[n % item.options.length].id : item.type === "toggle" ? !item.value : item.type === "step" ? item.min : "abc");
    }
    for (const secret of secrets[name] ?? []) assert.ok(!JSON.stringify(def.view(start)).includes(secret), `${name} gives away ${secret}`);
  }
  const taboo = defOf("Wordtaboo");
  const word = app.tools.Wordtaboo.all.wordNow(taboo.initial("tr"));
  assert.ok(!JSON.stringify(taboo.view(taboo.initial("tr"))).includes(word.word));
});

test("escape room: every lock, then the door", () => {
  const def = defOf("Escaperoom");
  const right = { tr: ["32", 1, "KİTAP", null, "36"], en: ["32", 1, "book", null, "36"] };
  for (const lang of ["tr", "en"]) {
    let s = run(def, def.initial(lang), [["enter"], ["answer", "31"], ["tryKey"]]);
    assert.deepEqual([s.at, s.bad, s.wrong], [0, true, 1]);
    for (const [n, answer] of right[lang].entries()) s = run(def, s, [["answer", n === 3 ? [0, 1, 2, 3] : answer], ["tryKey"]]);
    assert.equal(s.phase, "door", lang);
    const { letters } = app.tools.Escaperoom.all.screenOf(s);
    assert.equal([...letters.join("")].sort().join(""), [...s.code].sort().join(""));
    s = run(def, s, [["door", "xx"], ["tryDoor"]]);
    assert.equal(s.phase, "door");
    s = run(def, s, [["door", lang === "tr" ? "bilim" : "brain"], ["tryDoor"]]);
    assert.equal(s.phase, "out");
    assert.ok(s.took >= 0 && s.took < 2);
  }
  // A mistake that costs the last seconds ends the time; more time goes on at the same lock.
  let s = run(def, { ...def.initial("tr"), penalty: 60 }, [["enter"]]);
  s = { ...s, clock: { ends: Date.now() + 20000, left: 20 } };
  s = run(def, s, [["answer", "1"], ["tryKey"]]);
  assert.equal(s.phase, "late");
  assert.ok(def.check(s));
  s = def.reduce(s, "more");
  assert.deepEqual([s.phase, s.at], ["play", 0]);
});

test("treasure: a right answer moves on, the last stop wins", () => {
  const def = defOf("Treasure");
  let s = run(def, def.initial("en"), [["stops", 4], ["questions", [ask("truefalse", { answer: true })]]]);
  s = run(def, s, [["ask"], ["answer", false], ["reveal"], ["back"]]);
  assert.deepEqual([s.teams[0].score, s.turn], [0, 1]);
  for (let n = 0; s.won === null && n < 20; n += 1) s = run(def, s, [["ask"], ["answer", s.turn === 1], ["reveal"], ["back"]]);
  assert.deepEqual([s.won, s.teams.map((team) => team.score)], [1, [0, 4]]);
});

test("team quiz: points, passing on, the end", () => {
  const def = defOf("Teamquiz");
  let s = def.initial("en");
  const { questions } = s.cats[0];
  s = run(def, s, [["pick", questions[1].id], ["pass"], ["answer", true], ["reveal"]]);
  assert.deepEqual([s.turn, s.teams.map((team) => team.score)], [1, [0, 200, 0]]);
  s = def.reduce(s, "back");
  assert.equal(def.reduce(s, "pick", questions[1].id), s);
  for (const q of s.cats.flatMap((cat) => cat.questions)) s = run(def, s, [["pick", q.id], ["reveal"], ["back"]]);
  assert.equal(s.ended, true);
});

test("memory: pairs, turns and the end", () => {
  const def = defOf("Memory");
  const { deal } = app.tools.Memory.all;
  let s = run(def, def.initial("en"), [["capitals"]]);
  const cards = deal(s);
  const mate = (n) => cards.findIndex((card, m) => m !== n && card.pair === cards[n].pair);
  const other = cards.findIndex((card) => card.pair !== cards[0].pair);
  s = run(def, s, [["turn", 0], ["turn", other]]);
  assert.deepEqual([s.open.length, s.turn], [2, 0]);
  s = def.reduce(s, "settle");
  assert.deepEqual([s.open.length, s.turn], [0, 1]);
  for (let n = 0; n < cards.length; n += 1) s = run(def, s, [["turn", n], ["turn", mate(n)]]);
  assert.equal(s.teams[1].score, s.count);
  assert.equal(Object.keys(s.found).length, s.count);
});

test("maths race: the same sums for all, the first to finish wins", () => {
  const def = defOf("Mathrace");
  const { rowOf } = app.tools.Mathrace.all;
  for (const topic of ["add", "sub", "addsub", "mul", "div", "mix"]) for (const level of [1, 2, 3, 4]) {
    const s = { ...def.initial("en"), topic, level, goal: 20, seed: 77 };
    const sums = [0, 1].map((n) => rowOf(s, n));
    assert.deepEqual(...sums.map((row) => row.map((sum) => JSON.stringify(sum)).sort()));
    assert.ok(sums[0].every((sum) => Number.isInteger(sum.answer) && sum.answer >= 0 && String(sum.answer).length <= 7));
  }
  let s = { ...run(def, def.initial("en"), [["goal", 5], ["race"]]), started: Date.now() - 1000 };
  const type = (n, text) => { for (const key of [...text, "ok"]) s = def.reduce(s, "press", { n, key }); };
  type(1, "9999");
  assert.deepEqual([s.lanes[1].at, s.lanes[1].misses], [0, 1]);
  for (const sum of rowOf(s, 1)) type(1, String(sum.answer));
  assert.ok(s.lanes[1].time >= 1000 && s.lanes[0].time === null);
  assert.ok(def.check(s));
});

test("cards to print: backs meet their fronts", () => {
  const cards = Array.from({ length: 11 }, (_, n) => ({ id: String(n), a: `a${n}`, b: `b${n}` }));
  for (const landscape of [false, true]) for (const each of [2, 4, 6, 8, 9, 12]) {
    const columns = landscape ? { 2: 2, 4: 2, 6: 3, 8: 4, 9: 3, 12: 4 }[each] : { 2: 1, 4: 2, 6: 2, 8: 2, 9: 3, 12: 3 }[each];
    const pages = app.pagesOf(cards, "double", each, landscape, 1);
    for (let n = 0; n < pages.length; n += 2) pages[n].page.forEach((card, at) => {
      const row = Math.floor(at / columns);
      assert.equal(pages[n + 1].page[row * columns + (columns - 1 - (at % columns))].id, card.id);
    });
  }
  assert.ok(app.fitText("Çekoslovakyalılaştıramadıklarımızdan", 200, 100) < 14);
  const long = "Bir cümle daha. ".repeat(500);
  const parts = app.paragraphs(long);
  assert.ok(parts.length > 4 && parts.every((part) => part.text.length <= 1400));
  assert.equal(parts.map((part) => part.text).join(" "), long.trim());
});

test("readLines: a test copied from a document", () => {
  const word = readLines(`1. Türkiye'nin başkenti neresidir?
A) İstanbul
B) Ankara
C) İzmir
Cevap: B

2) Aşağıdaki cümleyi okuyun.
“Hava çok soğuktu.”
Zıt anlamlısı hangisidir?
A) sıcak B) ılık C) serin D) nemli

3. 2 + 2 = 4
4. Hangisi meyvedir?
a. masa

*b. elma
c. taş

Cevap Anahtarı: 1-B 2-A`, "tr");
  assert.deepEqual(word.map((one) => [one.type, one.text.split("\n").length, one.options?.length ?? null, one.answer ?? null, one.unsure ?? false]), [["choice", 1, 3, 1, false], ["choice", 3, 4, 0, false], ["short", 1, null, null, false], ["choice", 1, 3, 1, false]]);
  assert.equal(word[0].text, "Türkiye'nin başkenti neresidir?");
  assert.deepEqual(word[1].options, ["sıcak", "ılık", "serin", "nemli"]);
  assert.equal(word[2].text, "2 + 2");
  // Nothing says which is right: it is told. A date is no numbering. Two stars make two right answers.
  const open = readLines("What is 2 + 2?\nA. 3\nB. 4\n\nWhich are even?\n*A) 2\nB) 3\n*C) 4\nAnswer key\n", "en");
  assert.deepEqual(open.slice(0, 2).map((one) => [one.type, one.answer ?? one.answers, one.unsure ?? false]), [["choice", 0, true], ["multi", [0, 2], false]]);
  assert.equal(readLines("1. Dünya Savaşı 1914'te başladı = doğru", "tr")[0].text, "1. Dünya Savaşı 1914'te başladı");
  assert.deepEqual(readLines("¿Capital de Francia?\r\nA) Lyon\r\nB) París\r\nRespuesta: b", "es").map((one) => one.answer), [1]);
  for (const text of ["A)", "A) x", "A) x\nB) y", "1-A", "1.\n2.\nA)\nB)", "\n\n", "?\nA) B) C)"]) assert.ok(Array.isArray(readLines(text, "en")), text);
});

test("ready sets: every question can be asked, and its answer is an option", () => {
  for (const lang of ["tr", "en"]) {
    const sets = app.readySets(lang);
    assert.ok(sets.length >= 8 && new Set(sets.map((set) => set.name)).size === sets.length);
    for (const set of sets) {
      assert.ok(set.questions.length >= 8 || set === sets.at(-1), set.name);
      for (const one of set.questions) {
        assert.equal(problemOf(one), null, `${set.name}: ${one.text}`);
        assert.ok(!["open", "blank"].includes(one.type) && !("unsure" in one), `${set.name}: ${one.text}`);
        if (one.options && one.type === "choice") assert.equal(new Set(one.options).size, one.options.length, one.text);
        assert.doesNotMatch(`${one.text}${(one.options ?? []).join("")}${(one.answers ?? []).join("")}`, /[*|]/);
      }
    }
  }
});

test("quiz: the missed ones again", () => {
  const def = defOf("Quiz");
  const questions = [0, 1, 2].map((n) => ({ ...ask("truefalse", { answer: true }), id: `q${n}` }));
  let s = run(def, def.initial("en"), [["questions", questions]]);
  assert.equal(def.reduce(s, "retry"), s);
  for (const answer of [true, false, null]) s = run(def, s, [...(answer === null ? [] : [["answer", answer]]), ["reveal"], ["next"]]);
  assert.ok(def.controls(s, String).some((item) => item?.id === "retry"));
  s = def.reduce(s, "retry");
  assert.deepEqual([s.only, s.at, s.answers], [["q1", "q2"], 0, {}]);
  assert.deepEqual(def.check(JSON.parse(JSON.stringify(s))).only, ["q1", "q2"]);
  assert.deepEqual([def.view(s).only, def.check(def.view(s)).retrying], [null, true]);
  s = run(def, s, [["answer", true], ["reveal"], ["next"], ["answer", true], ["reveal"], ["next"]]);
  assert.equal(def.reduce(s, "retry"), s);
  assert.ok(!def.controls(s, String).some((item) => item?.id === "retry"));
  // A question taken away is not waited for; starting over asks them all; an older work has no `only`.
  assert.equal(def.reduce(s, "questions", [questions[0]]).only, null);
  assert.equal(def.reduce(s, "restart").only, null);
  const { only, ...older } = s;
  assert.ok(only);
  assert.equal(def.check(older).only, null);
});

test("maths sheets: each form has other sums; an older work is one sheet", () => {
  const def = defOf("Mathsheet");
  const { seedOf } = app.tools.Mathsheet.all;
  const s = run(def, { ...def.initial("tr"), seed: 999999 }, [["copies", 6], ["copies", 7]]);
  assert.equal(s.copies, 6);
  const seeds = [0, 1, 2, 3, 4, 5].map((n) => seedOf(s, n));
  assert.equal(seeds[0], s.seed);
  assert.ok(new Set(seeds).size === 6 && seeds.every(rngs.goodSeed));
  const { copies, ...older } = s;
  assert.ok(copies);
  assert.equal(def.check(older).copies, 1);
});

test("escape room: every ready room can be played to the end", () => {
  const def = defOf("Escaperoom");
  for (const lang of ["tr", "en"]) for (const room of ["museum", "space", "pirate"]) {
    let s = run(def, def.initial(lang), [[room], ["enter"]]);
    assert.equal(s.questions.length, 5);
    for (const one of s.questions) {
      assert.ok(one.hint && problemOf(one) === null, one.text);
      s = run(def, s, [["answer", one.type === "order" ? one.items.map((_, n) => n) : one.type === "number" ? String(one.answer) : one.type === "short" ? one.answers[0] : one.answer], ["tryKey"]]);
    }
    assert.equal(s.phase, "door", `${lang} ${room}`);
    s = run(def, s, [["door", s.code.toLocaleLowerCase(lang)], ["tryDoor"]]);
    assert.equal(s.phase, "out", `${lang} ${room}`);
    for (const one of s.questions.filter((q) => q.type === "short")) assert.equal([...one.answers[0].toLocaleUpperCase(lang)].sort().join(""), [...one.text.match(/\p{L}(?: – \p{L})+/u)[0].replace(/[ –]/g, "")].sort().join(""));
  }
});

test("cards: ready sets come in the language of the work, also in an older one", () => {
  const def = defOf("Printcards");
  const { lang, ...older } = def.initial("tr");
  assert.equal(lang, "tr");
  assert.equal(def.check(older).lang, "tr");
  const s = def.reduce(def.check(older), "capitals");
  assert.deepEqual([s.title, s.cards.length, s.cards[0].b], ["Başkentler", 12, "Ankara"]);
  assert.equal(def.reduce(def.initial("en"), "foreign").title, "Spanish Words");
});

test("works: a free name", () => {
  const works = [{ name: "Plan" }, { name: "Plan 2" }, { name: "Plan 3", deleted: 5 }];
  assert.deepEqual([app.freeName("Plan", works), app.freeName(" Yeni ", works)], ["Plan 3", "Yeni"]);
});
