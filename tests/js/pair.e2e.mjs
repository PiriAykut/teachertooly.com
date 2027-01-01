// A board, a second screen and a phone in one room, and the admin's switches, against the
// server of live.e2e.mjs (same commands; see there).
//   node tests/js/pair.e2e.mjs [folder for pictures]
// PART=tools, PART=screens, PART=look, PART=pull, PART=record, PART=media, PART=badges, PART=assistant or PART=sound runs a part of it (each about a minute and a half over a slow database).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { openBrowser } from "./cdp.mjs";

const out = process.argv[2];
if (out) mkdirSync(out, { recursive: true });
const api = process.env.TT_API ?? "http://127.0.0.1:8377";
const at = process.env.TT_APP ?? "http://localhost:5198";
const php = (...args) => execFileSync("php", ["tests/js/fixtures.php", ...args], { encoding: "utf8" }).trim();
const probe = await fetch(`${api}/api/live/find`, { method: "POST", headers: { accept: "application/json" } });
assert.equal(probe.headers.get("x-test-tables"), "test_", "the server is not the one of tests/js/server.php");

const made = JSON.parse(php("make"));
const call = async (path, body, token) => (await fetch(`${api}/api/${path}`, { method: "POST", headers: { accept: "application/json", "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) })).json();
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The phone, speaking as the app does.
const held = new Map();
let since = 0;
const sync = async (changes = {}) => {
  const answer = await call("pair/sync", { ...made.phone, since, changes: Object.entries(changes).map(([key, value]) => ({ key, value: value === null ? null : JSON.stringify(value) })) });
  if (!answer.status) throw new Error(JSON.stringify(answer).slice(0, 300));
  since = answer.data.seq ?? since;
  for (const { key, value } of answer.data.changes) held.set(key, value === null ? null : JSON.parse(value));
  return answer.data;
};
const sees = async (what, test, ms = 30000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    await sync();
    const found = test();
    if (found) return found;
    await wait(1000);
  }
  throw new Error(`the phone never saw: ${what}; it has ${[...held.keys()]}`);
};
let count = 0;
const press = async (tool, action, value) => {
  const id = `e2e${Date.now()}${count += 1}`;
  await sync({ "cmd:tool": { id, at: Date.now(), tool, action, ...(value === undefined ? {} : { value }) } });
  return sees(`an answer to ${action}`, () => held.get("ack:tool")?.id === id && held.get("ack:tool"));
};
const step = async (name, run, part) => { if (part && process.env.PART && process.env.PART !== part) return; await run(); console.log("ok  ", name, `(${Math.round(performance.now() / 1000)} s)`); };
const admin = (targets, enabled) => call("admin/modules_switch", { targets, enabled }, made.token);

const browser = await openBrowser(["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"]);
const pages = {};
const open = async (name, who, path) => {
  const { data } = await call("pair/info", who);
  const page = await browser.newPage({ width: 1200, height: 760 });
  pages[name] = page;
  await page.go(`${at}/join`);
  await page.evaluate(`localStorage.setItem("ftt-welcome-seen", "1"); localStorage.setItem("ftt-language", "tr"); localStorage.setItem("ftt-device", ${JSON.stringify(JSON.stringify({ id: who.device_id, secret: who.secret }))}); localStorage.setItem("ftt-pair", ${JSON.stringify(JSON.stringify(data.room))})`);
  await page.go(at + path);
  return page;
};
const has = (tool) => `!!document.querySelector('.classroom-panel .tool-stack') && document.querySelector('.classroom-panel').innerText.includes(${JSON.stringify(tool)})`;
try {
  let board, screen;
  // These need no second screen.
  const alone = ["record", "media", "badges", "assistant"].includes(process.env.PART);
  if (alone) board = await open("board", made.owner, "/board");
  else await step("a tool opened on the board shows on the second screen and its buttons on the phone", async () => {
    board = await open("board", made.owner, "/lab?tool=fractions");
    await board.until(has("Payda"), 30000);
    await sees("the controls", () => held.get("remote:fractions")?.controls?.length);
    assert.equal(held.get("meta:boards").module, "lab");
    screen = await open("screen", made.screen, "/board");
    await screen.until("location.pathname === '/lab'", 30000);
    await screen.until(has("Pay"), 30000);
  });
  await step("the phone changes it on both screens", async () => {
    const control = held.get("remote:fractions").controls.find((one) => one.type === "step");
    const answer = await press("fractions", control.id, control.value === control.max ? control.min : control.value + 1);
    assert.equal(answer.ok, true, JSON.stringify(answer));
    await sees("the new value", () => held.get("remote:fractions").controls.find((one) => one.id === control.id).value !== control.value);
    const state = JSON.stringify(held.get("tool:fractions"));
    await wait(3000);
    for (const page of [board, screen]) assert.equal(await page.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('ftt-t-fractions')).state) !== null"), true);
    assert.ok(state.length > 10);
    if (out) { await board.shot(`${out}/board.png`); await screen.shot(`${out}/screen.png`); }
    const text = (page) => page.evaluate("document.querySelector('.classroom-panel .kit-stage, .classroom-panel .tool-stack').innerText.replace(/\\s+/g, ' ').slice(0, 20)");
    assert.equal(await text(board), await text(screen));
  }, "tools");
  await step("what is not offered is refused", async () => {
    assert.equal((await press("fractions", "formatDisk")).error, "refused");
  }, "tools");
  await step("a closer look made on the phone shows on both screens, also on one that only watches", async () => {
    const scale = (k) => `document.querySelector('.kit-look > .kit-stage')?.style.transform.includes('scale(${k})')`;
    const look = held.get("remote:fractions").controls.find((one) => one.type === "look");
    assert.equal(look.value, 1);
    assert.equal((await press("fractions", "look", { g: "g1", by: 2 })).ok, true);
    for (const page of [board, screen]) await page.until(scale(2), 20000);
    const moved = (page) => page.evaluate("document.querySelector('.kit-look > .kit-stage').style.transform");
    const before = await moved(board);
    assert.equal((await press("fractions", "look", { g: "g1", by: 2, dx: 0.2, dy: 0.1 })).ok, true);
    await board.until(`document.querySelector('.kit-look > .kit-stage').style.transform !== ${JSON.stringify(before)}`, 20000);
    await sees("the place on the picture", () => held.get("look:fractions")?.k === 2 && held.get("look:fractions").x < 0.5 && held.get("look:fractions").y < 0.5);
    if (out) { await wait(1500); await board.shot(`${out}/look-board.png`); await screen.shot(`${out}/look-screen.png`); }
    const roles = async (role) => { const { data } = await call("pair/info", made.owner); for (const one of (data.room.targets ?? data.room.devices).filter((other) => !other.is_owner && !other.me)) await call("pair/role", { ...made.owner, id: one.id, role }); };
    await roles("view");
    await screen.until("!!document.querySelector('.board-shell[data-watching]')", 30000);
    await board.evaluate("document.querySelector('.kit-look-tools [aria-label=\"Yakınlaştır\"]').click()");
    await board.until(`!${scale(2)}`, 9000);
    const near = await board.evaluate("document.querySelector('.kit-look > .kit-stage').style.transform.match(/scale\\((.+)\\)/)[1]");
    await screen.until(`Math.abs((document.querySelector('.kit-look > .kit-stage')?.style.transform.match(/scale\\((.+)\\)/)?.[1] ?? 0) - ${near}) < 0.01`, 30000);
    assert.equal(await screen.evaluate("!!document.querySelector('.kit-look-tools')"), false);
    await roles("full");
    await screen.until("!document.querySelector('.board-shell[data-watching]')", 30000);
    await sees("the phone taking part again", () => true);
  }, "look");
  await step("a 3D model and a graph are moved from the phone", async () => {
    await board.go(`${at}/lab?tool=gaslaw`);
    await sees("a model to turn", () => held.get("remote:gaslaw")?.controls?.find((one) => one.type === "look"), 60000);
    assert.equal((await press("gaslaw", "look", { g: "g3", dx: 0.3, turn: true })).ok, true);
    const first = await sees("where it was turned to", () => held.get("turn:gaslaw")?.view);
    assert.equal(first.length, 6);
    await board.go(`${at}/lab?tool=functions`);
    await sees("the graph", () => held.get("remote:functions")?.controls?.find((one) => one.type === "look"), 60000);
    assert.equal(held.get("remote:functions").controls.find((one) => one.id === "f1").math, true);
    assert.equal((await press("functions", "f1", "2|x| − √4")).ok, true);
    assert.equal((await press("functions", "look", { g: "g4", by: 2, dx: 0.1 })).ok, true);
    const state = await sees("the graph closer", () => held.get("tool:functions")?.span === 5 && held.get("tool:functions"));
    assert.equal(state.fs[0], "2|x| − √4");
    assert.ok(state.x < 0);
    await board.until("!document.querySelector('.kit-math-wrong') && !!document.querySelector('.kit-math-book msqrt')", 9000);
    if (out) await board.shot(`${out}/look-graph.png`);
  }, "look");
  await step("the world map is dragged from the phone, and what cannot be dragged is refused", async () => {
    await board.go(`${at}/lab?tool=timezones`);
    const pad = await sees("what can be dragged", () => held.get("remote:timezones")?.controls?.find((one) => one.type === "pull"), 60000);
    assert.ok(pad.parts[0].x && !pad.parts[0].y);
    const at0 = () => held.get("tool:timezones")?.clock?.at;
    assert.equal((await press("timezones", "pull", { g: "p1", part: "", way: "x", by: 0 })).ok, true);
    assert.equal((await press("timezones", "pull", { g: "p1", part: "", way: "x", by: 0.1 })).ok, true);
    const first = await sees("the hour it was dragged to", at0);
    assert.equal((await press("timezones", "pull", { g: "p1", part: "", way: "x", by: 0.35 })).ok, true);
    await sees("six hours on", () => Math.abs(Math.abs(at0() - first) - 21600) < 400);
    assert.equal((await press("timezones", "pull", { g: "p1", part: "", way: "y", by: 0.2 })).error, "refused");
  }, "pull");
  await step("the admin switches the tool off: it closes, and the phone cannot press it", async () => {
    assert.equal((await admin(["tool:fractions"], false)).status, true);
    await board.until("document.querySelectorAll('.classroom-panel').length === 0", 30000);
    await sees("the tool listed as off", () => held.get("meta:boards")?.off?.includes("fractions"));
    await sync({ "cmd:tool": { id: "late", at: Date.now(), tool: "fractions", action: "reset" } });
    await wait(1000);
    await sync();
    assert.notEqual(held.get("ack:tool")?.id, "late");
  }, "tools");
  await step("switched on again it is back as it was left", async () => {
    await admin(["tool:fractions"], true);
    await board.until(has("Payda"), 25000);
  }, "tools");
  await step("the phone takes both screens to Studio and back to Board", async () => {
    for (const module of ["studio", "board"]) {
      await sync({ "cmd:board": { id: `m-${module}`, at: Date.now(), action: "module", board: module } });
      await board.until(`location.pathname === '/${module}'`, 30000);
      await screen.until(`location.pathname === '/${module}'`, 30000);
    }
  }, "screens");
  await step("a module picked on the second screen opens there at once, stays, and the board follows", async () => {
    for (const module of ["lab", "studio", "board"]) {
      const took = await screen.evaluate(`(async () => { const from = performance.now(); document.querySelector('.module-rail a[href="/${module}"]').click(); while (location.pathname !== '/${module}' && performance.now() - from < 20000) await new Promise((resolve) => setTimeout(resolve, 5)); return performance.now() - from; })()`);
      assert.ok(took < 1000, `${module} took ${took} ms`);
      await screen.evaluate("window.strayed = []; clearInterval(window.watch); window.watch = setInterval(() => strayed.push(location.pathname), 50)");
      const from = Date.now();
      await board.until(`location.pathname === '/${module}'`, 30000);
      console.log(`      ${module}: here in ${Math.round(took)} ms, on the board in ${Date.now() - from} ms`);
      await wait(4000);
      assert.deepEqual(await screen.evaluate("[...new Set(strayed)]"), [`/${module}`]);
      await screen.evaluate("clearInterval(window.watch)");
    }
  }, "screens");
  await step("a screen that may only watch has nothing to press, and sends nothing", async () => {
    const { data } = await call("pair/info", made.owner);
    const row = (data.room.targets ?? data.room.devices ?? []).find((one) => !one.is_owner && !one.me);
    assert.ok(row, `no device in ${JSON.stringify(data).slice(0, 400)}`);
    for (const one of (data.room.targets ?? data.room.devices).filter((other) => !other.is_owner && !other.me)) assert.equal((await call("pair/role", { ...made.owner, id: one.id, role: "view" })).status, true);
    await screen.until("!!document.querySelector('.board-shell[data-watching]')", 30000);
    assert.equal((await sync({ "tool:timer": { minutes: 1 } })).role, "view");
    if (out) await screen.shot(`${out}/watching.png`);
  }, "screens");
  await step("watching leaves the device's own work alone; taking part again gets the whole lesson", async () => {
    const saved = "JSON.parse(localStorage.getItem('ftt-t-fractions'))?.state?.a?.[0] ?? null";
    // Contents are written at the first change.
    await board.evaluate("import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/kit/bus.js'))).then((m) => m.runCommand({ id: 'e2e-first', at: Date.now(), tool: 'fractions', action: 'top', value: 1 })).then((r) => r.ok)");
    await board.until(`${saved} === 1`);
    await sees("the first change", () => held.get("tool:fractions")?.a?.[0] === 1, 60000);
    const own = JSON.stringify({ v: 1, state: { ...(await board.evaluate("JSON.parse(localStorage.getItem('ftt-t-fractions')).state")), a: [7, 9] } });
    await screen.evaluate(`localStorage.setItem("ftt-t-fractions", ${JSON.stringify(own)})`);
    await board.go(`${at}/lab?tool=fractions`);
    await board.until("!!document.querySelector('.tool-stack')", 30000);
    await screen.until("!!document.querySelector('.tool-stack')", 30000);
    // The room is read first after a reload; what is changed before that is the room's.
    await board.evaluate("import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/js/pair.js'))).then((m) => { window.__pair = m; })");
    await board.until("window.__pair?.isReady()", 60000);
    await board.wait(500);
    await board.evaluate("import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/kit/bus.js'))).then((m) => m.runCommand({ id: 'e2e-own', at: Date.now(), tool: 'fractions', action: 'top', value: 2 })).then((r) => r.ok)");
    await board.until(`${saved} === 2`);
    await screen.until("!!document.querySelector('.tool-stack') && !document.querySelector('.tool-stack').textContent.includes('7')", 30000);
    await screen.wait(3000);
    assert.equal(await screen.evaluate(saved), 7);
    const { data } = await call("pair/info", made.owner);
    for (const one of (data.room.targets ?? data.room.devices).filter((other) => !other.is_owner && !other.me)) await call("pair/role", { ...made.owner, id: one.id, role: "full" });
    await screen.until("!document.querySelector('.board-shell[data-watching]')", 30000);
    await screen.until(`${saved} === 2`, 30000);
    assert.equal(await board.evaluate(saved), 2);
  }, "screens");
  await step("one screen is heard: the board, until another is chosen while it plays", async () => {
    const load = (page) => page.evaluate("import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/js\\/sound\\.js/.test(n))).then((m) => { window.__sound = m; window.__heard = []; const real = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to, ...more) { if (to instanceof AudioDestinationNode) window.__heard.push(this); return real.call(this, to, ...more); }; })");
    const here = (yes) => `window.__sound.soundHere() === ${yes}`;
    // The first gate is the outlet, the second belongs to effects heard already.
    const level = (on) => `Math.abs((window.__heard[0]?.gain.value ?? -1) - ${on}) < 0.02`;
    await board.go(`${at}/board?tool=soundboard`);
    for (const page of [board, screen]) { await page.until("!!document.querySelector('.sound-button')", 60000); await load(page); }
    await board.until(here(true), 30000);
    await screen.until(here(false), 30000);
    await board.click(".sound-button");
    await screen.click(".sound-button");
    await board.until(level(1), 9000);
    await screen.until(level(0), 9000);
    // A sound the second screen makes by itself reaches the board.
    await screen.evaluate("import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/utils/sounds.js'))).then((m) => m.playEffect('wrong'))");
    await sees("the sound passed on", () => held.get("sound:cue")?.list.some((cue) => cue.value === "wrong"));
    const { data } = await call("pair/info", made.screen);
    await screen.until("!!document.querySelector('.sound-corner button')", 30000);
    // The buttons at the top rest while nobody moves; the first touch wakes them.
    await screen.clickAt(600, 640);
    await wait(600);
    await screen.click(".sound-corner button");
    await screen.until("document.querySelectorAll('.sound-menu button').length >= 2");
    if (out) await screen.shot(`${out}/sound-menu.png`);
    assert.equal(await screen.evaluate("(() => { const b = document.querySelector('.sound-menu').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && document.querySelector('.sound-menu').contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); })()"), true, "the menu is in view");
    await screen.click(".sound-menu button[aria-pressed=false]");
    assert.equal((await sees("the choice", () => held.get("sound:out"))).device, data.room.me);
    await screen.until(here(true), 15000);
    await board.until(here(false), 15000);
    // The browser only moves a gate on while something goes through it.
    await screen.click(".sound-button");
    await screen.until(`${here(true)} && ${level(1)}`, 15000);
    await board.until(`${here(false)} && ${level(0)}`, 15000);
  }, "sound");
  await step("a video plays on both screens and is heard on one; the phone moves the sound", async () => {
    await board.evaluate("window.__sound.chooseSound(window.__sound.soundTarget())");
    await sync({ "tool:video": { link: "x", video: { id: "aqz-KE-bpKQ", start: 0 } }, panels: ["videoplayer"] });
    for (const page of [board, screen]) {
      await page.evaluate("window.__yt = {}; window.addEventListener('message', (e) => { try { const i = JSON.parse(e.data).info; for (const k of ['muted', 'playerState', 'currentTime']) if (i?.[k] !== undefined) window.__yt[k] = i[k]; } catch {} })");
      await page.until("!!document.querySelector('.video-remote select')", 30000);
    }
    await wait(5000);
    await sync({ "play:tool": { video: "aqz-KE-bpKQ", playing: true, time: null, at: Date.now() } });
    const plays = (muted) => `window.__yt.playerState === 1 && window.__yt.muted === ${muted}`;
    await screen.until(plays(false), 25000);
    await board.until(plays(true), 25000);
    if (out) await board.shot(`${out}/sound-video.png`);
    const { data } = await call("pair/info", made.owner);
    await sync({ "sound:out": { device: data.room.me } });
    await board.until(plays(false), 15000);
    await screen.until(plays(true), 15000);
  }, "sound");
  // The tools that are pages of their own say what can be pressed in the same way.
  const offer = (tool, id) => held.get(`remote:${tool}`)?.controls?.find((one) => one.id === id);
  const does = async (tool, action, value) => { const answer = await press(tool, action, value); assert.equal(answer.ok, true, `${tool} ${action}: ${JSON.stringify(answer)}`); };
  const picture = async (name) => { if (out) await board.shot(`${out}/page-${name}.png`); };
  await step("the phone turns the board's camera on, freezes it, puts a picture on the board and turns it off", async () => {
    await board.go(`${at}/board?tool=camera`);
    await sees("the camera's button", () => offer("camera", "start")?.confirm, 60000);
    assert.equal((await press("camera", "snapshot")).error, "refused");
    await does("camera", "start");
    await sees("the camera running", () => offer("camera", "snapshot"));
    await does("camera", "freeze", true);
    await sees("the picture frozen", () => offer("camera", "freeze").value === true);
    await does("camera", "mirror", !offer("camera", "mirror").value);
    const before = await board.evaluate("document.querySelectorAll('.board-shell img').length");
    await does("camera", "snapshot");
    await board.until(`document.querySelectorAll('.board-shell img').length > ${before}`, 15000);
    await picture("camera");
    await does("camera", "stop");
    await sees("the camera off", () => offer("camera", "start") && !offer("camera", "stop"));
  }, "record");
  await step("the phone records a sound on the board, names it and plays it", async () => {
    await board.go(`${at}/board?tool=soundrecording`);
    await sees("the recorder", () => offer("soundrecording", "start"), 60000);
    await does("soundrecording", "start");
    await sees("it recording", () => offer("soundrecording", "stop"));
    await does("soundrecording", "pause");
    await does("soundrecording", "pause");
    await does("soundrecording", "stop");
    await sees("the recording", () => offer("soundrecording", "play"));
    await does("soundrecording", "title", "Ders 1");
    await sees("its name", () => offer("soundrecording", "title").value === "Ders 1");
    await board.clickAt(600, 700);
    await does("soundrecording", "play");
    await board.until("document.querySelector('.classroom-panel audio').currentTime > 0", 9000);
    await picture("sound");
  }, "record");
  await step("the phone plays the files opened on the board", async () => {
    await board.go(`${at}/board?tool=localmedia`);
    await sees("that a file is needed", () => offer("localmedia", "none"), 60000);
    await board.evaluate(`(() => {
      const wav = (name) => { const n = 8000 * 30; const b = new DataView(new ArrayBuffer(44 + n)); const s = (at, t) => [...t].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
        s(0, "RIFF"); b.setUint32(4, 36 + n, true); s(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); s(36, "data"); b.setUint32(40, n, true);
        return new File([b.buffer], name, { type: "audio/wav" }); };
      const given = new DataTransfer(); given.items.add(wav("bir.wav")); given.items.add(wav("iki.wav"));
      document.querySelector(".lm-drop").dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: given }));
    })()`);
    await sees("both files", () => offer("localmedia", "file")?.options.length === 2);
    await does("localmedia", "file", 1);
    await sees("the second file", () => offer("localmedia", "file").value === 1);
    await does("localmedia", "on");
    await board.until("document.querySelector('.lm-stage audio').currentTime >= 9", 9000);
    // Nobody has touched this board yet: the browser keeps it silent, and the phone says so.
    await does("localmedia", "play");
    await sees("why it is silent", () => offer("localmedia", "failed")?.value.includes("dokunup"));
    await board.click(".lm-title");
    await does("localmedia", "play");
    await board.until("!document.querySelector('.lm-stage audio').paused", 9000);
    await does("localmedia", "volume", 40);
    await does("localmedia", "speed", 1.5);
    await does("localmedia", "mute", true);
    await board.until("(() => { const a = document.querySelector('.lm-stage audio'); return a.muted && a.playbackRate === 1.5 && Math.abs(a.volume - 0.4) < 0.01; })()", 9000);
    await picture("media");
  }, "media");
  await step("the phone gives a badge, takes it back and shows the card", async () => {
    await board.evaluate("localStorage.setItem('ftt-names', 'Örnek Bir\\nÖrnek İki')");
    await board.go(`${at}/board?tool=badges`);
    await sees("the pupils", () => offer("badges", "pupil")?.options.length === 2, 60000);
    assert.equal((await press("badges", "give", "help")).error, "refused");
    await does("badges", "pupil", "Örnek İki");
    await sees("the badges", () => offer("badges", "give"));
    await does("badges", "give", "help");
    await sees("one given", () => offer("badges", "undo"));
    await does("badges", "give", "help");
    const given = () => Object.values(Object.values(held.get("tool:badges")?.awards ?? {})[0] ?? {})[0]?.["Örnek İki"]?.help;
    await sees("two given", () => given() === 2);
    await does("badges", "undo");
    await sees("one taken back", () => given() === 1);
    await does("badges", "card", true);
    await board.until("!!document.querySelector('.bd-card')", 9000);
    await picture("badges");
  }, "badges");
  await step("the phone has the assistant make a draft, only after the consent", async () => {
    // Without Laravel's page the app hears only from the API that there is an assistant.
    await board.until("JSON.parse(localStorage.getItem('tt-visibility'))?.ai", 30000);
    await board.evaluate(`localStorage.setItem("ftt-user", JSON.stringify({ id: ${made.user}, name: "e2e" }))`);
    await board.go(`${at}/studio?tool=aiassistant`);
    await sees("the assistant", () => offer("aiassistant", "make"), 60000);
    // Nothing is asked of the real service here.
    await board.evaluate(`(() => { const real = window.fetch; window.__asked = []; window.fetch = (url, options) => {
      if (!String(url).includes("/assistant/draft")) return real(url, options);
      window.__asked.push(JSON.parse(options.body));
      return Promise.resolve(new Response(JSON.stringify({ status: true, data: { left: 9, title: "Deneme", text: "Bir metin" } }), { headers: { "content-type": "application/json" } }));
    }; })()`);
    await does("aiassistant", "task", "reading");
    await does("aiassistant", "topic", "Su döngüsü");
    await sees("the topic", () => offer("aiassistant", "topic").value === "Su döngüsü");
    assert.equal((await press("aiassistant", "make")).error, "refused");
    assert.equal(await board.evaluate("window.__asked.length"), 0);
    assert.ok(offer("aiassistant", "consent").value.includes("Anthropic"));
    await does("aiassistant", "agree", true);
    await sees("the button free", () => !offer("aiassistant", "make").disabled);
    await does("aiassistant", "make");
    await sees("the draft", () => offer("aiassistant", "title")?.value === "Deneme");
    const [asked] = await board.evaluate("window.__asked");
    assert.deepEqual([asked.agreed, asked.task, asked.topic], [true, "reading", "Su döngüsü"]);
    await does("aiassistant", "print", true);
    await board.until("document.querySelector('.kit-paper')?.innerText.includes('Bir metin')", 9000);
    await picture("assistant");
  }, "assistant");
  console.log("page errors:", Object.values(pages).flatMap((page) => page.problems));
  console.log("all passed");
} catch (error) {
  console.log("FAIL", error.message.slice(0, 600));
  if (process.env.PROBE) for (const [name, page] of Object.entries(pages)) console.log(name, await page.evaluate("import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/js/pair.js'))).then((m) => JSON.stringify({ path: location.pathname, ready: m.isReady(), role: m.getPair().room.role, online: m.getPair().online, keys: m.keys(), boards: m.cached('meta:boards'), panels: m.cached('panels') }))"));
  for (const [name, page] of Object.entries(pages)) await page.shot(`${out ?? "."}/fail-${name}.png`);
  process.exitCode = 1;
} finally {
  await admin(["tool:fractions"], true);
  console.log("cleaned:", php("drop", String(made.room), String(made.user)));
  await browser.close();
}
