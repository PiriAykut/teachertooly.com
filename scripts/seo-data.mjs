// Writes resources/seo/tools.json, the tool names and descriptions Laravel puts in its pages,
// from the app's own English texts, so the two never differ.
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { build } from "esbuild";

const out = path.resolve("node_modules/.cache/seo-messages.mjs");
await build({
  stdin: { contents: 'export { messages } from "./i18n.jsx"; export { moduleTools } from "./modules/registry.js";', resolveDir: path.resolve("resources/js"), loader: "js" },
  bundle: true,
  platform: "node",
  format: "esm",
  jsx: "automatic",
  packages: "external",
  outfile: out,
  logLevel: "error",
});
const { messages, moduleTools } = await import(`${pathToFileURL(out).href}?${Date.now()}`);
const text = messages.en;

// The groups of the About page. Board items have no window of their own.
const groups = {
  classroom: "randomnames groupmaker classroom poll traffic volumemeter brainbreak attendance timetable lessonflow aquarium badges",
  media: "camera slides word excel pdfviewer localmedia videoplayer webembed qrcode musicplayer soundboard soundrecording metronome",
  board: "background draw text notes image stickers shapes link curtain spotlight table chart mathpad timer stopwatch classclock dayboard calendar calculator ruler protractor dicecoin",
  games: "crossword wordsearch hangman flashcards matching bingo wordwheel namecity picturereveal categoryquiz puzzle",
};
// The tools made for Board, Lab and Studio.
const ofModule = (module) => moduleTools.filter((tool) => tool.module === module && tool.ready).map((tool) => tool.id).join(" ");
groups.classroom += ` ${ofModule("board")}`;
groups.lab = ofModule("lab");
groups.studio = ofModule("studio");
const onBoard = { traffic: "dock.trafficLight" };
for (const id of ["background", "draw", "text", "notes", "image", "stickers", "shapes", "link", "curtain", "spotlight", "ruler", "protractor"]) onBoard[id] = `dock.${id}`;

const slug = (name) => name.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const result = Object.entries(groups).map(([id, ids]) => ({
  id,
  name: text[`about.section.${id}`],
  tools: ids.split(" ").map((tool) => {
    const name = text[onBoard[tool] ?? `tool.${tool}`];
    const description = text[`about.mod.${tool}`];
    if (!name || !description) throw new Error(`No name or description for ${tool}`);
    return { id: tool, slug: slug(name), name, description, window: !(tool in onBoard) };
  }),
}));

// Two tools with one address: the second page could never be reached.
const slugs = result.flatMap((group) => group.tools.map((tool) => tool.slug));
const twice = slugs.filter((one, n) => slugs.indexOf(one) !== n);
if (twice.length) throw new Error(`The same address twice: ${twice}`);

fs.mkdirSync("resources/seo", { recursive: true });
fs.writeFileSync("resources/seo/tools.json", `${JSON.stringify(result, null, 2)}\n`);

