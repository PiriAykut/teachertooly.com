// A live quiz with a teacher and two students, against a running server on the test_ tables:
//   php -S 127.0.0.1:8377 -t public tests/js/server.php
//   TT_API=http://127.0.0.1:8377 npx vite --config tests/js/app.config.js
//   node tests/js/live.e2e.mjs [folder for pictures]
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { openBrowser } from "./cdp.mjs";

const out = process.argv[2];
if (out) mkdirSync(out, { recursive: true });
const at = process.env.TT_APP ?? "http://localhost:5198";
const browser = await openBrowser();
const words = (page, text, ms = 12000) => page.until(`document.body.innerText.toLocaleLowerCase("tr").includes(${JSON.stringify(text.toLocaleLowerCase("tr"))})`, ms);
const open = async (path, options) => {
  const page = await browser.newPage(options);
  await page.go(`${at}/join`);
  await page.evaluate(`localStorage.setItem("ftt-welcome-seen", "1"); localStorage.setItem("ftt-language", "tr")`);
  await page.go(at + path);
  return page;
};
const shot = (page, name) => out && page.shot(`${out}/${name}.png`);
const fill = async (page, selector, text) => { await page.click(selector); await page.type(text); };
const step = async (name, run) => { await run(); console.log("ok  ", name); };
const phone = { width: 390, height: 780, mobile: true };
let teacher, ada, can;
try {
  await step("the teacher opens a session", async () => {
    teacher = await open("/studio?tool=livequiz", { width: 1366, height: 768 });
    await teacher.until("!!document.querySelector('.classroom-panel .tool-stack')", 30000);
    await teacher.wait(500);
    await teacher.click("text=Katılımı Aç");
    await teacher.until("/\\d{3}\\s?\\d{3}/.test(document.querySelector('.tool-stack').innerText)");
  });
  const code = (await teacher.evaluate("document.querySelector('.tool-stack').innerText.match(/\\d{3}\\s?\\d{3}/)[0]")).replace(/\D/g, "");
  const join = async (name) => {
    const page = await open(`/join?code=${code}`, phone);
    await words(page, "Takma Ad");
    await fill(page, ".jn-card .tool-input", name);
    await page.click("text=Katıl");
    await words(page, "Hazırsınız");
    return page;
  };
  await step("two students join with the code; a wrong code is refused", async () => {
    ada = await join("Ada");
    can = await join("Can");
    const other = await open(`/join?code=${code === "111111" ? "222222" : "111111"}`, phone);
    await words(other, "açık bir oturum yok");
    await other.close();
    await words(teacher, "2 öğrenci");
    await shot(teacher, "lobby");
  });
  await step("the question reaches them without its answer", async () => {
    await teacher.click("text=Sınavı Başlat");
    await words(ada, "en büyük gezegen");
    await words(can, "en büyük gezegen");
    assert.ok(!(await ada.evaluate("document.body.innerText")).includes("Doğru cevap"));
    await shot(ada, "ask");
  });
  await step("one answers right, one wrong; the teacher sees both", async () => {
    const pick = async (page, text) => {
      const point = await page.until(`(() => { const e = [...document.querySelectorAll(".kit-tap")].find((one) => one.textContent.includes(${JSON.stringify(text)})); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x + 20, y: b.y + b.height / 2 }; })()`);
      await page.clickAt(point.x, point.y);
      await page.click("text=Gönder");
      await words(page, "cevabınız gönderildi");
    };
    await pick(ada, "Jüpiter");
    await pick(can, "Mars");
    await words(teacher, "2 cevap geldi");
    await shot(teacher, "answers");
  });
  await step("a student who reloads is still in and cannot answer twice", async () => {
    await can.go(`${at}/join`);
    await words(can, "cevabınız gönderildi");
  });
  await step("a student without a connection comes back", async () => {
    await ada.offline(true);
    await ada.wait(3000);
    await teacher.click("text=Cevabı Göster");
    await words(teacher, "Doğru cevap");
    await ada.offline(false);
    await words(ada, "Doğru!", 20000);
    await words(can, "Bu kez olmadı");
    await shot(ada, "right");
    await shot(teacher, "result");
  });
  await step("the results are shown and the session ends for everyone", async () => {
    await teacher.click("text=Sonucu Göster");
    await words(teacher, "Sınav Bitti");
    await words(ada, "Ada", 12000).catch(() => {});
    await shot(teacher, "end");
    await shot(ada, "student-end");
    await teacher.click("text=Oturumu Kapat");
    await teacher.wait(400);
    await teacher.evaluate("[...document.querySelectorAll('[role=dialog] button, [role=alertdialog] button, .modal button')].find((one) => /Kapat|Evet/.test(one.textContent))?.click()");
    await words(ada, "Oturum bitti", 15000);
  });
  console.log("page errors:", [teacher, ada, can].flatMap((page) => page.problems).filter((text) => !/Failed to load|ERR_INTERNET/.test(text)));
  console.log("all passed");
} catch (error) {
  console.log("FAIL", error.message.slice(0, 500));
  for (const [name, page] of Object.entries({ teacher, ada, can })) if (page) await page.shot(`${out ?? "."}/fail-${name}.png`);
  process.exitCode = 1;
}
await browser.close();
