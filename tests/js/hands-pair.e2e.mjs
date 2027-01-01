// A closer look made on the board, on a second screen and on the phone is the same everywhere. The pairing
// server is a small one in memory, so no database is touched:
//   TT_API=http://127.0.0.1:8463 npx vite --config tests/js/app.config.js --port 5211
//   node tests/js/hands-pair.e2e.mjs [folder for pictures]
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { strToU8, zipSync } from "fflate";
import { openBrowser } from "./cdp.mjs";

const out = process.argv[2];
if (out) mkdirSync(out, { recursive: true });
const at = process.env.TT_APP ?? "http://localhost:5211";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// --- The room ---
const store = new Map();
let seq = 1;
const roles = { board: "full", screen: "full", viewer: "view", phone: "full" };
const roomFor = (id) => ({ id: 1, is_owner: id === "board", role: roles[id] ?? "full", name: "Test", targets: id === "board" ? [{ id: 2, active: true }] : [], devices: [] });
const sync = ({ device_id: id, since = 0, all, changes = [] }) => {
  for (const { key, value } of changes) store.set(key, { value, seq: seq += 1, by: id });
  return { now: Date.now(), seq, role: roles[id], more: false, changes: [...store].filter(([, one]) => one.seq > since && (all || one.by !== id)).map(([key, { value }]) => ({ key, value })) };
};
const server = createServer((request, response) => {
  let text = "";
  request.on("data", (part) => { text += part; });
  request.on("end", () => {
    const body = (() => { try { return JSON.parse(text); } catch { return {}; } })();
    const data = request.url.endsWith("/pair/sync") ? sync(body) : request.url.endsWith("/pair/info") ? { room: roles[body.device_id] ? roomFor(body.device_id) : null } : null;
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify(data ? { status: true, data } : { status: false, message: "test" }));
  });
}).listen(8463, "127.0.0.1");
const held = (key) => { const found = store.get(key)?.value; return found ? JSON.parse(found) : null; };
const until = async (what, test, ms = 15000) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(100)) { const found = await test(); if (found) return found; }
  throw new Error(`never: ${what}`);
};
let count = 0;
const phone = async (tool, value) => {
  const id = `h${count += 1}`;
  sync({ device_id: "phone", changes: [{ key: "cmd:tool", value: JSON.stringify({ id, at: Date.now(), tool, action: "look", value }) }] });
  const answer = await until("an answer", () => held("ack:tool")?.id === id && held("ack:tool"));
  assert.equal(answer.ok, true, JSON.stringify(answer));
};

