// Molecules of non-metals as atoms and the bonds between them, by the school's valence rule.
// atoms: [{ e, x, y }], bonds: [[a, b, order]] with a < b as places in `atoms`.
export const WIDTH = 600;
export const HEIGHT = 310;
export const MOST = 40;
// How many bonds an atom can have: all of them free of charge.
export const valences = { H: [1], C: [4], N: [3], O: [2], F: [1], Cl: [1], Br: [1], S: [2, 4, 6], P: [3, 5] };
export const weightsOf = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, F: 18.998, Cl: 35.45, Br: 79.904, S: 32.06, P: 30.974 };

export const usedBy = (m, n) => m.bonds.reduce((sum, [a, b, order]) => sum + (a === n || b === n ? order : 0), 0);
// Room for more bonds at all, and up to the next value at which the atom is content.
export const roomOf = (m, n) => valences[m.atoms[n].e].at(-1) - usedBy(m, n);
export const openOf = (m, n) => { const used = usedBy(m, n); return (valences[m.atoms[n].e].find((v) => v >= used && v > 0) ?? used) - used; };
const neighbours = (m, n) => m.bonds.filter(([a, b]) => a === n || b === n).map(([a, b]) => (a === n ? b : a));

export function good(m) {
  if (!Array.isArray(m?.atoms) || !Array.isArray(m.bonds) || m.atoms.length > MOST) return false;
  const inside = (value, max) => typeof value === "number" && value >= 0 && value <= max;
  if (!m.atoms.every((atom) => atom && Object.hasOwn(valences, atom.e) && inside(atom.x, WIDTH) && inside(atom.y, HEIGHT))) return false;
  const seen = new Set();
  const fine = m.bonds.every((bond) => {
    if (!Array.isArray(bond)) return false;
    const [a, b, order] = bond;
    const key = `${a}-${b}`;
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || a >= b || b >= m.atoms.length || ![1, 2, 3].includes(order) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return fine && m.atoms.every((_, n) => roomOf(m, n) >= 0);
}

const turn = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
// Where the next atom at `n` looks best: away from the others and from what is drawn already.
function spotAt(m, n, long) {
  const atom = m.atoms[n];
  const near = neighbours(m, n);
  const taken = near.map((one) => (Math.atan2(m.atoms[one].y - atom.y, m.atoms[one].x - atom.x) * 180) / Math.PI);
  const groups = near.length + Math.max(1, openOf(m, n));
  const bent = (atom.e === "O" || atom.e === "S") && groups === 2;
  const cap = bent ? 105 : groups >= 4 ? 90 : groups === 3 ? 120 : 180;
  let best = null;
  for (let angle = 0; angle < 360; angle += 30) {
    const gap = taken.length ? Math.min(...taken.map((one) => turn(one, angle))) : 180;
    const x = atom.x + long * Math.cos((angle * Math.PI) / 180);
    const y = atom.y + long * Math.sin((angle * Math.PI) / 180);
    let score = Math.min(gap, cap) + (bent ? (taken.length || angle !== 30 ? -0.02 * gap : 5) : 0.02 * gap + (angle % 90 ? 0 : 2));
    if (m.atoms.some((other, k) => k !== n && Math.hypot(other.x - x, other.y - y) < 44)) score -= 200;
    if (x < 26 || x > WIDTH - 26 || y < 26 || y > HEIGHT - 26) score -= 400;
    if (!best || score > best.score + 1e-9) best = { score, x: Math.round(x), y: Math.round(y) };
  }
  return { x: Math.min(WIDTH - 20, Math.max(20, best.x)), y: Math.min(HEIGHT - 20, Math.max(20, best.y)) };
}
export const joined = (m, a, b, order = 1) => ({ ...m, bonds: [...m.bonds, [Math.min(a, b), Math.max(a, b), order]] });
export const attached = (m, n, e) => joined({ ...m, atoms: [...m.atoms, { e, ...spotAt(m, n, e === "H" ? 56 : 74) }] }, n, m.atoms.length);
// A free place for an atom that hangs on nothing.
export function placed(m, e) {
  let best = { far: -1 };
  for (let y = 60; y < HEIGHT - 40; y += 40) for (let x = 60; x < WIDTH - 40; x += 40) {
    const far = Math.min(150, ...m.atoms.map((atom) => Math.hypot(atom.x - x, atom.y - y))) - Math.hypot(x - WIDTH / 2, (y - HEIGHT / 2) * 1.5) / 20;
    if (far > best.far) best = { far, x, y };
  }
  return { ...m, atoms: [...m.atoms, { e, x: best.x ?? WIDTH / 2, y: best.y ?? HEIGHT / 2 }] };
}
export const without = (m, n) => ({
  atoms: m.atoms.filter((_, k) => k !== n),
  bonds: m.bonds.filter(([a, b]) => a !== n && b !== n).map(([a, b, order]) => [a > n ? a - 1 : a, b > n ? b - 1 : b, order]),
});
// 1 → 2 → 3 → none, as far as both atoms have room.
export function cycled(m, at) {
  const [a, b, order] = m.bonds[at];
  const more = order < 3 && roomOf(m, a) > 0 && roomOf(m, b) > 0;
  return { ...m, bonds: more ? m.bonds.map((bond, k) => (k === at ? [a, b, order + 1] : bond)) : m.bonds.filter((_, k) => k !== at) };
}
export function filled(m) {
  let next = m;
  m.atoms.forEach((atom, n) => { if (atom.e !== "H") for (let k = openOf(m, n); k > 0 && next.atoms.length < MOST; k -= 1) next = attached(next, n, "H"); });
  return next;
}

// The separate molecules, each as its own { atoms, bonds }.
export function partsOf(m) {
  const mark = m.atoms.map(() => -1);
  let count = 0;
  m.atoms.forEach((_, start) => {
    if (mark[start] >= 0) return;
    const todo = [start];
    mark[start] = count;
    while (todo.length) neighbours(m, todo.pop()).forEach((n) => { if (mark[n] < 0) { mark[n] = count; todo.push(n); } });
    count += 1;
  });
  return Array.from({ length: count }, (_, part) => {
    const places = m.atoms.map((_, n) => n).filter((n) => mark[n] === part);
    return { atoms: places.map((n) => m.atoms[n]), bonds: m.bonds.filter(([a]) => mark[a] === part).map(([a, b, order]) => [places.indexOf(a), places.indexOf(b), order]) };
  });
}
export const complete = (m) => m.atoms.length > 1 && m.atoms.every((_, n) => openOf(m, n) === 0);
export function countOf(m) {
  const count = {};
  m.atoms.forEach(({ e }) => { count[e] = (count[e] ?? 0) + 1; });
  return count;
}
const small = (n) => (n > 1 ? String(n).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]) : "");
// Carbon, hydrogen, then the others by letter.
export const formulaOf = (m) => Object.entries(countOf(m)).sort(([a], [b]) => { const rank = (e) => (e === "C" ? "0" : e === "H" ? "1" : `2${e}`); return rank(a) < rank(b) ? -1 : 1; }).map(([e, n]) => e + small(n)).join("");
export const massOf = (m) => m.atoms.reduce((sum, { e }) => sum + weightsOf[e], 0);

