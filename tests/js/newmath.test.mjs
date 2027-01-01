// Counting, patterns, calculus, vectors, logic and unit cubes. Run: node --test tests/js/newmath.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

const lab = (name) => import(`../../resources/js/modules/lab/${name}.logic.js`);
const near = (value, wanted, within = 1e-3) => assert.ok(value !== null && Math.abs(value - wanted) <= within, `${value}, not ${wanted}`);

test("counting: frames, groups, taking away and questions", async () => {
  const c = await lab("counting");
  const base = { mode: "add", most: 20, look: "frame", a: 8, b: 5, joined: true };
  const sum = c.build(base);
  assert.deepEqual(sum.list.map((t) => t.at), Array.from({ length: 13 }, (_, n) => n));
  assert.equal(sum.list.filter((t) => t.c === 1).length, 5);
  assert.equal(c.answerOf(sum), 13);
  const gone = c.build({ ...base, mode: "take", a: 14, b: 4 });
  assert.equal(c.left(gone), 10);
  assert.equal(c.answerOf(gone), 10);
  // Counting goes along the frame, whatever the order the things were put down in.
  const mixed = c.order([c.thing({ at: 3 }), c.thing({ at: 0 }), c.thing({ u: 0.1, v: 0.1 })]);
  assert.deepEqual(mixed.map((t) => t.n), [2, 1, 3]);
  // A thing put on a taken cell changes places.
  const swapped = c.move(sum, { i: 0, at: 12 });
  assert.equal(swapped.list[0].at, 12);
  assert.equal(swapped.list[12].at, 0);
  assert.equal(c.resize({ ...base, most: 10, a: 5, b: 5, list: [] }, "a", 8).b, 2);
  for (const mode of c.MODES) for (const most of c.MOST) for (let n = 0; n < 200; n += 1) {
    const s = c.question({ ...base, mode, most, a: 5, b: 3 });
    assert.ok(c.goodAsk(s.ask, c.answerOf(s)) && new Set(s.ask.options).size === s.ask.options.length && s.ask.options.length === 4);
    assert.ok(c.answerOf(s) <= most && s.list.every((t) => c.goodThing(t, most)));
    assert.equal(s.list.length, mode === "add" ? s.a + s.b : s.a);
  }
});

test("patterns: strings and sequences", async () => {
  const p = await lab("pattern");
  for (const kind of ["ab", "abc", "aab", "abb", "aabb", "abcd"]) for (const hole of ["end", "within"]) for (let n = 0; n < 50; n += 1) {
    const unit = p.makeUnit(kind);
    assert.equal(new Set(unit).size, new Set(p.UNITS[kind]).size);
    const blanks = p.holes(unit, hole);
    assert.ok(blanks.length >= 3 && blanks[0] >= unit.length, `${kind} ${hole}: ${blanks}`);
    assert.ok(unit.every((id) => p.choicesFor(unit).includes(id)));
    const s = { unit, blanks, fills: blanks.map((at) => p.beadAt(unit, at)) };
    assert.ok(p.goodString(s) && p.solved(s));
  }
  // Every figure has as many parts as its term says.
  for (const fig of p.FIGURES) for (let n = 1; n <= 10; n += 1) for (const [a, b] of fig === "own" ? [[3, 2], [1, 0], [4, 10], [5, -3]] : [[1, 0]]) {
    const s = { fig, a, b };
    const parts = p.figure(s, n).parts;
    assert.equal(parts.length - 2 * parts.filter((one) => one[3] === true && p.figure(s, n).kind === "dot").length + (b < 0 ? -b : 0), p.term(s, n), `${fig} ${n}`);
    if (p.ruleOf(s)) assert.equal(parts.filter((one) => one.at(p.figure(s, n).kind === "dot" ? 2 : -1) === false).length, Math.max(0, p.ruleOf(s)[1]));
  }
  assert.equal(p.term({ fig: "triangular" }, 100), 5050);
  assert.equal(p.ruleText([1, -4]), "n − 4");
  assert.equal(p.ruleText([3, 0]), "3n");
});

