// A molecule in space from its bonds alone: lengths from a table, angles by the pairs of electrons
// around each atom (VSEPR) with the measured values for the common ones. Lengths in Å.
import { openOf, usedBy } from "./molecule.logic.js";

const outer = { H: 1, C: 4, N: 5, O: 6, F: 7, Cl: 7, Br: 7, S: 6, P: 5 };
const radius = { H: 0.31, C: 0.76, N: 0.71, O: 0.66, F: 0.57, Cl: 1.02, Br: 1.2, S: 1.05, P: 1.07 };
const known = {
  "H-H1": 0.74, "O-O2": 1.21, "O-O1": 1.47, "N-N3": 1.1, "N-N2": 1.25, "N-N1": 1.45, "Cl-Cl1": 1.99, "F-F1": 1.42, "Br-Br1": 2.28, "H-O1": 0.96, "H-N1": 1.01, "C-H1": 1.09, "C-C1": 1.54, "C-C2": 1.34, "C-C3": 1.2, "C-O1": 1.43, "C-O2": 1.21, "C-N1": 1.47, "C-N2": 1.28, "C-N3": 1.16,
  "C-Cl1": 1.77, "C-F1": 1.36, "Br-C1": 1.94, "Cl-H1": 1.27, "F-H1": 0.92, "Br-H1": 1.41, "H-S1": 1.34, "H-P1": 1.42, "O-S2": 1.43, "O-S1": 1.57, "O-P2": 1.5, "O-P1": 1.57, "C-S2": 1.55, "C-S1": 1.82,
};
const lengthOf = (a, b, order) => known[`${[a, b].sort().join("-")}${order}`] ?? radius[a] + radius[b] - (order - 1) * 0.16;
const rad = Math.PI / 180;
const third = (p, q, angle) => Math.sqrt(p * p + q * q - 2 * p * q * Math.cos(angle * rad));
const tableOf = (m) => { const near = m.atoms.map(() => []); m.bonds.forEach(([a, b, order]) => { near[a].push([b, order]); near[b].push([a, order]); }); return near; };
// Free pairs of an atom; bonds that are still open have their place, too.
export const lonePairs = (m, n) => Math.max(0, Math.floor((outer[m.atoms[n].e] - usedBy(m, n) - openOf(m, n)) / 2));

// What stands around an atom: bonded atoms, free pairs, and the name of the shape the atoms make.
export function surroundings(m, n, near = tableOf(m)) {
  const bound = near[n].length, free = lonePairs(m, n), open = openOf(m, n), all = bound + free + open;
  const name = bound < 2 || open ? null : { "2,0": "linear", "3,0": "planar", "2,1": "bent", "4,0": "tetra", "3,1": "pyramid", "2,2": "bent", "5,0": "bipyramid", "4,1": "seesaw", "6,0": "octa" }[`${bound},${free}`] ?? null;
  return { bound, free, all, name };
}
const double = (near, n) => near[n].some(([, order]) => order === 2);
// An N or O beside C=O or the like gives its free pair to the bond: N is flat there.
const flatN = (m, near, n) => m.atoms[n].e === "N" && near[n].some(([k, order]) => order === 1 && m.atoms[k].e === "C" && double(near, k));
// The angle i – n – k; the places of i and k among the neighbours matter only with five or six of them.
function angleAt(m, near, n, i, k) {
  const { bound, free, all } = surroundings(m, n, near), e = m.atoms[n].e;
  const ends = [m.atoms[near[n][i][0]].e, m.atoms[near[n][k][0]].e], hydrogens = ends.filter((one) => one === "H").length;
  if (all <= 2) return 180;
  if (all === 3) return free ? (e === "S" ? 119 : 117) : 120;
  if (all === 4) {
    if (!free) return 109.47;
    if (flatN(m, near, n)) return 120;
    if (free === 1) return e === "P" ? (hydrogens === 2 ? 93.5 : 100) : hydrogens === 2 ? 106.7 : 109;
    if (e === "S") return [103, 97, 92.1][hydrogens];
    return ends.includes("O") ? 99 : [111.5, 108.5, 104.5][hydrogens];
  }
  if (all === 5) { const axis = (at) => at < 2; return axis(i) && axis(k) ? 180 : axis(i) || axis(k) ? 90 : 120; }
  return Math.floor(i / 2) === Math.floor(k / 2) && bound > 2 ? 180 : 90;
}
// A ring of six C with every second bond double: all its bonds are alike.
function aromatic(m, near) {
  const found = new Set();
  const walk = (way) => {
    const at = way.at(-1);
    if (way.length === 6) { const back = near[at].find(([k]) => k === way[0]); if (back && back[1] === 2) way.forEach((n, k) => found.add([n, way[(k + 1) % 6]].sort((a, b) => a - b).join())); return; }
    for (const [k, order] of near[at]) if (m.atoms[k].e === "C" && !way.includes(k) && order === (way.length % 2 ? 1 : 2)) walk([...way, k]);
  };
  m.atoms.forEach(({ e }, n) => { if (e === "C") walk([n]); });
  return found;
}

