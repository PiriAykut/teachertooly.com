// The sums behind the electricity, heat, waves and coding tools. Run: node --test tests/js/fields.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

const lab = (name) => import(`../../resources/js/modules/lab/${name}.logic.js`);
const near = (value, wanted, within = 1e-6) => assert.ok(Math.abs(value - wanted) <= within, `${value}, not ${wanted}`);

test("heat: rods, cans and currents", async () => {
  const { rodAt, meltsAt, rods, canAt, flowAt, HOT, ROOM, LONG } = await lab("heattransfer");
  assert.equal(rodAt(rods.copper.a, 0, 10), HOT);
  near(rodAt(rods.copper.a, LONG, 1e6), HOT, 0.01);
  near(rodAt(rods.glass.a, 0.2, 60), ROOM, 0.01);
  // Both ways of summing agree where one takes over from the other.
  const change = (0.3 * LONG ** 2) / rods.iron.a;
  near(rodAt(rods.iron.a, 0.2, change * 0.9999), rodAt(rods.iron.a, 0.2, change * 1.0001), 0.15);
  const times = Object.values(rods).map(({ a }) => meltsAt(a, 0.1));
  assert.deepEqual([...times].sort((a, b) => a - b), times, "copper first, glass last");
  assert.ok(canAt("black", 20, 2400) > canAt("white", 20, 2400) && canAt("white", 20, 2400) > canAt("shiny", 20, 2400));
  assert.ok(canAt("black", 15, 600) > canAt("black", 30, 600));
  near(canAt("white", 20, 0), ROOM);
  assert.ok(flowAt("pot", false, 0.5, 0.5)[1] < 0, "heated water rises in the middle");
  assert.ok(flowAt("coast", false, 0.1, 0.5)[1] < 0 && flowAt("coast", false, 0.5, 0.95)[0] < 0, "by day air rises over land, the wind comes from the sea");
  assert.ok(flowAt("coast", true, 0.5, 0.95)[0] > 0);
});

test("ripple tank: wavelength, walls, slits and refraction", async () => {
  const t = await lab("waves");
  const base = { topic: "refract", rate: 8, apart: 8, gap: 2, angle: 45 };
  const tank = t.setTank(t.makeTank(), base);
  t.stepTank(tank, 8, 700);
  // Crests along the middle line before the edge are one wavelength apart.
  const crests = (from, to) => { const out = []; for (let x = from; x < to; x += 1) { const [a, b, c] = [x - 1, x, x + 1].map((one) => t.heightAt(tank, one, 10)); if (b > a && b >= c) out.push(x); } return out; };
  const gaps = (list) => (list[list.length - 1] - list[0]) / (list.length - 1);
  near(gaps(crests(150, 228)) * t.CELL / Math.cos(((Math.atan(0.55) * 180) / Math.PI - t.bentAngle()) * (Math.PI / 180)) ** -1, t.waveLength(8, true), 0.15);
  assert.ok(tank.now.every(Number.isFinite) && Math.max(...tank.now) < 5);
  t.setTank(tank, { ...base, topic: "reflect" });
  t.stepTank(tank, 8, 600);
  assert.equal(t.heightAt(tank, 225, 100), 0, "calm behind the wall");
  t.setTank(tank, { ...base, topic: "one" });
  t.stepTank(tank, 6, 600);
  near(gaps((() => { const out = []; for (let x = 110; x < 228; x += 1) { const [a, b, c] = [x - 1, x, x + 1].map((one) => t.heightAt(tank, one, t.HIGH / 2)); if (b > a && b >= c) out.push(x); } return out; })()) * t.CELL, t.waveLength(6), 0.15);
  near(Math.sin((t.bentAngle() * Math.PI) / 180) / Math.sin(t.EDGE_ANGLE), t.SHALLOW);
  // On a nodal line the two ways differ by half a wave.
  const [line] = t.pathLines(8, 8, true);
  const [x, y] = line[line.length - 1];
  const apart = 8 / 2 / t.CELL;
  near(Math.abs(Math.hypot(x - 30, y - t.HIGH / 2 + apart) - Math.hypot(x - 30, y - t.HIGH / 2 - apart)), t.waveLength(8) / t.CELL / 2, 0.01);
});