// The landing page's texts in every language, with its icons drawn as SVG and its prices and
// dates already written the way each language writes them.
const landing = path.resolve("node_modules/.cache/seo-landing.mjs");
await build({
  stdin: {
    contents: `export * from "./landing-data.js"; export { updates } from "./updates.js"; export { themes, setTheme } from "./theme.js";
      export { languages, messages } from "./i18n.jsx"; export { proPrices, formatPrice, yearlySaving } from "./account.js";
      export { emojiSrc } from "./utils/emoji.js"; export * as icons from "react-icons/pi";
      export { createElement } from "react"; export { renderToStaticMarkup } from "react-dom/server";`,
    resolveDir: path.resolve("resources/js"),
    loader: "js",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  jsx: "automatic",
  packages: "external",
  // account.js and theme.js read the browser when they load; here there is none.
  define: { "import.meta.env": "{}", window: "globalThis.__window", localStorage: "globalThis.__storage", document: "globalThis.__document" },
  outfile: landing,
  logLevel: "error",
});
globalThis.__window = { location: { origin: "https://teachertooly.com" }, addEventListener() {} };
globalThis.__storage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.__document = { documentElement: { style: { setProperty() {} } }, querySelector: () => null };
const app = await import(`${pathToFileURL(landing).href}?${Date.now()}`);

const svg = (Icon, extra = {}) => app.renderToStaticMarkup(app.createElement(Icon, { "aria-hidden": "true", ...extra }));
const withIcon = ({ Icon, ...rest }) => ({ ...rest, icon: svg(Icon) });
const count = app.sections.reduce((sum, section) => sum + section.items.length, 0);
const prefixes = ["about.", "land.", "plans.", "updates.", "price.", "pro.", "seo.", "toolgroup.lab"];
const single = ["app.slogan", "acct.signIn", "acct.free", "acct.pro", "acct.goPro", "auth.register", "roster.plan", "settings.theme", "licenses.title", "privacy.link", "module.short.lab"];
const names = app.sections.flatMap((section) => section.items.map((item) => item.label ?? `tool.${item.id}`));

const languages = Object.fromEntries(app.languages.map(({ id, label, dir = "ltr", locale = id, font }) => {
  // What a language has in words/ (by the English text) instead of its own file.
  const file = `resources/js/words/${id}.json`;
  const words = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  const all = { ...Object.fromEntries(Object.entries(app.messages.en).map(([key, text]) => [key, words[text] ?? text])), ...app.messages[id] };
  const texts = Object.fromEntries(Object.entries(all).filter(([key]) => single.includes(key) || names.includes(key) || prefixes.some((prefix) => key.startsWith(prefix))));
  const dateOf = ({ id: day, monthOnly }) => new Intl.DateTimeFormat(locale, monthOnly
    ? { month: "long", year: "numeric" }
    : { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${day}T12:00:00`));
  return [id, {
    label, dir, font: font ?? null, texts,
    greeting: app.greetings[id] ?? "Hello",
    dates: Object.fromEntries(app.updates.map((release) => [release.id, dateOf(release)])),
    prices: { free: app.formatPrice(0, locale), monthly: app.formatPrice(app.proPrices.monthly, locale), yearly: app.formatPrice(app.proPrices.yearly, locale) },
  }];
}));

const icons = Object.fromEntries(["PiGooglePlayLogoFill", "PiAppStoreLogoFill", "PiArrowRightBold", "PiCheckCircleFill", "PiCheckBold", "PiCrownSimpleFill", "PiUserCircleDuotone", "PiEnvelopeSimpleDuotone",
  "PiSparkleDuotone", "PiCaretDownBold", "PiHourglassMediumDuotone", "PiChartBarDuotone", "PiSpinnerBallDuotone", "PiPresentationChartDuotone",
  "PiSquaresFourDuotone", "PiHandPointingDuotone", "PiDevicesDuotone", "PiQrCodeDuotone", "PiPlayPauseDuotone", "PiPauseCircleDuotone", "PiTranslateDuotone", "PiListChecksDuotone", "PiFloppyDiskDuotone", "PiPaperPlaneTiltDuotone", "PiShieldCheckDuotone", "PiStudentDuotone"]
  .map((name) => [name, svg(app.icons[name], name === "PiArrowRightBold" ? { className: "rtl-flip" } : {})]));

fs.writeFileSync("resources/seo/landing.json", `${JSON.stringify({
  count,
  languageCount: app.languages.length,
  themeCount: app.themes.length,
  yearlySaving: app.yearlySaving(),
  sticker: app.emojiSrc("\u{1F31F}"),
  previewDock: app.previewDock.map((Icon) => svg(Icon)),
  highlights: app.highlights.map(withIcon),
  sections: app.sections.map(({ id, items }) => ({ id, hue: app.groupLook[id].hue, icon: svg(app.groupLook[id].Icon), items: items.map(withIcon) })),
  lab: { shown: app.lab.shown, groups: app.lab.groups.map(withIcon) },
  updates: app.updates.map(({ items, ...release }) => ({ ...release, items: items.map(withIcon) })),
  icons,
  languages,
  // The CSS variables each color theme sets, taken from theme.js itself.
  themeColors: Object.fromEntries(app.themes.map(({ id }) => {
    const set = {};
    globalThis.__document.documentElement.style.setProperty = (name, value) => { set[name] = value; };
    app.setTheme(id);
    return [id, set];
  })),
})}\n`);
