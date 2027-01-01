// The sums behind the newer science tools, against known values. Run: node --test tests/js/newscience.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

const lab = (name) => import(`../../resources/js/modules/lab/${name}.js`);
const near = (value, wanted, within = 1e-6) => assert.ok(Math.abs(value - wanted) <= within, `${value}, not ${wanted}`);
const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

test("circular motion: force, period, letting go along the tangent, the bend", async () => {
  const { bend, circle, onBend, onString } = await lab("circularmotion.logic");
  const at = circle({ v: 4, r: 2, m: 0.5 });
  near(at.a, 8); near(at.F, 4); near(at.T, Math.PI); near(at.f * at.T, 1);
  near(circle({ v: 8, r: 2, m: 0.5 }).F, at.F * 4);
  const gone = onString(3, 2, 1);
  near(gone.far, 4);
  near(Math.hypot(gone.x, gone.y), Math.hypot(2, 4));
  const before = onString(1, 2);
  near((gone.x - before.x) * before.x + (gone.y - before.y) * before.y, 0);
  const car = bend({ v: 20, r: 50, m: 1000, road: "dry" });
  near(car.top, Math.sqrt(0.8 * 9.81 * 50), 1e-9);
  assert.ok(bend({ v: car.top - 0.01, r: 50, m: 1000, road: "dry" }).holds && !bend({ v: car.top + 0.01, r: 50, m: 1900, road: "dry" }).holds);
  near(onBend(1, 50, 50).out, 0);
  assert.ok(onBend(1, 50, 80).out > 3);
  near(onBend(0, 50, 80).x, 50);
});

test("electric field: Coulomb, potential, lines between the charges, work = charge x voltage", async () => {
  const { equals, fieldAt, fieldLines, flight, layouts, SIZE } = await lab("electricfield.logic");
  const one = [{ q: 4, x: 100, y: 100 }];
  const at = fieldAt(one, 200, 100);
  near(at.E, 3595.2, 1); near(at.V, 359.5, 0.2);
  assert.ok(at.ex > 0 && Math.abs(at.ey) < 1e-9);
  near(fieldAt(one, 300, 100).E, at.E / 4, 1);
  near(fieldAt(layouts.same, 360, 210).E, 0, 1e-6);
  near(fieldAt(layouts.dipole, 360, 50).V, 0, 1e-6);
  const lines = fieldLines(layouts.dipole);
  assert.equal(lines.length, 12);
  // All from the plus to the minus.
  for (const line of lines) assert.ok(Math.hypot(line[0][0] - 240, line[0][1] - 210) < SIZE + 1);
  assert.ok(lines.filter((line) => Math.hypot(line.at(-1)[0] - 480, line.at(-1)[1] - 210) < SIZE + 1).length >= 10);
  assert.equal(fieldLines(layouts.uneven).length, 18);
  // The field between plates is nearly even.
  const plates = [330, 360, 390].map((x) => fieldAt(layouts.plates, x, 210));
  assert.ok(plates.every((p) => p.ey > 0 && Math.abs(p.ex) < p.ey * 0.1 && Math.abs(p.ey / plates[1].ey - 1) < 0.1));
  const level = equals(one).find((l) => l.level === 400);
  for (const [x, y] of level.pieces) near(Math.hypot(x - 100, y - 100), 89.9, 1.5);
  const way = flight(one, { x: 200, y: 100, q: 1 });
  const end = way.at(-1);
  near(0.5 * 1e-6 * end.v ** 2, 1e-9 * (at.V - fieldAt(one, end.x, end.y).V), 4e-9);
});

