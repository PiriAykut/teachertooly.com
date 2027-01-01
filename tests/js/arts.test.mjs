// The thinking behind the maths, language, music, art and code tools of Lab.  node --test tests/js/arts.test.mjs
import "./globals.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./bundle.mjs";

const lab = (name) => import(`../../resources/js/modules/lab/${name}.js`);
const near = (value, wanted, within = 1e-9) => assert.ok(Math.abs(value - wanted) <= within, `${value}, not ${wanted}`);
let seed = 9;
const random = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

test("factors: primes, trees, GCF and LCM, the sieve", async () => {
  const f = await lab("factors.logic");
  for (let n = 2; n <= 500; n += 1) {
    assert.equal(f.primesOf(n).reduce((a, b) => a * b, 1), n);
    const tree = f.growTree(n, f.finish(n, {}));
    assert.deepEqual(tree.nodes.filter((one) => !one.split).map((one) => one.value).sort((a, b) => a - b), f.primesOf(n));
    if (n <= 100) assert.equal(f.isPrime(n), f.crossedBy(n) === null);
  }
  assert.equal(Array.from({ length: 101 }, (_, n) => n).filter(f.isPrime).length, 25);
  for (const [a, b, g, l] of [[24, 36, 12, 72], [8, 9, 1, 72], [120, 64, 8, 960]]) {
    const rows = f.ladder(a, b);
    assert.equal(rows.filter((one) => one.common).reduce((p, one) => p * one.p, 1), g);
    assert.equal(rows.reduce((p, one) => p * one.p, 1), l);
    assert.deepEqual([f.gcd(a, b), f.lcm(a, b)], [g, l]);
  }
  let splits = {};
  for (let n = 0; n < 4; n += 1) splits = f.splitAt(12, splits, "r");
  assert.equal(f.growTree(12, { r: 5 }), null);
  assert.ok(f.growTree(12, splits));
});

test("trigonometry: exact values agree with the numbers", async () => {
  const t = await lab("trigonometry.logic");
  const read = (text) => { const [, sign, root, up, down] = text.match(/^(−?)(√?)(\d+)(?:\/(\d+))?$/); return (sign ? -1 : 1) * ((root ? Math.sqrt(up) : Number(up)) / Number(down ?? 1)); };
  for (const deg of t.SPECIAL) { const now = t.trig(deg); for (const name of ["sin", "cos", "tan"]) if (now[name] !== null) near(read(now.exact[name]), now[name]); }
  assert.equal(t.trig(90).tan, null);
  assert.equal(t.trig(270).tan, null);
  assert.deepEqual([t.radians(150), t.radians(180), t.radians(360), t.radians(0)], ["5π/6", "π", "2π", "0"]);
  assert.deepEqual([30, 90, 120, 200, 300].map(t.quadrant), [1, 0, 2, 3, 4]);
});

test("transformations: images and rules", async () => {
  const { areaOf, flipped, mapPoint, ruleOf, shapes } = await lab("transformations.logic");
  const base = { dx: 3, dy: -2, axis: "x", cx: 0, cy: 0, turn: 90, factor: 2 };
  assert.deepEqual(mapPoint({ ...base, kind: "slide" }, [1, 1]), [4, -1]);
  assert.deepEqual(mapPoint({ ...base, kind: "reflect", axis: "xy" }, [1, 4]), [4, 1]);
  assert.deepEqual(mapPoint({ ...base, kind: "turn" }, [2, 5]), [-5, 2]);
  assert.deepEqual(mapPoint({ ...base, kind: "turn", turn: -90, cx: 1, cy: 1 }, [1, 3]), [3, 1]);
  assert.deepEqual(mapPoint({ ...base, kind: "grow", cx: 1 }, [3, 2]), [5, 4]);
  assert.equal(ruleOf({ ...base, kind: "turn" }, String), "(−y, x)");
  for (const points of Object.values(shapes)) for (const kind of ["slide", "reflect", "turn", "grow"]) {
    const image = points.map((p) => mapPoint({ ...base, kind }, p));
    near(areaOf(image), areaOf(points) * (kind === "grow" ? 4 : 1), 1e-5);
    assert.equal(flipped(points, image), kind === "reflect");
  }
});

