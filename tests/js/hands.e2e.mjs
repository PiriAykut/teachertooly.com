// The wheel, a drag and two fingers on tools of every kind, in a real browser. The stand page must be
// running (npx vite --config tests/js/stand.config.js):   node tests/js/hands.e2e.mjs [folder for pictures]
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { openBrowser } from "./cdp.mjs";

const out = process.argv[2];
if (out) mkdirSync(out, { recursive: true });
const browser = await openBrowser();
const state = (id) => `JSON.parse(localStorage.getItem("ftt-t-${id}") ?? "null")?.state`;
const wheel = (page, x, y, deltaY, modifiers = 0) => page.call("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY, modifiers });
async function pinch(page, x, y, from, to, shift = 0) {
  const at = (half, by = 0) => [[x - half + by, y], [x + half + by, y]];
  await page.touch("touchStart", [at(from)[0]]);
  await page.touch("touchStart", at(from));
  for (let n = 1; n <= 8; n += 1) { await page.touch("touchMove", at(from + ((to - from) * n) / 8, (shift * n) / 8)); await page.wait(16); }
  await page.touch("touchEnd", []);
  await page.wait(350);
}
async function open(id, more = {}) {
  const page = await browser.newPage({ width: 1100, height: 1000, ...more });
  await page.call("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await page.go(`http://localhost:5199/tests/js/stand.html?tool=${id}&lang=tr`);
  await page.until("!!document.querySelector('.tool-stack')", 20000);
  return page;
}
const near = (page) => page.evaluate("new DOMMatrix(getComputedStyle(document.querySelector('.kit-look > .kit-stage')).transform).a");
const tests = {
  async worldmap(page) {
    const { x, y } = await page.at("svg.lab-sea");
    const view = async () => { await page.wait(350); return (await page.evaluate(state("worldmap"))).view; };
    for (let n = 0; n < 3; n += 1) { await wheel(page, x + 150, y - 60, -120); await page.wait(30); }
    const a = await view();
    assert.ok(a.z > 1.8, `wheel: ${a.z}`);
    assert.ok(a.x > 490 && a.y < 240, "what is under the mouse stays there");
    await page.drag(x, y, x - 90, y + 50);
    const b = await view();
    assert.ok(b.x > a.x + 10 && b.y < a.y - 5 && b.z === a.z, "dragged both ways");
    const before = (await page.evaluate(state("worldmap"))).sel;
    await pinch(page, x, y, 50, 120, 30);
    const c = await view();
    assert.ok(Math.abs(c.z / b.z - 2.4) < 0.25, `two fingers: ${c.z / b.z}`);
    assert.equal((await page.evaluate(state("worldmap"))).sel, before, "two fingers choose no country");
    if (out) await page.shot(`${out}/worldmap.png`);
    await pinch(page, x, y, 200, 15);
    assert.equal((await view()).z, 1);
    // A note is put by one finger, not by two.
    await page.click("text=Not Koy");
    await pinch(page, x, y, 50, 90);
    assert.equal((await page.evaluate(state("worldmap"))).notes.length, 0);
  },
  async functions(page) {
    const { x, y } = await page.at(".kit-canvas");
    const get = async () => { await page.wait(350); return page.evaluate(state("functions")); };
    await wheel(page, x + 100, y, -120);
    const a = await get();
    assert.ok(a.span < 9 && a.x > 0, `${a.span} ${a.x}`);
    await pinch(page, x, y, 50, 100);
    const b = await get();
    assert.ok(Math.abs(a.span / b.span - 2) < 0.15 && b.at === a.at, `${a.span / b.span}`);
    await page.drag(x, y, x + 60, y + 40);
    assert.ok((await get()).x < b.x);
  },
  async globe(page) {
    await page.click("text=Düz Harita").catch(() => page.click(".lab-palette button:nth-child(2)"));
    await page.until("!!document.querySelector('canvas.lab-globe[data-flat]')", 15000);
    const { x, y } = await page.at("canvas.lab-globe");
    await wheel(page, x, y, -120);
    await page.wait(100);
    const a = await near(page);
    assert.ok(a > 1.2, `wheel ${a}`);
    await pinch(page, x, y, 50, 100);
    assert.ok(Math.abs((await near(page)) / a - 2) < 0.2);
    if (out) await page.shot(`${out}/globe.png`);
  },
  async periodic(page) {
    // A page full of buttons: two fingers on two of them enlarge it, one finger still presses.
    const box = await page.evaluate("(() => { const b = document.querySelector('.kit-look').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()");
    await pinch(page, box.x, box.y, 60, 150);
    const k = await near(page);
    assert.ok(k > 1.5, `two fingers on buttons: ${k}`);
    await wheel(page, box.x, box.y, 120);
    await page.wait(100);
    assert.ok((await near(page)) < k);
    if (out) await page.shot(`${out}/periodic.png`);
  },
  async piano(page) {
    const { x, y } = await page.at(".lab-ar-keys");
    await pinch(page, x, y, 80, 200);
    assert.equal(await near(page), 1, "two hands play");
  },
  async venn(page) {
    const { x, y } = await page.at(".kit-look");
    await wheel(page, x, y, -120);
    await page.wait(100);
    const a = await near(page);
    await pinch(page, x, y, 60, 90);
    assert.ok(a > 1 || (await near(page)) > 1);
  },
  async anatomy(page) {
    await page.until("document.querySelector('.kit-scene')?.dataset.state === 'ready'", 60000);
    const { x, y } = await page.at(".kit-scene-host > canvas");
    await page.wait(500);
    const view = async () => { await page.wait(900); return (await page.evaluate(state("anatomy"))).view; };
    await pinch(page, x, y, 50, 110);
    const a = await view();
    assert.ok(a && a[2] < 0.7, `two fingers: ${a}`);
    await wheel(page, x, y, -120);
    assert.ok((await view())[2] < a[2]);
    await page.drag(x, y, x + 60, y + 60);
    const c = await view();
    assert.ok(Math.hypot(c[3] - a[3], c[4] - a[4]) > 0.001, "moved by hand");
    if (out) await page.shot(`${out}/anatomy.png`);
  },
};
const only = process.env.ONLY?.split(",");
let bad = 0;
const queue = Object.keys(tests).filter((id) => !only || only.includes(id));
await Promise.all([1, 2, 3].map(async () => {
  while (queue.length) {
    const id = queue.shift();
    let page;
    try {
      page = await open(id);
      await page.wait(700);
      await tests[id](page);
      assert.deepEqual(page.problems.filter((one) => !/Failed to load|WebSocket|React Router/.test(one)), []);
      console.log("ok  ", id);
    } catch (error) {
      bad += 1;
      console.log("BAD ", id, error.message, page?.problems.slice(0, 2));
      if (out) await page?.shot(`${out}/bad-${id}.png`).catch(() => {});
    }
    await page?.close();
  }
}));
await browser.close();
process.exit(bad ? 1 : 0);
