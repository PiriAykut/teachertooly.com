// The mathematics behind Lab's maths tools.   node --test tests/js/math.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

const lab = (name) => import(`../../resources/js/modules/lab/${name}.js`);
const { frac, fMul, fAdd, fSame, roll } = await lab("mathCore");
const { LIMITS, question, solve } = await lab("arithmeticSteps");
const eq = await lab("equation");
const clock = await lab("clockWords");
const { inWords } = await lab("numberWords");
const stats = await lab("statisticsMath");
const chance = await lab("probabilityMath");
const fn = await lab("functionTools");
const poly = await lab("polynomial");
const units = await lab("unitsMath");
const money = await lab("moneyData");

let seed = 5;
const random = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const pick = (min, max) => min + Math.floor(random() * (max - min + 1));

// What stands in a row of the finished page, read as a number.
const rowOf = (s, r, kinds) => Number(s.cells.filter((c) => c.r === r && kinds.includes(c.k)).sort((a, b) => a.c - b.c).map((c) => c.t).join("") || NaN);
const check = (op, a, b, options) => {
  const s = solve(op, a, b, options);
  const at = `${a} ${op} ${b}`;
  const right = { add: a + b, subtract: a - b, multiply: a * b, divide: Math.floor(a / b) }[op];
  assert.equal(s.result, right, at);
  // Nothing is written off the page or on top of something else that is still there.
  const places = new Set();
  for (const c of s.cells) {
    assert.ok(c.r >= 0 && c.r < s.rows && c.c >= 0 && c.c < s.cols, `${at}: outside ${JSON.stringify(c)}`);
    assert.ok(c.from >= 0 && c.from <= s.steps.length, at);
    if (c.to) continue;
    const key = `${c.r}:${c.c}`;
    assert.ok(!places.has(key), `${at}: two at ${key}`);
    places.add(key);
  }
  if (op === "add") assert.equal(rowOf(s, 3, ["result"]), right, at);
  if (op === "subtract") { assert.equal(rowOf(s, 4, ["result"]), Math.abs(right), at); assert.equal(s.minus, a < b); }
  if (op === "multiply") assert.equal(rowOf(s, s.rows - 1, ["result"]), right, at);
  if (op === "divide") {
    assert.equal(s.rest, a % b);
    assert.equal(Number(s.cells.filter((c) => c.k === "result").sort((x, y) => x.c - y.c).map((c) => c.t).join("")), right, at);
    const last = s.steps.filter((step) => step.key === "left").at(-1);
    if (last && s.steps.at(-1).key === "left") assert.equal(last.vars.rest, a % b, at);
  }
  for (const step of s.steps) if (step.digit !== undefined) assert.ok(step.digit >= 0 && step.digit <= 9, `${at}: ${JSON.stringify(step)}`);
};
test("written arithmetic comes to the right answer, whatever the numbers", () => {
  for (const [a, b] of [[0, 0], [1000, 1], [1000, 999], [10000, 9999], [5, 99999], [99999, 99999], [400, 400], [305, 7], [20, 1005], [503, 498], [1002, 3]]) { check("add", a, b); check("subtract", a, b); }
  for (const [a, b] of [[0, 0], [0, 25], [25, 0], [9999, 999], [25, 100], [1, 999], [105, 20], [999, 9], [10, 10], [5, 123], [200, 305]]) for (const zeros of [true, false]) check("multiply", a, b, { zeros });
  for (const [a, b] of [[0, 1], [0, 99], [5, 7], [99999, 1], [99999, 99], [1000, 8], [816, 4], [612, 6], [100, 10], [10000, 99], [7, 7], [4020, 20], [305, 3]]) for (const long of ["left", "right"]) check("divide", a, b, { long });
  for (const op of Object.keys(LIMITS)) for (let n = 0; n < 3000; n += 1) {
    const big = (limit) => pick(0, 10 ** pick(1, String(limit).length) - 1);
    check(op, big(LIMITS[op][0]), Math.max(op === "divide" ? 1 : 0, big(LIMITS[op][1])), { long: n % 2 ? "left" : "right", zeros: n % 3 === 0 });
  }
});
test("multiplying row by row adds up", () => {
  const s = solve("multiply", 347, 206);
  assert.deepEqual([4, 5, 6].map((r) => rowOf(s, r, ["part"])), [2082, 0, 694]);
});
test("questions suit their level", () => {
  for (const op of Object.keys(LIMITS)) for (const level of [1, 2, 3]) for (let n = 0; n < 60; n += 1) {
    const [a, b] = question(op, level, pick);
    assert.ok(a <= LIMITS[op][0] && b <= LIMITS[op][1] && a > 0 && b > 0);
    const keys = solve(op, a, b).steps.map(({ key }) => key).join();
    if (op === "subtract") assert.ok(a > b);
    if (level === 1 && op !== "divide") assert.ok(!/Carry|borrow/.test(keys), `${a} ${op} ${b}`);
    if (level === 1 && op === "divide") assert.equal(a % b, 0);
  }
});

