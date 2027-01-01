// The sums behind the mechanics tools, against known values. Run: node --test tests/js/mechanics.test.mjs
import "./globals.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./bundle.mjs";

const m = await load('export * from "./modules/lab/mechanics.logic.js";');
const near = (value, wanted, within = 1e-6) => assert.ok(Math.abs(value - wanted) <= within, `${value}, not ${wanted}`);

test("liquid pressure: depth, jets, joined vessels", () => {
  near(m.pressureAt("water", 100), 9.81, 1e-9);
  assert.ok(m.pressureAt("mercury", 76) > 101 && m.pressureAt("mercury", 76) < 102);
  for (const id of Object.keys(m.vases)) near(m.vases[id](0), 0.5);
  assert.ok(m.vaseVolume("funnel") > 2 && m.vaseVolume("flask") < 0.6);
  near(m.jetOf(0.6, 0.3, 0).speed, Math.sqrt(2 * 9.81 * 0.3));
  // On the ground the middle hole reaches furthest and the other two equally far; on a high stand the lowest does.
  const on = (stand) => m.holes.map((hole) => m.jetOf(0.6, hole, stand));
  near(on(0)[0].range, on(0)[2].range, 1e-9);
  assert.ok(on(0)[1].range > on(0)[0].range);
  assert.ok(on(0.6)[2].range > on(0.6)[1].range && on(0.6)[1].range > on(0.6)[0].range);
  for (const { speed, time, range } of on(0.4)) near(speed * time, range, 1e-9);
  near(m.levelAfter(0.6, [false, false, true], 240), 0.12, 0.01);
  assert.equal(m.levelAfter(0.6, [false, false, false], 9), 0.6);
  const half = m.joined(50, 10, 1);
  near(half.left * m.arms.left + half.right * m.arms.right, 50 * m.arms.left + 10 * m.arms.right, 1e-9);
  const end = m.joined(50, 10, 20);
  near(end.left, end.right);
});

test("hydraulic press: force is gained, work is not", () => {
  const p = m.press({ small: 20, large: 400, load: 1000, force: 600 });
  near(p.needed, 490.5);
  assert.ok(p.lifts);
  near(p.needed * m.STROKE, p.weight * p.rise, 1e-6);
  near(p.pressure, 300);
  near(m.pumped(2.6, 1.5).lift, 4.5);
  near(m.pumped(2.6, 1.5).down, m.STROKE);
  near(m.pumped(3, 1.5).down, 0);
});

test("a box: rest, sliding, stopping and turning round", () => {
  const box = { force: 50, mass: 20, surface: "wood", angle: 0 };
  const rest = m.slide(box, 0, 0, 5);
  assert.equal(rest.v, 0);
  near(rest.friction, -50);
  near(m.slide({ ...box, force: 100 }, 0, 0, 2).v, ((100 - 0.25 * 20 * 9.81) / 20) * 2, 1e-9);
  const stops = m.slide({ ...box, force: 0 }, 0, 5, 60);
  near(stops.x, 25 / (2 * 0.25 * 9.81), 1e-9);
  assert.equal(stops.v, 0);
  // Pushed up a steep slope and let go, it comes back down.
  const back = m.slide({ ...box, force: 0, angle: 35 }, 0, 4, 10);
  assert.ok(back.v < 0 && back.x < 0);
  // In two parts it is the same as in one.
  const half = m.slide({ ...box, force: 0, angle: 35 }, 0, 4, 0.3);
  near(m.slide({ ...box, force: 0, angle: 35 }, half.x, half.v, 9.7).x, back.x, 1e-9);
});

test("pendulum: the time of a swing, and the swing itself", () => {
  near(m.periodOf(1, 9.81, 0), 2.006067, 1e-5);
  near(m.periodOf(1, 9.81, 90) / m.periodOf(1, 9.81, 0), 1.18034, 1e-5);
  const time = m.periodOf(1, 9.81, 30);
  near(m.angleAt(1, 9.81, 30, 0), 30);
  near(m.angleAt(1, 9.81, 30, time / 2), -30, 1e-3);
  near(m.angleAt(1, 9.81, 30, time / 4), 0, 1e-3);
  near(m.angleAt(1, 9.81, 30, time * 7), 30, 1e-3);
});

