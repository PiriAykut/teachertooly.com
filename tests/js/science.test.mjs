// The sums behind the science tools, against known values. Run: node --test tests/js/science.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

const lab = (name) => import(`../../resources/js/modules/lab/${name}.js`);
const near = (value, wanted, within = 1e-6) => assert.ok(Math.abs(value - wanted) <= within, `${value}, not ${wanted}`);

test("circuits: series, parallel, mixed, meters, open and short", async () => {
  const { examples, keyOf, shorted, solve } = await lab("circuit.logic");
  const amps = (name) => solve(examples[name]()).total.current;
  near(amps("series"), 3 / 20, 1e-3);
  near(amps("parallel"), 3 / 5, 1e-3);
  near(amps("mixed"), 4.5 / 15, 1e-3);
  near(amps("meters"), 4.5 / 15, 1e-3);
  const reading = (name, type) => { const parts = examples[name](); const { a, b } = Object.values(parts).find((one) => one.type === type); return solve(parts).parts[keyOf(a, b)]; };
  near(Math.abs(reading("meters", "voltmeter").v), 4.5, 0.01);
  near(Math.abs(reading("meters", "ammeter").i), 0.3, 1e-3);
  const open = examples.simple();
  Object.values(open).forEach((part) => { if (part.type === "switch") part.closed = false; });
  assert.equal(solve(open).state, "open");
  assert.equal(solve([]).state, "none");
  assert.equal(solve(examples.short()).state, "short");
  assert.ok(shorted(examples.short()));
});

test("light: Snell, the critical angle, lenses and mirrors", async () => {
  const { refract, imageOf } = await lab("light.logic");
  near(refract(1, 1.5, 30).angle, 19.4712, 1e-3);
  near(refract(1, 1.5, 0).mirrored, 0.04, 1e-9);
  near(refract(1.5, 1, 10).critical, 41.8103, 1e-3);
  assert.ok(refract(1.5, 1, 45).total);
  near(imageOf(10, 20).at, 20); near(imageOf(10, 20).m, -1);
  near(imageOf(10, 5).at, -10); near(imageOf(10, 5).m, 2);
  near(imageOf(-10, 10).at, -5); near(imageOf(-10, 10).m, 0.5);
  near(imageOf(Infinity, 30).at, -30); near(imageOf(Infinity, 30).m, 1);
  assert.equal(imageOf(10, 10).at, Infinity);
});

test("motion: the numbers agree with the formula, air shortens the throw", async () => {
  const { ideal, throwBall, dragOf, pushed } = await lab("motion.logic");
  const shot = { speed: 20, angle: 45, height: 0, g: 9.81 };
  near(ideal(shot).range, 400 / 9.81);
  near(ideal(shot).top, 200 / 19.62);
  near(throwBall({ ...shot, drag: 1e-9 }).at(-1).x, 400 / 9.81, 0.01);
  assert.ok(throwBall({ ...shot, drag: dragOf("pingpong", 1.225) }).at(-1).x < 15);
  near(pushed({ force: 50, mass: 10, mu: 0.2, start: 0 }).a, 5 - 1.962);
  assert.equal(pushed({ force: 10, mass: 10, mu: 0.2, start: 0 }).moves, false);
  near(pushed({ force: 0, mass: 10, mu: 0.2, start: 5 }).at(100).x, 25 / (2 * 1.962), 1e-6);
});

test("simple machines", async () => {
  const { leverOf, pulleyOf, rampOf, wheelOf } = await lab("lever.logic");
  const lever = leverOf({ fulcrum: 2, load: 0, effort: 10, weight: 100, force: 25 });
  near(lever.needed, 25); assert.equal(lever.state, "balanced"); assert.equal(lever.kind, 1);
  assert.equal(leverOf({ fulcrum: 0, load: 3, effort: 9, weight: 90, force: 1 }).kind, 2);
  assert.equal(leverOf({ fulcrum: 0, load: 9, effort: 3, weight: 90, force: 1 }).kind, 3);
  const pulley = pulleyOf({ ropes: 4, weight: 200, lift: 2 });
  near(pulley.needed * pulley.pulled, pulley.work);
  const ramp = rampOf({ length: 5, rise: 3, weight: 100, mu: 0 });
  near(ramp.needed, 60); near(ramp.work, ramp.direct);
  near(rampOf({ length: 5, rise: 3, weight: 100, mu: 0.5 }).needed, 100);
  near(wheelOf({ wheel: 40, axle: 10, weight: 80 }).needed, 20);
});

test("sun, earth and moon", async () => {
  const { dayLength, eclipseOf, litPart, MONTH, phaseOf, seasonOf } = await lab("space.logic");
  near(dayLength(0, 172), 12);
  near(dayLength(39, 80), 12, 0.05);
  near(dayLength(39, 172), 14.8, 0.1); // Ankara: 15.0 h with the Sun's width and bent light
  assert.equal(dayLength(80, 172), 24);
  assert.equal(dayLength(80, 355), 0);
  assert.equal(seasonOf(200), 1); assert.equal(seasonOf(10), 3);
  near(litPart(0), 0); near(litPart(MONTH / 2), 1);
  assert.equal(phaseOf(MONTH / 4), "firstQuarter");
  assert.equal(eclipseOf(0, true), "solar"); assert.equal(eclipseOf(MONTH / 2, true), "lunar");
  assert.equal(eclipseOf(0, false), null); assert.equal(eclipseOf(MONTH / 4, true), null);
});

