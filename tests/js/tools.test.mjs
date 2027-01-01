// Every tool of the modules: its contents stay sound whatever is pressed, and it draws.
//   node --test tests/js/tools.test.mjs            all of them
//   TOOLS=fractions,venn node --test tests/js/…    some
import "./globals.mjs";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { load } from "./bundle.mjs";

const wanted = process.env.TOOLS?.split(",");
const { moduleTools } = await import("../../resources/js/modules/registry.js");
const { moduleMessages } = await import("../../resources/js/modules/names.js");
const files = Object.fromEntries(["board", "lab", "studio", "live"].flatMap((folder) => {
  try {
    return readdirSync(`resources/js/modules/${folder}`).filter((name) => name.endsWith(".jsx")).map((name) => [name.slice(0, -4).toLowerCase(), `./modules/${folder}/${name}`]);
  } catch {
    return [];
  }
}));
const list = moduleTools.filter((tool) => (wanted ? wanted.includes(tool.id) : tool.ready));
const found = list.filter((tool) => files[tool.id]);

test("every tool has a file and a name", () => {
  assert.deepEqual(list.filter((tool) => !files[tool.id]).map((tool) => tool.id), []);
  for (const { id } of moduleTools) for (const lang of ["tr", "en"]) assert.ok(moduleMessages[lang][`tool.${id}`] && moduleMessages[lang][`about.mod.${id}`], `${id} ${lang}`);
});

const code = [
  // On the server React asks for more from these two than the app has use for.
  'import React from "react"; React.useSyncExternalStore = (subscribe, get) => get(); React.useLayoutEffect = React.useEffect;',
  'export { renderToString } from "react-dom/server"; export { createElement } from "react"; export { MemoryRouter } from "react-router-dom";',
  'export { I18nProvider } from "./i18n.jsx"; export { accept, offered } from "./modules/kit/commands.js";',
  ...found.map(({ id }, n) => `import T${n}, { def as D${n} } from "${files[id]}";`),
  `export const tools = { ${found.map(({ id }, n) => `${id}: { Tool: T${n}, def: D${n} }`).join(", ")} };`,
].join("\n");
const app = await load(code);

// The same "random" presses every time.
const randomFrom = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const wordsOf = (def, lang) => Object.assign((key, vars) => {
  const entry = def.words[key];
  assert.ok(entry, `${def.id}: no text for "${key}"`);
  const text = Array.isArray(entry) ? entry[lang === "tr" ? 0 : 1] : entry;
  return vars ? text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "") : text;
}, { lang });
const draw = (Tool) => app.renderToString(app.createElement(app.MemoryRouter, null, app.createElement(app.I18nProvider, null, app.createElement(Tool))));

for (const { id } of found) {
  const { Tool, def } = app.tools[id];
  test(`${id}: contents`, () => {
    assert.equal(def.id, id);
    for (const [key, entry] of Object.entries(def.words)) assert.ok(typeof entry === "string" || (Array.isArray(entry) && entry.length === 2 && entry.every((text) => typeof text === "string" && text)), `words.${key}`);
    for (const lang of ["tr", "en"]) {
      const w = wordsOf(def, lang);
      const random = randomFrom(7);
      let state = def.initial(lang);
      const sound = (when) => {
        const copy = JSON.parse(JSON.stringify(state));
        assert.deepEqual(copy, state, `${when}: contents must survive being saved`);
        if (def.check) assert.ok(def.check(copy), `${when}: check() refuses the tool's own contents`);
        if (def.secret) assert.ok(def.view(state), `${when}: view()`);
        const controls = def.controls ? def.controls(state, w).filter(Boolean) : [];
        const ids = controls.map((item) => item.id);
        assert.equal(new Set(ids).size, ids.length, `${when}: two controls with one id: ${ids}`);
        for (const item of controls) {
          assert.ok(["button", "step", "choice", "toggle", "text", "info"].includes(item.type) && item.label, `${when}: ${item.id}`);
          if (item.type === "choice") assert.ok(item.options.length && item.options.every((one) => one.label && ["string", "number"].includes(typeof one.id)), `${when}: options of ${item.id}`);
          if (item.type === "step") assert.ok([item.value, item.min, item.max].every(Number.isFinite) && item.min <= item.value && item.value <= item.max, `${when}: ${item.id} ${item.min} ≤ ${item.value} ≤ ${item.max}`);
        }
        assert.ok(JSON.stringify(app.offered(controls)).length < 60000);
        return controls;
      };
      let controls = sound("at first");
      for (let n = 0; n < 250 && controls.length; n += 1) {
        const item = controls[Math.floor(random() * controls.length)];
        const value = { step: () => item.min + Math.floor(random() * ((item.max - item.min) / (item.step ?? 1) + 1)) * (item.step ?? 1), choice: () => item.options[Math.floor(random() * item.options.length)].id, toggle: () => random() > 0.5, text: () => ["", "abc", "x+1", "ışık 12"][Math.floor(random() * 4)] }[item.type]?.();
        const taken = app.accept(controls, item.id, value);
        if (!taken) continue;
        const next = def.reduce(state, item.id, taken.value);
        assert.ok(next && typeof next === "object", `${item.id}: reduce gave nothing back`);
        state = next;
        controls = sound(`after ${item.id}(${JSON.stringify(value)})`);
      }
      // What it does not know changes nothing.
      assert.equal(def.reduce(state, "no-such-action", 1), state);
      if (def.check) for (const bad of [{}, { a: 1 }, []]) assert.doesNotThrow(() => { try { def.check(bad); } catch (error) { if (!(error instanceof TypeError)) throw error; } });
    }
  });
  test(`${id}: draws`, () => {
    for (const lang of ["tr", "en", "ar"]) {
      localStorage.clear();
      localStorage.setItem("ftt-language", lang);
      assert.ok(draw(Tool).length > 100);
    }
    // After being used, too.
    localStorage.clear();
    const random = randomFrom(3);
    const w = wordsOf(def, "en");
    let state = def.initial("en");
    for (let n = 0; n < 25; n += 1) {
      for (let m = 0; m < 6; m += 1) {
        const controls = def.controls ? def.controls(state, w).filter((item) => item && !item.disabled && item.type !== "info") : [];
        if (!controls.length) break;
        const item = controls[Math.floor(random() * controls.length)];
        const value = { step: () => item.min + Math.floor(random() * ((item.max - item.min) / (item.step ?? 1) + 1)) * (item.step ?? 1), choice: () => item.options[Math.floor(random() * item.options.length)].id, toggle: () => random() > 0.5, text: () => "abc" }[item.type]?.();
        state = def.reduce(state, item.id, value);
      }
      localStorage.setItem(`ftt-t-${id}`, JSON.stringify({ v: 1, state }));
      assert.ok(draw(Tool).length > 100);
    }
  });
}

// A tool that guessed the language from one of its words turned English when the word was reworded.
test("no tool guesses the language from a word", () => {
  const root = new URL("../../resources/js/modules/", import.meta.url);
  const found = readdirSync(root, { recursive: true }).filter((file) => /\.jsx?$/.test(file) && /\b[wt]\("\w+"\) ?[!=]==? ?"/.test(readFileSync(new URL(String(file).replaceAll("\\", "/"), root), "utf8")));
  assert.deepEqual(found, []);
});
