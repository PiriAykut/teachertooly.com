// Pictures of tools on the stand page (vite --config tests/js/stand.config.js must be running).
//   node tests/js/shot.mjs outdir fractions venn            one picture each
//   node tests/js/shot.mjs outdir "fractions:text=Topla|text=Sadeleştir"   after clicking
//   … "geoboard:drag=100,120,300,200"                       after a drag (page pixels)
// LANG_=en, WIDTH=360 for another language or a narrow window. Prints errors of the page.
import { mkdirSync } from "node:fs";
import { openBrowser } from "./cdp.mjs";

const [out, ...jobs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await openBrowser();
// A few at a time.
const one = async (job) => {
  const [, id, rest = ""] = job.match(/^([a-z0-9]+):?(.*)$/s);
  const page = await browser.newPage({ width: Number(process.env.WIDTH) || 1100, height: 900 });
  try {
    await page.go(`http://localhost:5199/tests/js/stand.html?tool=${id}&lang=${process.env.LANG_ ?? "tr"}&width=${process.env.WIDTH ? process.env.WIDTH - 32 : ""}`);
    await page.until("!!document.querySelector('.tool-stack')", 12000);
    await page.wait(400);
    for (const step of rest.split("|").filter(Boolean)) {
      if (step.startsWith("drag=")) await page.drag(...step.slice(5).split(",").map(Number));
      else if (step.startsWith("at=")) await page.clickAt(...step.slice(3).split(",").map(Number));
      else if (step.startsWith("type=")) await page.type(step.slice(5));
      else if (step.startsWith("wait=")) await page.wait(Number(step.slice(5)));
      else await page.click(step);
    }
    await page.wait(200);
    await page.shot(`${out}/${id}.png`, true);
    console.log(id, "ok", page.problems.length ? page.problems : "");
  } catch (error) {
    console.log(id, "FAILED", error.message, page.problems);
  }
  await page.close();
};
const queue = [...jobs];
await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) await one(queue.shift()); }));
await browser.close();
