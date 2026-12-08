import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { clearBoard, loadBoard, saveBoard } from "../boardStore";
import { listPlans, newPlanId, openPlan, readTools, savePlan, toolKeysOf, usePlanSource, writeTools } from "../utils/plans";

// A projected plan on the board. Projecting copies the plan's pages onto boards of their
// own; the kept plan is not touched while teaching, so the teacher can either save what
// changed into it or go back to how it was. The session lives in the board list
// (`index.session`): { plan, pages: [boardId], clean: boardId|null, last, back, panels, tools }.
//
// `board` is what SmartBoard lends: index(), commit(index), active(), persist(),
// show(boardId, index, leaving), panels(), setPanels(ids), reopenTools().

const record = (saved) => {
  if (!saved) return {};
  const page = { ...saved };
  delete page.id;
  delete page.version;
  delete page.savedAt;
  return page;
};
const boardId = (n) => `plan-${Date.now().toString(36)}-${n}`;

export default function useLessonPlans(board, session, words) {
  const source = usePlanSource();
  const [plans, setPlans] = useState(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const latest = useRef(null);
  latest.current = { board, source, session, words };

  const refresh = useCallback(async () => {
    const found = latest.current.source;
    if (!found) return setPlans(null);
    try {
      return setPlans((await listPlans(found)).plans);
    } catch {
      return setPlans((old) => old ?? []);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [source, refresh]);

  // One thing at a time; whatever fails says so.
  const run = async (work) => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    try {
      await work(latest.current);
      // The board just put in view draws itself (its ink arrives a moment later): only
      // then may the next step save it again.
      await new Promise((resolve) => setTimeout(resolve, 450));
      return true;
    } catch (problem) {
      const known = { too_large: "tooLarge", full: "full", offline: "offline", login_required: "signIn" }[problem?.error];
      // "You need Pro" has its own window.
      if (problem?.error !== "pro_required") toast.error(latest.current.words(known ?? "failed"), { duration: 7000 });
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  // Shows a board of the session, with the tools that were open on it.
  const show = async ({ board: b }, id, session, leaving, index = b.index()) => {
    await b.show(id, { ...index, session }, leaving);
    b.setPanels((await loadBoard(id))?.panels ?? []);
  };

  const without = (index, ids) => ({
    ...index,
    ids: index.ids.filter((id) => !ids.includes(id)),
    thumbs: Object.fromEntries(Object.entries(index.thumbs).filter(([id]) => !ids.includes(id))),
  });

  // Takes the session's boards away and gives the teacher's own board and tools back.
  const close = async ({ board: b }) => {
    const current = b.index().session;
    if (!current) return false;
    const gone = [...current.pages, current.clean].filter(Boolean);
    const index = without(b.index(), gone);
    const back = index.ids.includes(current.back) ? current.back : index.ids[0] ?? "current";
    writeTools(current.tools);
    b.reopenTools(Object.keys(current.tools));
    await b.show(back, { ...index, ids: index.ids.length ? index.ids : [back], session: null }, "drop");
    b.setPanels(current.panels);
    await Promise.all(gone.map(clearBoard));
    return true;
  };

  // Out of any session, with the teacher's own board saved. A board that closing has just
  // put back is already as saved.
  const settle = async (context) => {
    if (!(await close(context))) await context.board.persist();
  };

  // Puts a plan's pages on new boards and shows the first.
  const lay = async (context, plan, pages, tools) => {
    const { board: b } = context;
    await settle(context);
    const ids = pages.map((_, n) => boardId(n));
    await Promise.all(pages.map((page, n) => saveBoard(page, ids[n])));
    const keys = [...new Set([...Object.keys(tools), ...toolKeysOf(pages.flatMap((page) => page.panels ?? []))])];
    const session = { plan, pages: ids, clean: null, last: ids[0], back: b.active(), panels: b.panels(), tools: readTools(keys) };
    writeTools(tools);
    b.reopenTools(keys);
    const index = b.index();
    await b.show(ids[0], { ...index, ids: [...index.ids, ...ids], session }, "drop");
    b.setPanels(pages[0].panels ?? []);
  };

  const project = (id) => run(async (context) => {
    const { plan, pages, tools } = await openPlan(context.source, id);
    await lay(context, plan, pages, tools);
  });

  // The pages as they are on the board now, with the tools they use.
  const gather = async ({ board: b }) => {
    await b.persist();
    const current = b.index().session;
    const pages = (await Promise.all(current.pages.map(loadBoard))).map(record);
    const keys = [...new Set([...Object.keys(current.tools), ...toolKeysOf(pages.flatMap((page) => page.panels ?? []))])];
    return { current, pages, tools: readTools(keys) };
  };

  const keep = async (context) => {
    const { current, pages, tools } = await gather(context);
    const plan = await savePlan(context.source, current.plan, pages, tools);
    context.board.commit({ ...context.board.index(), session: { ...context.board.index().session, plan } });
    await refresh();
  };

  const save = () => run(async (context) => {
    await keep(context);
    toast.success(context.words("saved"));
  });

  // Back to the plan as it was kept.
  const revert = () => run(async (context) => {
    const kept = await openPlan(context.source, context.board.index().session.plan.id);
    await lay(context, kept.plan, kept.pages, kept.tools);
    toast.success(context.words("reverted"));
  });

  const end = (saving) => run(async (context) => {
    if (saving) await keep(context);
    await close(context);
  });

  // A new plan: from the board in view, or an empty page to prepare on.
  const create = (details, fromBoard) => run(async (context) => {
    const { board: b } = context;
    await settle(context);
    const page = fromBoard ? record(await loadBoard(b.active())) : { panels: [] };
    const tools = readTools(toolKeysOf(page.panels ?? []));
    const plan = await savePlan(context.source, { id: newPlanId(), ...details }, [page], tools);
    await refresh();
    await lay(context, plan, [page], tools);
  });

  // Page `n` of the projected plan.
  const go = (n) => run(async (context) => {
    const current = context.board.index().session;
    const id = current?.pages[n];
    if (id) await show(context, id, { ...current, last: id }, "save");
  });

  // Away to an empty board that is not part of the plan, and back again.
  const toggleClean = () => run(async (context) => {
    const { board: b } = context;
    const current = b.index().session;
    if (!current) return;
    if (current.clean && b.active() === current.clean) {
      await show(context, current.pages.includes(current.last) ? current.last : current.pages[0], current, "save");
      return;
    }
    const clean = current.clean ?? boardId("clean");
    const index = b.index();
    const next = { ...current, clean, last: current.pages.includes(b.active()) ? b.active() : current.last };
    await show(context, clean, next, "save", { ...index, ids: index.ids.includes(clean) ? index.ids : [...index.ids, clean] });
  });

  // A new page after the one in view; on the clean board, that board becomes the page.
  const addPage = () => run(async (context) => {
    const { board: b } = context;
    const current = b.index().session;
    if (!current || current.pages.length >= 50) return;
    if (b.active() === current.clean) {
      await b.persist();
      b.commit({ ...b.index(), session: { ...current, pages: [...current.pages, current.clean], clean: null, last: current.clean } });
      return;
    }
    const id = boardId(current.pages.length);
    const at = current.pages.indexOf(b.active()) + 1 || current.pages.length;
    const pages = [...current.pages.slice(0, at), id, ...current.pages.slice(at)];
    const index = b.index();
    await b.show(id, { ...index, ids: [...index.ids, id], session: { ...current, pages, last: id } }, "save");
    b.setPanels([]);
  });

  // The page in view leaves the plan (the kept plan changes when it is saved).
  const dropPage = () => run(async (context) => {
    const { board: b } = context;
    const current = b.index().session;
    const gone = b.active();
    if (!current || current.pages.length < 2 || !current.pages.includes(gone)) return;
    const at = current.pages.indexOf(gone);
    const pages = current.pages.filter((id) => id !== gone);
    const next = pages[Math.min(at, pages.length - 1)];
    await show(context, next, { ...current, pages, last: next }, "drop");
    b.commit(without(b.index(), [gone]));
    await clearBoard(gone);
  });

  // A page of the board's own list was deleted or cleared away by other means.
  useEffect(() => {
    const current = session;
    if (!current) return;
    const { board: b } = latest.current;
    const index = b.index();
    const pages = current.pages.filter((id) => index.ids.includes(id));
    if (pages.length === current.pages.length) return;
    b.commit({ ...index, session: pages.length ? { ...current, pages } : null });
  }, [session]);

  // For the phone remote.
  const command = (op, value) => {
    if (op === "project" && source) return project(String(value));
    if (!latest.current.board.index().session) return false;
    if (op === "page") return go(Number(value));
    if (op === "clean") return toggleClean();
    if (op === "save") return save();
    if (op === "revert") return revert();
    if (op === "end") return end(false);
    if (op === "endSave") return end(true);
    return false;
  };

  return { source, plans, busy, refresh, project, save, revert, end, create, go, toggleClean, addPage, dropPage, command };
}
