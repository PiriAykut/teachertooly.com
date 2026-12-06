import assert from "node:assert/strict";
import { test } from "node:test";
import { createApi } from "../src/sync/api.ts";

test("a call that gets no answer is given up as offline", async () => {
  const never = ((_: unknown, options: RequestInit) =>
    new Promise((_resolve, reject) => options.signal!.addEventListener("abort", () => reject(new Error("aborted"))))) as typeof fetch;
  await assert.rejects(createApi("http://x", never, 20)("/pair/sync", {}), { error: "offline" });
});