// → [[x, y, z], …] around the middle.
export function spaceOf(m) {
  const count = m.atoms.length;
  if (count < 2) return m.atoms.map(() => [0, 0, 0]);
  const near = tableOf(m), rings = aromatic(m, near);
  const long = (a, b) => near[a].find(([k]) => k === b) && (rings.has([a, b].sort((x, y) => x - y).join()) ? 1.39 : lengthOf(m.atoms[a].e, m.atoms[b].e, near[a].find(([k]) => k === b)[1]));
  const springs = [], tied = new Set(), key = (a, b) => (a < b ? a * 64 + b : b * 64 + a);
  const tie = (a, b, far, pull = 1) => { if (a !== b && !tied.has(key(a, b))) { tied.add(key(a, b)); springs.push([a, b, far, pull]); } };
  m.bonds.forEach(([a, b]) => tie(a, b, long(a, b)));
  m.atoms.forEach((_, n) => near[n].forEach(([a], i) => near[n].forEach(([b], k) => { if (k > i) { const angle = angleAt(m, near, n, i, k); tie(a, b, third(long(n, a), long(n, b), angle) * (angle === 180 ? 1.003 : 1)); } })));
  // Around a double bond, and between C=O and an O or N beside it, everything lies in one plane.
  m.bonds.forEach(([a, b, order]) => {
    const around = [a, b].map((n) => surroundings(m, n, near).all);
    const beside = (p, q) => m.atoms[p].e === "C" && double(near, p) && ["O", "N"].includes(m.atoms[q].e);
    const acid = order === 1 && (beside(a, b) || beside(b, a));
    const oxygens = order === 1 && m.atoms[a].e === "O" && m.atoms[b].e === "O";
    if (!(order === 2 && around.every((all) => all === 3)) && !acid && !oxygens) return;
    // On which side of the bond each neighbour is drawn; two at one end are on different sides.
    const sides = [[a, b], [b, a]].map(([n, other]) => {
      const [o, q] = [m.atoms[n], m.atoms[other]], list = near[n].map(([k]) => k).filter((k) => k !== other);
      const cross = list.map((k) => (q.x - o.x) * (m.atoms[k].y - o.y) - (q.y - o.y) * (m.atoms[k].x - o.x));
      const first = list.length > 1 ? (cross[0] >= cross[1] ? 1 : -1) : cross[0] >= 0 ? 1 : -1;
      return new Map(list.map((k, n2) => [k, (n2 ? -first : first) * (n === a ? 1 : -1)]));
    });
    // The H of an acid lies on the side of its C=O.
    if (acid) {
      const [mid, arm] = beside(a, b) ? [0, 1] : [1, 0], oxygen = near[[a, b][mid]].find(([, kind]) => kind === 2)[0], lead = [...sides[arm].keys()].find((k) => m.atoms[k].e === "H");
      if (lead !== undefined && sides[mid].get(oxygen) !== sides[arm].get(lead)) sides[arm].forEach((side, k) => sides[arm].set(k, -side));
    }
    sides[0].forEach((one, i) => sides[1].forEach((two, k) => {
      if (i === k) return;
      const [l1, l2, l3] = [long(a, i), long(a, b), long(b, k)];
      const place = (n, x) => near[n].findIndex(([id]) => id === x);
      const t1 = angleAt(m, near, a, place(a, i), place(a, b)) * rad, t2 = angleAt(m, near, b, place(b, k), place(b, a)) * rad;
      const turn = oxygens ? 111.5 * rad : one === two ? 0 : Math.PI;
      tie(i, k, Math.hypot(l2 - l1 * Math.cos(t1) - l3 * Math.cos(t2), l1 * Math.sin(t1) - l3 * Math.sin(t2) * Math.cos(turn), l3 * Math.sin(t2) * Math.sin(turn)), 0.8);
    }));
  });
  const loose = [];
  for (let a = 0; a < count; a += 1) for (let b = a + 1; b < count; b += 1) if (!tied.has(key(a, b))) loose.push([a, b, m.atoms[a].e === "H" && m.atoms[b].e === "H" ? 2.5 : 3.1]);

  let best = null;
  for (let seed = 1; seed <= (count > 16 ? 2 : 5) && !(best?.cost < 2e-3); seed += 1) {
    let state = seed * 7919;
    const random = () => { state = (state * 16807) % 2147483647; return state / 2147483647 - 0.5; };
    // It begins as it is drawn, with some depth. A fourth direction that is taken away again lets
    // the atoms pass each other on their way.
    const p = m.atoms.map(({ x, y }) => [x / 56 + random() * 0.3, -y / 56 + random() * 0.3, random() * (0.4 + seed * 0.5), random() * 1.6]);
    const pull = (a, b, far, force) => {
      const u = p[a], v = p[b], d0 = v[0] - u[0], d1 = v[1] - u[1], d2 = v[2] - u[2], d3 = v[3] - u[3], now = Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3) || 1e-3, k = ((now - far) / now) * force * 0.5;
      u[0] += d0 * k; u[1] += d1 * k; u[2] += d2 * k; u[3] += d3 * k;
      v[0] -= d0 * k; v[1] -= d1 * k; v[2] -= d2 * k; v[3] -= d3 * k;
      return (now - far) ** 2;
    };
    const apart = (a, b) => Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1], p[a][2] - p[b][2], p[a][3] - p[b][3]);
    let cost = 0;
    const steps = 700;
    for (let step = 0; step < steps; step += 1) {
      cost = 0;
      const last = step > steps - 400, thin = step < 120 ? 1 : 0.93;
      for (const [a, b, far, force] of springs) cost += pull(a, b, far, (last ? 0.95 : 0.6) * force);
      // Atoms that are not bound keep away from each other, until only the angles are put right.
for (const [a, b, far] of loose) {
        const now = apart(a, b);
        if (now >= far * 1.5) continue;
        if (!last) pull(a, b, far * 1.5, 0.05 * (1 - step / steps));
        // Close ones turn away round the bonds between them.
        else if (step < steps - 90) pull(a, b, far * 1.5, Math.min(0.08, 0.012 * (far / now) ** 8));
        else if (now < far) cost += (far - now) ** 2 * 0.02;
      }
      for (const one of p) one[3] = last ? 0 : one[3] * thin;
    }
    if (!best || cost < best.cost - 1e-4) best = { cost, p: p.map((one) => one.slice(0, 3)) };
  }
  const mid = [0, 1, 2].map((k) => best.p.reduce((sum, one) => sum + one[k], 0) / count);
  return best.p.map((one) => one.map((v, k) => v - mid[k]));
}
export const angleOf = (p, a, n, b) => {
  const [u, v] = [a, b].map((k) => p[k].map((value, axis) => value - p[n][axis]));
  return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v))))) / rad;
};
// Where the free pairs of atom n point: as far from its bonds and from each other as can be.
export function freeWays(m, p, n) {
  const many = lonePairs(m, n), near = tableOf(m)[n].map(([k]) => p[k].map((value, axis) => value - p[n][axis])).map((v) => v.map((x) => x / Math.hypot(...v)));
  const ways = Array.from({ length: many }, (_, k) => [Math.cos(k * 2.4 + 1), Math.sin(k * 2.4 + 1), 0.7 - k * 0.6]);
  if (many + near.length < 2) return ways.map((v) => v.map((x) => x / Math.hypot(...v)));
  for (let step = 0; step < 160; step += 1) ways.forEach((way, k) => {
    const push = [0, 0, 0];
    for (const other of [...near, ...ways.filter((_, n2) => n2 !== k)]) { const d = way.map((x, axis) => x - other[axis]), far = Math.max(0.05, Math.hypot(...d)); d.forEach((x, axis) => { push[axis] += x / far ** 3; }); }
    const next = way.map((x, axis) => x + push[axis] * 0.12), size = Math.hypot(...next) || 1;
    ways[k] = next.map((x) => x / size);
  });
  return ways;
}