// The same atoms joined in the same way, wherever they are drawn?
export function same(a, b) {
  if (a.atoms.length !== b.atoms.length || a.bonds.length !== b.bonds.length) return false;
  const table = (m) => { const t = m.atoms.map(() => new Map()); m.bonds.forEach(([p, q, order]) => { t[p].set(q, order); t[q].set(p, order); }); return t; };
  const [ta, tb] = [table(a), table(b)];
  const kind = (m, t) => m.atoms.map(({ e }, n) => `${e}:${[...t[n]].map(([k, order]) => m.atoms[k].e + order).sort().join()}`);
  const [ka, kb] = [kind(a, ta), kind(b, tb)];
  if ([...ka].sort().join("|") !== [...kb].sort().join("|")) return false;
  const to = Array(a.atoms.length).fill(-1);
  const used = new Set();
  const match = (n) => {
    if (n === to.length) return true;
    for (let k = 0; k < to.length; k += 1) {
      if (used.has(k) || ka[n] !== kb[k] || ![...ta[n]].every(([p, order]) => to[p] < 0 || tb[k].get(to[p]) === order)) continue;
      to[n] = k; used.add(k);
      if (match(n + 1)) return true;
      to[n] = -1; used.delete(k);
    }
    return false;
  };
  return match(0);
}