test("equations are solved by the suggested steps", () => {
  for (let n = 0; n < 3000; n += 1) {
    const start = n % 2 ? eq.make(pick(1, 5), pick) : eq.equation(pick(-12, 12), pick(-20, 20), pick(-12, 12), pick(-20, 20));
    const x = eq.answerOf(start);
    let now = start;
    for (let k = 0; k < 8 && eq.stateOf(now).is === "open"; k += 1) {
      now = eq.both(now, eq.nextStep(now));
      assert.ok(now);
      assert.deepEqual(eq.answerOf(now), x);
    }
    const end = eq.stateOf(now);
    if (x) {
      assert.equal(end.is, "solved", eq.equationText(start));
      assert.deepEqual(end.x, x);
      assert.ok(fSame(eq.sideAt(start[0], start[1], x), eq.sideAt(start[2], start[3], x)));
    } else assert.equal(end.is, start[1][0] === start[3][0] ? "always" : "never");
  }
  for (let level = 1; level <= 5; level += 1) for (let n = 0; n < 200; n += 1) assert.equal(eq.answerOf(eq.make(level, pick))[1], 1);
  assert.equal(eq.equationText(eq.equation(-1, 3, 2, 0)), "−x + 3 = 2x");
  assert.equal(eq.equationText(eq.equation(3, -5, 0, -2)), "3x − 5 = −2");
  assert.equal(eq.both(eq.equation(1, 0, 0, 2), { op: "divide", n: 0 }), null);
  assert.deepEqual(fAdd([1, 2], [1, 3]), [5, 6]);
  assert.deepEqual(fMul([-2, 3], [3, 4]), frac(-1, 2));
});

test("the time in words", () => {
  const at = (h, m, lang) => clock.sayTime(h * 60 + m, lang);
  assert.equal(at(3, 5, "tr"), "Saat üçü beş geçiyor");
  assert.equal(at(15, 45, "tr"), "Saat dörde çeyrek var");
  assert.equal(at(7, 30, "tr"), "Saat yedi buçuk");
  assert.equal(at(12, 30, "tr"), "Saat yarım (on iki buçuk)");
  assert.equal(at(12, 50, "tr"), "Saat bire on var");
  assert.equal(at(23, 59, "tr"), "Saat on ikiye bir var");
  assert.equal(at(0, 0, "en"), "Twelve o’clock");
  assert.equal(at(3, 15, "en"), "Quarter past three");
  assert.equal(at(10, 37, "en"), "Twenty-three minutes to eleven");
  assert.equal(at(11, 59, "en"), "One minute to twelve");
  assert.equal(at(8, 20, "en"), "Twenty past eight");
  assert.equal(clock.digital(0), "00:00");
  assert.equal(clock.digital(13 * 60 + 5, false), "1:05");
  assert.equal(clock.between(23 * 60 + 30, 45), 75);
});
test("numbers in words", () => {
  for (const [n, tr, en] of [[0, "sıfır", "zero"], [1000, "bin", "one thousand"], [1100, "bin yüz", "one thousand one hundred"], [2345, "iki bin üç yüz kırk beş", "two thousand three hundred and forty-five"], [101001, "yüz bir bin bir", "one hundred and one thousand and one"], [1000000, "bir milyon", "one million"], [70015, "yetmiş bin on beş", "seventy thousand and fifteen"]]) {
    assert.equal(inWords(n, "tr"), tr);
    assert.equal(inWords(n, "en"), en);
  }
});

