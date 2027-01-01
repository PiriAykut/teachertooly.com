import { homes, near, systems } from "./anatomy.data.js";

// What moves in the body, and how far it is at a moment: 0 (at rest) to 1 (its most).
export const kinds = Object.keys(systems);
const wave = (u) => 0.5 - 0.5 * Math.cos(u * 2 * Math.PI);
const bump = (u, at, wide) => Math.exp(-(((u - at) / wide) ** 2));
// `every`: seconds of one round; `run`: how far it is at a part of the round; `rest`: shown to those who want no movement.
export const processes = {
  lungs: { system: "breathing", every: 60 / 14, run: wave, rest: 0.4 },
  // About 70 beats a minute: the upper chambers draw in first, then the strong lower ones.
  heart: { system: "circulation", every: 60 / 70, run: (u) => Math.min(1, 0.3 * bump(u, 0.1, 0.05) + bump(u, 0.3, 0.1)), rest: 0 },
  stomach: { system: "digestion", every: 9, run: wave, rest: 0.4 },
  bowel: { system: "digestion", every: 6, run: (u) => u, rest: 0 },
  bladder: { system: "kidneys", every: 10, run: (u) => (u < 0.8 ? wave(u / 1.6) : wave(0.5 + (u - 0.8) / 0.4)), rest: 0.4 },
  signal: { system: "nerves", every: 2.6, run: (u) => u, rest: 0 },
  flex: { system: "muscles", every: 3.2, run: wave, rest: 0 },
};
export const processesOf = (list) => Object.keys(processes).filter((id) => list.includes(processes[id].system));
// `held`: { process: 0–100 } for those moved by hand; the others go on by themselves, by a clock all screens share.
export function levelOf(held, id, now, still = false) {
  if (Object.hasOwn(held, id)) return held[id] / 100;
  const { every, run, rest } = processes[id];
  return still ? rest : run((now / 1000 / every) % 1);
}
export const goodHeld = (held) => held !== null && typeof held === "object" && !Array.isArray(held) && Object.entries(held).every(([id, v]) => Object.hasOwn(processes, id) && Number.isFinite(v) && v >= 0 && v <= 100);

// The part told about first.
const mains = { circulation: "heart", breathing: "lungs", digestion: "stomach" };
export const mainOf = (id) => mains[id] ?? Object.keys(systems[id])[0];

const body = homes.skeleton;
const torso = { ...homes.digestion, at: [0, 1.22, 0], far: 1.95 };
// The first view: small organs close by, several groups of them from a little further, else the whole body.
export function homeOf(list) {
  const small = list.filter((id) => near.includes(id));
  if (!small.length) return body;
  return small.length === 1 ? homes[small[0]] : torso;
}
// The names that fit: those of the systems chosen last.
export function namedOf(list, most = 20) {
  const out = [];
  for (const id of [...list].reverse()) { const own = Object.keys(systems[id]); if (out.length && out.length + own.length > most) break; out.push(...own); }
  return out;
}