test("area and perimeter: outlines, holes, limits, tasks", async () => {
  const a = await lab("areaperimeter.logic");
  const wanted = { rectangle: 14, long: 16, strip: 26, ell: 20, plus: 16, stairs: 20 };
  for (const [id, cells] of Object.entries(a.samples)) { assert.equal(cells.length, 12, id); assert.equal(a.perimeterOf(cells), wanted[id], id); assert.ok(a.joined(cells)); }
  const ring = a.box(1, 1, 3, 3).filter((cell) => cell !== a.cellAt(2, 2));
  assert.equal(a.perimeterOf(ring), 16);
  assert.equal(a.outline(ring).length, 2);
  assert.equal(a.perimeterOf([a.cellAt(0, 0), a.cellAt(1, 1)]), 8);
  assert.equal(a.joined([a.cellAt(0, 0), a.cellAt(1, 1)]), false);
  assert.deepEqual(a.limits(12), [14, 26]);
  for (let n = 0; n < 200; n += 1) {
    const cells = a.sorted(Array.from({ length: 1 + Math.floor(random() * 60) }, () => Math.floor(random() * a.COLS * a.ROWS)));
    const set = new Set(cells);
    const edges = cells.reduce((sum, c) => sum + 4 - [c % a.COLS && set.has(c - 1), c % a.COLS < a.COLS - 1 && set.has(c + 1), set.has(c - a.COLS), set.has(c + a.COLS)].filter(Boolean).length, 0);
    assert.equal(a.perimeterOf(cells), edges);
    const task = a.makeTask(random);
    const [low, high] = a.limits(task.area);
    assert.ok(task.perimeter >= low && task.perimeter <= high && task.perimeter % 2 === 0);
  }
});

test("roots and affixes: harmony, softening, dropped vowels, spelling", async () => {
  const w = await load('export * from "./modules/lab/wordbuilder.logic.js";');
  const tr = { kitabım: ["kitap", "im"], kitaplıktan: ["kitap", "lik", "abl"], kitabında: ["kitap", "si", "loc"], gözlükçülüklerimizden: ["göz", "lik", "ci", "lik", "ler", "imiz", "abl"], rengi: ["renk", "acc"], burnum: ["burun", "im"], burunlar: ["burun", "ler"], şehre: ["şehir", "dat"], saatler: ["saat", "ler"], saatim: ["saat", "im"], ağaçta: ["ağaç", "loc"], yolculuğun: ["yol", "ci", "lik", "gen"], evlerinin: ["ev", "ler", "si", "gen"],
    gidiyorum: ["git", "now", "p1"], gitti: ["git", "past"], gider: ["git", "wide"], gitmeyeceğim: ["git", "neg", "will", "p1"], başlıyor: ["başla", "now"], okumuyor: ["oku", "neg", "now"], okuyacağız: ["oku", "will", "p4"], geldik: ["gel", "past", "p4"], koştular: ["koş", "past", "p6"], gelmişsiniz: ["gel", "told", "p5"], konuşurum: ["konuş", "wide", "p1"] };
  for (const [word, [root, ...chain]] of Object.entries(tr)) { assert.ok(w.allowed("tr", root, chain), word); assert.equal(w.build("tr", root, chain).word, word); }
  const rules = (...args) => w.build(...args).events.map((event) => event.rule);
  assert.deepEqual(rules("tr", "kitap", ["im"]), ["soften"]);
  assert.deepEqual(rules("tr", "burun", ["im"]), ["drop"]);
  assert.deepEqual(rules("tr", "kitap", ["ci"]), ["harden"]);
  assert.deepEqual(rules("tr", "başla", ["now"]), ["narrow"]);
  const en = { happiness: ["happy", "ness"], unhappily: ["happy", "un", "ly"], hoping: ["hope", "ing"], hopeful: ["hope", "ful"], runner: ["run", "er"], unstoppable: ["stop", "able", "un"], carries: ["carry", "s"], carrying: ["carry", "ing"], played: ["play", "ed"], reusable: ["use", "re", "able"], agreeable: ["agree", "able"], disagreement: ["agree", "dis", "ment"] };
  for (const [word, [root, ...chain]] of Object.entries(en)) { assert.ok(w.allowed("en", root, chain), word); assert.equal(w.build("en", root, chain).word, word); }
  // Every word that can be reached has a meaning, and its pieces make up the word.
  for (const lang of ["tr", "en"]) for (const root of w.rootsOf(lang)) {
    const go = (chain) => { const made = w.build(lang, root, chain); assert.ok(made.means, made.word); assert.equal(made.pieces.map((one) => one.text).join(""), made.word); w.nextOf(lang, root, chain).forEach((id) => go([...chain, id])); };
    go([]);
  }
  assert.equal(w.allowed("tr", "ev", ["im", "ler"]), false);
});