test("density, states of matter, photosynthesis, magnets, sound", async () => {
  const { float } = await lab("density.logic");
  const ice = float({ mass: 920, volume: 1000, liquid: 1 });
  near(ice.part, 0.92); near(ice.lift, ice.weight);
  assert.equal(float({ mass: 787, volume: 100, liquid: 1 }).state, "sinks");
  assert.equal(float({ mass: 787, volume: 100, liquid: 13.55 }).state, "floats");
  const { stateAt, STOPS, substances } = await lab("matter.logic");
  for (const [id, { melt, boil }] of Object.entries(substances)) {
    near(stateAt(id, (STOPS[1] + STOPS[2]) / 2).temp, melt);
    near(stateAt(id, (STOPS[3] + STOPS[4]) / 2).temp, boil);
    assert.equal(stateAt(id, 0).phase, "solid"); assert.equal(stateAt(id, 100).phase, "gas");
  }
  const { photosynthesis } = await lab("photosynthesis.logic");
  assert.equal(photosynthesis({ light: 0, co2: 420, temp: 25, water: 80 }).rate, 0);
  assert.equal(photosynthesis({ light: 90, co2: 420, temp: 26, water: 80 }).limiting, "co2");
  const { fieldAt, polesOf } = await lab("magnet.logic");
  assert.equal(polesOf([{ x: 0, y: 0, turn: 0 }]).reduce((sum, pole) => sum + pole.q, 0), 0);
  assert.ok(fieldAt(polesOf([{ x: 0, y: 0, turn: 0 }]), 200, 0));
  const { gainOf, notes, shapes } = await lab("sound.logic");
  near(notes.find((note) => note.id === "la").hz, 440); near(notes[0].hz, 261.626, 1e-3);
  for (const shape of Object.values(shapes)) for (let turn = 0; turn < 2; turn += 0.01) assert.ok(Math.abs(shape(turn)) <= 1 + 1e-9);
  assert.ok(gainOf({ volume: 100, amplitude: 100 }) <= 0.3); assert.equal(gainOf({ volume: 0, amplitude: 100 }), 0);
});

test("measuring tasks lie on a line of the scale", async () => {
  const { cylinders, goodTask, makers, sumOf, weights } = await lab("measurement.logic");
  for (let n = 0; n < 400; n += 1) for (const size of Object.keys(cylinders).map(Number)) {
    const s = { size, offset: n % 2 > 0 };
    Object.values(makers).forEach((make) => Object.assign(s, make(s)));
    assert.ok(goodTask(s), JSON.stringify(s));
  }
  // Any whole number of grams up to 410 can be put together from the box.
  let sums = new Set([0]);
  weights.forEach((weight) => { sums = new Set([...sums, ...[...sums].map((sum) => sum + weight)]); });
  for (let gram = 1; gram <= sumOf(weights.map((_, n) => n)); gram += 1) assert.ok(sums.has(gram), `${gram} g`);
});

test("the periodic table", async () => {
  const { configuration, electronsOf, elements, findElements, kinds, uses } = await lab("periodic.data");
  assert.equal(elements.length, 118);
  for (const key of ["symbol", "tr", "en"]) assert.equal(new Set(elements.map((one) => one[key])).size, 118, key);
  assert.equal(new Set(elements.map((one) => `${one.row}:${one.column}`)).size, 118);
  for (const one of elements) {
    const { shells } = electronsOf(one.z);
    assert.equal(shells.reduce((sum, count) => sum + count, 0), one.z, one.symbol);
    // Palladium is the one without electrons in the outer shell of its period.
    assert.equal(shells.length, one.symbol === "Pd" ? 4 : one.period, one.symbol);
    assert.ok(one.mass > 0 && kinds.includes(one.kind) && /^[A-Z][a-z]?$/.test(one.symbol), one.symbol);
  }
  const count = (key, value) => elements.filter((one) => one[key] === value).length;
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((period) => count("period", period)), [2, 8, 8, 18, 18, 32, 32]);
  assert.equal(count("state", "gas"), 11); assert.equal(count("state", "liquid"), 2);
  assert.equal(count("kind", "lanthanide"), 15); assert.equal(count("kind", "actinide"), 15);
  for (const [group, size] of [[1, 7], [2, 6], [3, 2], [4, 4], [17, 6], [18, 7]]) assert.equal(count("group", group), size, `group ${group}`);
  // Masses grow with the atomic number, but for the known pairs.
  const down = elements.slice(1, 92).filter((one, n) => one.mass < elements[n].mass).map((one) => one.symbol);
  assert.deepEqual(down, ["K", "Ni", "I", "Pa"]);
  assert.deepEqual(electronsOf(26).shells, [2, 8, 14, 2]); assert.deepEqual(electronsOf(79).shells, [2, 8, 18, 32, 18, 1]); assert.deepEqual(electronsOf(92).shells, [2, 8, 18, 32, 21, 9, 2]);
  assert.equal(configuration(29), "[Ar] 3d¹⁰ 4s¹"); assert.equal(configuration(1), "1s¹"); assert.equal(configuration(46), "[Kr] 4d¹⁰");
  for (const [text, symbol] of [["demir", "Fe"], ["IRON", "Fe"], ["iyot", "I"], ["İYOT", "I"], ["79", "Au"], ["k", "K"], ["altin", "Au"]]) assert.equal(findElements(text)[0]?.symbol, symbol, text);
  assert.ok(Object.keys(uses).every((symbol) => elements.some((one) => one.symbol === symbol)));
});

