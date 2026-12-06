import assert from "node:assert/strict";
import { test } from "node:test";
import { classify } from "../src/share/classify.ts";
import { processInbox, retry, type Inbox, type Record } from "../src/share/process.ts";
import { createEngine, type Change } from "../src/sync/engine.ts";

test("what each kind of share becomes", () => {
  const video = classify({ text: "https://youtu.be/dQw4w9WgXcQ?t=1m30s" });
  assert.deepEqual(video.kind === "video" && video.video, { id: "dQw4w9WgXcQ", start: 90 });
  assert.equal(classify({ text: "Watch https://www.youtube.com/shorts/dQw4w9WgXcQ." }).kind, "video");
  assert.equal(classify({ text: "https://open.spotify.com/intl-tr/track/4uLU6hMCjMI75M1A2tKUQC" }).kind, "music");
  assert.equal(classify({ text: "https://example.com/a.PDF?x=1" }).kind, "link");
  const page = classify({ text: "https://example.com/page", subject: "Title" });
  assert.deepEqual(page, { kind: "web", url: "https://example.com/page", title: "Title" });
  assert.equal(classify({ text: "just words" }).kind, "note");
  assert.equal(classify({ text: `${"long ".repeat(60)} https://example.com` }).kind, "note");
  assert.equal(classify({ text: "javascript:alert(1)" }).kind, "note");
  assert.equal(classify({ file: true, mime: "image/png" }).kind, "image");
  assert.equal(classify({ file: true, mime: "application/pdf" }).kind, "pdf");
  assert.equal(classify({ file: true, mime: "application/octet-stream", name: "a.PDF" }).kind, "pdf");
  assert.equal(classify({ file: true, mime: "application/zip" }).kind, "unknown");
});

function setup() {
  const server = { values: new Map<string, string | null>(), down: false, room: 1, uploads: 0 };
  const api = async <T>(path: string, body: any): Promise<T> => {
    if (server.down) throw { error: "offline" };
    const room = { id: server.room, code: null, is_owner: false, via: "code", me: 7, devices: [] };
    if (path !== "/pair/sync") return { room: path === "/pair/leave" ? null : room } as T;
    for (const c of body.changes as Change[]) server.values.set(c.key, c.value);
    return { seq: 1, more: false, socket: null, changes: [...server.values].map(([key, value]) => ({ key, value })) } as T;
  };
  const memory = new Map<string, string>();
  const engine = createEngine({
    api,
    store: { get: (k) => memory.get(k) ?? null, set: (k, v) => void (v === null ? memory.delete(k) : memory.set(k, v)) },
    credentials: () => ({ device_id: "d".repeat(32), secret: "s".repeat(64) }),
  });
  const records = new Map<string, string>();
  const inbox: Inbox = {
    list: () => [...records.values()].map((r) => JSON.parse(r) as Record),
    save: (r) => void records.set(r.id, JSON.stringify(r)),
    remove: (id) => void records.delete(id),
    text: () => null,
    picture: async () => "data:image/jpeg;base64,AA==",
    upload: async () => {
      if (server.down) throw { error: "offline" };
      server.uploads += 1;
      return "stored.pdf";
    },
  };
  const share = (id: string, more: Partial<Record>) => inbox.save({ id, createdAt: 1000, ...more });
  const status = (id: string) => inbox.list().find((r) => r.id === id)!.status;
  const notes = () => [...server.values].filter(([key, value]) => key.startsWith("notes:") && value);
  const media = () => [...server.values].filter(([key, value]) => key.startsWith("media:") && value).map(([, value]) => JSON.parse(value!));
  return { engine, server, inbox, share, status, notes, media };
}

test("a share waits for pairing, then is sent and kept as sent", async () => {
  const t = setup();
  t.share("a", { text: "hello" });
  await processInbox(t.inbox, t.engine, 2000);
  assert.equal(t.status("a"), "waiting");
  await t.engine.join("12345678", "phone");
  t.server.down = true;
  await processInbox(t.inbox, t.engine, 2000);
  await t.engine.tick();
  await processInbox(t.inbox, t.engine, 2000);
  assert.equal(t.status("a"), "queued");
  t.server.down = false;
  await t.engine.tick();
  await processInbox(t.inbox, t.engine, 2000);
  assert.equal(t.status("a"), "sent");
  assert.equal(t.notes().length, 1);
});

test("trying again writes the same item; the same thing shared twice makes two", async () => {
  const t = setup();
  await t.engine.join("12345678", "phone");
  t.share("a", { text: "x" });
  t.share("b", { text: "x" });
  await processInbox(t.inbox, t.engine, 2000);
  // As if the app died before it could note the share as queued.
  t.inbox.save({ ...t.inbox.list()[0], status: "waiting" });
  await processInbox(t.inbox, t.engine, 2000);
  await t.engine.tick();
  assert.equal(t.notes().length, 2);
});

test("old shares are asked about; two videos and a PDF are on the board at once", async () => {
  const t = setup();
  await t.engine.join("12345678", "phone");
  t.share("a", { text: "https://youtu.be/dQw4w9WgXcQ" });
  await processInbox(t.inbox, t.engine, 1000 + 2 * 3600000);
  assert.equal(t.status("a"), "ask");
  retry(t.inbox, t.inbox.list()[0]);
  t.share("b", { text: "https://youtu.be/aaaaaaaaaaa" });
  t.share("c", { file: true, mime: "application/pdf", name: "lesson.pdf" });
  await processInbox(t.inbox, t.engine, 2000);
  await t.engine.tick();
  assert.deepEqual(t.media().map((m) => m.type).sort(), ["pdf", "youtube", "youtube"]);
  assert.equal(new Set(t.media().map((m) => `${m.x},${m.y}`)).size, 3);
  // A window removed leaves its place for the next one; the others are not covered.
  t.engine.remove(t.engine.items("media")[0].key);
  t.share("d", { text: "https://youtu.be/bbbbbbbbbbb" });
  await processInbox(t.inbox, t.engine, 2000);
  await t.engine.tick();
  assert.equal(new Set(t.media().map((m) => `${m.x},${m.y}`)).size, 3);
});

test("a PDF waits for the server and is uploaded once", async () => {
  const t = setup();
  await t.engine.join("12345678", "phone");
  t.share("a", { file: true, mime: "application/pdf", name: "lesson.pdf" });
  t.server.down = true;
  await processInbox(t.inbox, t.engine, 2000);
  assert.equal(t.status("a"), "waiting");
  t.server.down = false;
  await processInbox(t.inbox, t.engine, 3000);
  assert.equal(t.server.uploads, 0);
  await processInbox(t.inbox, t.engine, 40000);
  // As if the app died before it could note the share as queued.
  t.inbox.save({ ...t.inbox.list()[0], status: "waiting" });
  await processInbox(t.inbox, t.engine, 41000);
  await t.engine.tick();
  assert.equal(t.server.uploads, 1);
  assert.equal(t.media().length, 1);
  assert.equal(t.media()[0].file, "stored.pdf");
});

test("a tool shared before pairing keeps its key", async () => {
  const t = setup();
  t.engine.publish("tool:video", { link: "x" });
  await t.engine.join("12345678", "phone");
  await t.engine.tick();
  assert.equal(t.server.values.get("tool:video"), '{"link":"x"}');
});