test("spring: Hooke's law and the elastic limit", () => {
  near(m.stretchOf("medium", 400), 9.81, 1e-9);
  assert.equal(m.bentBy(30), 0);
  assert.ok(m.bentBy(45) > 0);
  near(m.bounce(20, 10, 1, 0), 20);
  near(m.bounce(20, 10, 1, 40), 10, 1e-6);
});

test("skater: the same height on the other side; friction turns it all into heat", () => {
  for (const shape of ["bowl", "uneven"]) {
    const ride = m.rideOf({ shape, start: 1, mu: 0, g: 9.81 });
    assert.ok(ride.loops && ride.time > 2 && ride.time < 30);
    const list = Array.from({ length: 400 }, (_, n) => ride.at((ride.time * n) / 400));
    near(Math.max(...list.slice(100, 300).map((p) => p.y)), m.tracks[shape](1)[0], 0.02);
    for (const p of list) near(p.v ** 2 / 2 + 9.81 * p.y, 9.81 * m.tracks[shape](1)[0], 0.3);
  }
  // Starting below the middle hill it stays in its valley, from above it passes.
  const far = (start) => { const ride = m.rideOf({ shape: "hills", start, mu: 0, g: 9.81 }); return Math.max(...Array.from({ length: 300 }, (_, n) => ride.at((ride.time * n) / 300).x)); };
  assert.ok(far(1.8) < 7 && far(0.8) > 12);
  const slow = m.rideOf({ shape: "bowl", start: 1, mu: 0.1, g: 9.81 });
  const end = slow.at(slow.time);
  near(end.v, 0);
  near(end.heat, 9.81 * (m.tracks.bowl(1)[0] - end.y), 1e-6);
});

test("collisions: momentum is kept, energy only when elastic", () => {
  assert.deepEqual(m.afterHit(1, 3, 1, 0, 1), [0, 3]);
  for (const kind of Object.keys(m.bounces)) {
    const run = m.crash({ m1: 2, v1: 3, m2: 1, v2: -1, kind });
    assert.ok(run.meets);
    near(run.before.p1 + run.before.p2, run.after.p1 + run.after.p2, 1e-9);
    if (kind === "elastic") near(run.before.energy, run.after.energy, 1e-9); else assert.ok(run.after.energy < run.before.energy);
    near(run.at(run.hit).x2 - run.at(run.hit).x1, m.CART, 1e-9);
  }
  assert.equal(m.crash({ m1: 1, v1: 1, m2: 1, v2: 2, kind: "stick" }).after, null);
});

test("falling: together in a vacuum, apart in air", () => {
  const [a, b] = ["feather", "iron"].map((id) => m.fall(id, { place: "earth", air: false, height: 20 }));
  near(a.time, b.time);
  near(a.time, 2.01928, 1e-4);
  for (const thing of Object.keys(m.fallers)) for (const place of Object.keys(m.places)) {
    const one = m.fall(thing, { place, air: true, height: 20 });
    near(one.at(one.time).y, 20, 1e-6);
    assert.ok(one.time >= Math.sqrt(40 / m.places[place].g) - 1e-9);
  }
  near(m.fall("feather", { place: "earth", air: true, height: 20 }).at(15).v, 1.1, 1e-6);
});

test("pulleys and gears", () => {
  near(m.hoist("tackle", 200, 0).force, 50);
  near(m.hoist("tackle", 200, 0).part, 1);
  near(m.hoist("movable", 200, 20).force, 110);
  assert.deepEqual(m.gearSpeeds([10, 20, 40], 60), [60, -30, 15]);
  // Where two gears touch, a tooth of one meets a gap of the other.
  const teeth = [12, 30, 17];
  const turns = m.mesh(teeth, 0.37);
  const place = (angle, count, at) => { const part = ((at - angle) / (2 * Math.PI)) * count; return part - Math.floor(part); };
  for (const n of [0, 1]) near((place(turns[n], teeth[n], 0) + place(turns[n + 1], teeth[n + 1], Math.PI)) % 1, 0.5, 1e-9);
});