test("statistics", () => {
  const d = stats.describe([7, 1, 3, 9, 5, 3, 8]);
  assert.deepEqual([d.median, d.q1, d.q3, d.range, d.modes], [5, 3, 8, 8, [3]]);
  const e = stats.describe([1, 2, 3, 4]);
  assert.deepEqual([e.mean, e.median, e.q1, e.q3, e.modes], [2.5, 2.5, 1.5, 3.5, []]);
  assert.ok(Math.abs(stats.describe([2, 4, 4, 4, 5, 5, 7, 9]).deviation - 2.13809) < 1e-4);
  assert.deepEqual(stats.describe([5]).modes, []);
  assert.deepEqual(stats.describe([1, 1, 2, 2]).modes, []);
  assert.deepEqual(stats.describe([1, 1, 2, 2, 3]).modes, [1, 2]);
  assert.deepEqual(stats.bins([0, 9, 10, 20], 10, 0).map((b) => b.count), [2, 1, 1]);
  assert.deepEqual(stats.bins([0.1, 0.2, 0.3], 0.1, 0).map((b) => b.count), [0, 1, 1, 1]);
  assert.deepEqual(stats.readNumbers("12, 15, 18"), [12, 15, 18]);
  assert.deepEqual(stats.readNumbers("12 15,5 -3"), [12, 15.5, -3]);
  assert.deepEqual(stats.readNumbers("12,15,18"), [12, 15, 18]);
  assert.equal(stats.niceStep(100, 10), 10);
});

test("chances", () => {
  assert.deepEqual(chance.outcomes({ kind: "dice", many: 2 }).map((o) => o.ways), [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]);
  assert.equal(chance.waysOf(chance.outcomes({ kind: "dice", many: 3 })), 216);
  assert.deepEqual(chance.outcomes({ kind: "coin", many: 3 }), [{ id: 3, ways: 1 }, { id: 2, ways: 3 }, { id: 1, ways: 3 }, { id: 0, ways: 1 }]);
  for (const set of [{ kind: "coin", many: 2 }, { kind: "dice", many: 2 }, { kind: "bag", mix: [3, 0, 2, 5] }]) {
    const list = chance.outcomes(set);
    const counts = {};
    for (let n = 0; n < 40000; n += 1) { const { id } = chance.trial(set); counts[id] = (counts[id] ?? 0) + 1; }
    assert.ok(Object.keys(counts).every((id) => list.some((o) => o.id === Number(id))));
    for (const { id, ways } of list) assert.ok(Math.abs(counts[id] / 40000 - ways / chance.waysOf(list)) < 0.02);
  }
});

test("functions: letters, roots, turning points, crossings", () => {
  assert.equal(fn.read("ax^2+bx+c", { a: 2, b: -3, c: 1 })(2), 3);
  assert.equal(fn.read("a sin(bx)", { a: 2, b: 0, c: 0 })(1), 0);
  assert.equal(fn.read("-x²", {})(3), -9);
  assert.equal(fn.read("qx + 1"), null);
  assert.equal(fn.read("alert(1)"), null);
  assert.deepEqual(fn.lettersIn("a cos(x) + c"), ["a", "c"]);
  const near = (found, want) => { assert.equal(found.length, want.length, JSON.stringify(found)); found.forEach((v, n) => assert.ok(Math.abs(v - want[n]) < 1e-5, `${found}`)); };
  near(fn.roots(fn.read("x^2-4"), -10, 10), [-2, 2]);
  near(fn.roots(fn.read("(x-1)^2"), -10, 10.3), [1]);
  near(fn.roots(fn.read("1/x"), -10, 10.3), []);
  near(fn.roots(fn.read("tan(x)"), -4, 4.1), [-Math.PI, 0, Math.PI]);
  near(fn.roots(fn.read("sqrt(x)"), -7, 10), [0]);
  near(fn.roots(fn.read("ln(x)"), -7, 10), [1]);
  near(fn.roots(fn.read("x^3-x"), -3.3, 3), [-1, 0, 1]);
  near(fn.roots(fn.read("x^2+1"), -10, 10), []);
  near(fn.roots(fn.read("0x"), -10, 10), []);
  near(fn.roots(fn.read("abs(x)-3"), -10, 10), [-3, 3]);
  const t = fn.turns(fn.read("x^2-x"), -10, 10);
  assert.deepEqual(t, [{ x: 0.5, y: -0.25, top: false }]);
  assert.equal(fn.turns(fn.read("1/x"), -10, 10.3).length, 0);
  assert.equal(fn.turns(fn.read("2x+1"), -10, 10.3).length, 0);
  assert.equal(fn.turns(fn.read("sin(x)^2+cos(x)^2"), -10, 10.3).length, 0);
  assert.deepEqual(fn.crossings(fn.read("x^2"), fn.read("x+2"), -10, 10), [{ x: -1, y: 1 }, { x: 2, y: 4 }]);
  assert.equal(fn.pieces(fn.read("1/x"), -10, 10.3, 20).length, 2);
  assert.equal(fn.pieces(fn.read("50x"), -10, 10.3, 20).length, 1);
  assert.equal(fn.pieces(fn.read("tan(x)"), -4, 4, 20).length, 3);
});

