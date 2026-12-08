import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeUrl } from "../src/board/items.ts";
import { parseCode } from "../src/pair/code.ts";
import { createEngine, MAX_VALUE, type Change } from "../src/sync/engine.ts";

const room = { id: 1, code: null, is_owner: false, via: "code", me: 7, devices: [] };

function setup(memory = new Map<string, string>()) {
  const server = { values: new Map<string, string | null>(), seq: 0, down: false, gone: false };
  const api = async <T>(path: string, body: any): Promise<T> => {
    if (server.down) throw { error: "offline" };
    if (path !== "/pair/sync") return { room: path === "/pair/leave" ? null : room } as T;
    if (server.gone) throw { error: "not_paired" };
    for (const c of body.changes as Change[]) server.values.set(c.key, c.value);
    return { seq: ++server.seq, more: false, socket: null, changes: [...server.values].map(([key, value]) => ({ key, value })) } as T;
  };
  const store = {
    get: (k: string) => memory.get(k) ?? null,
    set: (k: string, v: string | null) => void (v === null ? memory.delete(k) : memory.set(k, v)),
  };
  const engine = createEngine({ api, store, credentials: () => ({ device_id: "d".repeat(32), secret: "s".repeat(64) }) });
  return { engine, server, memory };
}

test("adds and removes in this device's id range", async () => {
  const { engine, server } = setup();
  await engine.join("12345678", "phone");
  const key = engine.add("notes", { text: "a" })!;
  assert.equal(key, "notes:7000001");
  await engine.tick();
  assert.equal(server.values.get(key), '{"text":"a"}');
  engine.remove(key);
  await engine.tick();
  assert.equal(server.values.get(key), null);
  assert.equal(engine.items("notes").length, 0);
  assert.equal(engine.add("notes", { text: "b" }), "notes:7000002");
});

test("offline changes survive a restart and are sent later", async () => {
  const first = setup();
  await first.engine.join("12345678", "phone");
  first.server.down = true;
  first.engine.add("notes", { text: "kept" });
  await first.engine.tick();
  assert.equal(first.engine.state().online, false);

  const again = setup(first.memory);
  assert.equal(again.engine.state().pending, 1);
  assert.equal(again.engine.items("notes").length, 1);
  await again.engine.tick();
  assert.equal(again.server.values.get("notes:7000001"), '{"text":"kept"}');
  assert.equal(again.engine.state().pending, 0);
});

test("opening a tool keeps the tools others opened", async () => {
  const { engine, server } = setup();
  await engine.join("12345678", "phone");
  server.values.set("panels", '["timer"]');
  engine.setPanel("poll", true);
  await engine.tick();
  await engine.tick();
  assert.equal(server.values.get("panels"), '["timer","poll"]');
});

test("a waiting change wins over the incoming one", async () => {
  const { engine, server } = setup();
  await engine.join("12345678", "phone");
  server.values.set("notes:1", '{"text":"board"}');
  await engine.tick();
  engine.publish("notes:1", { text: "phone" });
  await engine.tick();
  assert.equal(engine.get("notes:1")!.text, "phone");
});

test("too large values are refused; a lost pairing keeps unsent own items", async () => {
  const { engine, server } = setup();
  await engine.join("12345678", "phone");
  assert.equal(engine.publish("images:1", "x".repeat(MAX_VALUE)), false);
  engine.add("notes", { text: "a" });
  server.gone = true;
  await engine.tick();
  assert.equal(engine.state().room, null);
  assert.equal(engine.state().pending, 1);
  assert.equal(engine.items("notes").length, 1);
});

test("codes and addresses", () => {
  assert.equal(parseCode("https://freeteachertools.com/pair?code=12345678"), "12345678");
  assert.equal(parseCode("1234 5678"), "12345678");
  assert.equal(parseCode("https://x.com/?code=123456789"), null);
  assert.equal(normalizeUrl("youtu.be/abc"), "https://youtu.be/abc");
  assert.equal(normalizeUrl("javascript:alert(1)"), null);
});