test("molecules: valence and recognition", async () => {
  const m = await lab("molecule.logic");
  const { weightsOf } = m;
  const { elements } = await lab("periodic.data");
  for (const [symbol, mass] of Object.entries(weightsOf)) assert.equal(elements.find((one) => one.symbol === symbol).mass, mass);
  const plain = (text) => text.replace(/[₀-₉]/g, (d) => "₀₁₂₃₄₅₆₇₈₉".indexOf(d));
  const count = (text) => { const sum = {}; const read = (part, times) => { for (const [, e, n] of part.matchAll(/([A-Z][a-z]?)(\d*)/g)) sum[e] = (sum[e] ?? 0) + Number(n || 1) * times; }; read(plain(text).replace(/\((\w+)\)(\d*)/g, (_, inner, n) => { read(inner, Number(n || 1)); return ""; }), 1); return sum; };
  for (const one of m.molecules) {
    assert.ok(m.good(one) && m.complete(one), one.id);
    assert.equal(m.partsOf(one).length, 1, one.id);
    assert.deepEqual(m.countOf(one), count(one.formula), one.id);
    assert.equal(m.recognise({ atoms: [...one.atoms].reverse(), bonds: one.bonds.map(([a, b, order]) => [one.atoms.length - 1 - b, one.atoms.length - 1 - a, order]) })?.id, one.id);
    // No two atoms on top of each other.
    one.atoms.forEach((a, n) => one.atoms.slice(n + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 30, one.id)));
  }
  assert.ok(m.tasks.every((id) => m.molecules.some((one) => one.id === id)));
  near(m.massOf(m.molecules.find((one) => one.id === "water")), 18.015, 1e-3);
  const carbon = { atoms: [{ e: "C", x: 300, y: 150 }], bonds: [] };
  assert.equal(m.openOf(carbon, 0), 4);
  assert.equal(m.recognise(m.filled(carbon)).id, "methane");
  assert.equal(m.roomOf(m.filled(carbon), 0), 0);
  // A bond to hydrogen cannot become double; one between two carbons goes 1, 2, 3, none.
  const methane = m.filled(carbon);
  assert.equal(m.cycled(methane, 0).bonds.length, 3);
  let pair = m.attached(carbon, 0, "C");
  const seen = [];
  while (pair.bonds.length) { seen.push(pair.bonds[0][2]); pair = m.cycled(pair, 0); }
  assert.deepEqual(seen, [1, 2, 3]);
  assert.equal(m.good({ atoms: [{ e: "H", x: 1, y: 1 }, { e: "O", x: 50, y: 1 }], bonds: [[0, 1, 2]] }), false);
});

test("find it: score, help and the end", async () => {
  const { quizGood, quizNext, quizOver, quizPick, quizStart } = await lab("science.logic");
  let quiz = quizStart(["a", "b", "c"]);
  assert.ok(quizGood(quiz, ["a", "b", "c"]));
  const wrong = ["a", "b", "c"].find((id) => id !== quiz.order[0]);
  quiz = quizPick(quizPick(quiz, wrong), quiz.order[0]);
  assert.equal(quiz.score, 0); assert.ok(quiz.done);
  quiz = quizNext(quiz);
  quiz = quizPick(quiz, quiz.order[1]);
  assert.equal(quiz.score, 1);
  quiz = quizNext(quizNext(quizNext(quiz)));
  assert.ok(quizOver(quiz)); assert.equal(quiz.score, 1);
});

test("the microscope", async () => {
  const { blurOf, glareOf, lenses, samples, sharpAt } = await lab("microscope.logic");
  for (const sample of Object.keys(samples)) for (const lens of [40, 100, 400]) {
    const s = { sample, lens, focus: sharpAt(sample, lens), light: lenses[lens].light };
    assert.equal(blurOf(s), 0); assert.equal(glareOf(s), 0);
    assert.ok(s.focus >= 0 && s.focus <= 100);
  }
  assert.ok(Object.keys(lenses).every((lens) => lens * lenses[lens].field === 180000), "the view shrinks as the picture grows");
});
