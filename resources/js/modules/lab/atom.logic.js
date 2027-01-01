import { electronsOf } from "./periodic.data.js";

export const MOST = { p: 20, n: 28, e: 20 };
// Mass numbers found in nature that do not decay (or so slowly that it cannot be measured at school:
// ⁴⁸Ca). K-40 decays (half-life 1.25 billion years) and is left out.
const stable = [[], [1, 2], [3, 4], [6, 7], [9], [10, 11], [12, 13], [14, 15], [16, 17, 18], [19], [20, 21, 22], [23], [24, 25, 26], [27], [28, 29, 30], [31], [32, 33, 34, 36], [35, 37], [36, 38, 40], [39, 41], [40, 42, 43, 44, 46, 48]];
export const isStable = (p, n) => stable[p].includes(p + n);
export const mostCommon = [0, 1, 4, 7, 9, 11, 12, 14, 16, 19, 20, 23, 24, 27, 28, 31, 32, 35, 40, 39, 40];
export const shellsOf = (e) => electronsOf(e).shells;
// What an atom keeps to when something is put in or taken out: no more than three electrons too many.
export const fitted = (s) => { const e = Math.min(s.e, s.p + 3, MOST.e); return e === s.e ? s : { ...s, e }; };
const ions = { 1: 1, 3: 1, 4: 2, 7: -3, 8: -2, 9: -1, 11: 1, 12: 2, 13: 3, 15: -3, 16: -2, 17: -1, 19: 1, 20: 2 };
// Something to build: an atom, an ion or an isotope.
export function goalOf(random = Math.random) {
  const p = 1 + Math.floor(random() * 20);
  const kind = random();
  const mass = kind < 0.35 ? stable[p][Math.floor(random() * stable[p].length)] : mostCommon[p];
  return { p, n: mass - p, e: p - (kind > 0.6 ? ions[p] ?? 0 : 0) };
}
export const reached = (s) => Boolean(s.goal) && ["p", "n", "e"].every((key) => s.goal[key] === s[key]);
export const chargeText = (q) => (q ? `${Math.abs(q) > 1 ? Math.abs(q) : ""}${q > 0 ? "+" : "−"}` : "");
// The balls of the nucleus from the middle outwards, protons and neutrons well mixed.
export function nucleus(p, n) {
  const all = p + n;
  let put = 0;
  return Array.from({ length: all }, (_, k) => {
    const proton = Math.floor(((k + 1) * p) / all) > put;
    if (proton) put += 1;
    const far = Math.sqrt(k + (all > 2 ? 0.25 : 0.5)) * 8.6;
    return { proton, x: Math.cos(k * 2.39996) * far, y: Math.sin(k * 2.39996) * far };
  });
}

// The same nucleus in space: [x, y, z] for balls with radius 1, pressed together from a loose heap.
export function packed(p, n) {
  const all = nucleus(p, n), count = all.length;
  const at = all.map((_, k) => { const y = count > 1 ? 1 - (2 * (k + 0.5)) / count : 0, c = Math.sqrt(1 - y * y), a = k * 2.39996, far = Math.cbrt(count) * (0.6 + 0.9 * ((k * 0.618) % 1)); return [Math.cos(a) * c * far, y * far, Math.sin(a) * c * far]; });
  for (let round = 0; round < 260; round += 1) {
    const pull = round < 200 ? 0.05 : 0.004;
    for (const one of at) for (let d = 0; d < 3; d += 1) one[d] *= 1 - pull;
    for (let i = 0; i < count; i += 1) for (let k = 0; k < i; k += 1) {
      const way = [0, 1, 2].map((d) => at[i][d] - at[k][d]), far = Math.hypot(...way) || 0.01;
      if (far >= 1.84) continue;
      const push = (1.84 - far) / far / 2;
      for (let d = 0; d < 3; d += 1) { at[i][d] += way[d] * push; at[k][d] -= way[d] * push; }
    }
  }
  return all.map(({ proton }, k) => ({ proton, at: at[k] }));
}
// Orbitals. Radial part of the hydrogen atom's waves, far in units of the Bohr radius over the charge.
const waves = {
  "1s": (r) => Math.exp(-r), "2s": (r) => (2 - r) * Math.exp(-r / 2), "2p": (r) => r * Math.exp(-r / 2), "3s": (r) => (27 - 18 * r + 2 * r * r) * Math.exp(-r / 3),
  "3p": (r) => (6 - r) * r * Math.exp(-r / 3), "4s": (r) => (192 - 144 * r + 24 * r * r - r ** 3) * Math.exp(-r / 4),
};
export const orbitals = Object.keys(waves);
export const filledOf = (e) => (e ? electronsOf(e).filled : {});
const raisedDigits = (n) => String(n).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
export const configText = (e) => orbitals.filter((id) => filledOf(e)[id]).map((id) => `${id}${raisedDigits(filledOf(e)[id])}`).join(" ");
// Electrons in the three p orbitals: first one in each.
export const shared = (count) => [0, 1, 2].map((k) => Math.floor(count / 3) + (k < count % 3 ? 1 : 0));
// `count` places where an electron of this orbital could be met; the middle distance is `far`.
export function cloudOf(id, far, count, random = Math.random, axis = 1) {
  const n = Number(id[0]), l = id[1] === "p" ? 1 : 0, end = n * n * 4 + 6, middle = (3 * n * n - l * (l + 1)) / 2;
  const sums = [0];
  for (let k = 1; k <= 400; k += 1) { const r = (k / 400) * end; sums.push(sums[k - 1] + (waves[id](r) * r) ** 2); }
  return Array.from({ length: count }, () => {
    const goal = random() * sums[400];
    let k = 1;
    while (k < 400 && sums[k] < goal) k += 1;
    const r = (((k - random()) / 400) * end * far) / middle;
    // p: the chance goes with the square of the cosine to its own axis.
    let c = random() * 2 - 1;
    if (l) c = Math.cbrt(c);
    const a = random() * 2 * Math.PI, s = Math.sqrt(1 - c * c) * r, at = [Math.cos(a) * s, Math.sin(a) * s];
    at.splice(axis, 0, c * r);
    return at;
  });
}
export const TINT = { "1s": "#2563eb", "2s": "#0891b2", "2p": "#ea580c", "3s": "#7c3aed", "3p": "#16a34a", "4s": "#db2777" };