test("Ohm: one, series, parallel, colour rings", async () => {
  const { measure, ringsOf } = await lab("ohmslaw");
  near(measure({ way: "one", volts: 6, r1: 20, r2: 40 }).current, 0.3);
  const series = measure({ way: "series", volts: 6, r1: 20, r2: 40 });
  near(series.current, 0.1); near(series.v1, 2); near(series.v2, 4);
  const parallel = measure({ way: "parallel", volts: 6, r1: 20, r2: 40 });
  near(parallel.total, 40 / 3); near(parallel.i1 + parallel.i2, parallel.current);
  assert.equal(measure({ way: "one", volts: 6, r1: 20, r2: 40, closed: false }).current, 0);
  assert.deepEqual(ringsOf(20).slice(0, 3), ["#dc2626", "#111827", "#111827"]);
  assert.deepEqual(ringsOf(100).slice(0, 3), ["#7c4a1e", "#111827", "#7c4a1e"]);
});

test("static: letting go, hanging balloons, electroscope", async () => {
  const s = await lab("staticelectricity");
  assert.equal(s.letGo({ x: 590, y: 190 }, 6).to, "wall");
  assert.equal(s.letGo({ x: 590, y: 190 }, 0).to, "rest");
  assert.equal(s.letGo({ x: 260, y: 190 }, 6).to, "sweater");
  assert.ok(s.hang(-5, -5) > 0 && s.hang(-8, -8) > s.hang(-3, -3) && s.hang(5, 5) === s.hang(-5, -5));
  assert.ok(s.hang(-5, 5) < 0 && s.hang(0, 5) < 0);
  assert.equal(s.hang(0, 0), 0);
  const near1 = s.scopeAt({ rod: -1, near: true, own: 0 });
  assert.ok(near1.leaves < 0 && near1.knob > 0 && near1.leaves + near1.knob === 0);
  const own = s.grounded({ rod: -1, near: true });
  assert.ok(own > 0, "charged opposite to the rod");
  assert.equal(s.leafAngle(s.scopeAt({ rod: -1, near: true, own }).leaves), 0);
});

test("generator: Faraday and the electromagnet", async () => {
  const g = await lab("generator");
  for (const x of [-120, -30, 0, 55]) near(g.slopeAt(x), (g.fluxAt(x + 0.01) - g.fluxAt(x - 0.01)) / 0.02, 1e-9);
  near(g.inducedAt(40, 0, 300), 0);
  near(g.inducedAt(40, 500, 600), 2 * g.inducedAt(40, 500, 300));
  near(g.inducedAt(40, 500, 300, -1), -g.inducedAt(40, 500, 300));
  near(g.swingSpeed(0.13, 1), (g.swingAt(0.130001) - g.swingAt(0.129999)) / 0.000002, 0.01);
  near(g.peakOf(300, 2), 2 * g.peakOf(300, 1));
  assert.equal(g.clipsOf({ turns: 60, amps: 3, core: true }), g.CLIPS);
  assert.equal(g.clipsOf({ turns: 60, amps: 3, core: false }), 0);
  assert.equal(g.clipsOf({ turns: 60, amps: 0, core: true }), 0);
});

test("light: mixing, filters and names", async () => {
  const { nameOf, through, filters, things, nearness } = await lab("colorlight");
  const names = { "1,1,0": "yellow", "0,1,1": "cyan", "1,0,1": "magenta", "1,1,1": "white", "0,0,0": "black", "1,0,0": "red", "1,0.5,0": "orange", "0.5,0.5,0.5": "grey" };
  for (const [light, name] of Object.entries(names)) assert.equal(nameOf(light.split(",").map(Number)), name);
  const seen = (filter, thing) => nameOf(through(filters[filter], things[thing]));
  assert.deepEqual([seen("none", "tomato"), seen("green", "tomato"), seen("red", "tomato"), seen("red", "banana"), seen("blue", "banana"), seen("none", "banana"), seen("yellow", "shirt"), seen("none", "ball")], ["red", "black", "red", "red", "black", "yellow", "yellow", "blue"]);
  assert.equal(nearness([100, 0, 50], [100, 0, 50]), 100);
});