test("the room copy is there after a restart without a connection", async () => {
  const first = setup();
  await first.engine.join("12345678", "phone");
  first.server.values.set("texts:1", '{"text":"board"}');
  await first.engine.tick();
  const again = setup(first.memory);
  again.server.down = true;
  await again.engine.tick();
  assert.equal(again.engine.get("texts:1")!.text, "board");
});

test("a full read drops what the room no longer has", async () => {
  const first = setup();
  await first.engine.join("12345678", "phone");
  first.server.values.set("texts:1", '{"text":"old"}');
  await first.engine.tick();
  const again = setup(first.memory);
  await again.engine.tick();
  assert.equal(again.engine.get("texts:1"), null);
});

test("the board can be filled before pairing; leaving clears it", async () => {
  const first = setup();
  const draft = first.engine.add("notes", { text: "draft" })!;
  const gone = first.engine.add("notes", { text: "gone" })!;
  first.engine.remove(gone);
  first.engine.setPanel("timer", true);
  const again = setup(first.memory);
  assert.equal(again.engine.items("notes").length, 1);
  assert.deepEqual(again.engine.panels(), ["timer"]);
  await again.engine.join("12345678", "phone");
  assert.equal(again.engine.get(draft), null);
  await again.engine.tick();
  await again.engine.tick();
  const sent = [...again.server.values].filter(([key]) => key.startsWith("notes:"));
  assert.equal(sent.length, 1);
  assert.match(sent[0][0], /^notes:7000\d{3}$/);
  assert.equal(again.server.values.get("panels"), '["timer"]');
  await again.engine.leave();
  assert.equal(again.engine.items("notes").length, 0);
  assert.equal(setup(first.memory).engine.items("notes").length, 0);
});

test("a tool added again starts empty; saved lists stay", async () => {
  const { engine, server } = setup();
  await engine.join("12345678", "phone");
  engine.publish("tool:poll", { question: "old" });
  engine.publish("tool:names", { text: "Ada" });
  await engine.tick();
  engine.setPanel("poll", true);
  await engine.tick();
  assert.equal(server.values.get("tool:poll"), null);
  assert.equal(server.values.get("tool:names"), '{"text":"Ada"}');
  // Already open: what is in it now is kept.
  engine.publish("tool:poll", { question: "new" });
  engine.setPanel("poll", true);
  await engine.tick();
  assert.equal(server.values.get("tool:poll"), '{"question":"new"}');
});

test("says when the joined board is being managed from elsewhere", async () => {
  let away = true;
  const memory = new Map<string, string>();
  const engine = createEngine({
    api: async <T>(path: string) => (path === "/pair/sync" ? { seq: 0, more: false, socket: null, away, changes: [] } : { room: path === "/pair/leave" ? null : room }) as T,
    store: { get: (k) => memory.get(k) ?? null, set: (k, v) => (v === null ? memory.delete(k) : memory.set(k, v)) },
    credentials: () => ({ device_id: "d".repeat(20), secret: "s".repeat(32) }),
  });
  await engine.join("12345678", "phone");
  await engine.tick();
  assert.equal(engine.state().away, true);
  away = false;
  await engine.tick();
  assert.equal(engine.state().away, false);
  away = true;
  await engine.tick();
  await engine.leave();
  assert.equal(engine.state().away, false);
});

test("a room that changed under the phone is asked for again", async () => {
  const seen: [string, any][] = [];
  const memory = new Map<string, string>();
  let now = room;
  const engine = createEngine({
    api: async <T>(path: string, body: any): Promise<T> => {
      seen.push([path, body]);
      if (path === "/pair/sync" && body.room !== now.id) throw { error: "room_changed" };
      return (path === "/pair/sync" ? { seq: 1, more: false, socket: null, changes: [] } : { room: now }) as T;
    },
    store: { get: (k) => memory.get(k) ?? null, set: (k, v) => void (v === null ? memory.delete(k) : memory.set(k, v)) },
    credentials: () => ({ device_id: "d".repeat(32), secret: "s".repeat(64) }),
    name: () => "My phone",
  });
  await engine.join("12345678", "phone");
  now = { ...room, id: 2 };
  await engine.tick();
  assert.equal(engine.state().room?.id, 2);
  assert.deepEqual([seen.at(-1)![0], seen.at(-1)![1].device_name], ["/pair/info", "My phone"]);
});