test("calculus: limits, slopes and areas against what is known", async () => {
  const c = await lab("calculus");
  const f = (text) => c.fnOf(text);
  const both = (text, a) => c.limit(f(text), a).both;
  near(both("(x^2 - 1)/(x - 1)", 1), 2, 1e-6);
  near(both("sin(x)/x", 0), 1, 1e-6);
  near(both("(1 - cos(x))/x^2", 0), 0.5);
  near(both("(sqrt(x + 4) - 2)/x", 0), 0.25);
  near(both("x^2", 3), 9, 1e-6);
  near(both("abs(x)", 0), 0);
  assert.equal(both("1/x^2", 0), Infinity);
  assert.deepEqual(c.limit(f("1/x"), 0), { left: -Infinity, right: Infinity, both: null });
  assert.deepEqual(c.limit(f("abs(x)/x"), 0), { left: -1, right: 1, both: null });
  assert.equal(both("ln(x)", 0), null);
  assert.equal(c.side(f("ln(x)"), 0, 1), -Infinity);
  near(c.side(f("sqrt(x)"), 0, 1), 0);
  assert.equal(both("sin(1/x)", 0), null);

  near(c.slope(f("x^2"), 3), 6, 1e-6);
  near(c.slope(f("sin(x)"), 1), Math.cos(1), 1e-5);
  near(c.slope(f("e^x"), 2), Math.E ** 2, 1e-4);
  near(c.slope(f("x^3 - 3x"), 1), 0, 1e-6);
  near(c.slope(f("1/x"), 2), -0.25, 1e-6);
  for (const [text, a] of [["abs(x - 1)", 1], ["sqrt(x)", 0], ["abs(x)/x", 0], ["1/x", 0], ["root(3, x)", 0]]) assert.equal(c.slope(f(text), a), null, text);

  near(c.integral(f("x^2"), 0, 3), 9, 1e-6);
  near(c.integral(f("sin(x)"), 0, Math.PI), 2, 1e-6);
  near(c.integral(f("1/x"), 1, Math.E), 1, 1e-6);
  near(c.integral(f("x^2"), 3, 0), -9, 1e-6);
  assert.equal(c.integral(f("1/x"), -1, 2), null);
  const sum = (kind, n) => c.sumOf(c.bars(f("x^2"), 0, 3, n, kind));
  near(sum("left", 3), 5, 1e-9);
  near(sum("right", 3), 14, 1e-9);
  near(sum("middle", 3), 8.75, 1e-9);
  near(sum("trapezoid", 3), 9.5, 1e-9);
  assert.ok(Math.abs(sum("left", 200) - 9) < 0.07 && sum("left", 200) < 9 && sum("right", 200) > 9);
  // Every ready example can be read, and begins inside its own window.
  for (const [id, one] of Object.entries(c.LIBRARY)) assert.ok(f(one.text) && one.win[0] <= Math.min(one.a, one.ab[0]) && one.win[1] >= one.ab[1], id);
  const run = { topic: "tangent", fn: "square", h: 2, a: 1, n: 8, clock: { at: 0, since: 1000 } };
  assert.equal(c.live(run, 1000).h, 2);
  assert.deepEqual([c.live(run, 1e6).h, c.live(run, 1e6).end], [c.SMALL, true]);
});

test("vectors: sizes, angles, projection and the walk", async () => {
  const v = await lab("vectors");
  assert.deepEqual(v.add([4, 1], [1, 3]), [5, 4]);
  assert.equal(v.dot([4, 1], [1, 3]), 7);
  near(v.between([1, 0], [0, 2]), 90, 1e-9);
  near(v.between([1, 1], [-2, -2]), 180, 1e-5);
  assert.equal(v.between([0, 0], [1, 1]), null);
  near(v.heading([-1, -1]), 225, 1e-9);
  assert.deepEqual(v.along([3, 4], [2, 0]), [3, 0]);
  assert.deepEqual([v.rootText([4, 6]), v.rootText([3, 4]), v.rootText([1, 1]), v.rootText([0.5, 0])], ["2√13", "5", "√2", null]);
  const way = [[0, 0], [3, 0], [3, 4]];
  assert.deepEqual(v.walk(way, 3 / 7).at, [3, 0]);
  assert.deepEqual(v.walk(way, 1).at, [3, 4]);
  assert.equal(v.walk(way, 0.8).way, 90);
});

