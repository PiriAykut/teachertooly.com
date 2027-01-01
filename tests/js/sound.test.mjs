import assert from "node:assert/strict";
import { test } from "node:test";
import { echoes, pickSound, soundDevices } from "../../resources/js/soundTarget.js";

const one = (id, more = {}) => ({ id, title: null, name: null, online: true, is_owner: false, role: "full", via: "account", kind: "screen", ...more });
const room = (me, ...devices) => ({ me, devices });

test("the sound goes to the classroom's board, the same one on every device", () => {
  // The teacher typed the board's code: the board is managed, the laptop owns the room.
  const managed = [one(1, { is_owner: true, via: "code" }), one(2, { via: "managed", title: "5-A" })];
  for (const me of [1, 2]) assert.equal(pickSound(room(me, ...managed)), 2);
  // A phone joined the code the board shows.
  assert.equal(pickSound(room(5, one(4, { is_owner: true }), one(5, { kind: "phone" }), one(6, { kind: "app" }))), 4);
  // One account on both: the name tells.
  assert.equal(pickSound(room(1, one(1, { is_owner: true }), one(2, { name: "Sınıf Tahtası" }))), 2);
  assert.equal(pickSound(room(1, one(1, { is_owner: true }), one(2, { role: "view" }))), 2);
});

test("the chosen device keeps the sound while it is there", () => {
  const all = [one(1, { is_owner: true }), one(2, { via: "managed" }), one(3)];
  assert.equal(pickSound(room(1, ...all), 1), 1);
  assert.equal(pickSound(room(1, ...all), 3, (id) => id === 3), 2);
  all[1].online = false;
  assert.equal(pickSound(room(1, ...all), 2), 1);
  assert.equal(pickSound(room(6, one(6))), 6);
  assert.deepEqual(soundDevices(null), []);
});

test("a sound made by every device and passed on as well is heard once", () => {
  const heard = echoes();
  assert.equal(heard.own("bell"), false);
  assert.equal(heard.given("bell", 7), true);
  assert.equal(heard.given("correct", 7), false);
  assert.equal(heard.given("correct", 7), false, "two taps are two sounds");
  assert.equal(heard.given("correct", 8), true, "two devices telling of the same sound");
  assert.equal(heard.own("correct"), true);
});
