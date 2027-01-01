// Electronegativity after Pauling.
export const pauling = { H: 2.2, C: 2.55, N: 3.04, O: 3.44, Na: 0.93, Mg: 1.31, Cl: 3.16, Ca: 1 };
export const valence = { H: 1, C: 4, N: 5, O: 6, Na: 1, Mg: 2, Cl: 7, Ca: 2 };
const shellOf = (e) => (e === "H" ? 36 : 50);
// Ionic: the metal, and the non-metals with the side they stand on. Covalent: the atoms
// around the middle one as [element, direction in degrees, pairs shared], then the directions of
// the lone pairs of the middle one. Directions: 0 is right, 90 is down.
export const bonds = {
  NaCl: { metal: "Na", non: "Cl", sides: [0] }, MgO: { metal: "Mg", non: "O", sides: [0] }, CaCl2: { metal: "Ca", non: "Cl", sides: [180, 0] },
  H2: { mid: "H", around: [["H", 0, 1]], lone: [] }, Cl2: { mid: "Cl", around: [["Cl", 0, 1]], lone: [90, 180, 270] }, O2: { mid: "O", around: [["O", 0, 2]], lone: [130, 230] }, N2: { mid: "N", around: [["N", 0, 3]], lone: [180] },
  HCl: { mid: "Cl", around: [["H", 0, 1]], lone: [90, 180, 270] }, H2O: { mid: "O", around: [["H", 142, 1], ["H", 38, 1]], lone: [235, 305] }, NH3: { mid: "N", around: [["H", 155, 1], ["H", 25, 1], ["H", 90, 1]], lone: [270] },
  CH4: { mid: "C", around: [["H", 0, 1], ["H", 90, 1], ["H", 180, 1], ["H", 270, 1]], lone: [] }, CO2: { mid: "C", around: [["O", 180, 2], ["O", 0, 2]], lone: [] },
};
export const isIonic = (id) => Boolean(bonds[id].metal);
export const gapOf = (id) => { const one = bonds[id]; return one.metal ? pauling[one.non] - pauling[one.metal] : Math.abs(pauling[one.mid] - pauling[one.around[0][0]]); };
// The usual school limits; nature knows no sharp ones.
export const typeOf = (id) => (isIonic(id) ? "ionic" : gapOf(id) < 0.4 ? "nonpolar" : "polar");
const turned = (deg, far) => [Math.cos((deg * Math.PI) / 180) * far, Math.sin((deg * Math.PI) / 180) * far];
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// Atoms and electrons, [x, y] from the middle. near: 0 apart, 1 at their place; given: 0 to 1, electrons
// handed over or shared.
export function pictureOf(id, near, given) {
  const one = bonds[id];
  const atoms = [];
  const electrons = [];
  if (one.metal) {
    const many = valence[one.metal];
    const each = many / one.sides.length;
    const metal = { e: one.metal, at: [one.sides.length > 1 ? 0 : -78 + 14 * near, 0], r: 50, empty: given, charge: many };
    atoms.push(metal);
    one.sides.forEach((side) => {
      const away = one.sides.length > 1 ? 142 - 22 * near : 78 - 14 * near;
      const at = [side ? -away : away, 0];
      atoms.push({ e: one.non, at, r: 50, charge: -each, empty: 0 });
      const gaps = each === 2 ? [side + 180 - 14, side + 180 + 14] : [side + 180 + 14];
      // Eight places in four pairs; those open are on the metal's side.
      const places = [0, 90, 180, 270].flatMap((deg) => [deg - 14, deg + 14]).filter((deg) => !gaps.some((gap) => Math.abs(((gap - deg + 540) % 360) - 180) < 2));
      places.forEach((deg) => { const [x, y] = turned(deg, 50); electrons.push({ at: [at[0] + x, at[1] + y], of: one.non }); });
      gaps.forEach((gap, n) => {
        const from = turned(side + (gaps.length > 1 ? (n ? -26 : 26) : 0), 50);
        const [x, y] = turned(gap, 50);
        const way = mix([metal.at[0] + from[0], from[1]], [at[0] + x, at[1] + y], given);
        electrons.push({ at: [way[0], way[1] - Math.sin(given * Math.PI) * 34 * (n ? -1 : 1)], of: one.metal, moved: true });
      });
    });
    return { atoms, electrons };
  }
  const r = shellOf(one.mid);
  // Two atoms stand around the middle of the picture.
  const shift = one.around.length === 1 ? -(r + shellOf(one.around[0][0]) - 24) / 2 - 22 * (1 - near) : 0;
  const mid = [shift, one.mid === "O" && one.around.length === 2 ? -26 : one.mid === "N" && one.around.length === 3 ? -28 : 0];
  atoms.push({ e: one.mid, at: mid, r });
  const pair = (at, deg, far, of) => [-10, 10].forEach((by) => { const [x, y] = turned(deg + by, far); electrons.push({ at: [at[0] + x, at[1] + y], of }); });
  one.lone.forEach((deg) => pair(mid, deg, r, one.mid));
  one.around.forEach(([e, deg, pairs]) => {
    const own = shellOf(e);
    const far = r + own - 24 + 44 * (1 - near);
    const [x, y] = turned(deg, far);
    const at = [mid[0] + x, mid[1] + y];
    atoms.push({ e, at, r: own });
    const middle = turned(deg, r - 12);
    for (let n = 0; n < pairs; n += 1) {
      const off = (n - (pairs - 1) / 2) * 17;
      const side = turned(deg + 90, off);
      const half = turned(deg, 6);
      const [ax, ay] = turned(deg + (off / r) * 57.3, r);
      const [bx, by] = turned(deg + 180 - (off / own) * 57.3, own);
      const shared = [mid[0] + middle[0] + side[0], mid[1] + middle[1] + side[1]];
      electrons.push({ at: mix([mid[0] + ax, mid[1] + ay], [shared[0] - half[0], shared[1] - half[1]], given), of: one.mid, moved: true }, { at: mix([at[0] + bx, at[1] + by], [shared[0] + half[0], shared[1] + half[1]], given), of: e, moved: true, second: true });
    }
    const left = (valence[e] - pairs) / 2;
    for (let n = 0; n < left; n += 1) pair(at, deg + (left === 1 ? 0 : left === 2 ? [-55, 55][n] : [-90, 0, 90][n]), own, e);
  });
  return { atoms, electrons };
}

