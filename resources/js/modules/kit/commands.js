// What a tool offers to be pressed, as data. The same list draws the buttons under the tool
// and the tool's page on a paired phone, and it is what a command from the phone is checked
// against: an action that is not on the list, switched off or out of range is refused.
//
//   { id, type: "button", label, icon?, main?, confirm?, disabled? }
//   { id, type: "step", label, value, min, max, step?, slide? }   (slide: dragged rather than counted)
//   { id, type: "choice", label, value, values?, options: [{ id, label, find? }], search?, few? }
//       values: those chosen, where it may be several; search: a long list, narrowed by typing (also by
//       the words in `find`); few: ids of those a phone app without the search offers
//   { id, type: "toggle", label, value }
//   { id, type: "text", label, value, max? }
//   { id, type: "info", label, value }            (shown, never pressed)
//   { id: "look", type: "look", label, value, turns, words }   looking closer (./bus.js useRemoteLook)
//   { id: "pull", type: "pull", label, parts: [{ id, x, y }], words }   dragging the picture (./pull.js); x and y say what changes

export const COMMAND_AGE = 30000;

const clampLabel = (text) => String(text ?? "").slice(0, 120);

// What a tool gets without asking for it; never cut off.
const own = ({ type }) => type === "look" || type === "pull";
// The chosen one and a few others, of a long list.
const shortList = ({ value, options, few = [] }) => options.filter(({ id }) => id === value || (few.length ? few : options.slice(0, 11).map((one) => one.id)).includes(id));
// The list as it is sent to phones: no functions, no surprises in size.
export const offered = (controls) => [...controls.filter((one) => one && !own(one)).slice(0, 40), ...controls.filter((one) => one && own(one))].map((item) => {
  const out = { id: item.id, type: item.type, label: clampLabel(item.label) };
  if (item.disabled) out.disabled = true;
  if (item.main) out.main = true;
  if (item.confirm) out.confirm = clampLabel(item.confirm);
  if (item.value !== undefined) out.value = typeof item.value === "string" ? item.value.slice(0, 400) : item.value;
  if (item.type === "step") Object.assign(out, { min: item.min, max: item.max, step: item.step ?? 1 });
  if (item.type === "step" && item.slide) out.slide = true;
  if (item.type === "choice" && item.values) out.values = item.values.slice(0, 60);
  if (item.type === "choice") out.options = (item.search ? shortList(item) : item.options).slice(0, 60).map(({ id, label }) => ({ id, label: clampLabel(label) }));
  if (item.type === "choice" && item.search) out.all = item.options.slice(0, 300).map(({ id, label, find }) => ({ id, label: clampLabel(label), ...(find ? { find: find.slice(0, 400) } : {}) }));
  if (item.type === "look") Object.assign(out, { turns: item.turns ?? false, words: item.words });
  if (item.type === "pull") Object.assign(out, { parts: item.parts.slice(0, 12).map(({ id, x, y }) => ({ id, x: clampLabel(x), y: clampLabel(y) })), words: item.words });
  if (item.math) out.math = true;
  return out;
});
const within = (v, low, high) => typeof v === "number" && Number.isFinite(v) && v >= low && v <= high;

// The value an action would be run with, or null when it may not be run.
export function accept(controls, action, value) {
  const item = controls.find((one) => one && one.id === action);
  if (!item || item.disabled || item.type === "info") return null;
  if (item.type === "button") return { value: undefined };
  if (item.type === "toggle") return typeof value === "boolean" ? { value } : null;
  if (item.type === "text") return typeof value === "string" ? { value: value.slice(0, item.max ?? 400) } : null;
  if (item.type === "choice") return item.options.some(({ id }) => id === value) ? { value } : null;
  if (item.type === "step") {
    if (typeof value !== "number" || !Number.isFinite(value)) return null;
    return { value: Math.min(item.max, Math.max(item.min, value)) };
  }
  // One movement of the hand, counted from where it began (`g` names it): a lost step does no harm.
  if (item.type === "look") {
    if (value?.home === true) return { value: { home: true } };
    const { g, dx = 0, dy = 0, by = 1, turn = false } = value ?? {};
    return typeof g === "string" && g && g.length <= 24 && within(dx, -20, 20) && within(dy, -20, 20) && within(by, 0.01, 100) ? { value: { g, dx, dy, by, turn: Boolean(turn) } } : null;
  }
  // The same for a value: `by` is the part of the picture's width (x) or height (y, upwards).
  if (item.type === "pull") {
    const { g, part = "", way, by } = value ?? {};
    const found = item.parts.find(({ id }) => id === part);
    return typeof g === "string" && g && g.length <= 24 && (way === "x" || way === "y") && found?.[way] && within(by, -20, 20) ? { value: { g, part, way, by } } : null;
  }
  return null;
}

// Commands already carried out, so that one sent twice (a shaky connection) counts once.
export function commandGate(limit = 200) {
  const seen = [];
  return (command, now) => {
    if (!command || typeof command.id !== "string" || !command.id || typeof command.tool !== "string" || typeof command.action !== "string") return "bad";
    if (typeof command.at !== "number" || Math.abs(now - command.at) > COMMAND_AGE) return "old";
    if (seen.includes(command.id)) return "again";
    seen.push(command.id);
    if (seen.length > limit) seen.shift();
    return null;
  };
}