test("polynomials", () => {
  assert.deepEqual(poly.collect(poly.readTerms("2x^2 - 3x + 1 + x − 4")), [-3, -2, 2]);
  for (const bad of ["", "2y", "x^3", "3 +", "x++1", "(x+1)"]) assert.equal(poly.readTerms(bad), null, bad);
  assert.equal(poly.write([-3, -1, 1]), "x² − x − 3");
  assert.equal(poly.write([0, 0, 0]), "0");
  assert.equal(poly.factor([1, 0, 1]), null);
  for (let n = 0; n < 4000; n += 1) {
    const one = [pick(-4, 4) || 1, pick(-6, 6)];
    const two = [pick(-4, 4) || 2, pick(-6, 6)];
    const all = poly.multiply(one, two);
    const found = poly.factor(all);
    assert.ok(found && found.flat().every(Number.isInteger), `${all}`);
    assert.deepEqual(poly.multiply(...found).map((v) => v || 0), all.map((v) => v || 0));
  }
});

test("units are converted exactly", () => {
  const to = (group, text, from, unit) => units.written(units.convert(group, from, unit, units.readNumber(text)), "en-US");
  assert.deepEqual(to("length", "2.5", "km", "m"), { text: "2,500", exact: true });
  assert.deepEqual(to("length", "1", "in", "cm"), { text: "2.54", exact: true });
  assert.deepEqual(to("length", "1", "mi", "km"), { text: "1.609344", exact: true });
  assert.deepEqual(to("length", "1", "mm", "km"), { text: "0.000001", exact: true });
  assert.deepEqual(to("mass", "1", "lb", "g"), { text: "453.59237", exact: true });
  assert.deepEqual(to("mass", "16", "oz", "lb"), { text: "1", exact: true });
  assert.deepEqual(to("volume", "1", "m3", "L"), { text: "1,000", exact: true });
  assert.deepEqual(to("volume", "1", "gal", "L"), { text: "3.785411784", exact: true });
  assert.deepEqual(to("area", "1", "ha", "m2"), { text: "10,000", exact: true });
  assert.deepEqual(to("area", "1", "daa", "m2"), { text: "1,000", exact: true });
  assert.deepEqual(to("area", "1", "ac", "m2"), { text: "4,046.8564224", exact: true });
  assert.deepEqual(to("area", "1", "ft2", "cm2"), { text: "929.0304", exact: true });
  assert.deepEqual(to("time", "1", "wk", "min"), { text: "10,080", exact: true });
  assert.equal(to("time", "1", "min", "h").exact, false);
  assert.equal(to("time", "1", "min", "h").text, "0.0166666667");
  assert.equal(to("temperature", "100", "C", "F").text, "212");
  assert.equal(to("temperature", "-40", "F", "C").text, "−40");
  assert.equal(to("temperature", "0", "K", "C").text, "−273.15");
  assert.equal(units.convert("temperature", "C", "K", units.readNumber("-300")), null);
  assert.equal(units.readNumber("1e5"), null);
  assert.equal(units.written(units.readNumber("1234567,25"), "tr-TR").text, "1.234.567,25");
  for (const [name, { chain }] of Object.entries(units.GROUPS)) chain.slice(1).forEach((one, n) => assert.ok(units.factorOf(name, chain[n].id, one.id)[1] === 1n));
});

test("money: the fewest pieces, and change by counting up", () => {
  for (const cur of Object.keys(money.CURRENCIES)) {
    const values = money.piecesOf(cur).map(money.pieceValue);
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const unit = values.reduce(gcd);
    assert.ok(values.length && values.every((v) => Number.isInteger(v) && v > 0), `${cur}: whole amounts`);
    // Every question of every level can be paid.
    for (const level of money.levelsOf(cur)) { const step = money.grainOf(cur, level); for (const n of [2, 3, 7]) assert.ok(money.fewest(cur, n * step, 1e6), `${cur} ${level}: ${n * step}`); }
    // The best for every amount, worked out without any cleverness.
    const best = [0];
    for (let n = 1; n <= Math.min(300, 2500 / unit); n += 1) best[n] = 1 + Math.min(...values.filter((v) => v / unit <= n).map((v) => best[n - v / unit]));
    for (let n = 1; n < best.length; n += 1) {
      const found = money.fewest(cur, n * unit);
      assert.equal(found?.length, best[n] <= 60 ? best[n] : undefined, `${cur} ${n * unit}`);
      if (found) assert.equal(found.reduce((sum, id) => sum + money.pieceValue(id), 0), n * unit);
    }
  }
  assert.deepEqual(money.countUp(3750, 5000), [[50, 3800], [200, 4000], [1000, 5000]]);
  for (let n = 0; n < 500; n += 1) { const a = roll(1, 9000); const b = a + roll(0, 9000); assert.equal(money.countUp(a, b).reduce((s, [v]) => s + v, a), b); }
});