// A piece of the crystal: ions where they stand (in ångström, around the middle), and which are
// neighbours. NaCl and MgO: the rock salt cell; CaCl₂: its own cell, two deep.
const ionRadius = { Na: 1.02, Cl: 1.81, Mg: 0.72, O: 1.4, Ca: 1.0 };
export function latticeOf(id) {
  const { metal, non } = bonds[id], atoms = [];
  if (id === "CaCl2") {
    const [a, b, c, x, y] = [6.26, 6.43, 4.17, 0.275, 0.325], list = [];
    for (let i = -1; i <= 2; i += 1) for (let j = -1; j <= 2; j += 1) for (let k = -1; k <= 3; k += 1) {
      for (const [e, u, v, w] of [[metal, 0, 0, 0], [metal, 0.5, 0.5, 0.5], [non, x, y, 0], [non, -x, -y, 0], [non, 0.5 + x, 0.5 - y, 0.5], [non, 0.5 - x, 0.5 + y, 0.5]]) list.push({ e, at: [(i + u - 0.5) * a, (j + v - 0.5) * b, (k + w - 1) * c] });
    }
    const held = list.filter(({ e, at }) => e === metal && Math.abs(at[0]) < a * 0.51 && Math.abs(at[1]) < b * 0.51 && Math.abs(at[2]) < c * 1.01);
    atoms.push(...held, ...list.filter(({ e, at }) => e === non && held.some((one) => Math.hypot(at[0], at[1]) < a * 0.62 && Math.hypot(...at.map((v, d) => v - one.at[d])) < 2.95)));
  } else {
    const step = { NaCl: 5.64, MgO: 4.21 }[id] / 2;
    for (let i = -1; i <= 1; i += 1) for (let j = -1; j <= 1; j += 1) for (let k = -1; k <= 1; k += 1) atoms.push({ e: (i + j + k) % 2 ? metal : non, at: [i * step, j * step, k * step] });
  }
  const long = { NaCl: 2.9, MgO: 2.2, CaCl2: 2.95 }[id], ties = [];
  atoms.forEach((p, i) => atoms.forEach((q, k) => { if (k < i && p.e !== q.e && Math.hypot(...p.at.map((v, d) => v - q.at[d])) < long) ties.push([k, i]); }));
  return { atoms: atoms.map((one) => ({ ...one, r: ionRadius[one.e] })), ties };
}
// Light and dark colour of each element here.
export const looks = { H: ["#f8fafc", "#64748b"], C: ["#cbd5e1", "#1e293b"], N: ["#bfdbfe", "#1d4ed8"], O: ["#fecaca", "#dc2626"], Na: ["#ddd6fe", "#7c3aed"], Mg: ["#d9f99d", "#4d7c0f"], Cl: ["#bbf7d0", "#15803d"], Ca: ["#fde68a", "#b45309"] };
