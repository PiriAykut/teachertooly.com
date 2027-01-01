// Dragging the picture of a tool: what a drag makes of a value (modules/kit/pull.js), fetching a
// tool's file (modules/fetchPart.js), and a bar of a chart given another value.
//   node --test tests/js/pull.test.mjs
import "./globals.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./bundle.mjs";

const { axisOf, pulled, partsOf, pullStep, accept, offered, fetchPart, isFetchError, withValue, rows } = await load('export { accept, offered } from "./modules/kit/commands.js"; export { axisOf, pulled, partsOf, pullStep } from "./modules/kit/pull.js"; export { fetchPart, isFetchError } from "./modules/fetchPart.js"; export { withValue, rows } from "./pages/ChartTool.jsx";');

test("a drag over the whole drawing goes through all values, in steps, and stops at the ends", () => {
  const axis = axisOf("size", [{ id: "size", value: 4, min: 4, max: 8, step: 0.1 }]);
  assert.equal(pulled(axis, 0.5), 6);
  assert.equal(pulled(axis, 0.501), 6);
  assert.equal(pulled(axis, 5), 8);
  assert.equal(pulled(axis, -1), 4);
});
test("round and round: after December comes January", () => {
  const axis = axisOf({ id: "month", span: 12, wrap: true }, [{ id: "month", value: 11, min: 1, max: 12, step: 1 }]);
  assert.equal(pulled(axis, 2 / 12), 1);
  assert.equal(pulled({ ...axis, value: 1 }, -1 / 12), 12);
});
test("the other way round, without steps, and nothing for what cannot be set now", () => {
  assert.equal(pulled(axisOf({ value: 1000, span: -86400 }, []), 0.5), -42200);
  assert.equal(axisOf("gone", []), null);
  assert.equal(axisOf("off", [{ id: "off", value: 1, min: 0, max: 2, disabled: true }]), null);
});
test("a tool's file is asked for again; a fault in the tool is told at once", async () => {
  let asked = 0;
  assert.equal(await fetchPart(async () => { asked += 1; if (asked < 3) throw new TypeError("Failed to fetch dynamically imported module: /x.js"); return "here"; }), "here");
  assert.equal(asked, 3);
  asked = 0;
  await assert.rejects(fetchPart(async () => { asked += 1; throw new ReferenceError("x is not defined"); }), /not defined/);
  assert.equal(asked, 1);
  assert.ok(isFetchError(new TypeError("error loading dynamically imported module")) && isFetchError(new TypeError("Importing a module script failed.")));
});
test("a dragged bar changes its own line only", () => {
  const text = "Meyveler\nElma: 5\nArmut 7,5\n\n2024; 12";
  assert.equal(withValue(text, 1, 8.5), "Meyveler\nElma: 5\nArmut 8,5\n\n2024; 12");
  assert.deepEqual(rows(withValue(text, 2, -3)).map((row) => row.value), [5, 7.5, -3]);
});
test("a phone drags the picture: every step counts from the value the gesture began with", () => {
  const controls = (value) => [{ id: "hour", label: "Saat", value, min: 0, max: 24, step: 1 }, { id: "speed", label: "Hız", value: 2, min: 0, max: 10, step: 1 }];
  const drag = { x: "hour", y: "gone", parts: { cart: { x: "speed" }, twin: { x: "hour" } } };
  const parts = partsOf(drag, controls(6));
  assert.deepEqual(parts, [{ id: "", x: "Saat", y: "" }, { id: "cart", x: "Hız", y: "" }]);
  const list = offered([{ id: "pull", type: "pull", label: "Resmi Sürükle", parts, words: {} }]);
  const step = { g: "a", part: "", way: "x", by: 0.25 };
  assert.deepEqual(accept(list, "pull", step), { value: step });
  for (const bad of [{ ...step, way: "y" }, { ...step, part: "door" }, { ...step, by: NaN }, { ...step, g: "" }, null]) assert.equal(accept(list, "pull", bad), null);
  const one = pullStep(null, step, drag, controls(6));
  assert.equal(one.value, 12);
  assert.equal(pullStep(one.held, { ...step, by: 0.5 }, drag, controls(12)).value, 18);
  assert.equal(pullStep(one.held, { ...step, g: "b" }, drag, controls(12)).value, 18);
  assert.equal(pullStep(one.held, { ...step, g: "c", part: "cart", by: 0.1 }, drag, controls(12)).value, 3);
});
