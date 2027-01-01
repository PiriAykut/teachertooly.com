// The texts of the tools in every language (resources/js/words/<language>.json): none is missing, and
// each has the same {names} as its English text. After adding a text to a tool, add it there too.
//   node --test tests/js/words.test.mjs
import "./globals.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { load } from "./bundle.mjs";

const modules = "resources/js/modules/";
const tools = ["board", "lab", "studio", "live"].flatMap((part) => fs.readdirSync(modules + part).filter((file) => /^[A-Z].*\.jsx$/.test(file) && /export const def\b/.test(fs.readFileSync(`${modules}${part}/${file}`, "utf8"))).map((file) => `./modules/${part}/${file}`));
const { defs, kitWords, studentWords, messages, speakWords, wordsReady, pick, inWords } = await load(`${tools.map((path, n) => `import { def as d${n} } from "${path}";`).join("\n")}
export const defs = [${tools.map((_, n) => `d${n}`)}];
export { kitWords } from "./modules/kit/words.js"; export { studentWords } from "./modules/live/words.js"; export { messages } from "./i18n.jsx";
export { speakWords, wordsReady, pick, inWords } from "./words.js";`);
const languages = Object.keys(messages).filter((id) => id !== "tr" && id !== "en");
// "|" counts too: where a text has it, it is the sign to type.
const names = (text) => (text.match(/\{\w+\}|\|/g) ?? []).sort().join();
const texts = new Map();
for (const [from, words] of [...defs.map((def) => [def.id, def.words]), ["kit", kitWords], ["student", studentWords]]) {
  for (const pair of Object.values(words)) if (Array.isArray(pair) && typeof pair[1] === "string" && /\p{L}{2}/u.test(pair[1]) && (pair[0] !== pair[1] || /\s/.test(pair[1]))) texts.set(pair[1], from);
}

for (const lang of languages) {
  test(`${lang}: every text of the tools and the site is there`, () => {
    const words = JSON.parse(fs.readFileSync(`resources/js/words/${lang}.json`, "utf8"));
    const missing = [...texts].filter(([text]) => !words[text] && !/^[a-z]+-[a-z-]+$/.test(text)).map(([text, from]) => `${from}: ${text}`);
    for (const key of Object.keys(messages.en)) if (!(key in messages[lang]) && !words[messages.en[key]] && messages.en[key] !== messages.tr[key]) missing.push(`site: ${key}`);
    assert.deepEqual(missing, []);
    assert.deepEqual(Object.entries(words).filter(([text, said]) => names(text) !== names(said)), []);
  });
}
test("a language's texts are used once they have come, and Turkish and English need none", async () => {
  speakWords("de");
  await wordsReady();
  assert.notEqual(inWords("Undo"), "Undo");
  assert.equal(pick(["Geri Al", "Undo"], "de"), inWords("Undo"));
  assert.equal(pick(["Geri Al", "Undo"], "tr"), "Geri Al");
  speakWords("en");
  assert.equal(pick(["Geri Al", "Undo"], "en"), "Undo");
});
