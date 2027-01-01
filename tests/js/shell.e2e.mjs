// Board, Lab and Studio together, in a real browser (tests/js/app.config.js must be running).
//   node tests/js/shell.e2e.mjs [folder for pictures]
// PART=board, PART=tools, PART=edges or PART=drag runs a part of it; the four may run at the same time.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { openBrowser } from "./cdp.mjs";

const out = process.argv[2];
if (out) mkdirSync(out, { recursive: true });
const at = process.env.TT_APP ?? "http://localhost:5198";
const browser = await openBrowser();
let failed = 0;
const part = (name) => !process.env.PART || process.env.PART === name;
const check = async (name, run) => {
  try {
    await run();
    console.log("ok  ", name);
  } catch (error) {
    failed += 1;
    console.log("FAIL", name, "\n    ", error.message.slice(0, 500));
  }
};
const open = async (path, options, before = "") => {
  const page = await browser.newPage(options);
  // What a test says is switched off is not to be corrected by a real server's answer.
  if (before.includes("tt-visibility")) await page.block("*/api/plans/visibility*");
  await page.go(`${at}/join`);
  await page.evaluate(`localStorage.setItem("ftt-welcome-seen", "1"); localStorage.setItem("ftt-language", "tr"); ${before}`);
  await page.go(at + path);
  await page.until("!!document.querySelector('.module-rail')", 40000);
  await page.wait(900);
  return page;
};
const shot = (page, name) => out && page.shot(`${out}/${name}.png`);
const notes = "document.querySelectorAll('.sticky-note').length";
const close = async (page) => { if (await page.evaluate("!!document.querySelector('[role=dialog] [aria-label=\"Kapat\"]')")) await page.click("[role=dialog] [aria-label=\"Kapat\"]"); };

