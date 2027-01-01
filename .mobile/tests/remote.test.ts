import assert from "node:assert/strict";
import { test } from "node:test";
import { press, type Calc } from "../src/board/calc.ts";
import { move, resize, turn } from "../src/board/geometry.ts";
import { table } from "../src/board/table.ts";
import { matches } from "../src/board/search.ts";
import { cardsOf, city, controlsOf, slidTo, eraseMath, follow, lookAfter, nearestSize, writeMath, stepped, toolCommand, draws, groups, nextMove, pull, reelOf, wheelOf, rollDice, lesson, lessonSteps, play, playRef, sound, timer, watch, type Lesson } from "../src/board/remote.ts";

test("a timer starts, pauses, goes on and resets", () => {
  let v = timer.set(2);
  assert.equal(timer.left(v, 0), 120000);
  v = timer.toggle(v, 1000);
  assert.equal(v.endsAt, 121000);
  v = timer.toggle(v, 31000);
  assert.deepEqual(v, { minutes: "2", left: 90000 });
  v = timer.toggle(v, 50000);
  assert.equal(timer.left(v, 60000), 80000);
  // One that ran out starts the whole time again.
  assert.equal(timer.toggle(v, 999000).endsAt, 999000 + 120000);
  assert.equal(timer.left(timer.reset(v), 0), 120000);
});

test("a stopwatch counts across a pause", () => {
  let v = watch.toggle(watch.reset(), 1000);
  v = watch.toggle(v, 4000);
  assert.deepEqual(v, { since: null, accumulated: 3000 });
  v = watch.toggle(v, 10000);
  assert.equal(watch.elapsed(v, 12000), 5000);
});

test("a lesson reads its steps and keeps the time left", () => {
  assert.deepEqual(lessonSteps("Warm-up | 5\n\nTalk\n| 3"), [{ title: "Warm-up", seconds: 300 }, { title: "Talk", seconds: 0 }]);
  let v: Lesson = lesson.restart({ text: "A | 1\nB", editing: true, current: 0, endsAt: null, left: null });
  v = lesson.toggle(v, 0);
  v = lesson.toggle(v, 15000);
  assert.equal(v.left, 45);
});

test("lesson steps are ticked in any order; restarting clears them all", () => {
  let v: Lesson = { text: "A\nB\nC", editing: false, current: 0, endsAt: null, left: null };
  v = lesson.check(v, 2);
  assert.deepEqual([v.current, v.ahead], [0, [2]]);
  v = lesson.check(v, 0);
  assert.deepEqual([v.current, v.ahead], [1, [2]]);
  v = lesson.check(v, 1);
  assert.deepEqual([v.current, v.ahead], [3, []]);
  v = lesson.check({ ...v, closed: true }, 2);
  assert.deepEqual([v.current, v.closed], [2, false]);
  v = lesson.restart({ ...v, ahead: [2], closed: true });
  assert.deepEqual([v.current, v.ahead, v.closed], [0, [], false]);
});

test("groups hold everyone once; cards need both sides", () => {
  const names = ["a", "b", "c", "d", "e"];
  assert.deepEqual(groups(names, "count", 2).flat().sort(), names);
  assert.equal(groups(names, "size", 2).length, 3);
  assert.deepEqual(cardsOf("cat: miaow\nno colon\n: nothing"), [{ front: "cat", back: "miaow" }]);
});

test("a player is paused and started without moving it", () => {
  const media = playRef("youtube", { video: { id: "abc" } })!;
  const started = play.toggle(null, media, 5);
  assert.deepEqual(started, { video: "abc", playing: true, time: null, at: 5 });
  assert.equal(play.toggle(started, media, 6).playing, false);
  // Another video's state does not count for this one.
  assert.equal(play.playing(started, { video: "other" }), false);
  assert.deepEqual(playRef("spotify", { item: { kind: "track", id: "x" } }), { uri: "track:x" });
  assert.equal(playRef("pdf", {}), null);
});