test("punctuation: a sentence comes apart and together again", async () => {
  const { sentences, twins } = await lab("punctuation.data");
  const p = await lab("punctuation.logic");
  for (const list of Object.values(sentences)) for (const [sentence, why] of list) {
    const answers = p.answersOf(sentence);
    assert.ok(why && Object.keys(answers).length);
    assert.equal(p.spoken(sentence, answers), sentence);
    assert.ok(p.marksCheck(sentence, answers).right);
    assert.ok(!p.marksCheck(sentence, {}).right);
  }
  assert.deepEqual(p.marksCheck("Gel.", { 0: "?" }), { wrong: [0], missing: [], right: false });
  const bare = (text) => text.replace(/[^\p{L} ]/gu, "").toLocaleLowerCase("tr");
  for (const list of Object.values(twins)) for (const pair of list) assert.ok(pair.every(([line]) => bare(line) === bare(pair[0][0])), pair[0][0]);
});

test("ciphers: Caesar there and back, Morse, its timing", async () => {
  const c = await lab("cipher.logic");
  assert.deepEqual([c.alphabets.tr.length, c.alphabets.en.length], [29, 26]);
  assert.equal(c.caesar("merhaba", 3, "tr"), "ÖĞTJÇDÇ");
  assert.equal(c.caesar("Hello, world!", 3, "en"), "KHOOR, ZRUOG!");
  assert.equal(c.caesar("ışık iğne", 0, "tr"), "IŞIK İĞNE");
  for (const lang of ["tr", "en"]) {
    for (const phrase of c.phrases[lang]) for (let by = 0; by < 30; by += 1) assert.equal(c.caesar(c.caesar(phrase, by, lang), -by, lang), phrase);
    const codes = Object.values(c.codes[lang]);
    assert.equal(new Set(codes).size, codes.length);
    for (const letter of c.alphabets[lang]) assert.ok(c.codes[lang][letter], letter);
    for (const word of c.signals[lang]) assert.equal(c.fromMorse(c.toMorse(word, lang).map((one) => one.code).join(" "), lang), word);
  }
  // PARIS with the gap after it is 50 dots: the measure of Morse speed.
  const { long } = c.morseTimes("PARIS", "en");
  assert.equal(long + 7, 50);
  assert.equal(c.morseTimes("E E", "en").signs[1].at, 1 + 7);
});

test("music: names, pitches, places on the staff, songs", async () => {
  const m = await lab("music.logic");
  near(m.hzOf(69), 440);
  near(m.hzOf(60), 261.6256, 1e-3);
  assert.deepEqual([60, 61, 67, 71, 72].map((n) => m.nameOf(n, "tr")), ["Do", "Do♯", "Sol", "Si", "Do"]);
  assert.deepEqual([60, 66, 69, 71].map((n) => m.nameOf(n, "en")), ["C", "F♯", "A", "B"]);
  for (let step = 14; step < 56; step += 1) assert.equal(m.stepOf(m.midiOf(step)), step);
  assert.deepEqual(m.placeOf(32, "treble"), { kind: "line", n: 2 });
  assert.deepEqual(m.placeOf(24, "bass"), { kind: "line", n: 4 });
  assert.deepEqual(m.ledgers(28, "treble"), [28]);
  assert.deepEqual(m.ledgers(40, "treble"), [40]);
  // Every tune fills whole bars of four.
  for (const [id, list] of Object.entries(m.songs)) { assert.ok(list.every(([midi, beats]) => midi >= 60 && midi <= 84 && beats > 0), id); assert.equal(list.reduce((sum, [, beats]) => sum + beats, 0) % 4, 0, id); }
});

