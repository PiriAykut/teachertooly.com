// The sums behind the chemistry tools, against known values. Run: node --test tests/js/chemistry.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

const lab = (name) => import(`../../resources/js/modules/lab/${name}.js`);
const near = (value, wanted, within = 1e-6) => assert.ok(Math.abs(value - wanted) <= within, `${value}, not ${wanted}`);

test("formulas: subscripts, charges, states", async () => {
  const { between, chem } = await lab("chem.logic");
  assert.equal(chem("2H2O(l)"), "2H₂O(l)");
  assert.equal(chem("2H2O(l)", "tr"), "2H₂O(s)");
  assert.equal(chem("Zn(s)", "tr"), "Zn(k)");
  assert.equal(chem("SO4^2-").replace("-", "⁻"), "SO₄²⁻");
  assert.equal(between([[0, 10], [10, 20]], 5), 15);
  assert.equal(between([[0, 10], [10, 20]], 50), 20);
});

test("gas law: a mole at 0 °C, Boyle, Gay-Lussac, Charles, and the stops", async () => {
  const { constantOf, limits, live, makeGas, moveGas, pressure, speedOf, volume, spread } = await lab("gaslaw.logic");
  near(pressure({ n: 1, T: 273.15, V: 22.414 }), 1, 1e-3);
  near(volume({ n: 1, T: 273.15, P: 1 }), 22.414, 1e-2);
  near(speedOf("n2", 300), 517, 2);
  const at = { n: 1, T: 300, V: 20 };
  near(pressure({ ...at, V: 10 }), pressure(at) * 2);
  near(pressure({ ...at, T: 600 }), pressure(at) * 2);
  near(constantOf("T", { P: 2, V: 10 }), 20);
  const held = { ...at, hold: "P", press: pressure(at), way: 1, clock: { at: 300, since: 0 } };
  const end = live(held, 1e6);
  near(end.P, held.press, 1e-6);
  assert.ok(end.end && end.V <= 40 && end.T <= 600);
  near(end.V / end.T, 20 / 300, 1e-6);
  assert.ok(limits(held).T[0] >= 150);
  let seed = 1;
  const list = makeGas(80, () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
  for (let n = 0; n < 500; n += 1) moveGas(list, { count: 80, high: 1.2, speed: 1.5, r: 0.05 }, 0.02);
  assert.ok(list.every((p) => Math.hypot(p.x, p.z) <= 0.951 && p.y >= 0 && p.y <= 1.2));
  // All speeds together are all the particles, and hotter gas is faster.
  const all = (T) => Array.from({ length: 4000 }, (_, v) => spread("n2", T, v)).reduce((a, b) => a + b, 0);
  near(all(300), 1, 1e-3);
  near(all(600), 1, 1e-3);
  assert.ok(spread("n2", 600, 1200) > spread("n2", 300, 1200));
});

test("reactions: every equation balances, and every run goes forward", async () => {
  const { experiments, texts, totalOf } = await lab("reactions.data");
  const { atomsOf, stageAt } = await lab("reactions.logic");
  assert.deepEqual(atomsOf("2Cu(OH)2(s)"), { Cu: 2, O: 4, H: 4 });
  assert.ok(Object.keys(experiments).length >= 10);
  for (const [id, one] of Object.entries(experiments)) {
    assert.ok(texts[id], `${id} has no texts`);
    const sort = (side) => Object.entries(atomsOf(side)).sort();
    if (!one.special) assert.deepEqual(sort(one.eq[0]), sort(one.eq[1]), id);
    let last = -1;
    for (let t = 0; t <= totalOf(id); t += 0.5) { const { r } = stageAt(id, t); assert.ok(r >= last, id); last = r; }
    assert.equal(stageAt(id, 0).r, 0);
    assert.equal(stageAt(id, totalOf(id)).r, 1, id);
  }
});

test("atoms: shells, stable nuclei, goals", async () => {
  const { fitted, goalOf, isStable, mostCommon, nucleus, reached, shellsOf } = await lab("atom.logic");
  assert.deepEqual([...shellsOf(11)], [2, 8, 1]);
  assert.deepEqual([...shellsOf(20)], [2, 8, 8, 2]);
  assert.ok(isStable(6, 6) && isStable(6, 7) && !isStable(6, 8) && !isStable(1, 2));
  for (let p = 1; p <= 20; p += 1) assert.ok(isStable(p, mostCommon[p] - p), `${p}`);
  for (let n = 0; n < 60; n += 1) { const goal = goalOf(); assert.ok(isStable(goal.p, goal.n)); assert.ok(reached({ ...goal, goal })); assert.equal(fitted({ ...goal }).e, goal.e); }
  assert.equal(nucleus(6, 6).length, 12);
});

test("bonds: no electron is lost, and the kinds are right", async () => {
  const { bonds, pictureOf, typeOf, valence } = await lab("bonding.logic");
  for (const [id, one] of Object.entries(bonds)) {
    const wanted = one.metal ? valence[one.metal] + valence[one.non] * one.sides.length : valence[one.mid] + one.around.reduce((sum, [e]) => sum + valence[e], 0);
    for (const given of [0, 0.5, 1]) assert.equal(pictureOf(id, 1, given).electrons.length, wanted, id);
  }
  assert.deepEqual(["NaCl", "MgO", "H2", "O2", "HCl", "H2O", "CH4"].map(typeOf), ["ionic", "ionic", "nonpolar", "nonpolar", "polar", "polar", "nonpolar"]);
});

test("equations: the answers balance with the smallest numbers, and every molecule has a picture", async () => {
  const { list, MOST, pictures, stateOf } = await lab("equations.logic");
  for (const one of list) {
    assert.equal(stateOf(one, one.answer), "done", one.id);
    assert.ok(one.answer.every((n) => n <= MOST));
    if (one.answer.every((n) => n * 2 <= MOST)) assert.equal(stateOf(one, one.answer.map((n) => n * 2)), "double");
    one.all.forEach((formula) => assert.ok(pictures[formula], formula));
  }
  assert.equal(stateOf(list[0], [1, 1, 1]), "open");
});

test("acids: indicators cover the scale, and titration curves", async () => {
  const { bandOf, characterOf, indicators, substances } = await lab("acidbase.data");
  for (const id of Object.keys(indicators)) for (let ph = 0; ph <= 14; ph += 0.1) { const band = bandOf(id, ph); assert.ok(band === null || (ph >= band.from - 1e-9 && ph <= band.to + 1e-9), `${id} ${ph}`); }
  assert.deepEqual([2, 7, 12].map(characterOf), ["acid", "neutral", "base"]);
  assert.ok(Object.keys(substances).length >= 8);
  const { equivalence, phAt } = await lab("titration.logic");
  const s = { ca: 0.1, cb: 0.1, va: 25 };
  assert.equal(equivalence(s), 25);
  near(phAt({ ...s, kind: "strong" }, 0), 1, 0.01);
  near(phAt({ ...s, kind: "strong" }, 25), 7, 0.01);
  near(phAt({ ...s, kind: "strong" }, 50), 12.52, 0.02);
  near(phAt({ ...s, kind: "weak" }, 0), 2.87, 0.03);
  near(phAt({ ...s, kind: "weak" }, 12.5), 4.74, 0.03);
  near(phAt({ ...s, kind: "weak" }, 25), 8.72, 0.03);
  near(phAt({ ...s, kind: "ammonia" }, 0), 11.13, 0.03);
  near(phAt({ ...s, kind: "ammonia" }, 25), 5.28, 0.03);
});

test("solutions: solubility, saturation, percent", async () => {
  const { dissolvedAt, goal, percent, solubility } = await lab("solution.logic");
  near(solubility("salt", 20), 35.9);
  near(solubility("nitre", 65), 124, 1);
  const s = { solute: "salt", temp: 20, water: 200, grams: 100, stir: true, from: 0, since: 0 };
  near(goal(s), 71.8);
  near(goal({ ...s, grams: 20 }), 20);
  assert.equal(dissolvedAt(s, 0), 0);
  near(dissolvedAt(s, 1e6), 71.8);
  near(percent(20, 80), 20);
});

test("rate: each cause speeds it up, the gas at the end stays the same", async () => {
  const { GAS, gasAt, luck, makeAcid, moveAcid, pieces, rateOf, VIEW } = await lab("reactionrate.logic");
  const s = { temp: 20, conc: 1, size: "chips", cat: false };
  near(rateOf({ ...s, temp: 30 }) / rateOf(s), 2);
  near(rateOf({ ...s, conc: 2 }) / rateOf(s), 2);
  assert.ok(rateOf({ ...s, size: "powder" }) > rateOf(s) && rateOf({ ...s, size: "lump" }) < rateOf(s) && rateOf({ ...s, cat: true }) > rateOf(s));
  near(gasAt(s, 1e5), GAS);
  near(gasAt({ ...s, cat: true }, 1e5), GAS);
  assert.ok(luck({ temp: 60, cat: true }) <= 0.9);
  const list = makeAcid();
  let hits = 0;
  for (let n = 0; n < 600; n += 1) moveAcid(list, { count: 40, speed: 120, blocks: pieces.chips }, 0.03, () => { hits += 1; });
  assert.ok(hits > 20 && list.every((p) => p.x >= 0 && p.x <= VIEW.w && p.y >= -5 && p.y <= VIEW.h + 5));
});

test("separation: every mixture has an answer for every way, and one that suits", async () => {
  const { methods, mixtures, results } = await lab("separation.data");
  for (const mix of Object.keys(mixtures)) {
    for (const method of Object.keys(methods)) { const one = results[mix][method]; assert.ok(["yes", "partly", "no"].includes(one.good) && one.text.length === 2 && one.text.every(Boolean), `${mix} ${method}`); assert.ok(one.run || one.good === "no"); }
    assert.ok(Object.values(results[mix]).some((one) => one.good === "yes"), mix);
  }
  assert.equal(results.salt.filter.good, "no");
});

test("electrolysis: Faraday's law, and cells", async () => {
  const { cellOf, fullAt, gasOf, metals, TUBE } = await lab("electrolysis.logic");
  near(gasOf(1, 600, 2), 76.2, 0.1);
  near(gasOf(0.5, 300, 2) / gasOf(0.5, 300, 4), 2);
  near(gasOf(0.7, fullAt(0.7), 2), TUBE);
  const daniell = cellOf("Cu", "Zn");
  near(daniell.volts, 1.1, 1e-9);
  assert.deepEqual([daniell.anode, daniell.cathode, daniell.whole], ["Zn", "Cu", "Zn + Cu^2+ → Zn^2+ + Cu"]);
  assert.equal(cellOf("Ag", "Mg").whole, "Mg + 2Ag^+ → Mg^2+ + 2Ag");
  for (const a of Object.keys(metals)) for (const b of Object.keys(metals)) assert.ok(a === b ? cellOf(a, b).volts === 0 : cellOf(a, b).volts > 0);
});

test("flame test: lines lie in what is shown, and differ", async () => {
  const { lightOf, salts } = await lab("flametest.data");
  const all = Object.values(salts);
  all.forEach((one) => assert.ok(one.lines.length && one.lines.every(([nm, strong]) => nm >= 390 && nm <= 790 && strong > 0 && strong <= 1), one.formula));
  assert.equal(new Set(all.map((one) => String(one.lines))).size, all.length);
  assert.ok(salts.na.lines.some(([nm]) => nm === 589));
  for (let nm = 390; nm <= 790; nm += 10) assert.match(lightOf(nm), /^rgb\(\d+ \d+ \d+\)$/);
});
