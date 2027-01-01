import assert from "node:assert/strict";
import { test } from "node:test";
import { KEEP, boardSteps } from "../../resources/js/boardSteps.js";

const board = (text, more = {}) => ({ texts: [{ id: 0, text }], drawing: null, panels: [], ...more });

test("a board goes back and forth through its changes", () => {
  const steps = boardSteps();
  ["a", "b", "c"].forEach((text) => steps.note("m", board(text), 0));
  assert.deepEqual(steps.size(), { undo: 2, redo: 0 });
  assert.equal(steps.move("m", "undo").saved.texts[0].text, "b");
  steps.note("m", board("b", { texts: [{ id: 0, text: "b", width: 360 }] }), 0);
  assert.deepEqual(steps.size(), { undo: 1, redo: 1 }, "widgets reporting after an undo are no new step");
  assert.equal(steps.move("m", "redo").saved.texts[0].text, "c");
  assert.equal(steps.move("m", "redo"), null);
});
test("a new change after an undo drops what could be redone; another board starts afresh", () => {
  const steps = boardSteps();
  ["a", "b"].forEach((text) => steps.note("m", board(text), 0));
  steps.move("m", "undo");
  steps.note("m", board("a"), 0);
  steps.note("m", board("d"), 0);
  assert.deepEqual(steps.size(), { undo: 1, redo: 0 });
  assert.equal(steps.move("other", "undo"), null);
  steps.note("other", board("x"), 0);
  assert.deepEqual(steps.size(), { undo: 0, redo: 0 });
});
test("drawings count by their mark, open tools do not count, and old steps are let go", () => {
  const steps = boardSteps();
  const ink = (mark) => steps.note("m", board("a", { drawing: new Blob([String(Math.random())]) }), mark);
  ink(1); ink(1);
  steps.note("m", board("a", { drawing: new Blob(["z"]), panels: ["timer"] }), 1);
  assert.equal(steps.size().undo, 0);
  ink(2);
  assert.equal(steps.size().undo, 1);
  for (let n = 0; n < KEEP + 20; n += 1) steps.note("m", board(`t${n}`), 0);
  assert.equal(steps.size().undo, KEEP);
});