// --- The screens ---
const browser = await openBrowser();
const open = async (path, id = null) => {
  const page = await browser.newPage({ width: 1300, height: 860 });
  await page.call("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await page.go(`${at}/join`);
  await page.evaluate(`localStorage.setItem("ftt-welcome-seen", "1"); localStorage.setItem("ftt-language", "tr"); ${id ? `localStorage.setItem("ftt-device", ${JSON.stringify(JSON.stringify({ id, secret: "s".repeat(40) }))}); localStorage.setItem("ftt-pair", ${JSON.stringify(JSON.stringify(roomFor(id)))})` : ""}`);
  await page.go(at + path);
  return page;
};
const wheel = (page, x, y, deltaY, modifiers = 0) => page.call("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY, modifiers });
async function pinch(page, x, y, from, to) {
  const points = (half) => [[x - half, y], [x + half, y]];
  await page.touch("touchStart", points(from));
  for (let n = 1; n <= 8; n += 1) { await page.touch("touchMove", points(from + ((to - from) * n) / 8)); await wait(16); }
  await page.touch("touchEnd", []);
  await wait(300);
}
const mapAt = "document.querySelector('svg.lab-sea > g')?.getAttribute('transform')";
const roomScale = "new DOMMatrix(getComputedStyle(document.querySelector('.room-frame .kit-stage')).transform).a";
const same = async (code, [first, ...others], what) => {
  const wanted = await first.evaluate(code);
  for (const page of others) await until(`${what} on every screen (${wanted})`, async () => { const now = await page.evaluate(code); return now === wanted || Math.abs(now - wanted) < 0.001; });
};
const files = mkdtempSync(join(tmpdir(), "tt-files-"));
const choose = async (page, file) => {
  const { root } = await page.call("DOM.getDocument", { depth: 0 });
  const { nodeId } = await page.call("DOM.querySelector", { nodeId: root.nodeId, selector: ".classroom-panel input[type=file]" });
  await page.call("DOM.setFileInputFiles", { nodeId, files: [file] });
};

const steps = {
  async "the map on a board, a screen, a viewer and a phone"() {
    const board = await open("/lab?tool=worldmap", "board");
    await board.until(`!!${mapAt}`, 30000);
    await until("the board's tool in the room", () => held("remote:worldmap")?.controls.some((one) => one.type === "look"));
    const others = await Promise.all([open("/lab", "screen"), open("/lab", "viewer")]);
    const all = [board, ...others];
    for (const page of others) await page.until(`!!${mapAt}`, 30000);
    const { x, y } = await board.at("svg.lab-sea");
    const whole = await board.evaluate(mapAt);
    await wheel(board, x + 80, y - 40, -120);
    await wheel(board, x + 80, y - 40, -120);
    await wait(300);
    assert.notEqual(await board.evaluate(mapAt), whole);
    await same(mapAt, all, "the wheel on the board");
    await board.drag(x, y, x + 50, y - 30);
    await same(mapAt, all, "the drag on the board");
    const spot = await others[0].at("svg.lab-sea");
    await pinch(others[0], spot.x, spot.y, 50, 100);
    await same(mapAt, [others[0], board, others[1]], "two fingers on the second screen");
    const z = held("tool:worldmap").view.z;
    await phone("worldmap", { g: "p1", by: 1.5, dx: 0.1, dy: 0.1 });
    await until("the phone's two fingers", () => Math.abs(held("tool:worldmap").view.z - Math.min(10, z * 1.5)) < 0.05);
    await same(mapAt, all, "the phone's two fingers");
    // One that only watches cannot move it.
    const still = await others[1].evaluate(mapAt);
    await wheel(others[1], spot.x, spot.y, -120);
    await wait(300);
    assert.equal(await others[1].evaluate(mapAt), still);
    await phone("worldmap", { home: true });
    await until("the whole map", () => held("tool:worldmap").view.z === 1);
    await same(mapAt, all, "the whole map");
    if (out) await board.shot(`${out}/pair-map.png`);
    for (const page of all) assert.deepEqual(page.problems.filter((one) => /TypeError|ReferenceError|NotFound/.test(one)), []);
    await others[1].close();
    // The class plan, a picture outside the modules: what the phone writes is what `look:` holds.
    await board.go(`${at}/board?tool=classroom`);
    await board.until("!!document.querySelector('.kit-look svg.room')", 30000);
    await wait(1500);
    await others[0].go(`${at}/board`);
    const pair = [board, others[0]];
    for (const page of pair) await page.until("!!document.querySelector('.kit-look svg.room')", 30000);
    await wait(1200);
    const room = await board.at("svg.room");
    await wheel(board, room.x + 20, room.y - 40, -120);
    await wheel(board, room.x + 20, room.y - 40, -120);
    await wait(300);
    assert.ok((await board.evaluate(roomScale)) > 1.3);
    await same(roomScale, pair, "the class plan");
    const desks = () => JSON.stringify(held("tool:seating")?.room.items.map((one) => [one.x, one.y]));
    const before = desks();
    // The panel shows its buttons again once the mouse is over it.
    await board.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: room.x, y: room.y });
    await wait(600);
    const desk = await board.evaluate("(() => { const f = document.querySelector('.room-frame .kit-look').getBoundingClientRect(); const b = [...document.querySelectorAll('.room-piece[data-type=desk2] .room-shape')].map((e) => e.getBoundingClientRect()).find((b) => b.x > f.x + 20 && b.right < f.right - 90 && b.y > f.y + 20 && b.bottom < f.bottom - 60); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()");
    await board.drag(desk.x, desk.y, desk.x + 50, desk.y + 30);
    await until("a desk still moves when enlarged", () => desks() !== before);
    sync({ device_id: "phone", changes: [{ key: "look:classroom", value: JSON.stringify({ k: 2, x: 0.4, y: 0.5 }) }] });
    for (const page of pair) await until("the phone's look at the class plan", async () => Math.abs((await page.evaluate(roomScale)) - 2) < 0.01);
    if (out) await board.shot(`${out}/room.png`);
    for (const page of pair) await page.close();
  },
  async "a PDF and a Word page: two fingers and Ctrl + wheel, the wheel alone scrolls"() {
    const objects = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 600 800]/Contents 4 0 R/Resources<</Font<</F 5 0 R>>>>>>", "<</Length 44>>stream\nBT /F 60 Tf 100 400 Td (Closer look) Tj ET  \nendstream", "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"];
    let pdf = "%PDF-1.4\n";
    const offsets = objects.map((one, n) => { const from = pdf.length; pdf += `${n + 1} 0 obj${one}endobj\n`; return from; });
    pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${pdf.length}\n%%EOF`;
    writeFileSync(join(files, "a.pdf"), pdf);
    const word = (name, text) => ({ [name]: strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${text}`) });
    writeFileSync(join(files, "a.docx"), zipSync({
      ...word("[Content_Types].xml", '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
      ...word("_rels/.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
      ...word("word/document.xml", `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${"<w:p><w:r><w:t>Yakından bakılan bir satır.</w:t></w:r></w:p>".repeat(60)}</w:body></w:document>`),
    }));
    await Promise.all([["pdfviewer", "a.pdf", ".pdf-frame", "ftt-pdfviewer", (v) => v.zoom > 0], ["word", "a.docx", ".doc-view", "ftt-word", (v) => v.zoom > 1.2]].map(async ([tool, file, frame, key, closer]) => {
      const page = await open(`/board?tool=${tool}`);
      await page.until("!!document.querySelector('.classroom-panel input[type=file]')", 20000);
      await choose(page, join(files, file));
      await page.until(`!!document.querySelector('${frame} ${tool === "word" ? ".doc-page" : "canvas[width]"}')`, 25000);
      await wait(800);
      const saved = () => page.evaluate(`JSON.parse(localStorage.getItem("${key}"))`);
      const { x, y } = await page.at(frame);
      await pinch(page, x, y, 50, 90);
      const a = await saved();
      assert.ok(closer(a), `${tool}: two fingers ${a.zoom}`);
      await wait(600);
      const top = await page.evaluate(`document.querySelector('${frame}').scrollTop`);
      assert.ok(top > 20, `${tool}: the middle stays in the middle (${top})`);
      await wheel(page, x, y, 100);
      await wait(300);
      assert.ok((await page.evaluate(`document.querySelector('${frame}').scrollTop`)) > top, `${tool}: the wheel scrolls`);
      assert.equal((await saved()).zoom, a.zoom);
      for (let n = 0; n < 4; n += 1) await wheel(page, x, y, 120, 2);
      await wait(300);
      assert.ok((await saved()).zoom < a.zoom, `${tool}: Ctrl + wheel`);
      if (out) await page.shot(`${out}/${tool}.png`);
      await page.close();
    }));
  },
};
let bad = 0;
await Promise.all(Object.entries(steps).map(async ([name, run]) => {
  try { await run(); console.log("ok  ", name); } catch (error) { bad += 1; console.log("BAD ", name, error.message); }
}));
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
