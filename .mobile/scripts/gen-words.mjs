// Copies the words the app shares with the web (tool and theme names, common buttons) out of
// the web app (resources/js), for every language the web has. Run again after the web changes:
//   node scripts/gen-words.mjs
import { existsSync, readFileSync, writeFileSync } from "node:fs";

// The web's sources: beside this app inside the combined project, or in the older layout.
const web = ["../../resources/js/", "../../teachertooly.com/resources/js/"]
  .map((path) => new URL(path, import.meta.url))
  .find((url) => existsSync(new URL("i18n.jsx", url)));
const source = readFileSync(new URL("i18n.jsx", web), "utf8").replace(/\r\n/g, "\n");
const block = (name, close) => {
  const start = source.indexOf(`const ${name} = `);
  return source.slice(source.indexOf("=", start) + 1, source.indexOf(`\n${close};`, start)) + `\n${close}`;
};
const languages = new Function(`return ${block("languages", "]")}`)();
const others = languages.map((l) => l.id).filter((id) => id !== "tr" && id !== "en");
const files = await Promise.all(others.map(async (id) => (await import(new URL(`locales/${id}.js`, web).href)).default));
const messages = new Function(...others, `return ${block("messages", "}")}`)(...files);

// The tools of Board, Lab and Studio, as the web's own list has them (modules/registry.js).
const { moduleTools, MODULES, groupsOf } = await import(new URL("modules/registry.js", web).href);
const { moduleMessages } = await import(new URL("modules/names.js", web).href);
const newTools = moduleTools.filter((tool) => tool.ready);
// Their words are kept in Turkish and English; the other languages have them by the English text (words/<id>.json).
const inWords = Object.fromEntries(others.map((id) => [id, JSON.parse(readFileSync(new URL(`words/${id}.json`, web), "utf8"))]));
const moduleWord = (id, key) => messages[id]?.[key] ?? moduleMessages[id]?.[key] ?? inWords[id]?.[moduleMessages.en[key]] ?? moduleMessages.en[key];