test("the calculator keys make the web's sum", () => {
  const type = (keys: string) => [...keys].reduce((v, key) => press(v, key), { tokens: [], answer: null, error: false } as Calc);
  assert.equal(type("12+3*4=").answer, 24);
  assert.equal(type("2(3+1=").answer, 8);
  assert.equal(type("0.1+0.2=").answer, 0.3);
  assert.equal(type("1/0=").error, true);
  // An operator carries on from the answer, a digit starts afresh.
  assert.equal(type("2+2=*3=").answer, 12);
  assert.deepEqual(type("2+2=7").tokens, ["7"]);
  assert.deepEqual(type("5+-*").tokens, ["5", "+", "-"]);
});

test("table rows and columns keep their colours", () => {
  let v = table.paint(table.set(table.fresh(), { r: 1, c: 1 }, "x"), { r: 1, c: 1 }, "cell", "red");
  v = table.addColumn(table.addRow(v, { r: 0, c: 0 }), { r: 0, c: 0 });
  assert.equal(v.cells[2][2], "x");
  assert.equal(v.colors[2][2], "red");
  v = table.removeColumn(table.removeRow(v, { r: 0, c: 0 }), { r: 0, c: 0 });
  assert.equal(v.cells[1][1], "x");
  assert.equal(v.colors[1][1], "red");
});

test("things move and resize within the web's limits", () => {
  assert.deepEqual(move({ x: 20, y: 100 }, -1, 1), { x: 0, y: 160 });
  assert.deepEqual(resize({ size: 600 }, "notes", 1), { size: 640 });
  assert.deepEqual(resize({ w: 200, h: 100 }, "shapes", -1), { w: 167, h: 83 });
  assert.deepEqual(resize({ url: "u" }, "links", 1), { url: "u" });
  assert.equal(turn({ angle: 350 }).angle, 5);
});

test("the name picker tells the name after the countdown and never picks it again", () => {
  const names = ["Ada", "Efe", "Ada"];
  let v = { ...draws.from(null), seconds: 3 };
  assert.equal(draws.from(null).seconds, 5);
  v = draws.next(v, names, 1000, () => 0);
  assert.equal(v.ends, 4000);
  assert.deepEqual(draws.read(v, names, 3999), { left: names, picked: [], running: true, winner: null, before: names });
  // The other pupil called Ada is still in.
  assert.deepEqual(draws.read(v, names, 4000), { left: ["Efe", "Ada"], picked: ["Ada"], running: false, winner: "Ada", before: names });
  v = draws.next(v, names, 5000, () => 0);
  v = draws.next(v, names, 9000, () => 0);
  assert.deepEqual(draws.read(v, names, 20000), { left: [], picked: ["Ada", "Efe", "Ada"], running: false, winner: "Ada", before: ["Ada"] });
  // A name taken off the list leaves the picked ones too.
  assert.deepEqual(draws.read(v, ["Efe", "Can"], 20000).left, ["Can"]);
  v = draws.reset(v);
  assert.deepEqual(draws.read(v, names, 20000), { left: names, picked: [], running: false, winner: null, before: names });
  assert.equal(v.seconds, 3);
  assert.equal(draws.reset({ ...v, view: "names" }).view, "names");
  assert.equal(draws.next({ ...v, view: "names" }, names, 0).view, "names");
});

test("the name picker reads a draw of an older board and steps its duration", () => {
  const v = draws.from({ prize: 1, names: "Ada\nEfe", at: 1000 });
  assert.equal(draws.read(v, ["Ada", "Efe"], 5999).running, true);
  assert.equal(draws.read(v, ["Ada", "Efe"], 6000).winner, "Efe");
  assert.deepEqual([draws.step(1, false), draws.step(9, true), draws.step(10, true), draws.step(15, false), draws.step(60, true)], [1, 10, 15, 10, 60]);
});

test("a tool is found in any case and without accents", () => {
  assert.ok(matches("İsim Seçici kura çark", "isim sec"));
  assert.ok(matches("Işık", "ISIK"));
  assert.ok(!matches("Zamanlayıcı", "zaman kura"));
});