test("robot: every level can be solved within its blocks", async () => {
  const { LEVELS, runOf, won, count, addBlock, dropBlock, goodAt, goodProgram, readLevel, COLS, ROWS } = await lab("robot");
  for (const [n, level] of LEVELS.entries()) {
    const world = readLevel(level.map);
    assert.ok(world.start && world.goal && world.width <= COLS && world.height <= ROWS, `level ${n + 1}`);
    assert.ok(count(level.answer) <= level.most && won(runOf(level, level.answer)) && goodProgram(level.answer), `level ${n + 1}`);
    assert.ok(!won(runOf(level, [])));
  }
  assert.equal(runOf(LEVELS[1], ["forward", "forward", "forward"]).at(-1).event, "crash");
  let s = { program: [], at: [-1] };
  for (const block of ["forward", { times: 3, body: [] }, "left", "right"]) { s = addBlock(s, block); assert.ok(goodAt(s.program, s.at)); }
  assert.deepEqual(s.program, ["forward", { times: 3, body: ["left", "right"] }]);
  for (let n = 0; n < 5; n += 1) { s = dropBlock(s); assert.ok(goodAt(s.program, s.at)); }
  assert.deepEqual(s, { program: [], at: [-1] });
});

test("gates: examples, rings, tasks", async () => {
  const { examples, tableOf, feeds, formula, sound, solved } = await lab("logicgates");
  const column = (s, n = 0) => tableOf(s).map(({ out }) => (out[n] ? 1 : 0)).join("");
  const wanted = { and: "0001", or: "0111", not: "10", nand: "1110", xor: "0110", alarm: "00010101", majority: "00010111" };
  for (const [id, want] of Object.entries(wanted)) assert.equal(column(examples[id]), want, id);
  assert.equal(column(examples.adder, 1), "0001");
  for (const one of Object.values(examples)) assert.ok(sound({ ...one, on: [true, false, true] }));
  assert.equal(formula(examples.alarm, 2), "(A + B) · C");
  assert.ok(feeds(examples.xor, 1, 5) && !feeds(examples.xor, 5, 1));
  const ring = { count: 1, on: [true, true, true], lamps: [1], gates: [{ id: 1, type: "not", x: 200, y: 100, in: [2] }, { id: 2, type: "not", x: 300, y: 100, in: [1] }] };
  assert.ok(!sound(ring));
  const nand = (id, a, b) => ({ id, type: "nand", x: 200, y: 100, in: [a, b] });
  assert.ok(solved({ task: "ornand", count: 2, lamps: [3], gates: [nand(1, "A", "A"), nand(2, "B", "B"), nand(3, 1, 2)] }));
  assert.ok(solved({ task: "andnand", count: 2, lamps: [2], gates: [nand(1, "A", "B"), nand(2, 1, 1)] }));
});

test("sorting: every method sorts, one move or look at a time", async () => {
  const { methods, stepsOf, makeList, orders } = await lab("sortalgo");
  for (const method of methods) for (const order of orders) for (const size of [6, 13, 24]) {
    const list = makeList(size, order);
    const steps = stepsOf(method, list);
    const right = [...list].sort((a, b) => a - b);
    assert.deepEqual(steps.at(-1).a, right, `${method} ${order}`);
    for (const { a, fixed } of steps) { assert.deepEqual([...a].sort((x, y) => x - y), right); for (const at of fixed) assert.equal(a[at], at + 1, `${method}: a bar called right is right`); }
    assert.equal(steps.length, steps.at(-1).c + steps.at(-1).m + 2);
  }
  assert.equal(stepsOf("selection", makeList(10, "mixed")).at(-1).c, 45);
  assert.equal(stepsOf("bubble", makeList(10, "reversed")).at(-1).m, 45);
});

test("binary: bits, letters, halving", async () => {
  const { bitsOf, textOf, hexOf, wordOf, halves, WEIGHTS } = await lab("binary");
  for (const value of [0, 77, 128, 255]) assert.equal(WEIGHTS.reduce((sum, weight, n) => sum + (bitsOf(value)[n] ? weight : 0), 0), value);
  assert.equal(textOf(77), "01001101");
  assert.equal(hexOf(10), "0A");
  assert.equal(wordOf("Işık Ö"), "Ik Ö");
  assert.equal(halves(77).map(([, , rest]) => rest).reverse().join(""), "1001101");
});
