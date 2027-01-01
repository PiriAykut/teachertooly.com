import { useSyncExternalStore } from "react";

// Where a tool's settings stand: at its side (as it comes, when it has any), or under it. Each tool
// keeps the teacher's own answer on this device: a name alone is the side, one with "-" below. A tool that can do it says so while it is open (kit/ui.jsx Stage, or `sideTools`).
const KEY = "ftt-side";
const read = () => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return new Set(Array.isArray(list) ? list.filter((id) => typeof id === "string") : []);
  } catch {
    return new Set();
  }
};
let chosen = read();
const able = new Map();
const usual = new Map();
// A narrow screen has no room beside a tool.
const wide = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(min-width: 768px)") : { matches: true };
const listeners = new Set();
const tell = () => listeners.forEach((run) => run());
const listen = (run) => {
  listeners.add(run);
  return () => listeners.delete(run);
};
if (typeof window !== "undefined") {
  wide.addEventListener?.("change", tell);
  window.addEventListener("storage", (event) => {
    if (event.key !== KEY) return;
    chosen = read();
    tell();
  });
}

// How much wider the panel is with the settings at the side.
export const SIDE = 304;
export const useSide = (id) => useSyncExternalStore(listen, () => sideLikely(id), () => false);
export const useSideable = (id) => useSyncExternalStore(listen, () => (able.get(id) ?? 0) > 0, () => false);
// Before the tool itself has said anything: will its settings most likely stand at the side?
export const sideLikely = (id) => wide.matches && (chosen.has(id) || (!chosen.has(`-${id}`) && usual.get(id) !== false));
export function setSide(id, on) {
  const next = new Set(chosen);
  next.delete(on ? `-${id}` : id);
  next.add(on ? id : `-${id}`);
  chosen = next;
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]));
  } catch {
    // Full or blocked: it holds until the page is closed.
  }
  tell();
}
// Says that the tool can have its settings at the side, and whether they come there by themselves;
// the answer takes it back.
export function offerSide(id, comes = true) {
  usual.set(id, comes);
  able.set(id, (able.get(id) ?? 0) + 1);
  tell();
  return () => {
    able.set(id, able.get(id) - 1);
    tell();
  };
}
