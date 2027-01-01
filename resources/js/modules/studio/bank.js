import { db } from "../../boardStore";
import { cleanQuestion } from "./questions";

// The question bank: questions kept on this device to be used again, in any tool.
//   the question itself, and `at`, `subject`

export async function listBank({ search = "", type = null, subject = "", lang = "en" } = {}) {
  try {
    const all = await db.questions.toArray();
    const words = search.toLocaleLowerCase(lang).split(/\s+/).filter(Boolean);
    return all.filter((q) => (!type || q.type === type) && (!subject || q.subject === subject)
      && words.every((word) => `${q.text} ${(q.tags ?? []).join(" ")} ${q.subject ?? ""}`.toLocaleLowerCase(lang).includes(word))).sort((a, b) => b.at - a.at);
  } catch {
    return [];
  }
}
// Gives back how many were kept; a question already in the bank is brought up to date.
export async function keepInBank(questions, subject = "") {
  const rows = questions.map(cleanQuestion).filter(Boolean).map((q) => ({ ...q, subject: String(subject).slice(0, 60), at: Date.now() }));
  try {
    await db.questions.bulkPut(rows);
    return rows.length;
  } catch {
    return 0;
  }
}
export const dropFromBank = (id) => db.questions.delete(id).catch(() => 0);
// For use in a tool: a copy with its own id, so that changing it leaves the bank as it was.
export const fromBank = (q) => {
  const copy = { ...q, id: undefined };
  return cleanQuestion(copy);
};