const toolIds = [...readFileSync(new URL("../src/board/tools.ts", import.meta.url), "utf8").matchAll(/id: "(\w+)"/g)].map((m) => m[1]);
// The groups of the tool list and what a tool can be found by, beside its name.
const { drawLetters } = await import(new URL("utils/words.js", web).href);
const { toolGroups, searchKeywords } = await import(new URL("toolGroups.js", web).href);
const helperIds = ["curtain", "spotlight", "ruler", "protractor", "traffic"];
const themeIds = Object.keys(messages.en).filter((k) => /^theme\.\w+$/.test(k) && k !== "theme.title");
const shared = {
  settings: "settings.title", close: "common.close", remove: "common.remove", cancel: "settings.cancel", add: "dockEdit.add",
  tools: "board.toolsLabel", searchTools: "search.title", noTool: "search.none", theme: "settings.theme", language: "settings.language",
  account: "acct.title", googleSignIn: "auth.googleSignIn", signOut: "acct.signOut", googleFailed: "acct.error",
  signIn: "acct.signIn", email: "acct.email", password: "auth.password", register: "auth.register", wrong_login: "auth.wrongLogin",
  deleteAccount: "acct.delete", deleteConfirm: "acct.deleteConfirm",
  link: "dock.link", text: "dock.text", image: "dock.image", url: "link.url", badUrl: "link.invalid",
  contact: "land.contact.title",
};
// Words of the tools' own controls, used by the remote under the web's names.
const remote = [
  "common.start", "common.pause", "common.resume", "common.reset", "common.stop", "common.closeNamed", "list.edit",
  "timer.min", "timer.timesUp", "names.label", "names.pick", "names.duration", "names.seconds", "names.picked", "names.allPicked", "names.view.wheel", "names.view.names", "groups.by.count", "groups.by.size", "groups.make",
  "groups.reshuffle", "groups.groupN", "dice.roll", "dice.count", "dice.history", "br.done", "bg.recent", "bg.drawn", "bg.done", ...["defaults", "categories", "categoriesHint", "draw", "newLetter", "stop", "timeUp", "allUsed", "time", "seconds", "minutes", "used", "reset"].map((k) => `nc.${k}`), "coin.flip", "coin.heads", "coin.tails",
  "br.breathe", "br.move", "br.calm", "br.box", "br.sleepy", "br.another", ...["star", "frog", "sky", "butterfly", "muscles", "clap", "lion", "hug", "freeze", "wave", "tiptoe", "faces", "race"].map((m) => `br.move.${m}`),
  ...["applause", "bell", "drumroll", "fanfare", "correct", "wrong", "attention", "timeup"].map((s) => `sound.${s}`),
  "lf.label", "lf.hint", "lf.start", "lf.next", "lf.back", "lf.restart", "lf.pause", "lf.timer", "lf.done",
  "fc.label", "fc.hint", "fc.make", "fc.flip", "fc.prev", "fc.next", "fc.shuffle",
  "cw.label", "cw.hint", "ws.label", "ws.hint", "ws.reveal", "ws.hide", "hm.label", "hm.hint", "ww.label", "ww.hint", "cq.label", "cq.hint",
  "bg.draw", "bg.words", "bg.newGame", "qr.label", "qr.make", "video.label", "video.show", "video.invalid", "web.label", "web.show", "music.label", "music.show", "music.invalid",
  "mt.slower", "mt.faster", "mt.tempo", "traffic.red", "traffic.yellow", "traffic.green",
  "dock.trafficLight", "dock.curtain", "dock.spotlight", "dock.ruler", "dock.protractor",
  "boards.title", "boards.boardN", "boards.add", "boards.deleteN", "boards.deleteTitle", "boards.deleteText", "boards.deleteYes",
  "settings.clear", "settings.clearTitle", "settings.clearConfirm", "settings.clearYes",
  "pdf.zoomIn", "pdf.zoomOut", "day.weatherQuestion", "day.noteLabel", "day.weather.sunny", "day.weather.partly", "day.weather.cloudy", "day.weather.rainy", "day.weather.stormy", "day.weather.snowy", "day.weather.windy", "calendar.previous", "calendar.next", "calendar.today", "calendar.note", "clock.analog", "clock.digital", "table.addRow", "table.addColumn", "table.removeRow", "table.removeColumn", "table.header", "table.clear", "table.clearTitle", "table.clearMessage", "table.cell", "table.noFill", "table.size.s", "table.size.m", "table.size.l", "table.scope.cell", "table.scope.row", "table.scope.column", "table.color.yellow", "table.color.orange", "table.color.red", "table.color.pink", "table.color.purple", "table.color.blue", "table.color.green", "table.color.gray", "poll.question", "poll.options", "poll.optionN", "poll.start", "poll.addOption", "poll.removeOption", "poll.preset.yesno", "poll.preset.abcd", "poll.preset.agree", "poll.preset.mood", "poll.yes", "poll.no", "poll.agree", "poll.unsure", "poll.disagree", "poll.reveal", "poll.hide", "poll.reset", "poll.edit", "poll.total", "poll.voteFor", "poll.unvote", "tt.period", "tt.done", "tt.edit", "tt.addPeriod", "tt.removePeriod", "calc.error", "calc.clear", "calc.back", "noise.limit", "noise.alarmSound", "pr.tiles", "pr.blur",
  "lf.finish", "classes.choose", "classes.default", "at.present", "at.absent", "at.late", "at.unmarked", "at.allPresent", "at.clear", "at.clearSaved", "at.report", "at.back", "at.days", "at.today", "at.prev", "at.next", "at.noRecords", "at.finish", "at.finishHint", "at.savedAccount", "at.savedDevice", "at.waiting", "at.average", "at.mostAbsent", "aq.pick", "aq.give", "aq.b.join", "aq.b.help", "aq.b.homework", "aq.b.kind", "aq.b.tidy", "aq.board", "aq.today", "aq.all", "aq.level", "aq.food", "aq.none", "aq.undo", "aq.reset", "aq.resetText",
];

