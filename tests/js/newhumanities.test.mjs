// The thinking behind picturewords, tenses, poetry, mapskills, market, perspective and tournament.
import "./globals.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./bundle.mjs";

const near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} is not near ${b}`);

test("picture words: enough pictures, both languages, rounds and letters", async () => {
  const m = await load('export * from "./modules/lab/picturewords.data.js";');
  const ids = Object.keys(m.pictures);
  assert.ok(ids.length >= 60);
  assert.ok(m.themes.length >= 5);
  for (const theme of m.themes) assert.ok(m.idsOf(theme.id ?? theme).length >= 5);
  const words = ids.map((id) => m.pictures[id]);
  for (const key of ["tr", "en"]) assert.equal(new Set(words.map((one) => one[key])).size, words.length);
  for (const theme of ["all", ...m.themes]) for (let n = 0; n < 50; n += 1) assert.equal(new Set(m.dealRound(theme, 6).ids).size, 6);
});

test("tenses: known sentences, and questions with one right answer", async () => {
  const m = await load('export * from "./modules/lab/tenses.logic.js";');
  assert.equal(m.tenseIds.length, 12);
  const say = (tense, subject, verb, kind, short) => m.write(m.sentence({ tense, subject, verb, kind, short }));
  assert.match(say("present.simple", "she", "study", "positive"), /^She studies English/);
  assert.match(say("past.simple", "he", "go", "negative"), /^He did not go /);
  assert.match(say("present.perfect", "they", "write", "question"), /^Have they written a letter .*\?$/);
  assert.match(say("present.continuous", "i", "swim", "negative", true), /^I'm not swimming /);
  assert.match(say("future.perfectContinuous", "we", "drive", "positive"), /^We will have been driving a car /);
  for (let n = 0; n < 4000; n += 1) assert.ok(m.goodQuestion(m.makeQuestion(n % 2 ? "basic" : "all")));
});

test("map skills: every task can be answered", async () => {
  const m = await load('export * from "./modules/lab/mapskills.logic.js";');
  for (const mode of ["directions", "scale", "grid", "coords"]) for (let n = 0; n < 500; n += 1) assert.ok(m.goodTask(m.makeTask(mode, 10000), mode), mode);
  assert.equal(m.metres(4, 25000), 1000);
  assert.deepEqual([[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1]].map((to) => m.wayOf(m.bearing([0, 0], to))), ["n", "e", "s", "w", "ne"]);
  assert.equal(m.cellOf([1, 1])[0], "A");
  assert.equal(m.minutesAhead(15), 60);
});

test("poetry: metre, pause and rhyme of the poems given", async () => {
  const m = await load('export * from "./modules/lab/poetry.logic.js";');
  const read = (id) => { const { text, lang } = m.poems[id]; const lines = m.readLines(text, lang); const metre = m.metreOf(lines); return [metre, metre && m.findPause(lines, metre), m.schemeOf(lines, lang)]; };
  assert.deepEqual(read("karacaoglan"), [11, "6+5", "abcb"]);
  assert.deepEqual(read("elif"), [8, "4+4", "abcb"]);
  assert.deepEqual(read("mani"), [7, "4+3", "aaba"]);
  assert.equal(read("free")[0], null);
  const rhyme = (a, b) => { const one = m.rhymeOf([a, b], "tr"); return [one.type, one.letters, one.redif]; };
  assert.deepEqual(rhyme("Ölmemeye elde fermanım mı var", "Benim can vermeye dermanım mı var"), ["zengin", "erman", "ım mı var"]);
  assert.deepEqual(rhyme("Bahçelerde börülce", "Bir araya gelince").slice(0, 2), ["tam", "ce"]);
});

test("market: the two lines meet, and prices beside that leave a gap", async () => {
  const m = await load('export * from "./modules/lab/market.logic.js";');
  for (const slope of Object.keys(m.slopes)) for (const d of [-30, 0, 20]) for (const s of [-30, 0, 30]) {
    const { price, amount } = m.balance(d, s, slope);
    near(m.wanted(price, d, slope), amount);
    near(m.offered(price, s), amount);
    assert.ok(price > 0 && price < m.TOP.price);
    assert.ok(m.wanted(price - 1, d, slope) > m.offered(price - 1, s));
    assert.ok(m.wanted(price + 1, d, slope) < m.offered(price + 1, s));
  }
  near(m.balance(20, 0).price, 12);
  near(m.balance(0, 20).price, 8);
  near(m.elasticity(10, 0, "normal"), 1);
  for (const money of Object.keys(m.plans)) for (const id of m.planIds) {
    const plan = m.freshPlan(id, money);
    const all = m.summary(id, plan);
    assert.equal(all.left, 0);
    assert.equal(all.turns, Math.ceil(plan.goal / all.save));
    assert.equal(m.summary(id, { ...plan, income: 0 }).turns, null);
    assert.ok([plan.income, plan.goal, ...Object.values(plan.items)].every(Number.isInteger), `${money}: whole amounts`);
    assert.deepEqual(m.inMoney(id, m.freshPlan(id, "TRY"), "TRY", money), plan);
  }
});

test("perspective: lines into the depth go to their vanishing points", async () => {
  const m = await load('export * from "./modules/lab/perspective.logic.js";');
  const on = (a, b, [x, y]) => near(((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x)) / Math.hypot(b.x - a.x, b.y - a.y), 0, 0.01);
  const base = { horizon: 200, left: 60, right: 700, corner: [350, 380], unit: 50 };
  for (const mode of [1, 2, 3]) {
    const put = m.camera({ ...base, mode, third: [380, 440] });
    for (const [x, y] of [[0, 0], [1, 0], [0, 1.5], [2, 1]]) {
      on(put([x, y, 0]), put([x, y, 1]), [60, 200]);
      if (mode > 1) on(put([0, y, x]), put([1, y, x]), [700, 200]);
      else near(put([0, y, x]).y, put([1, y, x]).y);
      if (mode === 3) on(put([x, 0, y]), put([x, 1, y]), [380, 440]);
      else near(put([x, 0, y]).x, put([x, 1, y]).x);
    }
    assert.ok(put([0, 0, 1]).near > put([0, 0, 0]).near);
  }
  // From above the top of a low box is seen and never its underside; the other way round above the eye.
  const put = m.camera({ ...base, mode: 2, third: [0, 0] });
  const names = (at) => m.boxOf(put, at, [1, 1, 1]).seen.map(({ side }) => side);
  assert.ok(names([0, 0, 0]).includes("top") && !names([0, 0, 0]).includes("bottom"));
  assert.ok(names([0, 8, 0]).includes("bottom") && !names([0, 8, 0]).includes("top"));
  // The directions are at right angles to each other.
  const { at, f } = m.eyeOf(3, 60, 700, 200, [380, 440]);
  const ray = ([x, y]) => [x - at[0], y - at[1], f];
  const dot = (a, b) => a.reduce((sum, v, n) => sum + v * b[n], 0) / (Math.hypot(...a) * Math.hypot(...b));
  near(dot(ray([60, 200]), ray([700, 200])), 0, 0.01);
});

test("tournament: fixtures, brackets with byes, table", async () => {
  const m = await load('export * from "./modules/board/tournament.logic.js"; export { def } from "./modules/board/Tournament.jsx";');
  for (let n = m.FEWEST; n <= m.MOST; n += 1) {
    const ids = Array.from({ length: n }, (_, at) => `t${at}`);
    for (const twice of [false, true]) {
      const rounds = m.fixtures(ids, twice);
      assert.equal(rounds.length, (n % 2 ? n : n - 1) * (twice ? 2 : 1));
      const all = m.playable(rounds);
      assert.equal(all.length, (n * (n - 1)) / (twice ? 1 : 2));
      assert.equal(new Set(all.map(({ home, away }) => (twice ? `${home} ${away}` : [home, away].sort().join()))).size, all.length);
      for (const { matches, rest } of rounds) assert.equal(new Set([...matches.flatMap(({ home, away }) => [home, away]), ...(rest ? [rest] : [])]).size, n);
      for (const id of ids) { const home = all.filter((one) => one.home === id).length; assert.ok(Math.abs(home - (all.filter((one) => one.away === id).length)) <= (twice ? 0 : 3), `${n} ${id}`); }
    }
    // The first in the list wins everything: the two best meet in the final.
    const results = {};
    let rounds = m.bracket(ids, results);
    assert.equal(rounds[0].matches.filter(({ bye }) => bye).length, m.sizeFor(n) - n);
    assert.ok(rounds[0].matches.every(({ home, away }) => home || away));
    for (let guard = 0; guard < 20; guard += 1) { m.playable(rounds).forEach(({ key, home, away }) => { results[key] = Number(home.slice(1)) < Number(away.slice(1)) ? [1, 0, null] : [0, 0, 1]; }); rounds = m.bracket(ids, results); }
    assert.equal(Object.keys(results).length, n - 1);
    assert.deepEqual([rounds.at(-1).matches[0].home, rounds.at(-1).matches[0].away].sort(), ["t0", "t1"]);
    assert.equal(rounds.at(-1).matches[0].winner, "t0");
  }
  const rows = m.table(["a", "b", "c"], [{ key: 1, home: "a", away: "b" }, { key: 2, home: "b", away: "c" }, { key: 3, home: "c", away: "a" }], { 1: [2, 0, null], 2: [1, 1, null] });
  assert.deepEqual(rows.map(({ id, points, place }) => [id, points, place]), [["a", 3, 1], ["c", 1, 2], ["b", 1, 3]]);
  // A result changed early in a cup takes the later ones of the team that is out with it.
  let s = m.def.initial("tr");
  s = m.def.reduce(s, "format", "cup");
  s = m.def.reduce(s, "clear");
  for (let n = 0; n < 5; n += 1) { s = m.def.reduce(s, "home+"); s = m.def.reduce(s, "next"); }
  assert.equal(Object.keys(s.results).length, 5);
  assert.equal(m.championsOf(s).length, 1);
  const first = m.playable(m.roundsOf(s))[0].key;
  s = m.def.reduce(s, "open", first);
  s = m.def.reduce(s, "wipe");
  assert.ok(Object.keys(s.results).length < 4);
  assert.ok(m.def.check(s));
});