test("photoelectric effect: threshold, Einstein, stopping voltage", async () => {
  const { current, fastest, limitOf, needs, onWay, photon, share } = await lab("photoelectric.logic");
  near(photon(400), 3.0996, 1e-3);
  near(limitOf("Na"), 525.4, 0.5);
  near(fastest("Na", 400), 0.74, 0.01);
  assert.equal(fastest("Zn", 400), 0);
  const light = { metal: "Na", nm: 300, bright: 60 };
  const K = fastest("Na", 300);
  assert.equal(current({ ...light, volts: -K - 0.01 }), 0);
  assert.ok(current({ ...light, volts: -K + 0.1 }) > 0);
  near(current({ ...light, volts: 5 }), 6);
  near(current({ ...light, bright: 30, volts: 5 }), 3);
  for (const part of [0.1, 0.5, 0.9]) near(share(K, needs(K, part)), part, 1e-9);
  // An electron with enough energy arrives, one without turns back just before.
  const most = (need, volts) => { let best = 0; for (let t = 0; t < 9; t += 0.01) { const at = onWay(need, volts, t); if (at.back) break; best = Math.max(best, at.far); } return best; };
  assert.ok(most(-1.5, -1.4) >= 1 && most(-1.5, -1.6) < 1 && most(-1.5, -1.6) > 0.9);
});

test("galvanic cell: Daniell, electrons balance, Nernst, a cell of two concentrations", async () => {
  const { cellOf, grams, halves, potential } = await lab("galvanic.logic");
  const daniell = cellOf({ left: "Zn", right: "Cu", leftMol: 1, rightMol: 1 });
  near(daniell.volts, 1.1, 1e-9);
  assert.deepEqual([daniell.anode, daniell.cathode, daniell.from, daniell.electrons], ["Zn", "Cu", "left", 2]);
  assert.equal(daniell.whole, "Zn + Cu^2+ → Zn^2+ + Cu");
  const silver = cellOf({ left: "Ag", right: "Al", leftMol: 1, rightMol: 1 });
  near(silver.volts, 2.46, 1e-9);
  assert.equal(silver.whole, "Al + 3Ag^+ → Al^3+ + 3Ag");
  assert.equal(cellOf({ left: "Zn", right: "H", leftMol: 1, rightMol: 1 }).whole, "Zn + 2H^+ → Zn^2+ + H2");
  assert.equal(cellOf({ left: "Al", right: "H", leftMol: 1, rightMol: 1 }).whole, "2Al + 6H^+ → 2Al^3+ + 3H2");
  assert.equal(cellOf({ left: "H", right: "Ag", leftMol: 1, rightMol: 1 }).whole, "H2 + 2Ag^+ → 2H^+ + 2Ag");
  near(cellOf({ left: "Zn", right: "Cu", leftMol: 1, rightMol: 0.01 }).volts, 1.1 - 0.0592, 1e-3);
  const thin = cellOf({ left: "Ag", right: "Ag", leftMol: 0.01, rightMol: 1 });
  near(thin.volts, 0.1183, 1e-3);
  assert.equal(thin.from, "left");
  assert.equal(cellOf({ left: "Ag", right: "Ag", leftMol: 1, rightMol: 1 }).volts, 0);
  near(potential("Cu", 1), 0.34);
  near(grams("Cu", 3600), 0.593, 2e-3);
  assert.ok(Object.values(halves).every((one) => one.mass > 0));
});

