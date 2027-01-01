// The human body of the Lab: several systems at once and organs moved by sliders.
import assert from "node:assert/strict";
import test from "node:test";
import "./globals.mjs";
import { load } from "./bundle.mjs";

const { def, offered, logic } = await load('export { def } from "./modules/lab/Anatomy"; export { offered } from "./modules/kit/commands"; export * as logic from "./modules/lab/anatomy.logic";');
const w = (key) => key;
const press = (s, ...ids) => ids.reduce((at, id) => def.reduce(at, "system", id), s);

test("a system joins when pressed and leaves when pressed again; none shows the whole body", () => {
  const first = def.initial();
  const two = press(first, "breathing");
  assert.deepEqual(two.systems, ["digestion", "breathing"]);
  assert.equal(two.part, "lungs");
  const none = press(two, "digestion", "breathing");
  assert.deepEqual([none.systems, none.part], [[], null]);
  assert.ok(def.check(none));
  assert.equal(def.reduce(none, "quiz"), none);
  assert.ok(!def.controls(none, w).some((one) => ["quiz", "part", "move"].includes(one.id)));
  assert.equal(press(none, "nerves").part, "brain");
});
test("what was kept before is still understood", () => {
  const old = { system: "breathing", part: "nose", labels: true, quiz: null, skin: true, bones: true, alone: false, move: false, view: null };
  assert.deepEqual([def.check(old).systems, def.check(old).held], [["breathing"], { lungs: 0 }]);
  assert.equal(def.check({ ...old, system: "wings" }), null);
  assert.equal(def.check({ ...def.initial(), systems: ["digestion", "digestion"] }), null);
});
test("a slider holds its organ, and animating lets all go again", () => {
  const s = press(def.initial(), "breathing");
  const held = def.reduce(s, "p_lungs", 140);
  assert.deepEqual(held.held, { lungs: 100 });
  assert.equal(def.reduce(s, "p_heart", 50), s);
  assert.equal(logic.levelOf(held.held, "lungs", 12345), 1);
  const still = def.reduce(s, "move", false);
  assert.deepEqual(Object.keys(still.held).sort(), ["bowel", "lungs", "stomach"]);
  assert.deepEqual(def.reduce(still, "move", true).held, {});
  assert.deepEqual(def.reduce(held, "play", "lungs").held, {});
});
test("every movement stays between rest and its most", () => {
  for (const id of Object.keys(logic.processes)) {
    const all = Array.from({ length: 400 }, (_, n) => logic.levelOf({}, id, n * 50));
    assert.ok(Math.min(...all) >= 0 && Math.max(...all) <= 1 && Math.max(...all) > 0.9, id);
  }
});
test("the phone is told which systems are on and what can be dragged", () => {
  const list = offered(def.controls(press(def.initial(), "breathing"), w));
  assert.deepEqual(list.find((one) => one.id === "system").values, ["digestion", "breathing"]);
  assert.equal(list.find((one) => one.id === "p_lungs").slide, true);
});
test("sound can be switched only where something is heard", () => {
  const ids = (s) => def.controls(s, w).map((one) => one.id);
  const only = (id) => press(def.initial(), "digestion", id);
  assert.ok(ids(only("circulation")).includes("sound") && ids(only("breathing")).includes("sound"));
  assert.ok(!ids(only("skeleton")).includes("sound"));
  assert.equal(def.initial().sound, false);
  assert.equal(def.reduce(def.initial(), "sound", true).sound, true);
});