test("rhythm: bars, samples, chance", async () => {
  const r = await lab("rhythm.logic");
  assert.deepEqual(Object.keys(r.meters).map(r.stepsOf), [8, 12, 16, 12, 7, 9]);
  near(r.stepTime("4/4", 120) * 16, 2);
  for (const [id, { meter, grid }] of Object.entries(r.presets)) for (const drum of r.drums) assert.equal(grid[drum].length, r.stepsOf(meter), `${id} ${drum}`);
  for (const meter of Object.keys(r.meters)) assert.ok(Object.values(r.makeBeat(meter, random)).every((row) => row.length === r.stepsOf(meter)));
  assert.equal(r.fitRow("x.", 5), "x.x.x");
  assert.equal(r.flip("x..", 1), "xx.");
});

test("colours: mixtures, names, groups", async () => {
  const c = await lab("colorwheel.logic");
  const mix = (r = 0, y = 0, b = 0, w = 0, k = 0) => ({ r, y, b, w, k });
  const name = (...parts) => c.mixName(mix(...parts));
  assert.deepEqual([name(1, 1), name(0, 1, 1), name(1, 0, 1), name(1), name(0, 1), name(0, 0, 1)].map((one) => one.base), ["orange", "green", "violet", "red", "yellow", "blue"]);
  assert.deepEqual([name(2, 1), name(1, 2), name(0, 2, 1), name(0, 1, 2), name(1, 0, 2), name(2, 0, 1)].map((one) => one.base), ["redOrange", "yellowOrange", "yellowGreen", "blueGreen", "blueViolet", "redViolet"]);
  assert.deepEqual([name(1, 1, 1).base, name(1, 0, 0, 2).base, name(0, 0, 0, 1).base, name(0, 0, 0, 0, 1).base, name(0, 0, 0, 1, 1).base], ["brown", "pink", "white", "black", "grey"]);
  assert.equal(name(0, 0, 2, 0, 1).tone, "dark");
  assert.equal(c.mixName(mix()), null);
  assert.deepEqual(c.schemeOf("opposite", 8), [8, 2]);
  assert.deepEqual(c.schemeOf("near", 0), [0, 1, 11]);
  for (let n = 0; n < 12; n += 1) assert.match(c.hueColor(n), /^#[0-9a-f]{6}$/);
  for (const target of c.targets) { assert.equal(c.likeness(c.mixRgb(target), c.mixRgb(target)), 100); assert.ok(c.mixName(target)); }
});

test("symmetry: lines stay small, copies and axes", async () => {
  const s = await lab("symmetry.logic");
  const scribble = Array.from({ length: 3000 }, () => [random() * 900 - 450, random() * 500 - 250]);
  const kept = s.tidy(scribble);
  assert.ok(kept.length <= s.LIMITS.points * 2 && kept.every((v, n) => Number.isInteger(v) && Math.abs(v) <= (n % 2 ? s.HIGH : s.WIDE) / 2));
  assert.deepEqual(s.tidy([[0, 0], [5, 0.2], [10, 0]]), [0, 0, 10, 0]);
  assert.equal(s.tidy([[3, 4]]).length, 2);
  assert.equal(s.copiesOf({ kind: "turn", folds: 6, mirror: true }).length, 12);
  assert.equal(s.axesOf({ kind: "turn", folds: 6, mirror: false }), 0);
  assert.equal(s.axesOf({ kind: "both" }), 2);
  for (const { strokes } of Object.values(s.samples)) assert.ok(strokes.every((one) => one.p.every(Number.isInteger)));
});

test("a movement starts, ends by itself and turns round", async () => {
  const { goodTravel, partOf, stay, travel, travelling } = await lab("artsTime");
  const go = travel(stay({}, 0), 1, 1000, 2);
  near(partOf(go, 2000, 2), 0.5);
  assert.equal(partOf(go, 9000, 2), 1);
  assert.equal(travelling(go, 9000, 2), false);
  const back = travel(go, -1, 2000, 2);
  near(partOf(back, 2500, 2), 0.25);
  assert.ok(goodTravel(back));
});
