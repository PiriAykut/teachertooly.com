import { db } from "../../boardStore";

// "My works": what a teacher prepared in a tool, kept under a name on this device
// (IndexedDB, beside the boards). Deleted ones wait thirty days and can be brought back.
//   { id, tool, name, state, at, deleted }

const KEEP = 30 * 86400000;
export const MAX_FILE = 8 * 1024 * 1024;
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// Full storage is told apart from every other failure: the teacher can do something about it.
const failed = (error) => ({ error: /quota/i.test(`${error?.name} ${error?.inner?.name} ${error?.message}`) ? "full" : "failed" });

export async function listWorks(tool = null) {
  try {
    const all = tool ? await db.works.where("tool").equals(tool).toArray() : await db.works.toArray();
    const old = all.filter((item) => item.deleted && item.deleted < Date.now() - KEEP);
    if (old.length) await db.works.bulkDelete(old.map((item) => item.id));
    return all.filter((item) => !old.includes(item)).sort((a, b) => b.at - a.at);
  } catch {
    return [];
  }
}
export async function saveWork({ id = newId(), tool, name, state }) {
  try {
    await db.works.put({ id, tool, name: name.trim().slice(0, 120) || tool, state, at: Date.now(), deleted: null });
    return { id };
  } catch (error) {
    return failed(error);
  }
}
// A name no kept work has yet: "Plan", "Plan 2", "Plan 3"…
export function freeName(name, works) {
  const base = name.trim().slice(0, 110);
  const used = new Set(works.filter((work) => !work.deleted).map((work) => work.name));
  for (let n = 1; ; n += 1) if (!used.has(n > 1 ? `${base} ${n}` : base)) return n > 1 ? `${base} ${n}` : base;
}
export const getWork = async (id) => (await db.works.get(id).catch(() => null)) ?? null;
export const renameWork = (id, name) => db.works.update(id, { name: name.trim().slice(0, 120) }).catch(() => 0);
export const removeWork = (id) => db.works.update(id, { deleted: Date.now() }).catch(() => 0);
export const restoreWork = (id) => db.works.update(id, { deleted: null }).catch(() => 0);
export const dropWork = (id) => db.works.delete(id).catch(() => 0);
export async function copyWork(id, name) {
  const found = await getWork(id);
  return found ? saveWork({ tool: found.tool, name, state: found.state }) : { error: "failed" };
}

// A work as a file, and back. What a file says is checked by the tool before it is opened.
export const fileOf = ({ tool, name, state }) => JSON.stringify({ teachertooly: 1, tool, name, state });
export function readWorkFile(text, tool = null) {
  try {
    const found = JSON.parse(text);
    if (found?.teachertooly !== 1 || typeof found.tool !== "string" || !found.state || typeof found.state !== "object") return null;
    if (tool && found.tool !== tool) return null;
    return { tool: found.tool, name: String(found.name ?? "").slice(0, 120), state: found.state };
  } catch {
    return null;
  }
}
