import Dexie from "dexie";

// The board is saved on this device only (IndexedDB), so pictures and drawings
// can be stored as files rather than squeezed into localStorage.
export const db = new Dexie("ftt-board");
db.version(1).stores({ boards: "id" });
// v2: "My pictures" — every picture the teacher has added, kept for reuse.
db.version(2).stores({ boards: "id", library: "++id, key, addedAt" });
// v3: "My works" (modules/kit/works.js) and the question bank (modules/studio/bank.js).
db.version(3).stores({ boards: "id", library: "++id, key, addedAt", works: "id, tool, at", questions: "id, at" });

// The first board keeps the id it had when there was only one board.
export const FIRST_BOARD = "current";
// One more record in the same table lists the boards: their order, the one in view and
// a small picture of each for the board strip.
const INDEX = "index";
export const BOARD_VERSION = 1;

export async function loadBoard(id = FIRST_BOARD) {
  try {
    const saved = await db.boards.get(id);
    return saved?.version === BOARD_VERSION ? saved : null;
  } catch {
    // Storage blocked (private mode, policy): the board still works, it just isn't kept.
    return null;
  }
}

export async function saveBoard(board, id = FIRST_BOARD) {
  try {
    await db.boards.put({ ...board, id, version: BOARD_VERSION, savedAt: Date.now() });
    return true;
  } catch {
    return false;
  }
}

export async function clearBoard(id = FIRST_BOARD) {
  try {
    await db.boards.delete(id);
  } catch {
    // Nothing saved to clear.
  }
}

// Every board and the list of them: what the free plan forgets between visits.
export async function clearAllBoards() {
  try {
    await Promise.all([db.boards.clear(), db.works.clear(), db.questions.clear()]);
  } catch {
    // Nothing saved to clear.
  }
}

const oneBoard = () => ({ ids: [FIRST_BOARD], active: FIRST_BOARD, thumbs: {} });

export async function loadBoardIndex() {
  try {
    const saved = await db.boards.get(INDEX);
    const ids = [...new Set((saved?.ids ?? []).filter((id) => typeof id === "string" && id !== INDEX))];
    if (!ids.length) return oneBoard();
    return { ids, active: ids.includes(saved.active) ? saved.active : ids[0], thumbs: saved.thumbs ?? {}, session: saved.session ?? null };
  } catch {
    return oneBoard();
  }
}

// `session`: the lesson plan on the board (hooks/useLessonPlans.js), if there is one.
// Board, Lab and Studio all show the same boards.
export async function saveBoardIndex({ ids, active, thumbs, session = null }) {
  try {
    await db.boards.put({ id: INDEX, ids, active, thumbs, session });
    return true;
  } catch {
    return false;
  }
}

// --- My pictures --------------------------------------------------------

export async function listLibrary() {
  try {
    return await db.library.orderBy("addedAt").reverse().toArray();
  } catch {
    return [];
  }
}

// Same file added twice (same name, size and date) is kept once.
export async function addToLibrary(file) {
  const key = `${file.name ?? ""}|${file.size}|${file.lastModified ?? ""}|${file.type}`;
  try {
    const existing = await db.library.where("key").equals(key).first();
    if (existing) return null;
    const item = { key, blob: file, addedAt: Date.now() };
    item.id = await db.library.add(item);
    return item;
  } catch {
    return null;
  }
}

export async function removeFromLibrary(id) {
  try {
    await db.library.delete(id);
  } catch {
    // Already gone.
  }
}