test("base ten blocks: the suggested steps do the sum, and nothing gets lost", async () => {
  const b = await lab("basten.logic");
  const act = (s, todo) => {
    if (todo.act === "join") return { ...s, counts: b.joined(s.parts), parts: null };
    if (todo.act === "group") return { ...s, counts: b.groupOne(s.counts, todo.p) };
    if (todo.act === "split") return { ...s, counts: b.splitOne(s.counts, todo.p) };
    return { ...s, counts: s.counts.map((n, p) => (p === todo.p ? n - s.left[p] : n)), left: s.left.map((n, p) => (p === todo.p ? 0 : n)) };
  };
  const tasks = [[1000, 1], [9999, 9999], [1000, 999], [2003, 1005], [100, 100]];
  for (let n = 0; n < 2000; n += 1) { const x = pick(1, 9999); tasks.push([x, pick(1, x)]); }
  for (const [x, y] of tasks) {
    let s = { mode: "subtract", places: 4, counts: b.toDigits(x), parts: null, left: b.toDigits(y) };
    for (let k = 0; k < 20 && b.next(s); k += 1) { s = act(s, b.next(s)); assert.ok(s.counts, `${x} - ${y}`); }
    assert.equal(b.inNumber(s.counts), x - y);
    assert.ok(s.left.every((n) => n === 0));
    if (x + y > 9999) continue;
    s = { mode: "add", places: 4, counts: [0, 0, 0, 0], parts: [b.toDigits(x), b.toDigits(y)], left: [0, 0, 0, 0] };
    for (let k = 0; k < 20 && b.next(s); k += 1) s = act(s, b.next(s));
    assert.deepEqual(s.counts, b.toDigits(x + y), `${x} + ${y}`);
  }
});

test("pieces on a table: tidied ones stay on it, new ones lie free", async () => {
  const m = await lab("matPieces");
  const size = (t) => (t === "n" ? [104, 54] : [60, 60]);
  let pieces = [];
  for (let n = 0; n < 60; n += 1) pieces = m.withPiece(pieces, n % 3 ? "n" : "c", null, size);
  assert.ok(m.soundPieces(pieces, (t) => "nc".includes(t), 60));
  const some = m.withPiece(m.withPiece([], "n", null, size), "n", null, size);
  assert.ok(Math.abs(some[0].x - some[1].x) * m.TABLE.width >= 104);
  assert.ok(m.soundPieces(m.arranged(pieces, ["n", "c"], size), () => true, 60));
});

test("fractions: the four operations, their steps, and zero", async () => {
  const { result, simple, stepsOf } = await lab("fractionMath");
  for (let turn = 0; turn < 500; turn += 1) {
    const [a, b] = [[pick(0, 24), pick(1, 12)], [pick(0, 24), pick(1, 12)]];
    const [x, y] = [a[0] / a[1], b[0] / b[1]];
    for (const [mode, right] of [["add", x + y], ["subtract", x - y], ["multiply", x * y], ["divide", x / y]]) {
      const found = result(mode, a, b);
      if (mode === "divide" && !b[0]) {
        assert.equal(found, null);
        assert.deepEqual(stepsOf(mode, a, b), []);
        continue;
      }
      const [n, d] = simple(found);
      assert.ok(d > 0 && Math.abs(n / d - right) < 1e-9, `${a} ${mode} ${b} = ${n}/${d}`);
      assert.ok(stepsOf(mode, a, b).length > 0);
    }
  }
  assert.deepEqual(stepsOf("divide", [3, 4], [1, 2]), [["flip", "3/4 ÷ 1/2 = 3/4 × 2/1"], ["across", "(3 × 2)/(4 × 1) = 6/4"], ["simpler", "6/4 = 3/2"]]);
  assert.deepEqual(stepsOf("add", [1, 2], [1, 2]), [["tops", "(1 + 1)/2 = 2/2"], ["simpler", "2/2 = 1"]]);
});
