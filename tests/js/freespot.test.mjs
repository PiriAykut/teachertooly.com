import assert from "node:assert/strict";
import { test } from "node:test";
import { freeSpot } from "../../resources/js/components/space/freeSpot.js";

test("a wide tool opens beside the one already there", () => {
  const first = freeSpot({ x: 856, y: 148 }, 780, [], 88, 1884);
  assert.deepEqual(first, { x: 88, y: 88 });
  const second = freeSpot({ x: 1240, y: 88 }, 780, [{ x: first.x, w: 780 }], 88, 1884);
  assert.ok(second.x >= first.x + 780);
});
test("without room it steps aside and stays on the board", () => {
  const spot = freeSpot({ x: 500, y: 88 }, 780, [{ x: 88, w: 780 }], 88, 1264);
  assert.ok(spot.x >= 88 && spot.x + 780 <= 1264 && spot.y > 88);
});
test("small panels keep their own columns", () => {
  assert.deepEqual(freeSpot({ x: 472, y: 148 }, 368, [{ x: 400, w: 368 }], 88, 1264), { x: 472, y: 148 });
});
