import { useMemo, useRef, useState } from "react";

// Undo and redo for a whole board. Every save of the board is offered here; one that
// changed something becomes a step. Kept in memory only, for the board in view.
export const KEEP = 40;

const names = new WeakMap();
let count = 0;
const nameOf = (blob) => {
  if (!names.has(blob)) names.set(blob, ++count);
  return names.get(blob);
};
// What a save holds, as text: pictures by identity, the drawing by its mark. The open tools
// are not part of the board, and `rev` only tells a widget to draw itself again.
export const keyOf = ({ drawing, ...saved }, mark) => JSON.stringify([drawing ? mark : 0, { ...saved, panels: null }], (key, value) => {
  if (key === "rev") return undefined;
  return value instanceof Blob ? `blob ${nameOf(value)}` : value;
});

const drawn = ({ drawing }) => Boolean(drawing);

export function boardSteps() {
  let at = null;
  return {
    note(board, saved, mark) {
      const entry = { saved, mark, key: keyOf(saved, mark) };
      if (at?.board !== board) at = { board, past: [], now: entry, future: [], settling: false };
      // The first save after a step is the widgets reporting where they were put.
      // (A drawing still being put back is not yet in it.)
      else if (at.settling && !drawn(saved) && drawn(at.now.saved)) return;
      else if (at.settling) Object.assign(at, { now: entry, settling: false });
      else if (at.now.key !== entry.key) {
        at.past = [...at.past, at.now].slice(-KEEP);
        at.now = entry;
        at.future = [];
      }
    },
    move(board, way) {
      if (at?.board !== board) return null;
      const from = way === "undo" ? at.past : at.future;
      const to = way === "undo" ? at.future : at.past;
      if (!from.length) return null;
      to.push(at.now);
      at.now = from.pop();
      at.settling = true;
      return at.now;
    },
    size: () => ({ undo: at?.past.length ?? 0, redo: at?.future.length ?? 0 }),
  };
}

export function useBoardSteps() {
  const steps = useRef(null);
  steps.current ??= boardSteps();
  const [size, setSize] = useState({ undo: 0, redo: 0 });
  const calls = useMemo(() => {
    const tell = () => {
      const next = steps.current.size();
      setSize((old) => (old.undo === next.undo && old.redo === next.redo ? old : next));
    };
    return {
      note: (...args) => { steps.current.note(...args); tell(); },
      move: (...args) => { const entry = steps.current.move(...args); tell(); return entry; },
    };
  }, []);
  return { ...calls, ...size };
}
