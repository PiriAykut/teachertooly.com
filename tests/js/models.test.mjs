// What the 3D models of matter, atoms, molecules, crystals and the sky are made from.
//   node --test tests/js/models.test.mjs
import "./globals.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./bundle.mjs";

const lab = (name) => import(`../../resources/js/modules/lab/${name}.js`);
const near = (value, wanted, within) => assert.ok(Math.abs(value - wanted) <= within, `${value}, not ${wanted}`);
const gap = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

test("states saved before the 3D models still open", async () => {
  const ids = ["Matter", "Molecule", "Solarsystem", "Moonphases", "Seasons", "Globe", "Atom", "Bonding"];
  const app = await load(`${ids.map((id) => `export { def as ${id} } from "./modules/lab/${id}.jsx";`).join("\n")}`);
  const clock = { at: 5, since: null };
  const old = {
    Matter: { kind: "water", way: 0, clock }, Molecule: { atoms: [{ e: "O", x: 300, y: 150 }], bonds: [], pick: null, say: null, view: "balls", task: null },
    Solarsystem: { view: "eclipse", planet: "earth", rate: 10, clock, hour: 9, date: 172, latitude: 40, age: 5, aligned: true }, Moonphases: { clock, rate: 1, tilted: true }, Seasons: { clock, tilt: 23.4, latitude: 40 },
    Globe: { shape: "globe", lon: 32, lat: 22, zoom: 1, shade: true, names: true, borders: true, grid: false, circles: true, date: "march", hour: 10, run: null, turned: 0, spot: null },
    Atom: { p: 6, n: 6, e: 6, spin: true, goal: null }, Bonding: { kind: "NaCl", step: 3, since: 0 },
  };
  for (const id of ids) {
    const s = app[id].check(old[id]);
    assert.ok(s, id);
    for (const [key, value] of Object.entries(old[id])) assert.deepEqual(s[key], value, `${id}.${key}`);
    assert.ok(app[id].check(app[id].initial()), id);
    assert.ok(app[id].check(JSON.parse(JSON.stringify(s))), id);
  }
});

test("matter: a solid keeps its order, a liquid its level, a gas fills the jar", async () => {
  const { JAR, levelOf, makeBalls, moveBalls, stateAt } = await lab("matter.logic");
  const list = makeBalls("water"), random = seeded(7);
  const run = (heat, seconds) => { for (let n = 0; n < seconds * 60; n += 1) moveBalls(list, { heat, ...stateAt("water", heat) }, 1 / 60, random); };
  const inside = () => list.forEach(({ x, y, z }) => assert.ok(Math.hypot(x, z) <= JAR.r + 0.02 && y >= -0.02 && y <= JAR.high + 0.02, `${x} ${y} ${z}`));
  run(10, 2);
  for (const p of list) assert.ok(gap([p.x, p.y, p.z], [p.site.x, p.site.y, p.site.z]) < 0.14);
  run(49, 5);
  inside();
  const low = levelOf(list);
  assert.ok(low < JAR.high * 0.45, String(low));
  run(94, 5);
  inside();
  assert.ok(list.filter((p) => p.y > JAR.high / 2).length > list.length * 0.3);
});

test("molecules: angles and shapes known from measurement", async () => {
  const { angleOf, freeWays, layout } = await lab("moleculeShape"), { molecules } = await lab("molecule.logic");
  const angles = (id) => {
    const m = molecules.find((one) => one.id === id), at = layout(m), list = [];
    m.atoms.forEach((_, n) => { const by = m.bonds.filter((b) => b[0] === n || b[1] === n).map((b) => (b[0] === n ? b[1] : b[0])); by.forEach((a, i) => by.slice(i + 1).forEach((b) => list.push(angleOf(at, a, n, b)))); });
    return list;
  };
  for (const [id, wanted, within] of [["water", 104.5, 1], ["ammonia", 107, 1.5], ["methane", 109.5, 1], ["co2", 180, 1.5], ["benzene", 120, 1.5]]) angles(id).forEach((angle) => near(angle, wanted, within));
  const free = (id, n = 0) => { const m = molecules.find((one) => one.id === id); return freeWays(m, layout(m), n).length; };
  assert.deepEqual([free("water"), free("ammonia"), free("methane")], [2, 1, 0]);
});