const page = await open("/board");
const addNote = async () => { await page.click(".dock-all"); await page.wait(300); await page.click("text=Yapışkan not"); };
await close(page);
if (part("board")) {
await shot(page, "board");
await check("three logos, the board's is the current one", async () => {
  assert.equal(await page.evaluate("document.querySelectorAll('.module-logo:not([hidden])').length"), 3);
  assert.equal(await page.evaluate("document.querySelectorAll('.module-logo[aria-current]').length"), 1);
});
await check("a note stays in view in Lab and Studio", async () => {
  await addNote();
  await page.until(`${notes} === 1`);
  await page.wait(900);
  await page.click(".module-logo:nth-of-type(2)");
  await page.until("location.pathname === '/lab'");
  await page.wait(500);
  assert.equal(await page.evaluate(notes), 1);
  await page.wait(700);
  await shot(page, "lab");
  await page.click(".module-logo:nth-of-type(3)");
  await page.until("location.pathname === '/studio'");
  await page.wait(700);
  assert.equal(await page.evaluate(notes), 1);
  await shot(page, "studio");
  await page.evaluate("history.back()");
  await page.until("location.pathname === '/lab'");
  await page.evaluate("history.back()");
  await page.until("location.pathname === '/board'");
  await page.until(`${notes} === 1`);
  await page.evaluate("history.forward()");
  await page.until("location.pathname === '/lab'");
  await page.evaluate("history.back()");
  await page.until(`location.pathname === '/board' && ${notes} === 1`);
});
await check("it is still there after a reload", async () => {
  await page.wait(900);
  await page.go(`${at}/board`);
  await page.until(`${notes} === 1`);
});
await check("undo takes the last change back and redo brings it again", async () => {
  await page.wait(900);
  await addNote();
  await page.until(`${notes} === 2`);
  await page.wait(900);
  await shot(page, "undo");
  await page.click("[aria-label=\"Geri Al\"]");
  await page.until(`${notes} === 1`);
  await page.wait(900);
  await page.click("[aria-label=\"İleri Al\"]");
  await page.until(`${notes} === 2`);
});
await check("the presentation lock hides what can be pressed and opens by holding", async () => {
  await page.wait(500);
  await page.click(".board-lock");
  await page.until("!!document.querySelector('.board-shell[data-locked]')");
  assert.equal(await page.evaluate("document.querySelector('.board-dock-wrap').getClientRects().length"), 0);
  await shot(page, "locked");
  await page.click(".board-lock");
  assert.ok(await page.evaluate("!!document.querySelector('.board-shell[data-locked]')"));
  const { x, y } = await page.at(".board-lock");
  const mouse = (type) => page.call("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1, buttons: type === "mouseReleased" ? 0 : 1 });
  await mouse("mousePressed");
  await page.wait(1000);
  await mouse("mouseReleased");
  await page.until("!document.querySelector('.board-shell[data-locked]')");
  await page.wait(200);
  assert.ok(await page.evaluate("!document.querySelector('.board-shell[data-locked]')"), "letting go does not lock it again");
});
await check("the boards are saved as one PDF", async () => {
  await page.evaluate(`window.__pdf = null; const make = URL.createObjectURL; URL.createObjectURL = (blob) => { if (blob.type === "application/pdf") blob.text().then((text) => { window.__pdf = text.slice(0, 8) + (text.match(/\\/Type \\/Page /g) ?? []).length; }); return make(blob); };`);
  await page.click(".boards-button");
  await page.wait(500);
  await shot(page, "strip");
  await page.click("text=PDF Olarak Kaydet");
  await page.until("window.__pdf", 20000);
  assert.equal(await page.evaluate("window.__pdf"), "%PDF-1.41");
});
}
if (part("tools")) {
await addNote();
await page.wait(900);
await check("a tool opens from its address, and a tool of another module opens there", async () => {
  await page.go(`${at}/lab?tool=fractions`);
  await page.until("!!document.querySelector('.classroom-panel .tool-stack')", 30000);
  await page.wait(500);
  await shot(page, "lab-tool");
});
const seen = (selector) => page.evaluate(`(() => { const found = document.querySelector(${JSON.stringify(selector)}); return Boolean(found) && getComputedStyle(found).visibility === "visible"; })()`);
await check("an open tool stays open in the other modules", async () => {
  for (const [n, id] of [[3, "studio"], [1, "board"], [2, "lab"]]) {
    await page.click(`.module-logo:nth-of-type(${n})`);
    await page.until(`location.pathname === '/${id}'`);
    await page.wait(300);
    assert.ok(await seen(".classroom-panel[data-tool=fractions]"), id);
    assert.ok(await seen(".sticky-note"), id);
  }
});
await check("each kind can be hidden and shown; nothing is lost and a reload keeps it", async () => {
  await page.click(".layers > button");
  await page.wait(300);
  await shot(page, "layers");
  await page.click(".layers-group:nth-child(4) .layers-row");
  await page.wait(200);
  assert.ok(!(await seen(".classroom-panel[data-tool=fractions]")));
  assert.ok(await seen(".sticky-note"));
  await page.click(".layers-group:nth-child(3) .layers-row");
  await page.wait(200);
  assert.ok(!(await seen(".sticky-note")));
  await shot(page, "layers-hidden");
  await page.wait(900);
  await page.go(`${at}/studio`);
  await page.until("!!document.querySelector('.classroom-panel[data-tool=fractions]')", 20000);
  await page.wait(1200);
  assert.ok(!(await seen(".classroom-panel[data-tool=fractions]")));
  assert.ok(!(await seen(".sticky-note")));
  await page.click(".layers > button");
  await page.wait(200);
  await page.click("text=Hepsini Göster");
  await page.wait(200);
  assert.ok(await seen(".classroom-panel[data-tool=fractions]") && await seen(".sticky-note"));
});
await check("something new of a hidden kind comes into view", async () => {
  await page.click(".layers-group:nth-child(3) .layers-row");
  await page.wait(200);
  assert.ok(!(await seen(".sticky-note")));
  await page.click(".layers > button");
  await page.go(`${at}/board`);
  await page.until(`${notes} > 0`);
  await page.wait(600);
  await addNote();
  await page.wait(500);
  assert.ok(await seen(".sticky-note"));
});
await check("all tools of Lab and Studio are listed in groups", async () => {
  await page.go(`${at}/studio`);
  await page.wait(800);
  await page.click(".dock-all");
  await page.wait(500);
  await shot(page, "studio-all");
  assert.ok(await page.evaluate("document.querySelectorAll('.tools-launcher button').length > 20"));
});
await check("the list of all tools fills the board, by its button and by More Tools", async () => {
  const size = () => page.evaluate("(() => { const b = document.querySelector('.tools-launcher').getBoundingClientRect(); return [b.width / innerWidth, b.height / innerHeight, b.left, b.top]; })()");
  const row = () => page.evaluate("getComputedStyle(document.querySelector('.launcher-grid')).gridTemplateColumns.split(' ').length");
  const full = ([w, h, x, y]) => w > 0.95 && h > 0.95 && x >= 0 && y >= 0;
  await page.go(`${at}/lab`);
  await page.wait(800);
  await page.click(".dock-all");
  await page.wait(400);
  assert.ok(!full(await size()));
  const few = await row();
  await page.click(".tools-launcher [aria-label='Tam Ekran']");
  await page.wait(300);
  assert.ok(full(await size()), `${await size()}`);
  assert.ok(await row() > few);
  await shot(page, "lab-all-wide");
  await page.click(".launcher-head input");
  await page.type("devre");
  await page.wait(300);
  assert.ok(full(await size()), `searching ${await size()}`);
  await page.key("Escape");
  await page.click(".tools-launcher [aria-label='Tam Ekrandan Çık']");
  await page.click(".tools-launcher [aria-label='Kapat']");
  await page.click(".dock-all");
  await page.wait(400);
  assert.ok(!full(await size()), "opens at its own size");
  await page.click(".launcher-more > button");
  await page.wait(300);
  assert.ok(full(await size()), `${await size()}`);
});
await check("a school stage leaves only its tools, and is remembered", async () => {
  await page.go(`${at}/lab`);
  await page.wait(800);
  await page.click(".dock-all");
  await page.wait(400);
  const count = () => page.evaluate("document.querySelectorAll('.launcher-tile').length");
  const all = await count();
  await page.click("text=Okul Öncesi");
  await page.wait(250);
  const few = await count();
  assert.ok(few > 5 && few < all / 3, `${few} of ${all}`);
  await page.go(`${at}/lab`);
  await page.wait(800);
  await page.click(".dock-all");
  await page.wait(400);
  assert.ok(await count() < all / 2);
  await page.click("text=Tüm Kademeler");
});
await check("settings stand at the side; put below for one tool they stay there", async () => {
  const wide = (id) => page.evaluate(`document.querySelector('.classroom-panel[data-tool=${id}]').offsetWidth`);
  await page.go(`${at}/lab?tool=waves`);
  await page.until("!!document.querySelector('.classroom-panel[data-tool=waves] .panel-side')", 20000);
  await page.until("!!document.querySelector('.classroom-panel[data-tool=waves] .kit[data-side]')", 9000);
  await page.evaluate("document.querySelector('.classroom-panel[data-tool=waves] .panel-side').focus()");
  await page.wait(500);
  const before = await wide("waves");
  await shot(page, "side");
  await page.click(".classroom-panel[data-tool=waves] .panel-side");
  await page.wait(500);
  assert.ok(await wide("waves") < before - 150);
  await page.go(`${at}/lab`);
  await page.until("!!document.querySelector('.classroom-panel[data-tool=waves] .kit') && !!document.querySelector('.classroom-panel[data-tool=fractions] .kit[data-side]')", 20000);
  assert.ok(!(await page.evaluate("!!document.querySelector('.classroom-panel[data-tool=waves] .kit[data-side]')")));
  await page.click(".classroom-panel[data-tool=waves] .panel-side");
});
await check("more settings than fit: only their column scrolls", async () => {
  await page.go(`${at}/lab?tool=anatomy`);
  const tool = ".classroom-panel[data-tool=anatomy]";
  await page.until(`!!document.querySelector('${tool} .kit[data-side] > .kit-manage')`, 20000);
  await page.evaluate(`document.querySelector('${tool} .panel-side').focus()`);
  await page.wait(1200);
  const seen = JSON.parse(await page.evaluate(`(() => { const q = (s) => document.querySelector('${tool} ' + s); const [all, look, manage] = [q('.classroom-panel-content'), q('.kit-look'), q('.kit-manage')]; const before = look.getBoundingClientRect().top; manage.scrollTop = 9999; all.scrollTop = 9999; return JSON.stringify({ right: manage.scrollTop, all: all.scrollTop, moved: look.getBoundingClientRect().top - before, last: q('.kit-bar').getBoundingClientRect().bottom - all.getBoundingClientRect().bottom, look: look.scrollHeight - look.clientHeight }); })()`));
  await shot(page, "side-scroll");
  assert.ok(seen.right > 20 && seen.all === 0 && seen.moved === 0 && seen.last <= 0 && seen.look < 3, JSON.stringify(seen));
});
await check("settings at the side stay when nobody is at the tool, and the picture fits its column", async () => {
  await page.go(`${at}/lab?tool=solids`);
  const tool = ".classroom-panel[data-tool=solids]";
  await page.until(`!!document.querySelector('${tool} .kit[data-side] > .kit-manage')`, 20000);
  // Longer than the three seconds after which a tool is left with what it shows.
  await page.wait(4500);
  const seen = JSON.parse(await page.evaluate(`(() => { const r = (s) => document.querySelector('${tool} ' + s).getBoundingClientRect(); const look = document.querySelector('${tool} .kit-look'); return JSON.stringify({ manage: r('.kit-manage').width, chip: r('.kit-manage .chip').height, over: look.scrollHeight - look.clientHeight, below: r('.kit-look').bottom - r('.classroom-panel-content').bottom }); })()`));
  assert.ok(seen.manage > 200 && seen.chip > 20 && seen.over < 2 && seen.below <= 1, JSON.stringify(seen));
});
await check("on the whole screen picture and settings stay side by side, or one under the other", async () => {
  for (const [id, below] of [["waves", true], ["anatomy", false], ["fractions", false]]) {
    const tool = `.classroom-panel[data-tool=${id}]`;
    await page.evaluate(`localStorage.setItem("ftt-side", '${below ? `["-${id}"]` : "[]"}')`);
    await page.go(`${at}/lab?tool=${id}`);
    await page.until(`!!document.querySelector('${tool} .kit .kit-bar')`, 20000);
    await page.wait(500);
    await page.click(`${tool} .classroom-panel-header .icon-button[aria-pressed=false]:not(.panel-side)`);
    await page.until(`document.querySelector('${tool}').matches(':fullscreen')`, 5000);
    await page.wait(900);
    const seen = JSON.parse(await page.evaluate(`(() => { const r = (q) => { const b = document.querySelector('${tool} ' + q).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }; return JSON.stringify([r('.kit-look'), r('${below ? ".kit-controls" : ".kit-manage"}'), innerWidth]); })()`));
    await shot(page, `full-${id}`);
    const [look, manage, all] = seen;
    assert.ok(look[2] - look[0] > all * 0.35, `${id}: picture ${look[2] - look[0]} of ${all}`);
    assert.ok(below ? manage[1] >= look[3] - 2 : manage[0] >= look[2] - 2 && manage[1] < look[3], `${id}: ${JSON.stringify(seen)}`);
    await page.evaluate("document.exitFullscreen()");
    await page.wait(300);
  }
  await page.evaluate("localStorage.removeItem('ftt-side')");
});
await check("a closer look is moved by hand in every direction, and a tap still reaches the tool", async () => {
  await page.go(`${at}/lab?tool=pendulum`);
  await page.until("!!document.querySelector('.classroom-panel[data-tool=pendulum] .kit-look .kit-canvas')", 20000);
  await page.wait(700);
  const tool = ".classroom-panel[data-tool=pendulum]";
  const place = async () => JSON.parse(await page.evaluate(`(() => { const m = new DOMMatrix(getComputedStyle(document.querySelector('${tool} .kit-stage')).transform), r = document.querySelector('${tool} .kit-look').getBoundingClientRect(); return JSON.stringify([m.a, m.e, m.f, r.left, r.top, r.width, r.height]); })()`));
  // A tool in use does not hide its settings, however slow the computer is.
  await page.evaluate(`document.querySelector('${tool} .panel-side').focus()`);
  for (let n = 0; n < 3; n++) await page.click(`${tool} .kit-look-tools [aria-label="Yakınlaştır"]`);
  const [k, x, y, left, top, width, height] = await place();
  assert.ok(k > 2.5);
  await page.drag(left + width * 0.2, top + height * 0.8, left + width * 0.2 + 90, top + height * 0.8 - 60);
  const [, x2, y2] = await place();
  assert.ok(Math.abs(x2 - x - 90) < 3 && Math.abs(y2 - y + 60) < 3, `${x2 - x}, ${y2 - y}`);
  await page.click(`${tool} .kit-look-tools [aria-label="Tümünü Göster"]`);
  assert.equal((await place())[0], 1);
});
const narrow = await open("/lab?tool=waves", { width: 420, height: 900 });
await check("a row of choices that does not fit is dragged along; nothing is pressed or moved", async () => {
  await narrow.until("!!document.querySelector('.kit-strip[data-edge]')", 20000);
  await narrow.wait(700);
  const look = () => narrow.evaluate("(() => { const s = document.querySelector('.kit-strip[data-edge]'); s.scrollIntoView({ block: 'center' }); const r = s.getBoundingClientRect(), c = document.querySelector('.classroom-panel').getBoundingClientRect(); return { at: s.scrollLeft, on: s.querySelector('[aria-pressed=true]').textContent, panel: [c.left, c.top].join(), x1: r.right - 20, x2: r.left + 20, y: r.top + r.height / 2 }; })()");
  const one = await look();
  await narrow.drag(one.x1, one.y, one.x2, one.y);
  await narrow.wait(500);
  const two = await look();
  assert.ok(two.at > one.at + 100);
  assert.equal(two.on, one.on);
  assert.equal(two.panel, one.panel);
});
await narrow.close();
}
console.log("page errors:", page.problems.filter((text) => !/40[0-9]|Failed to (load|fetch)/.test(text)));

if (part("edges")) {
const old = await open("/board?tool=timer", { width: 1280, height: 800 }, `localStorage.setItem("tt-visibility", JSON.stringify({ rev: 1e9, modules: { board: true, lab: true, studio: false }, off: ["timer"] }))`);
await check("a module and a tool that are switched off are neither listed nor opened", async () => {
  assert.equal(await old.evaluate("document.querySelectorAll('.module-logo:not([hidden])').length"), 2);
  assert.equal(await old.evaluate("document.querySelectorAll('.classroom-panel').length"), 0);
  await old.click(".dock-all");
  await old.wait(300);
  assert.ok(!(await old.evaluate("document.querySelector('.tools-launcher').textContent")).includes("Zamanlayıcı"));
  await shot(old, "off");
});
await old.close();

for (const [name, options] of [["phone", { width: 360, height: 740, mobile: true }], ["tablet", { width: 768, height: 1024, mobile: true }]]) {
  const small = await open("/lab?tool=fractions", options);
  await check(`${name}: nothing is wider than the screen`, async () => {
    await small.wait(900);
    await shot(small, name);
    assert.ok(await small.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"));
  });
  await small.close();
}
const arabic = await open("/board", { width: 1280, height: 800 }, `localStorage.setItem("ftt-language", "ar")`);
await check("right to left", async () => { await shot(arabic, "rtl"); });
}
if (part("drag")) {
const tool = async (id, options = { width: 1280, height: 800 }) => {
  const one = await open(`/lab?tool=${id}`, options);
  await one.until(`!!document.querySelector('.classroom-panel[data-tool="${id}"] .kit-canvas')`, 30000);
  await one.wait(900);
  return one;
};
const state = (one, id) => one.evaluate(`JSON.parse(localStorage.getItem("ftt-t-${id}"))`);
const box = (one, css) => one.evaluate(`(() => { const b = document.querySelector(${JSON.stringify(css)}).getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })()`);
const tall = await tool("timezones");
await check("a window that is moved up and down keeps its height", async () => {
  const head = await box(tall, ".classroom-panel .classroom-panel-bar, .classroom-panel header, .classroom-panel [class*=head]");
  const first = await box(tall, ".classroom-panel");
  let y = head.y + 10;
  const x = head.x + head.w / 2;
  const tops = [];
  for (const to of [y + 220, y - 60, y + 120]) {
    await tall.drag(x, y, x, to);
    await tall.wait(250);
    const now = await box(tall, ".classroom-panel");
    assert.ok(Math.abs(now.h - first.h) < 2, `${first.h} became ${now.h}`);
    tops.push(Math.round(now.y));
    y = (await box(tall, ".classroom-panel header, .classroom-panel [class*=head]")).y + 10;
  }
  assert.ok(new Set(tops).size > 1, `it did not move: ${tops}`);
});
await check("dragging the world map turns the Earth without a break, and a tap still chooses a city", async () => {
  const map = await box(tall, ".classroom-panel .kit-canvas");
  const at = async () => (await state(tall, "timezones"))?.clock?.at ?? (await state(tall, "timezones"))?.state?.clock?.at;
  await tall.drag(map.x + map.w * 0.3, map.y + map.h * 0.85, map.x + map.w * 0.55, map.y + map.h * 0.85);
  await tall.wait(400);
  const one = await at();
  await tall.drag(map.x + map.w * 0.3, map.y + map.h * 0.85, map.x + map.w * 0.55, map.y + map.h * 0.85);
  await tall.wait(400);
  const hours = (one - await at()) / 3600;
  assert.ok(Math.abs(hours - 6) < 0.4, `a quarter of the map: ${hours} hours`);
  await shot(tall, "map");
  const shown = () => tall.evaluate("document.querySelectorAll('.lab-ea-zones li').length");
  const before = await shown();
  const city = await tall.evaluate(`(() => { const all = [...document.querySelectorAll('.classroom-panel .kit-canvas [role=button][aria-pressed=true]')]; const b = all[0].querySelector('circle').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
  await tall.clickAt(city.x, city.y);
  await tall.wait(300);
  assert.equal(await shown(), before - 1);
});
await tall.close();
const missing = await open("/lab");
await check("a tool whose file does not arrive says so and opens once it does", async () => {
  await missing.evaluate(`(async () => { sessionStorage.setItem("tt-renewed", String(Date.now())); for (const one of await navigator.serviceWorker.getRegistrations()) await one.unregister(); for (const key of await caches.keys()) await caches.delete(key); })()`);
  await missing.block("*Lever-*.js", "*/Lever.jsx*");
  await missing.go(`${at}/lab?tool=lever`);
  await missing.until("!!document.querySelector('.classroom-panel .tool-error')", 15000).catch(async (error) => { throw new Error(`${error.message} ${await missing.evaluate("document.querySelector('.classroom-panel')?.innerText.slice(0, 200)")}`); });
  await shot(missing, "missing");
  await missing.block();
  await missing.click("text=Sayfayı Yenile");
  await missing.until("!!document.querySelector('.classroom-panel .kit-canvas')", 30000);
});
await missing.close();
}
await browser.close();
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
