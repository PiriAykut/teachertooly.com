import assert from "node:assert/strict";
import { test } from "node:test";
import { createDays, feed, ranked, shiftDay, summary, type AquariumDay } from "../src/board/classroom.ts";

test("food is counted per day and equal food shares a place", () => {
  let day = feed(feed(feed({}, "Ada", 1), "Ada", 1), "Efe", 1);
  assert.deepEqual(day, { Ada: 2, Efe: 1 });
  assert.deepEqual(feed(day, "Efe", -1), { Ada: 2 });
  assert.deepEqual(ranked(["Efe", "Ada", "Can"], { Efe: 2, Ada: 2 }).map((r) => r.place), [1, 1]);
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
  assert.equal(summary({ d1: { Ada: "a" }, d2: { Ada: "l" } }, ["Ada"]).rate, 0.5);
});

test("days are kept per class and wait on the phone until the account has them", async () => {
  const stored = new Map<string, string>();
  const sent: string[] = [];
  let offline = true;
  const days = createDays<AquariumDay>({
    kind: "aquarium",
    who: () => "ogretmen@example.com",
    store: { get: (k) => stored.get(k) ?? null, set: (k, v) => void (v === null ? stored.delete(k) : stored.set(k, v)) },
    api: async <T>(path: string) => {
      if (offline) throw { error: "offline" };
      sent.push(path);
      return { days: [] } as T;
    },
  });
  await days.save({ class_id: "a", date: "2026-12-07", foods: [{ name: "Ada", food: 1 }] });
  await days.save({ class_id: "b", date: "2026-12-07", foods: [{ name: "Efe", food: 2 }] });
  assert.equal(days.days("a")["2026-12-07"].foods[0].name, "Ada");
  assert.equal(days.isWaiting("a", "2026-12-07"), true);
  // Emptying a class leaves the other one.
  await days.remove("a");
  assert.deepEqual(Object.keys(days.days("a")), []);
  assert.equal(days.days("b")["2026-12-07"].foods[0].food, 2);
  offline = false;
  await days.flush();
  assert.deepEqual(sent, ["/aquarium/save", "/aquarium/delete"]);
  assert.equal(days.isWaiting("b", "2026-12-07"), false);
  assert.equal(days.days("b")["2026-12-07"].foods[0].food, 2);
});