test("nucleus: balls touch and do not lie in each other", async () => {
  const { packed } = await lab("atom.logic");
  for (const [p, n] of [[1, 0], [2, 2], [6, 6], [20, 28]]) {
    const list = packed(p, n);
    assert.equal(list.filter((one) => one.proton).length, p);
    assert.equal(list.length, p + n);
    list.forEach((a, i) => { const least = Math.min(...list.filter((_, k) => k !== i).map((b) => gap(a.at, b.at)), list.length > 1 ? 99 : 2); assert.ok(least > 1.45 && least < 2.15, `${p} ${n}: ${least}`); });
  }
});

test("orbitals: filling, and where the electron is met", async () => {
  const { cloudOf, configText, shared } = await lab("atom.logic");
  assert.equal(configText(17), "1s² 2s² 2p⁶ 3s² 3p⁵");
  assert.equal(configText(20), "1s² 2s² 2p⁶ 3s² 3p⁶ 4s²");
  assert.deepEqual([shared(2), shared(4)], [[1, 1, 0], [2, 1, 1]]);
  const far = (list) => list.reduce((sum, at) => sum + Math.hypot(...at), 0) / list.length;
  for (const id of ["1s", "2s", "2p", "3s", "3p", "4s"]) near(far(cloudOf(id, 2, 6000, seeded(11))), 2, 0.07);
  // p: along its own axis the mean of cos² is 3/5; s: 1/3.
  const along = (id, axis) => { const list = cloudOf(id, 2, 6000, seeded(5), axis); return list.reduce((sum, at) => sum + at[axis] ** 2 / (at[0] ** 2 + at[1] ** 2 + at[2] ** 2), 0) / list.length; };
  for (const axis of [0, 1, 2]) near(along("2p", axis), 0.6, 0.02);
  near(along("2s", 1), 1 / 3, 0.02);
});

test("crystals: six neighbours, and their distances", async () => {
  const { bonds, latticeOf } = await lab("bonding.logic");
  for (const [id, least, most] of [["NaCl", 2.81, 2.83], ["MgO", 2.1, 2.11], ["CaCl2", 2.6, 2.9]]) {
    const { atoms, ties } = latticeOf(id), many = atoms.map((_, n) => ties.filter((tie) => tie.includes(n)).length);
    assert.equal(Math.max(...many), 6, id);
    if (id === "CaCl2") assert.ok(atoms.some(({ e }, n) => e === bonds[id].metal && many[n] === 6));
    for (const [a, b] of ties) { const d = gap(atoms[a].at, atoms[b].at); assert.ok(atoms[a].e !== atoms[b].e && d >= least && d <= most, `${id} ${d}`); }
  }
});

test("faces of the planets: whole pictures, closed at the seam", async () => {
  const { ringAt, surface } = await lab("spaceMaps");
  for (const id of ["moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune"]) {
    const { width, height, data } = surface(id);
    assert.equal(data.length, width * height * 4);
    let [seam, inner] = [0, 0];
    for (let j = 0; j < height; j += 1) { const at = (i) => data[(j * width + i) * 4]; seam += Math.abs(at(0) - at(width - 1)); inner += Math.abs(at(width / 2) - at(width / 2 - 1)); }
    assert.ok(seam / height < inner / height + 9, `${id}: ${seam / height} ${inner / height}`);
  }
  assert.equal(ringAt(1)[1], 0);
  assert.ok(ringAt(1.99)[1] < 0.2 && ringAt(1.8)[1] > 0.7);
});

test("the globe: places on the ball and back", async () => {
  const { placeOn } = await load('export { placeOn } from "./modules/lab/space3d.js";');
  for (const [lon, lat] of [[0, 0], [33, 40], [-74, 41], [140, -36]]) {
    const [x, y, z] = placeOn(lon, lat);
    near((Math.atan2(-z, x) * 180) / Math.PI, lon, 1e-9);
    near((Math.asin(y) * 180) / Math.PI, lat, 1e-9);
  }
});