test("dice keep the last ten rolls, newest first", () => {
  let v = { count: 2, values: [4, 2, 6], history: [] as number[][] };
  v = rollDice(v, () => 0);
  assert.deepEqual(v.history, [[1, 1]]);
  for (let i = 0; i < 12; i++) v = rollDice({ ...v, count: 1 }, () => 0.99);
  assert.equal(v.history.length, 10);
  assert.deepEqual(v.history[0], [6]);
});

test("a move comes back only after all the others", () => {
  let at = { index: 0, seen: [] as number[] };
  const shown = [0];
  for (let i = 0; i < 4; i++) shown.push((at = nextMove(at.index, at.seen, 5)).index);
  assert.deepEqual([...shown].sort(), [0, 1, 2, 3, 4]);
  assert.notEqual(nextMove(at.index, at.seen, 5).index, at.index);
});

test("name-city never draws a letter twice and stops when all are used", () => {
  let v = city.reset({ text: "Name", seconds: 60, editing: true, used: ["Z"], letter: "Z", ends: 5, left: 0 });
  v = city.draw(v, ["A", "B"], 1000);
  assert.equal(v.ends, 61000);
  assert.equal(v.editing, false);
  v = city.draw(v, ["A", "B"], 2000);
  assert.deepEqual([...v.used].sort(), ["A", "B"]);
  assert.equal(city.draw(v, ["A", "B"], 3000), v);
  assert.equal(city.stop(v).left, 0);
});

test("the wheel rests with the picked name at the pointer, the reel with it in the middle", () => {
  const names = Array.from({ length: 50 }, (_, i) => `P${i}`);
  for (const count of [1, 2, 5, 20]) for (let prize = 0; prize < count; prize++) for (const seed of [0, 35, 70]) {
    const { slices, rest } = wheelOf(names.slice(0, count), prize, 5, seed);
    const off = (((slices[prize].turn + rest) % 360) + 540) % 360 - 180;
    assert.ok(Math.abs(off) < 180 / count, `${count} ${prize} ${off}`);
  }
  const reel = reelOf(names, 7, 5);
  assert.equal(reel.length, 43);
  assert.equal(reel.at(-2), "P7");
  assert.ok(reel.every((name, i) => name !== reel[i - 1]));
  assert.deepEqual(new Set(reelOf(["Ada"], 0, 1)), new Set(["Ada"]));
});

test("the last name left is picked at once, without a countdown", () => {
  let v = draws.next({ ...draws.from(null), seconds: 5 }, ["Ada", "Efe"], 1000, () => 0);
  assert.equal(draws.read(v, ["Ada", "Efe"], 5999).running, true);
  v = draws.next(v, ["Ada", "Efe"], 7000);
  const { running, winner, picked, left } = draws.read(v, ["Ada", "Efe"], 7000);
  assert.deepEqual({ running, winner, picked, left }, { running: false, winner: "Efe", picked: ["Ada", "Efe"], left: [] });
  assert.equal(v.seconds, 5);
});