test("organic: names in both languages, formulas", async () => {
  const { formula, mass, named, plain, resized, tasks, tidy, withBond, withGroup } = await lab("organic.logic");
  const of = (n, bonds = [], groups = []) => {
    let m = plain(n);
    for (const [at, order] of bonds) m = withBond(m, at - 1, order);
    for (const [at, group] of groups) m = withGroup(m, at - 1, group);
    return m;
  };
  const list = [
    [of(1), "metan", "methane", "CH4"], [of(6), "hekzan", "hexane", "C6H14"], [of(2, [[1, 2]]), "eten", "ethene", "C2H4"], [of(3, [[2, 2]]), "propen", "propene", "C3H6"], [of(2, [[1, 3]]), "etin", "ethyne", "C2H2"],
    [of(4, [[3, 2]]), "1-büten", "but-1-ene", "C4H8"], [of(4, [[2, 2]]), "trans-2-büten", "trans-but-2-ene", "C4H8"], [of(4, [[1, 2], [3, 2]]), "1,3-bütadien", "buta-1,3-diene", "C4H6"], [of(5, [[1, 3], [4, 2]]), "1-penten-4-in", "pent-1-en-4-yne", "C5H6"],
    [of(5, [], [[4, "Me"]]), "2-metilpentan", "2-methylpentane", "C6H14"], [of(5, [], [[2, "Me"], [4, "Me"], [4, "Me"]]), "2,2,4-trimetilpentan", "2,2,4-trimethylpentane", "C8H18"], [of(6, [], [[3, "Et"], [2, "Me"]]), "3-etil-2-metilhekzan", "3-ethyl-2-methylhexane", "C9H20"],
    [of(4, [[1, 2]], [[3, "Me"]]), "3-metil-1-büten", "3-methylbut-1-ene", "C5H10"], [of(2, [], [[1, "OH"]]), "etanol", "ethanol", "C2H6O"], [of(4, [], [[3, "OH"]]), "2-bütanol", "butan-2-ol", "C4H10O"], [of(4, [[3, 2]], [[2, "OH"]]), "3-büten-2-ol", "but-3-en-2-ol", "C4H8O"],
    [of(2, [], [[1, "OH"], [2, "OH"]]), "1,2-etandiol", "ethane-1,2-diol", "C2H6O2"], [of(3, [], [[2, "CO"]]), "propanon", "propanone", "C3H6O"], [of(5, [], [[4, "CO"]]), "2-pentanon", "pentan-2-one", "C5H10O"], [of(5, [], [[4, "CO"], [2, "CO"]]), "2,4-pentandion", "pentane-2,4-dione", "C5H8O2"],
    [of(1, [], [[1, "CHO"]]), "metanal", "methanal", "CH2O"], [of(4, [], [[4, "CHO"], [2, "CO"]]), "3-oksobütanal", "3-oxobutanal", "C4H6O2"], [of(1, [], [[1, "COOH"]]), "metanoik asit", "methanoic acid", "CH2O2"], [of(2, [], [[1, "COOH"], [2, "COOH"]]), "etandioik asit", "ethanedioic acid", "C2H2O4"],
    [of(3, [], [[3, "COOH"], [2, "NH2"]]), "2-aminopropanoik asit", "2-aminopropanoic acid", "C3H7NO2"], [of(4, [[2, 2]], [[4, "COOH"]]), "trans-2-bütenoik asit", "trans-but-2-enoic acid", "C4H6O2"],
    [of(1, [], [[1, "Cl"], [1, "Cl"], [1, "Cl"]]), "triklorometan", "trichloromethane", "CHCl3"], [of(2, [], [[1, "Br"]]), "bromoetan", "bromoethane", "C2H5Br"], [of(3, [], [[1, "Br"], [3, "Cl"]]), "1-bromo-3-kloropropan", "1-bromo-3-chloropropane", "C3H6BrCl"], [of(3, [], [[2, "NH2"]]), "2-propanamin", "propan-2-amine", "C3H9N"],
    [of(4, [], [[2, "OH"], [3, "Me"]]), "3-metil-2-bütanol", "3-methylbutan-2-ol", "C5H12O"], [of(5, [], [[3, "CO"]]), "3-pentanon", "pentan-3-one", "C5H10O"],
  ];
  for (const [m, tr, en, made] of list) { assert.equal(named(m, "tr").name, tr); assert.equal(named(m, "en").name, en); assert.equal(formula(m), made, en); assert.deepEqual(tidy(m), m); }
  near(mass(of(2, [], [[1, "OH"]])), 46.07, 0.01);
  assert.equal(named({ ...of(4, [[2, 2]]), cis: true }).name, "cis-but-2-ene");
  // No room: five bonds, an end group in the middle, unstable ones.
  assert.equal(withGroup(of(3), 1, "COOH"), null);
  assert.equal(withGroup(of(3, [], [[1, "OH"]]), 0, "OH"), null);
  assert.equal(withGroup(of(5), 1, "Et"), null);
  assert.equal(withBond(of(4, [[1, 2]]), 1, 2), null);
  // The end group stays at the end.
  assert.equal(named(resized(of(3, [], [[3, "COOH"]]), 5)).name, "pentanoic acid");
  assert.equal(named(resized(of(3, [], [[3, "COOH"]]), 1)).name, "methanoic acid");
  assert.equal(new Set(tasks.map((m) => named(m).name)).size, tasks.length);
});