// All that is on the table, the separate molecules side by side as they are drawn.
export function layout(m) {
  const near = tableOf(m), part = m.atoms.map(() => -1), parts = [];
  m.atoms.forEach((_, start) => {
    if (part[start] >= 0) return;
    const ids = [start];
    part[start] = parts.length;
    for (let n = 0; n < ids.length; n += 1) near[ids[n]].forEach(([k]) => { if (part[k] < 0) { part[k] = parts.length; ids.push(k); } });
    ids.sort((a, b) => a - b);
    const own = { atoms: ids.map((n) => m.atoms[n]), bonds: m.bonds.filter(([a]) => part[a] === parts.length).map(([a, b, order]) => [ids.indexOf(a), ids.indexOf(b), order]) };
    const space = spaceOf(own);
    parts.push({ ids, space, x: own.atoms.reduce((sum, { x }) => sum + x, 0) / ids.length, r: Math.max(0.5, ...space.map(([x]) => Math.abs(x))) + 0.9 });
  });
  const at = [], rows = [];
  // More than four go in a second row.
  const many = Math.max(4, Math.ceil(Math.sqrt(parts.length * 2)));
  parts.sort((a, b) => a.x - b.x).forEach((one, n) => { (rows[Math.floor(n / many)] ??= []).push(one); });
  rows.forEach((row, line) => {
    let x = -row.reduce((sum, { r }) => sum + r, 0);
    for (const { ids, space, r } of row) { ids.forEach((n, k) => { at[n] = [space[k][0] + x + r, space[k][1] + ((rows.length - 1) / 2 - line) * 4, space[k][2]]; }); x += 2 * r; }
  });
  return at;
}
// The angle worth showing: at the chosen atom, else at the one with the most around it.
export function angleSpot(m, pick, at) {
  const near = tableOf(m), fits = (n) => near[n].length > 1;
  const n = pick !== null ? (fits(pick) ? pick : -1) : m.atoms.reduce((best, _, k) => (fits(k) && (best < 0 || near[k].length + lonePairs(m, k) * 1.01 > near[best].length + lonePairs(m, best) * 1.01) ? k : best), -1);
  if (n < 0) return null;
  const [[a], [b]] = near[n];
  return { n, a, b, angle: angleOf(at, a, n, b), ...surroundings(m, n, near) };
}