test("a board's tool is pressed by what it offers", () => {
  assert.equal(controlsOf(null), null);
  assert.deepEqual(controlsOf({ controls: [{ id: "a", type: "button", label: "A" }, { id: "b", type: "hologram", label: "B" }, { id: "c", type: "choice", label: "C" }, null] })!.map((one) => one.id), ["a"]);
  const step = { value: 0.9, min: 0, max: 1, step: 0.1 };
  assert.equal(stepped(step, true), 1);
  assert.equal(stepped({ ...step, value: 1 }, true), null);
  assert.equal(stepped({ ...step, value: 0.3 }, false), 0.2);
  const command = toolCommand("quiz", "next", undefined, 1000, () => 0.5);
  assert.ok(!("value" in command) && command.tool === "quiz" && command.at === 1000);
  assert.notEqual(toolCommand("quiz", "next", 1, 1000).id, toolCommand("quiz", "next", 1, 1001).id);
});
test("a hand's movements add up, and a pause begins a new gesture", () => {
  const path = follow(() => 0.5);
  path.add(0.1, 0, 1, false, 1000);
  const first = path.step();
  path.add(0.2, -0.1, 2, false, 1500);
  assert.deepEqual(path.step(), { g: first.g, dx: 0.3, dy: -0.1, by: 2, turn: false });
  path.add(0.1, 0, 1, true, 1600);
  assert.notEqual(path.step().g, first.g);
  assert.equal(path.step().dx, 0.1);
  path.add(0.1, 0, 1, true, 5000);
  assert.equal(path.step().dx, 0.1);
});
test("a picture stays inside its frame", () => {
  const whole = { k: 1, x: 0.5, y: 0.5 }, step = { g: "a", dx: 0, dy: 0, by: 1, turn: false };
  assert.deepEqual(lookAfter(whole, { ...step, dx: 3 }), whole);
  assert.deepEqual(lookAfter(whole, { ...step, by: 2, dx: 9, dy: -9 }), { k: 2, x: 0.25, y: 0.75 });
  assert.equal(lookAfter(whole, { ...step, by: 50 }).k, 6);
});
test("two fingers choose the nearest size of a PDF page", () => {
  assert.deepEqual([0.3, 1, 1.35, 1.6, 2.1, 9].map(nearestSize), [0, 0, 1, 2, 3, 4]);
});
test("maths keys write where the cursor is", () => {
  assert.deepEqual(writeMath("x + ", 4, 4, "sqrt(#|)"), { text: "x + sqrt()", at: 9 });
  assert.deepEqual(writeMath("x+1", 0, 3, "(#|)/()"), { text: "(x+1)/()", at: 7 });
  assert.deepEqual(writeMath("x", 1, 1, "^2"), { text: "x^2", at: 3 });
  assert.deepEqual(eraseMath("2sin(", 5, 5), { text: "2", at: 1 });
  assert.deepEqual(eraseMath("x", 0, 0), { text: "x", at: 0 });
});

test("a dragged amount stays on its steps and within its ends", () => {
  const control = { min: 0, max: 100, step: 5 };
  assert.deepEqual([-1, 0, 0.52, 0.53, 1, 2].map((part) => slidTo(control, part)), [0, 0, 50, 55, 100, 100]);
  assert.equal(slidTo({ min: 1, max: 2, step: 0.1 }, 0.33), 1.3);
});

test("the phone names the screen that is heard as the web does, never itself", () => {
  const one = (id: number, more = {}) => ({ id, title: null, is_owner: false, online: true, kind: "screen", via: "account", ...more });
  const all = [one(1, { is_owner: true }), one(2, { via: "managed", title: "5-A" }), one(3, { kind: "app" }), one(4, { online: false })];
  const none = () => false;
  assert.deepEqual(sound.devices(all, none).map((d) => d.id), [1, 2]);
  assert.equal(sound.pick(all, null, none), 2);
  assert.equal(sound.pick(all, 1, none), 1);
  assert.equal(sound.pick(all, 2, (id) => id === 2), 1);
});

test("dragging the picture: the first movement decides what changes, and it stays so", () => {
  const both = pull({ id: "", x: "Saat", y: "Sıcaklık" }, 1000, () => 0.5);
  assert.equal(both(3, 2, 300, 100), null);
  const first = both(30, 4, 300, 100)!;
  assert.deepEqual([first.part, first.way, first.by], ["", "x", 0.1]);
  const next = both(60, 90, 300, 100)!;
  assert.deepEqual([next.g, next.way, next.by], [first.g, "x", 0.2]);
  assert.deepEqual(((step) => [step.way, step.by])(pull({ id: "cart", x: "", y: "Hız" }, 1)(50, -25, 300, 100)!), ["y", 0.25]);
  assert.deepEqual(controlsOf({ controls: [{ id: "pull", type: "pull", label: "a", parts: [] }] }), []);
});