// Words the web keeps beside its pages rather than in i18n: lesson plans and the new tools.
const { planWords } = await import(new URL("pages/planWords.js", web).href);
const { boardWords } = await import(new URL("pages/boardWords.js", web).href);
const { puzzleWords } = await import(new URL("pages/puzzleWords.js", web).href);
const beside = {
  pz: [puzzleWords, ["pick", "all", "space", "nature", "animals", "art", "science", "history", "random", "level", "easy", "medium", "hard", "expert", "master", "legend", "start", "time", "found", "left", "moves", "misses", "light", "ghost", "reset", "finish", "change", "resetTitle", "resetText", "finishTitle", "finishText", "cancel", "result", "perfect", "great", "good", "keep", "jokersUsed", "again", "another", "badPicture", "gallery", "camera", "crop"]],
  plan: [planWords, ["title", "project", "general", "previous", "next", "cleanShort", "clean", "backToPlan", "save", "revert", "revertText", "end", "endText", "endDiscard", "endSave"]],
  bw: [boardWords, ["bar", "line", "pie", "func", "data", "funcs", "show", "formulas", "mathHint", "step", "all", "prev", "next"]],
};

// The web's newest languages stay out until the app has its own words for them (src/i18n/app.ts).
const offered = languages.filter(({ id }) => !["it", "nl"].includes(id));
const out = {};
const find = {};
for (const { id } of offered) {
  const pick = (key) => {
    const word = messages[id]?.[key];
    if (typeof word !== "string") throw new Error(`${id} lacks ${key}`);
    return word;
  };
  out[id] = Object.fromEntries([
    ...Object.entries(shared).map(([mine, key]) => [mine, pick(key)]),
    ...toolIds.map((tool) => [`tool.${tool}`, pick(`tool.${tool}`)]),
    ...toolGroups.map(({ id: group }) => [`toolgroup.${group}`, pick(`toolgroup.${group}`)]),
    ...newTools.map((tool) => [`tool.${tool.id}`, moduleWord(id, `tool.${tool.id}`)]),
    ...MODULES.filter((module) => module !== "board").flatMap(groupsOf).map(({ id: group }) => [`toolgroup.${group}`, moduleWord(id, `toolgroup.${group}`)]),
    ...[...MODULES.map((module) => `module.short.${module}`), "module.modules", "module.toolOff"].map((key) => [key, moduleWord(id, key)]),
    ...themeIds.map((key) => [key, pick(key)]),
    ...remote.map((key) => [key, pick(key)]),
    ...Object.entries(beside).flatMap(([prefix, [source, keys]]) => keys.map((key) => [`${prefix}.${key}`, source(id)(key)])),
  ]);
  find[id] = Object.fromEntries([...toolIds, ...helperIds].map((tool) => [
    tool, [messages[id][`about.mod.${tool}`], searchKeywords[tool], messages[id][`search.${tool}`]].filter(Boolean).join(" "),
  ]).concat(newTools.map((tool) => [tool.id, moduleWord(id, `about.mod.${tool.id}`)])));
}
const list = offered.map(({ id, label, dir }) => (dir ? { id, label, dir } : { id, label }));
writeFileSync(
  new URL("../src/i18n/web.generated.ts", import.meta.url),
  `// Generated by scripts/gen-words.mjs from the web. Do not edit by hand.\nexport const languages = ${JSON.stringify(list, null, 2)} as const;\n\nexport const webWords = ${JSON.stringify(out, null, 2)} as const;\n\n/** The letters Name-City draws from. */\nexport const cityLetters: Record<string, string[]> = ${JSON.stringify(Object.fromEntries(offered.map(({ id }) => [id, drawLetters(id)])))};\n\nexport const toolGroups: { id: string; ids: string[] }[] = ${JSON.stringify(toolGroups)};\n\nexport const toolSearch: Record<string, Record<string, string>> = ${JSON.stringify(find, null, 2)};\n`,
);
const icons = [...new Set(newTools.map((tool) => `${tool.icon}Icon`))].sort();
writeFileSync(
  new URL("../src/board/modules.generated.ts", import.meta.url),
  `// Generated by scripts/gen-words.mjs from the web (modules/registry.js). Do not edit by hand.\nimport { ${icons.join(", ")} } from "phosphor-react-native";\n\nexport const moduleTools = [\n${newTools.map((tool) => `  { id: "${tool.id}", module: "${tool.module}", Icon: ${tool.icon}Icon },`).join("\n")}\n];\n\n/** What each module's tool list shows; some tools are in two of them. */\nexport const moduleGroups: Record<string, { id: string; ids: string[] }[]> = ${JSON.stringify(Object.fromEntries(MODULES.map((module) => [module, groupsOf(module)])))};\n`,
);
console.log(list.length, "languages,", Object.keys(out.en).length, "shared words");
