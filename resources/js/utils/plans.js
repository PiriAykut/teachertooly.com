import { useMemo } from "react";
import { apiRaw, openDialog, useAccount } from "../account";
import { pairRaw, usePair } from "../pair";
import { cachedFile, keepFile } from "./files";
import { moduleTools } from "../modules/registry";

// Lesson plans kept with a teacher's account (/api/lessonplans/*), reached like attendance:
// signed in on this device, or through the pairing when a teacher connected this board.
//
// A plan's data is { pages, tools, files }: each page is a board as boardStore saves it,
// `tools` the contents of the tools those pages open (localStorage entries), `files` the
// PDFs and presentations they name. Pictures and files are uploaded apart from the JSON.

export function usePlanSource() {
  const { user } = useAccount();
  const { room } = usePair();
  const id = user?.id ?? null;
  const through = room && (room.manager || !id) ? room.id : null;
  return useMemo(() => {
    if (through) return { key: `pair-${through}`, raw: (action, body) => pairRaw("lessonplans", body, { action }) };
    if (id) return { key: String(id), raw: (action, body) => apiRaw(`/lessonplans/${action}`, body) };
    return null;
  }, [id, through]);
}

async function call(source, action, body = {}) {
  let response;
  try {
    response = await source.raw(action, body);
  } catch {
    throw { error: "offline" };
  }
  const answer = await response.json().catch(() => ({}));
  if (answer.message === "pro_required") openDialog("need");
  if (!response.ok || !answer.status) throw { error: answer.message || "failed" };
  return answer.data;
}

export const listPlans = (source) => call(source, "list");
export const removePlan = (source, id) => call(source, "delete", { id });
const meta = (plan) => ({ id: plan.id, name: plan.name, class_id: plan.class_id ?? null, class_name: plan.class_name ?? "" });
export const renamePlan = (source, plan) => call(source, "save", meta(plan));

export const newPlanId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// The tools whose contents a plan carries, and where each keeps them on the device.
const toolStores = {
  lessonflow: "ftt-lessonflow", flashcards: "ftt-flashcards", crossword: "ftt-crossword", wordsearch: "ftt-wordsearch",
  hangman: "ftt-hangman", matching: "ftt-matching", bingo: "ftt-bingo", wordwheel: "ftt-wordwheel", namecity: "ftt-namecity",
  categoryquiz: "ftt-categoryquiz", picturereveal: "ftt-picturereveal", table: "ftt-table", timetable: "ftt-timetable",
  chart: "ftt-chart", mathpad: "ftt-mathpad", slides: "ftt-slides", word: "ftt-word", excel: "ftt-excel",
  // A live session, a lookup in the library and an AI draft are not part of a lesson's plan.
  ...Object.fromEntries(moduleTools.filter((tool) => !tool.net).map(({ id }) => [id, `ftt-t-${id}`])),
};
export const toolKeysOf = (panels) => [...new Set(panels.map((id) => toolStores[id]).filter(Boolean))];

export const readTools = (keys) => Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)]));
export function writeTools(tools) {
  for (const [key, value] of Object.entries(tools)) {
    // Only the tools' own entries: nothing else of the device is a plan's to change.
    if (!Object.values(toolStores).includes(key)) continue;
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // Full or blocked storage: the tool opens with what it had.
    }
  }
}

// The files the pages and tools name.
function fileNames(pages, tools) {
  const names = pages.flatMap((page) => (page.media ?? []).map((item) => item.file));
  for (const key of ["ftt-slides", "ftt-word", "ftt-excel"]) {
    try {
      names.push(JSON.parse(tools[key])?.file);
    } catch {
      // No document.
    }
  }
  return [...new Set(names.filter(Boolean))];
}

async function upload(source, blob) {
  const body = new FormData();
  body.append("file", blob, "file");
  return (await call(source, "upload", body)).file;
}

// Pictures (as files or long "data:" addresses) are uploaded and left as a name.
async function pack(source, value) {
  if (value instanceof Blob) return { $file: await upload(source, value), type: value.type };
  if (typeof value === "string" && value.length > 20000 && value.startsWith("data:")) {
    const blob = await (await fetch(value)).blob();
    return { $data: await upload(source, blob), type: blob.type };
  }
  if (Array.isArray(value)) return Promise.all(value.map((item) => pack(source, item)));
  if (value && typeof value === "object") {
    const entries = await Promise.all(Object.entries(value).map(async ([key, item]) => [key, await pack(source, item)]));
    return Object.fromEntries(entries);
  }
  return value;
}

async function download(source, name, type) {
  const response = await source.raw("file", { file: name });
  if (!response.ok || response.headers.get("Content-Type")?.startsWith("application/json")) throw { error: "not_found" };
  return new Blob([await response.arrayBuffer()], { type });
}
const asDataUrl = (blob) => new Promise((resolve) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.readAsDataURL(blob);
});

async function unpack(source, value) {
  if (Array.isArray(value)) return Promise.all(value.map((item) => unpack(source, item)));
  if (!value || typeof value !== "object") return value;
  if (value.$file) return download(source, value.$file, value.type);
  if (value.$data) return asDataUrl(await download(source, value.$data, value.type));
  const entries = await Promise.all(Object.entries(value).map(async ([key, item]) => [key, await unpack(source, item)]));
  return Object.fromEntries(entries);
}

export async function savePlan(source, plan, pages, tools) {
  const files = {};
  for (const name of fileNames(pages, tools)) {
    const bytes = await cachedFile(name);
    // A file this device never had cannot go with the plan.
    if (bytes) files[name] = new Blob([bytes]);
  }
  const data = JSON.stringify(await pack(source, { pages, tools, files }));
  return (await call(source, "save", { ...meta(plan), data })).plan;
}

// The plan with its pictures brought back, and its files kept on this device.
export async function openPlan(source, id) {
  const { plan, data } = await call(source, "get", { id });
  const { pages, tools = {}, files = {} } = await unpack(source, JSON.parse(data));
  for (const [name, blob] of Object.entries(files)) await keepFile(name, blob);
  return { plan, pages, tools };
}