test("logic: reading, tables and equivalences", async () => {
  const l = await lab("logic");
  const col = (text, letters = ["p", "q"]) => l.column(l.parse(text), letters).join("");
  assert.deepEqual([col("p ∧ q"), col("p ∨ q"), col("p ⊻ q"), col("p ⇒ q"), col("p ⇔ q"), col("p'")], ["1000", "1110", "0110", "1011", "1001", "0011"]);
  // The same on a keyboard, in words, and with the other signs for "not".
  for (const text of ["p => q", "p -> q", "p ise q", "P ⇒ Q"]) assert.equal(col(text), "1011", text);
  for (const text of ["~p | q", "¬p ∨ q", "p′ veya q", "p' v q"]) assert.equal(col(text), "1011", text);
  assert.equal(l.write(l.parse("p & q | r => p'")), "((p ∧ q) ∨ r) ⇒ p′");
  assert.equal(l.write(l.parse("p => q => r")), "p ⇒ (q ⇒ r)");
  for (const bad of ["", "p ∧", "(p", "p q", "p)", "x + 1", "alert(1)", "constructor", "∧ p", "'"]) assert.equal(l.parse(bad), null, bad);
  const same = (f, g) => l.same(l.parse(f), l.parse(g));
  for (const [f, g] of [["(p ∧ q)'", "p' ∨ q'"], ["(p ∨ q)'", "p' ∧ q'"], ["p ⇒ q", "p' ∨ q"], ["p ⇒ q", "q' ⇒ p'"], ["p ∧ (q ∨ r)", "(p ∧ q) ∨ (p ∧ r)"], ["p ⊻ q", "(p ⇔ q)'"], ["p ∨ (p ∧ q)", "p"]]) assert.ok(same(f, g), `${f} ≡ ${g}`);
  assert.ok(!same("p ⇒ q", "q ⇒ p"));
  assert.deepEqual(["p ∨ p'", "p ∧ p'", "p ⇒ q", "(p ∧ q) ⇒ p", "1", "0"].map((text) => l.verdict(l.parse(text))), ["tautology", "contradiction", "neither", "tautology", "tautology", "contradiction"]);
  // What is written is read back as the same thing.
  const some = (depth) => { const r = Math.random(); if (!depth || r < 0.2) return { v: "pqr"[Math.floor(Math.random() * 3)] }; if (r < 0.4) return { op: "not", a: some(depth - 1) }; return { op: ["and", "or", "xor", "if", "iff"][Math.floor(Math.random() * 5)], a: some(depth - 1), b: some(depth - 1) }; };
  for (let n = 0; n < 300; n += 1) { const one = some(3); const text = l.write(one); if (text.length <= l.MOST) assert.deepEqual(l.parse(text), one, text); }
  const atoms = { p: ["hava yağmurlu", "hava yağmurlu değil", "hava yağmurludur", "hava yağmurlu değildir"], q: ["yerler ıslak", "yerler ıslak değil", "yerler ıslaktır", "yerler ıslak değildir"] };
  assert.equal(l.say(l.parse("p ⇒ q'"), atoms, "tr"), "hava yağmurlu ise yerler ıslak değildir");
});

test("unit cubes: views, surface, questions and building", async () => {
  const i = await lab("isometric");
  const one = i.from(["00000", "00000", "00100"].concat(["00000", "00000"]));
  assert.deepEqual([i.count(one), i.surface(one)], [1, 6]);
  const two = i.from(["00000", "00000", "00200", "00000", "00000"]);
  assert.equal(i.surface(two), 10);
  const big = i.from(["22000", "22000", "00000", "00000", "00000"]);
  assert.deepEqual([i.count(big), i.surface(big)], [8, 24]);
  // Every open face but the floor's squares is one unit of the surface; the base comes on top.
  for (const h of Object.values(i.BUILDS)) assert.equal(i.surface(h), i.faces(h).filter((f) => f.face !== "floor").length + h.filter(Boolean).length);
  // An L: three high at the back left, one cube on its right, two in front of it.
  const corner = i.from(["00000", "03100", "02000", "00000", "00000"]);
  const seen = Object.fromEntries(i.SIDES.map((side) => [side, i.code(i.view(corner, side))]));
  assert.deepEqual(seen, { front: "10/10/11", back: "01/01/11", right: "01/11/11", left: "10/11/11", top: "11/10" });
  assert.deepEqual(i.decode("10/11"), [[true, false], [true, true]]);
  for (let n = 0; n < 200; n += 1) {
    const h = i.random(4 + (n % 8));
    assert.ok(i.good(h) && i.count(h) === 4 + (n % 8));
    for (const side of i.SIDES) {
      const list = i.options(h, side);
      assert.equal(list.length, 4);
      assert.equal(new Set(list).size, 4);
      assert.equal(list.filter((text) => text === i.code(i.view(h, side))).length, 1);
      assert.ok(list.every((text) => i.goodCode(text) && (side === "top" || i.stands(text))));
    }
    const goal = Object.fromEntries(["front", "right", "top"].map((side) => [side, i.code(i.view(h, side))]));
    assert.deepEqual(i.matches(h, goal), { front: true, right: true, top: true });
  }
  // A cube put against a side goes to the next place; outside the board nothing happens.
  assert.equal(i.at(i.change(one, { x: 2, z: 2, face: "right" }), 3, 2), 1);
  assert.equal(i.at(i.change(one, { x: 2, z: 2, face: "top" }), 2, 2), 2);
  assert.equal(i.count(i.change(one, { x: 2, z: 2, face: "top" }, true)), 0);
  assert.equal(i.change(i.from(["00001", "00000", "00000", "00000", "00000"]), { x: 4, z: 0, face: "right" }).at(0), 0);
  assert.deepEqual(i.placeOf(i.idOf({ face: "front", x: 1, y: 2, z: 3 })), { face: "front", x: 1, y: 2, z: 3 });
});