test("organic: real lengths and angles, and no atoms in each other", async () => {
  const { nextBond, plain, shape, tasks, withGroup } = await lab("organic.logic");
  const angle = (s, a, b, c) => { const [u, v] = [a, c].map((n) => s.atoms[n].at.map((x, k) => x - s.atoms[b].at[k])); return Math.acos(u.reduce((t, x, k) => t + x * v[k], 0) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; };
  const around = (s, n) => s.bonds.filter((b) => b.a === n || b.b === n).map((b) => (b.a === n ? b.b : b.a));
  const check = (m) => {
    const s = shape(m);
    for (let a = 0; a < s.atoms.length; a += 1) {
      const near2 = around(s, a);
      if (s.atoms[a].e === "C") for (const x of near2) for (const y of near2) if (x < y) near(angle(s, x, a, y), { 4: 109.47, 3: 120, 2: 180 }[near2.length], 0.2);
      for (let b = a + 1; b < s.atoms.length; b += 1) {
        const far = Math.hypot(...s.atoms[a].at.map((x, k) => x - s.atoms[b].at[k]));
        const linked = near2.includes(b), twice = near2.some((n) => around(s, n).includes(b));
        if (!linked && !twice) assert.ok(far > 1.35, `${s.atoms[a].e}${a} ${s.atoms[b].e}${b} ${far} ${JSON.stringify(m)}`);
      }
    }
    return s;
  };
  tasks.forEach(check);
  const ene = nextBond(plain(4), 1);
  const ends = (m) => { const s = check(m), c = s.atoms.filter((a) => a.main); return Math.hypot(...c[0].at.map((x, k) => x - c[3].at[k])); };
  near(ends(ene), 3.9, 0.15);
  near(ends({ ...ene, cis: true }), 2.9, 0.2);
  check(withGroup(withGroup(ene, 0, "Cl"), 3, "COOH") ?? ene);
  check(nextBond(nextBond(plain(5), 1), 1));
});

test("enzymes: the curves have their top where the books say", async () => {
  const { byAcid, byHeat, bySubstrate, enzymes, rate, unfolded } = await lab("enzyme.logic");
  for (const kind of Object.keys(enzymes)) {
    const list = Array.from({ length: 101 }, (_, T) => byHeat(kind, T));
    assert.equal(list.indexOf(Math.max(...list)), enzymes[kind].T, kind);
    near(Math.max(...list), 1, 1e-6);
    near(byAcid(kind, enzymes[kind].pH), 1);
  }
  near(byHeat("amylase", 27), 0.58, 0.05);
  assert.ok(byHeat("amylase", 60) < 0.01 && byHeat("thermolysin", 60) > 0.3 && byAcid("pepsin", 7) < 0.01 && byAcid("amylase", 2) < 0.01);
  near(bySubstrate(4), 0.5);
  assert.ok(bySubstrate(20, "rival") > bySubstrate(20, "other") && bySubstrate(20) > bySubstrate(20, "rival"));
  const best = { kind: "pepsin", T: 37, pH: 2, S: 20, E: 3, block: "none", ruined: false };
  near(rate({ ...best, E: 1 }) * 3, rate(best));
  assert.equal(rate({ ...best, ruined: true }), 0);
  assert.ok(unfolded(best) < 0.3 && unfolded({ ...best, T: 60 }) > 0.9);
});

test("natural selection: the moths go towards the colour of the ground, and need variation for it", async () => {
  const { bins, COUNT, founders, grounds, hunted, mean, offspring, spreadOf, TAKEN } = await lab("naturalselection.logic");
  const random = seeded(5);
  const start = founders(random);
  assert.equal(start.length, COUNT);
  assert.equal(bins(start).reduce((a, b) => a + b, 0), COUNT);
  near(mean(start), 0.5, 0.05);
  for (const ground of Object.keys(grounds)) {
    let list = start;
    for (let n = 0; n < 15; n += 1) { const left = hunted(list, ground, TAKEN, random); assert.equal(left.filter((one) => one.eaten).length, TAKEN); list = offspring(left, 4, random); }
    near(mean(list), grounds[ground], 0.14);
    assert.ok(spreadOf(list) < spreadOf(start));
  }
  // All the same and no variation: nothing can change.
  const same = start.map((one) => ({ ...one, c: 0.2 }));
  near(mean(offspring(hunted(same, "soot", TAKEN, random), 0, random)), 0.2);
});
