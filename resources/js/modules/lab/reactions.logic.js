import { experiments, START, strength, totalOf } from "./reactions.data.js";
import { along, ease } from "./chem.logic.js";

// Atoms on one side of an equation: "2Cu(OH)2(s) + …" → { Cu: 2, O: 4, H: 4 }.
export function atomsOf(side) {
  const all = {};
  for (const term of side.split(" + ")) {
    const [, many, rest] = term.replace(/\((s|l|g|aq)\)$/, "").match(/^(\d*)(.*)$/);
    const count = (text, times) => {
      for (const [, group, n] of text.matchAll(/\(([^()]+)\)(\d*)/g)) count(group, times * (Number(n) || 1));
      for (const [, e, n] of text.replace(/\([^()]+\)\d*/g, "").matchAll(/([A-Z][a-z]?)(\d*)/g)) all[e] = (all[e] ?? 0) + times * (Number(n) || 1);
    };
    count(rest, Number(many) || 1);
  }
  return all;
}
// Where an experiment stands t seconds after its start: how far the adding, the reaction and
// the temperature have come.
export function stageAt(id, t, amount = "medium") {
  const one = experiments[id];
  const went = along(t, START, totalOf(id));
  const strong = strength[amount];
  const r = one.sudden ? along(went, 0.1, 0.9) : went;
  return { r, pour: along(t, 0.7, START), strong, lively: went <= 0 ? 0 : went < 0.15 ? went / 0.15 : Math.max(went >= 1 ? 0 : 0.12, 1 - along(went, 0.45, 1)), temp: 20 + (one.dT ?? 0) * strong * ease(went * 1.25), part: t < START ? 0 : went < 0.75 ? 1 : 2 };
}