// id, formula, names, the heavy atoms "element x y" in bond lengths, and their bonds;
// the hydrogens are added by the valence rule.
const ring = (r) => Array.from({ length: 6 }, (_, n) => `C ${(r * Math.cos(((n * 60) * Math.PI) / 180)).toFixed(3)} ${(r * Math.sin(((n * 60) * Math.PI) / 180)).toFixed(3)}`).join(",");
const rows = [
  ["hydrogen", "H₂", "Hidrojen", "Hydrogen", "H 0 0,H 1 0", "0-1"], ["oxygen", "O₂", "Oksijen", "Oxygen", "O 0 0,O 1 0", "0=1"], ["nitrogen", "N₂", "Azot", "Nitrogen", "N 0 0,N 1 0", "0#1"], ["chlorine", "Cl₂", "Klor", "Chlorine", "Cl 0 0,Cl 1 0", "0-1"],
  ["water", "H₂O", "Su", "Water", "O 0 0", ""], ["peroxide", "H₂O₂", "Hidrojen Peroksit", "Hydrogen Peroxide", "O 0 0,O 1 0", "0-1"], ["co2", "CO₂", "Karbondioksit", "Carbon Dioxide", "O 0 0,C 1 0,O 2 0", "0=1,1=2"],
  ["ammonia", "NH₃", "Amonyak", "Ammonia", "N 0 0", ""], ["hcl", "HCl", "Hidrojen Klorür", "Hydrogen Chloride", "Cl 0 0", ""], ["hf", "HF", "Hidrojen Florür", "Hydrogen Fluoride", "F 0 0", ""], ["hbr", "HBr", "Hidrojen Bromür", "Hydrogen Bromide", "Br 0 0", ""], ["h2s", "H₂S", "Hidrojen Sülfür", "Hydrogen Sulfide", "S 0 0", ""], ["phosphine", "PH₃", "Fosfin", "Phosphine", "P 0 0", ""],
  ["methane", "CH₄", "Metan", "Methane", "C 0 0", ""], ["ethane", "C₂H₆", "Etan", "Ethane", "C 0 0,C 1 0", "0-1"], ["ethene", "C₂H₄", "Eten (Etilen)", "Ethene (Ethylene)", "C 0 0,C 1 0", "0=1"], ["ethyne", "C₂H₂", "Etin (Asetilen)", "Ethyne (Acetylene)", "C 0 0,C 1 0", "0#1"],
  ["propane", "C₃H₈", "Propan", "Propane", "C 0 0,C 1 0,C 2 0", "0-1,1-2"], ["butane", "C₄H₁₀", "Bütan", "Butane", "C 0 0,C 1 0,C 2 0,C 3 0", "0-1,1-2,2-3"], ["isobutane", "C₄H₁₀", "İzobütan", "Isobutane", "C 0 0,C 1.2 0,C 2.4 0,C 1.2 1.2", "0-1,1-2,1-3"],
  ["benzene", "C₆H₆", "Benzen", "Benzene", ring(1), "0=1,1-2,2=3,3-4,4=5,0-5"], ["cyclohexane", "C₆H₁₂", "Siklohekzan", "Cyclohexane", ring(1.35), "0-1,1-2,2-3,3-4,4-5,0-5"],
  ["methanol", "CH₃OH", "Metanol", "Methanol", "C 0 0,O 1 0", "0-1"], ["ethanol", "C₂H₅OH", "Etanol (Etil Alkol)", "Ethanol (Ethyl Alcohol)", "C 0 0,C 1 0,O 2 0", "0-1,1-2"], ["ether", "CH₃OCH₃", "Dimetil Eter", "Dimethyl Ether", "C 0 0,O 1 0,C 2 0", "0-1,1-2"],
  ["methanal", "CH₂O", "Metanal (Formaldehit)", "Methanal (Formaldehyde)", "C 0 0,O 0 -1", "0=1"], ["acetone", "C₃H₆O", "Aseton (Propanon)", "Acetone (Propanone)", "C 0 0,C 1 0,C 2 0,O 1 -1", "0-1,1-2,1=3"],
  ["formic", "HCOOH", "Formik Asit (Karınca Asidi)", "Formic Acid", "C 0 0,O 0 -1,O 1 0", "0=1,0-2"], ["acetic", "CH₃COOH", "Asetik Asit (Sirke Asidi)", "Acetic Acid", "C 0 0,C 1 0,O 1 -1,O 2 0", "0-1,1=2,1-3"], ["urea", "CO(NH₂)₂", "Üre", "Urea", "C 1 0,O 1 -1,N 0 0,N 2 0", "0=1,0-2,0-3"], ["glycine", "C₂H₅NO₂", "Glisin", "Glycine", "N 0 0,C 1 0,C 2 0,O 2 -1,O 3 0", "0-1,1-2,2=3,2-4"],
  ["hcn", "HCN", "Hidrojen Siyanür", "Hydrogen Cyanide", "C 0 0,N 1 0", "0#1"], ["so2", "SO₂", "Kükürt Dioksit", "Sulfur Dioxide", "O -0.866 0.5,S 0 0,O 0.866 0.5", "0=1,1=2"], ["so3", "SO₃", "Kükürt Trioksit", "Sulfur Trioxide", "S 0 0,O 0 -1,O -0.866 0.5,O 0.866 0.5", "0=1,0=2,0=3"], ["sulfuric", "H₂SO₄", "Sülfürik Asit", "Sulfuric Acid", "S 0 0,O 0 -1,O 0 1,O -1 0,O 1 0", "0=1,0=2,0-3,0-4"], ["phosphoric", "H₃PO₄", "Fosforik Asit", "Phosphoric Acid", "P 0 0,O 0 -1,O 0 1,O -1 0,O 1 0", "0=1,0-2,0-3,0-4"],
  ["chloromethane", "CH₃Cl", "Klorometan", "Chloromethane", "C 0 0,Cl 1 0", "0-1"], ["tetrachloromethane", "CCl₄", "Karbon Tetraklorür", "Carbon Tetrachloride", "C 0 0,Cl 1 0,Cl -1 0,Cl 0 1,Cl 0 -1", "0-1,0-2,0-3,0-4"], ["cs2", "CS₂", "Karbon Disülfür", "Carbon Disulfide", "S 0 0,C 1 0,S 2 0", "0=1,1=2"],
];
const LONG = 76;
function build(atomText, bondText) {
  const atoms = atomText.split(",").map((text) => { const [e, x, y] = text.split(" "); return { e, x: Number(x) * LONG, y: Number(y) * LONG }; });
  const [cx, cy] = ["x", "y"].map((key) => (Math.min(...atoms.map((a) => a[key])) + Math.max(...atoms.map((a) => a[key]))) / 2);
  const bonds = bondText ? bondText.split(",").map((text) => { const [, a, kind, b] = text.match(/(\d)([-=#])(\d)/); return [Number(a), Number(b), "-=#".indexOf(kind) + 1]; }) : [];
  return filled({ atoms: atoms.map((a) => ({ e: a.e, x: Math.round(a.x - cx + WIDTH / 2), y: Math.round(a.y - cy + HEIGHT / 2) })), bonds });
}
export const molecules = rows.map(([id, formula, tr, en, atoms, bonds]) => ({ id, formula, tr, en, ...build(atoms, bonds) }));
export const recognise = (m) => molecules.find((one) => same(one, m)) ?? null;
// Nice ones to be asked to build.
export const tasks = ["water", "co2", "ammonia", "methane", "oxygen", "nitrogen", "hcl", "ethane", "ethene", "ethyne", "propane", "methanol", "ethanol", "ether", "peroxide", "acetic", "butane", "isobutane", "benzene"];
