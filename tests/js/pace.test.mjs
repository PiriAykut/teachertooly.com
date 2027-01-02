import assert from "node:assert/strict";
import test from "node:test";
import { nextPace } from "../../resources/js/modules/kit/pace.js";

test("a dear picture is drawn less often, a cheap one at full speed", () => {
  assert.equal(nextPace(0, 2), 0);
  assert.ok(nextPace(0, 9) > 0);
  assert.equal(nextPace(1, 5), 1, "in between it stays as it is");
  assert.ok(nextPace(1, 2) < 1);
  const last = nextPace(nextPace(0, 99), 99);
  assert.equal(nextPace(last, 99), last, "never slower than the last step");
});
