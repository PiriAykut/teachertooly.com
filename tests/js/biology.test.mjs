// The arithmetic behind the biology tools of the Lab.
import assert from "node:assert/strict";
import test from "node:test";

const load = (name) => import(`../../resources/js/modules/lab/${name}.js`);
const near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
const sum = (list) => list.reduce((a, b) => a + b, 0);

test("a line can be travelled from end to end, and colours blend", async () => {
  const { track, blend } = await load("biology.logic");
  const line = track([[0, 0], [50, 0], [100, 0]]);
  near(line.long, 100, 0.01);
  near(line.at(0.5)[0], 50, 0.5);
  near(line.at(1)[0], 100);
  assert.equal(blend("#000000", "#ffffff", 1), "#ffffff");
  assert.equal(blend("#000000", "#ffffff", 0.5), "#808080");
});
test("heart: the two pairs of valves are never open together", async () => {
  const { parts, beat, stroke, perMinute, ecg } = await load("heart.logic");
  for (const bpm of [40, 75, 180]) {
    for (let p = 0; p < 1; p += 0.002) { const b = beat(bpm, p); assert.ok(Math.min(b.av, b.sl) < 0.5, `${bpm} ${p}`); }
    const { atria, ventricles } = parts(bpm);
    assert.ok(atria + ventricles < 1);
    assert.equal(beat(bpm, atria / 2).stage, "atria");
    assert.equal(beat(bpm, 0.999).stage, "rest");
  }
  near((parts(75).ventricles * 60) / 75, 0.3, 1e-9);
  assert.ok(stroke(150) > stroke(60));
  near(perMinute(75), 5.3, 0.5);
  const tallest = Array.from({ length: 500 }, (_, n) => [ecg(75, n / 500), n / 500]).sort((a, b) => b[0] - a[0])[0][1];
  near(tallest, parts(75).atria + 0.012, 0.01); // R at the start of the ventricles' squeeze
});
test("breathing: what flows in flows out again", async () => {
  const { IN, levelAt, phaseOf, REST, volumeAt, airPerMinute, flowAt } = await load("breathing.logic");
  near(levelAt(0), 0); near(levelAt(IN), 1); near(levelAt(1), 0);
  for (const level of [0.1, 0.5, 0.9]) for (const out of [false, true]) near(levelAt(phaseOf(level, out)), level);
  near(volumeAt(IN, 0.5), REST + 0.5);
  near(airPerMinute(12, 0.5), 6);
  const step = 1e-3; // of a breath, which takes 60 / 12 s
  const flows = Array.from({ length: 1000 }, (_, n) => flowAt((n + 0.5) * step, 12, 0.5) * step * 5);
  near(sum(flows), 0, 1e-3);
  near(sum(flows.filter((one) => one > 0)), 0.5, 1e-3);
});
test("digestion: starch begins in the mouth, protein in the stomach, fat in the small intestine", async () => {
  const { organs, organAt, middle, broken, absorbed, minutesAt, foods } = await load("digestion.logic");
  const list = Object.values(organs);
  assert.deepEqual([list[0].from, list.at(-1).to], [0, 100]);
  list.slice(1).forEach((one, n) => assert.equal(one.from, list[n].to));
  for (const id of Object.keys(organs)) assert.equal(organAt(middle(id)), id);
  const [mouth, stomach, end] = [broken(12), broken(42), broken(74)];
  assert.ok(mouth.starch > 0 && mouth.protein === 0 && mouth.fat === 0);
  assert.ok(stomach.protein > 0 && stomach.fat === 0 && stomach.starch === mouth.starch);
  assert.deepEqual(Object.values(end).map((one) => Number(one.toFixed(6))), [1, 1, 1]);
  assert.equal(absorbed(42), 0);
  near(minutesAt(100), sum(list.map((one) => one.minutes)));
  for (const food of Object.values(foods)) assert.ok(sum(Object.values(food)) <= 100);
});
test("dna: pairs, messenger and the genetic code", async () => {
  const { BASES, partner, partners, messenger, antiOf, amino, codonsOf, protein, effect } = await load("dna.logic");
  for (const base of BASES) assert.equal(partner(partner(base)), base);
  assert.equal(partners("TACG"), "ATGC");
  assert.equal(messenger("TACAAA"), "AUGUUU");
  assert.equal(antiOf("AUG"), "UAC");
  const known = { AUG: "Met", UUU: "Phe", UGG: "Trp", UAA: "stop", UAG: "stop", UGA: "stop", GGC: "Gly", GAA: "Glu", GUA: "Val", AAA: "Lys", CAU: "His", AGC: "Ser", CGA: "Arg", AUA: "Ile", GAU: "Asp", UGU: "Cys" };
  for (const [codon, name] of Object.entries(known)) assert.equal(amino(codon), name, codon);
  const all = [..."UCAG"].flatMap((a) => [..."UCAG"].flatMap((b) => [..."UCAG"].map((c) => amino(a + b + c))));
  assert.equal(all.filter((one) => one === "stop").length, 3);
  assert.equal(new Set(all).size, 21);
  assert.deepEqual(codonsOf("AUGUUUA"), ["AUG", "UUU"]);
  assert.deepEqual(protein("AUGUUUUAAGGG"), { chain: ["Met", "Phe"], stopped: true });
  const gene = "TACCTTATT"; // AUG GAA UAA
  assert.equal(effect(gene, gene), "same");
  assert.equal(effect(gene, "TACCTCATT"), "silent");
  assert.equal(effect(gene, "TACCATATT"), "missense");
  assert.equal(effect(gene, "TACATTATT"), "nonsense");
  assert.equal(effect(gene, "TAACTTATT"), "start");
});
test("genetics: the shares Mendel found", async () => {
  const { traits, genotypes, gametes, join, looks, square, shares, allLooks, breed } = await load("genetics.logic");
  const counts = (...args) => Object.values(shares(...args)).sort((a, b) => b - a);
  assert.deepEqual(shares("seedColor", "Yy", "Yy"), { Y: 3, y: 1 });
  assert.deepEqual(counts("seedColor", "Yy", "yy"), [2, 2]);
  assert.deepEqual(shares("seedColor", "YY", "yy"), { Y: 4 });
  assert.deepEqual(counts("two", "YyRr", "YyRr"), [9, 3, 3, 1]);
  assert.deepEqual(counts("snapdragon", "RW", "RW"), [2, 1, 1]);
  assert.deepEqual(counts("blood", "AO", "BO"), [1, 1, 1, 1]);
  assert.ok(!Object.hasOwn(shares("blood", "AB", "OO"), "O"));
  assert.equal(join("blood", "O", "A"), "AO");
  assert.equal(gametes("two", "YyRr").length, 4);
  for (const trait of Object.keys(traits)) for (const type of genotypes(trait)) { assert.ok(allLooks(trait).includes(looks(trait, type))); assert.ok(square(trait, type, type).cells.flat().every((one) => genotypes(trait).includes(one))); }
  assert.equal(sum(Object.values(breed("two", "YyRr", "YyRr", 160))), 160);
});
test("cell division: chromosomes are counted right and go to the right side", async () => {
  const { phases, phaseAt, counts, chromatids } = await load("celldivision.logic");
  for (const kind of Object.keys(phases)) {
    phases[kind].forEach((id, n) => { assert.equal(phaseAt(kind, n + 0.5), id); assert.equal(chromatids(kind, n + 0.9).length, 8); });
    // No DNA is lost: cells × chromatids stays 8 once it has been copied.
    for (const id of phases[kind]) assert.equal(counts[id][0] * counts[id][2], 8, id);
  }
  assert.deepEqual(counts[phases.mitosis.at(-1)].slice(0, 2), [2, 4]);
  assert.deepEqual(counts[phases.meiosis.at(-1)].slice(0, 2), [4, 2]);
  const side = (one) => Math.sign(one.at[0]);
  const by = (list, id) => list.filter((one) => one.id === id).map(side);
  const ana = chromatids("mitosis", 3.95);
  for (const id of ["Lm", "Lp", "Sm", "Sp"]) assert.notEqual(...by(ana, id)); // sisters part
  const ana1 = chromatids("meiosis", 3.95);
  for (const id of ["Lm", "Lp", "Sm", "Sp"]) assert.equal(...by(ana1, id)); // sisters stay together
  for (const size of ["L", "S"]) assert.notEqual(by(ana1, `${size}m`)[0], by(ana1, `${size}p`)[0]); // the pair parts
});
test("osmosis: water goes to where more is dissolved", async () => {
  const { INSIDE, BURST, solution, settled, volumeAt, burstAt, release, wander, sides, TANK } = await load("osmosis.logic");
  assert.deepEqual([0, INSIDE, 3].map(solution), ["hypo", "iso", "hyper"]);
  for (const kind of ["animal", "plant"]) { assert.ok(settled(kind, 0.3) > 1); assert.equal(settled(kind, INSIDE), 1); assert.ok(settled(kind, 3) < 1); }
  assert.ok(settled("plant", 0) < 1.1);
  assert.equal(burstAt("plant", 0, 1), null);
  assert.equal(burstAt("animal", INSIDE, 1), null);
  const when = burstAt("animal", 0, 1);
  near(volumeAt("animal", 0, 1, when), BURST, 1e-6);
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const list = release(60, 8, random);
  assert.deepEqual(sides(list), { small: [60, 0], big: [8, 0] });
  for (let n = 0; n < 12000; n += 1) wander(list, 1 / 60, 125, random);
  const end = sides(list);
  assert.deepEqual(end.big, [8, 0]);
  assert.ok(end.small[1] > 15 && end.small[1] < 45, String(end.small));
  assert.ok(list.every((p) => p.x >= 0 && p.x <= TANK.width && p.y >= 0 && p.y <= TANK.height));
});
test("plants: dark makes tall and weak, drought stops the seed", async () => {
  const { DAYS, grow, plantAt, stateOf, varied, goodPot } = await load("plantgrowth.logic");
  const good = { light: 80, water: 60, temp: 24 };
  const [well, dark, dry, cold, wet] = [good, { ...good, light: 0 }, { ...good, water: 4 }, { ...good, temp: 5 }, { ...good, water: 100 }].map(grow);
  assert.equal(well.length, DAYS + 1);
  assert.equal(stateOf(well.at(-1)), "healthy");
  assert.ok(dark[9].height > well[9].height && dark[9].mass < well[9].mass && dark[9].green < 1);
  assert.equal(stateOf(dark.at(-1)), "dead");
  assert.equal(dark[4].sprout, well[4].sprout); // a seed needs no light
  for (const pot of [dry, cold]) assert.equal(stateOf(pot.at(-1)), "seed");
  assert.ok(wet.at(-1).mass < well.at(-1).mass / 3);
  well.slice(1).forEach((p, n) => assert.ok(p.height >= well[n].height));
  near(plantAt(well, 10.5).height, (well[10].height + well[11].height) / 2);
  assert.deepEqual(varied([good, { ...good, light: 1 }, good]), ["light"]);
  assert.ok(goodPot(good) && !goodPot({ ...good, temp: 99 }) && !goodPot(null));
});
test("food web: balance stays, a loss goes up and down the chain", async () => {
  const { species, ids, links, foodOf, isLink, course, usual, numbersAt, STEPS } = await load("foodweb.logic");
  for (const [food, eater] of links) assert.ok(species[food] && species[eater] > 1 && food !== eater);
  assert.equal(new Set(links.map(String)).size, links.length);
  for (const id of ids) assert.equal(foodOf(id).length > 0, species[id] > 1, id);
  assert.ok(isLink("grass", "rabbit") && !isLink("rabbit", "grass"));
  for (const id of ids) near(course(usual()).at(-1)[id], 100, 1e-6);
  const without = (id) => course({ ...usual(), [id]: 0 }).at(-1);
  assert.ok(without("fox").rabbit > 110 && without("fox").bush < 96);
  assert.equal(without("grass").grasshopper, 0);
  assert.ok(without("snake").frog > 120);
  const both = course({ ...usual(), grass: 0, bush: 0 });
  assert.ok(ids.every((id) => both.at(-1)[id] === 0), JSON.stringify(both.at(-1)));
  assert.deepEqual(numbersAt(both, STEPS), both.at(-1));
});
test("population: waves, the fox after the rabbit, and a limit", async () => {
  const { run, at, STEP, YEARS } = await load("population.logic");
  const wave = { rabbits: 200, foxes: 15, birth: 1.2, hunt: 80, grass: 600, death: 0.6, events: [] };
  const list = run(wave);
  assert.equal(list.length, YEARS / STEP + 1);
  const peaks = (k) => list.flatMap((one, n) => (n && n < list.length - 1 && one[k] > list[n - 1][k] && one[k] >= list[n + 1][k] ? [n * STEP] : []));
  const [rabbits, foxes] = [peaks(0), peaks(1)];
  assert.ok(rabbits.length >= 3 && foxes.length >= 3, `${rabbits} ${foxes}`);
  const gap = foxes.find((one) => one > rabbits[0]) - rabbits[0];
  assert.ok(gap > 0.5 && gap < 5, String(gap));
  near(run({ ...wave, foxes: 0 }).at(-1)[0], 600, 2);
  assert.equal(run({ ...wave, rabbits: 0 }).at(-1)[1], 0);
  const ill = run({ ...wave, events: [{ at: 10, kind: "ill" }] });
  assert.deepEqual(ill.slice(0, 120), list.slice(0, 120));
  assert.ok(at(ill, 10 + STEP)[0] < at(list, 10 + STEP)[0] * 0.5);
  for (const birth of [0.2, 3]) for (const hunt of [10, 150]) for (const grass of [100, 1200]) for (const death of [0.2, 1.5]) assert.ok(run({ ...wave, birth, hunt, grass, death }).flat().every((one) => Number.isFinite(one) && one >= 0));
});
test("life cycles: every stage has all its words", async () => {
  const { lives } = await load("lifecycle.data");
  for (const { stages } of Object.values(lives)) {
    assert.ok(stages.length >= 4);
    assert.equal(new Set(stages.map(([id]) => id)).size, stages.length);
    for (const [, ...texts] of stages) { assert.equal(texts.length, 4); assert.ok(texts.every((pair) => pair.length === 2 && pair.every(Boolean))); }
  }
});
test("3D: body pieces, smoothing and the ways through them", async () => {
  const { pieces, joined, smoother, cut, middleOf } = await load("biology3d");
  const box = { p: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1], i: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3] };
  const two = joined(structuredClone(box), { p: box.p.map((v, n) => v + (n % 3 ? 0 : 5)), i: [...box.i] });
  assert.equal(pieces(two).length, 2);
  assert.equal(smoother(box).i.length, box.i.length * 4);
  assert.ok(smoother(box).p.every(Number.isFinite));
  assert.equal(pieces(cut(two, (x) => x > 3)).length, 1);
  assert.deepEqual(middleOf(box), [0.5, 0.5, 0.5]);
  const { ways } = await load("digestion3d.data");
  const { organs } = await load("digestion.logic");
  assert.deepEqual(Object.keys(ways), Object.keys(organs));
  const ends = Object.values(ways).map((list) => { assert.equal(list.length % 3, 0); return [list.slice(0, 3), list.slice(-3)]; });
  ends.slice(1).forEach(([from], n) => assert.ok(Math.hypot(...from.map((v, k) => v - ends[n][1][k])) < 20, `gap after ${n}`));
  const { hollows } = await load("heart3d.data");
  assert.match(hollows, /^[0-4]+$/);
  const { layout, pointed, inCell } = await load("cell.data");
  for (const kind of ["animal", "plant"]) { assert.deepEqual(Object.keys(pointed[kind]).sort(), [...inCell[kind]].sort()); for (const id of Object.keys(layout[kind])) assert.ok(inCell[kind].includes(id), id); }
  await import("./globals.mjs");
  const { breathe } = await (await import("./bundle.mjs")).load(`export { breathe } from "./modules/lab/breathing3d.js";`);
  assert.deepEqual(breathe("lungs", 0, [1, -1, 0]), [1, -1, 0]);
  assert.ok(breathe("floor", 1, [0, -1, 0])[1] < -1.3 && breathe("lungs", 1, [1, -1, 0])[1] < -1.2 && breathe("ribs", 1, [1, -1, 1])[1] > -1);
});
test("3D: works saved before there were 3D models still open", async () => {
  // The states these tools had then.
  const clock = { at: 5, since: null };
  const old = {
    heart: { view: "heart", bpm: 70, slow: true, names: true, loop: "all", clock }, breathing: { view: "body", rate: 14, depth: 1.5, names: true, clock }, digestion: { food: "bread", names: true, clock },
    cell: { kind: "animal", part: "nucleus", labels: true, compare: false, quiz: null }, dna: { mode: "write", speed: "normal", gene: "TACCGAAAACTTGGCATT", clock },
  };
  await import("./globals.mjs");
  const { load: bundle } = await import("./bundle.mjs");
  const names = Object.keys(old);
  const made = await bundle(names.map((id) => `export { def as ${id} } from "./modules/lab/${id[0].toUpperCase()}${id.slice(1)}.jsx";`).join("\n"));
  for (const id of names) { const opened = made[id].check(old[id]); assert.ok(opened, id); for (const [key, value] of Object.entries(old[id])) assert.deepEqual(opened[key], value); assert.equal(made[id].check({ ...opened, turned: [1, 2] }), null); }
});
