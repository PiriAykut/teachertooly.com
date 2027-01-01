// School stages, by the school years a tool is for (levels in registry.js: "4-9").
export const stages = { pre: [0, 0], primary: [1, 4], middle: [5, 8], high: [9, 12] };
export function fitsStage(levels, stage) {
  if (!levels || !stages[stage]) return true;
  const [from, to] = levels.split("-").map(Number);
  return from <= stages[stage][1] && to >= stages[stage][0];
}
const KEY = "ftt-stage";
export function readStage() {
  try {
    const found = localStorage.getItem(KEY);
    return Object.hasOwn(stages, found) ? found : null;
  } catch {
    return null;
  }
}
export function keepStage(stage) {
  try {
    if (stage) localStorage.setItem(KEY, stage);
    else localStorage.removeItem(KEY);
  } catch {
    // Blocked: it holds while the page is open.
  }
}
