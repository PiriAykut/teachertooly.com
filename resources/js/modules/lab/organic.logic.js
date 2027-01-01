// A chain of carbons: { bonds: [order between n and n+1], subs: [[what hangs on carbon n]], cis }.
// O is a double-bonded oxygen: at the end CHO, inside CO, together with OH the acid group COOH.
export const LONGEST = 10;
const ORDER = ["O", "OH", "NH2", "Me", "Et", "F", "Cl", "Br", "I"];
const halogens = ["F", "Cl", "Br", "I"];
const sum = (list) => list.reduce((a, b) => a + b, 0);
export const around = (m, k) => [m.bonds[k - 1] ?? 0, m.bonds[k] ?? 0];
export const roomAt = (m, k) => 4 - sum(around(m, k)) - sum(m.subs[k].map((g) => (g === "O" ? 2 : 1)));
const isEnd = (m, k) => k === 0 || k === m.subs.length - 1;
const multiple = (m, k) => around(m, k).some((order) => order > 1);
// What stays nameable, stable and with the longest chain being the chain that is drawn.
function fits(m, k, g) {
  const here = m.subs[k], room = roomAt(m, k), n = m.subs.length;
  const hetero = here.some((one) => one !== "Me" && one !== "Et");
  if (sum(m.subs.map((list) => list.length)) >= 8) return false;
  if (g === "O") return !here.length && !multiple(m, k) && room >= 2;
  if (g === "OH" && here.length === 1 && here[0] === "O" && isEnd(m, k)) return true;
  if (g === "OH" || g === "NH2") return room > 0 && !hetero && !multiple(m, k);
  if (halogens.includes(g)) return room > 0 && !here.some((one) => ["O", "OH", "NH2"].includes(one));
  if (g === "Me") return room > 0 && !isEnd(m, k);
  return g === "Et" && room > 0 && k >= 2 && n - 1 - k >= 2;
}
const put = (m, k, g) => ({ ...m, subs: m.subs.map((list, n) => (n === k ? [...list, g].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)) : list)) });
export const groups = ["OH", "COOH", "CHO", "CO", "NH2", "F", "Cl", "Br", "I", "Me", "Et"];
// The molecule with a group on carbon k, or null when there is no room for it.
export function withGroup(m, k, group) {
  if (group === "CO") return !isEnd(m, k) && fits(m, k, "O") ? put(m, k, "O") : null;
  if (group === "CHO") return isEnd(m, k) && fits(m, k, "O") ? put(m, k, "O") : null;
  if (group === "COOH") { const half = isEnd(m, k) && fits(m, k, "O") ? put(m, k, "O") : null; return half && fits(half, k, "OH") ? put(half, k, "OH") : null; }
  return groups.includes(group) && fits(m, k, group) ? put(m, k, group) : null;
}
function bondFits(m, n, order) {
  if (order === 1) return true;
  const more = order - m.bonds[n];
  return [n, n + 1].every((k) => roomAt(m, k) >= more && !m.subs[k].some((g) => ["O", "OH", "NH2"].includes(g))) && (m.bonds[n - 1] ?? 1) === 1 && (m.bonds[n + 1] ?? 1) === 1;
}
export const withBond = (m, n, order) => (m.bonds[n] !== order && bondFits(m, n, order) ? { ...m, bonds: m.bonds.map((old, at) => (at === n ? order : old)) } : null);
export const nextBond = (m, n) => [1, 2].map((step) => withBond(m, n, ((m.bonds[n] - 1 + step) % 3) + 1)).find(Boolean) ?? m;
export const plain = (n) => ({ bonds: Array(n - 1).fill(1), subs: Array.from({ length: n }, () => []), cis: false });
// Built again piece by piece: what no longer fits is left out.
export function tidy(m) {
  let out = { ...plain(m.subs.length), cis: m.cis };
  m.bonds.forEach((order, n) => { if (order > 1) out = withBond(out, n, order) ?? out; });
  m.subs.forEach((list, k) => [...list].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).forEach((g) => { if (ORDER.includes(g) && fits(out, k, g)) out = put(out, k, g); }));
  return out;
}
// Longer or shorter; a group that must stand at the end stays there.
export function resized(m, n) {
  let { bonds, subs } = m;
  while (subs.length !== n) {
    const last = subs.length - 1;
    const kept = subs[last].includes("O") && last > 0;
    const at = kept ? last : last + 1;
    if (subs.length < n) { subs = [...subs.slice(0, at), [], ...subs.slice(at)]; bonds = kept ? [...bonds.slice(0, -1), bonds[last - 1], 1] : [...bonds, 1]; } else { subs = subs.filter((_, k) => k !== at - 1); bonds = bonds.slice(0, -1); }
  }
  return tidy({ ...m, bonds, subs });
}
export const good = (m) => Array.isArray(m.subs) && m.subs.length >= 1 && m.subs.length <= LONGEST && Array.isArray(m.bonds) && m.bonds.length === m.subs.length - 1 && m.bonds.every((one) => [1, 2, 3].includes(one))
  && m.subs.every((list) => Array.isArray(list) && list.every((g) => ORDER.includes(g))) && typeof m.cis === "boolean" && JSON.stringify(tidy(m)) === JSON.stringify({ bonds: m.bonds, subs: m.subs, cis: m.cis });

// The one double bond that has a cis and a trans form with one H on each side, or -1.
export function turnable(m) {
  const found = m.bonds.map((order, n) => n).filter((n) => m.bonds[n] === 2 && roomAt(m, n) === 1 && roomAt(m, n + 1) === 1);
  return found.length === 1 ? found[0] : -1;
}

// --- The name --------------------------------------------------------------
const words = {
  tr: { roots: ["met", "et", "prop", "büt", "pent", "hekz", "hept", "okt", "non", "dek"], times: ["", "", "di", "tri", "tetra", "penta", "hekza", "hepta", "okta"], F: "floro", Cl: "kloro", Br: "bromo", I: "iyodo", OH: "hidroksi", NH2: "amino", O: "okso", Me: "metil", Et: "etil", acid: "oik asit", alde: "al", keto: "on", alco: "ol", amin: "amin" },
  en: { roots: ["meth", "eth", "prop", "but", "pent", "hex", "hept", "oct", "non", "dec"], times: ["", "", "di", "tri", "tetra", "penta", "hexa", "hepta", "octa"], F: "fluoro", Cl: "chloro", Br: "bromo", I: "iodo", OH: "hydroxy", NH2: "amino", O: "oxo", Me: "methyl", Et: "ethyl", acid: "oic acid", alde: "al", keto: "one", alco: "ol", amin: "amine" },
};
export function classOf(m) {
  const has = (test) => m.subs.some((list, k) => test(list, k));
  if (has((list) => list.includes("O") && list.includes("OH"))) return "acid";
  if (has((list, k) => list.includes("O") && isEnd(m, k))) return "alde";
  if (has((list) => list.includes("O"))) return "keto";
  if (has((list) => list.includes("OH"))) return "alco";
  if (has((list) => list.includes("NH2"))) return "amin";
  if (m.bonds.some((order) => order > 1)) return m.bonds.includes(3) ? (m.bonds.includes(2) ? "enyne" : "alkyne") : "alkene";
  return has((list) => list.some((g) => halogens.includes(g))) ? "halo" : "alkane";
}
const less = (a, b) => { for (let n = 0; n < Math.min(a.length, b.length); n += 1) if (a[n] !== b[n]) return a[n] - b[n]; return a.length - b.length; };
const up = (list) => [...list].sort((a, b) => a - b);

// { name, numbers: the number of each carbon as drawn from the left }
export function named(m, lang = "en") {
  const t = words[lang], n = m.subs.length, kind = classOf(m);
  const read = (back) => {
    const no = (k) => (back ? n - k : k + 1);
    const main = [], prefixes = {}, double = [], triple = [];
    m.bonds.forEach((order, k) => { if (order > 1) (order === 2 ? double : triple).push(back ? n - 1 - k : k + 1); });
    m.subs.forEach((list, k) => {
      const acid = list.includes("O") && list.includes("OH");
      const top = kind === "acid" ? acid : kind === "alde" ? list.includes("O") && isEnd(m, k) : null;
      if (top) { main.push(no(k)); return; }
      for (const g of list) {
        if ((kind === "keto" && g === "O") || (kind === "alco" && g === "OH") || (kind === "amin" && g === "NH2")) main.push(no(k));
        else (prefixes[g] ??= []).push(no(k));
      }
    });
    const sorted = Object.keys(prefixes).sort((a, b) => t[a].localeCompare(t[b], lang)).map((g) => [g, up(prefixes[g])]);
    return { no, main: up(main), double: up(double), triple: up(triple), prefixes: sorted, all: up(sorted.flatMap(([, list]) => list)) };
  };
  const [a, b] = [read(false), read(true)];
  const order = less(a.main, b.main) || less(up([...a.double, ...a.triple]), up([...b.double, ...b.triple])) || less(a.double, b.double) || less(a.all, b.all) || less(a.prefixes.flatMap(([, list]) => list), b.prefixes.flatMap(([, list]) => list));
  const { no, main, double, triple, prefixes, all } = order > 0 ? b : a;
  const many = double.length + triple.length;
  const ending = ["acid", "alde"].includes(kind);
  // Numbers that say nothing are left out: ethanol, propene, chloroethane, dichloromethane.
  const shown = { main: main.length > 0 && !ending && n > 1, many: many > 0 && n > 2, pre: n > 1 };
  if (n === 2 && !all.length && main.length === 1) shown.main = false;
  if (n === 3 && kind === "keto" && !all.length) shown.main = false;
  if (n === 3 && many === 1 && !all.length && !main.length) shown.many = false;
  if (n === 2 && all.length === 1 && !main.length) shown.pre = false;
  let start = prefixes.map(([g, list]) => `${shown.pre ? `${list.join()}-` : ""}${t.times[list.length]}${t[g]}`).join("-");
  const root = t.roots[n - 1];
  const tail = main.length ? t.times[main.length] + t[kind] : "";
  const multi = (list, ending2) => t.times[list.length] + ending2;
  let body;
  if (lang === "tr") {
    // School names: 1-büten, 2-bütanol, 3-büten-2-ol, 1,3-bütadien.
    const first = double.length ? double : triple;
    body = many ? `${shown.many ? `${first.join()}-` : ""}${root}${first.length > 1 ? "a" : ""}${multi(first, double.length ? "en" : "in")}${double.length && triple.length ? `-${triple.join()}-${multi(triple, "in")}` : ""}${tail ? (shown.main ? `-${main.join()}-` : "") + tail : ""}`
      : `${shown.main ? `${main.join()}-` : ""}${root}an${tail}`;
  } else {
    const parts = [double.length && `${shown.many ? `-${double.join()}-` : ""}${multi(double, "en")}`, triple.length && `${shown.many ? `-${triple.join()}-` : ""}${multi(triple, "yn")}`].filter(Boolean);
    const a2 = (double.length || triple.length) > 1 ? "a" : "";
    body = `${root}${many ? a2 + parts.join("") : "an"}${!tail || /^[^aeiou]/.test(tail) ? "e" : ""}${tail && shown.main ? `-${main.join()}-` : ""}${tail}`;
  }
  if (start && /^\d/.test(body)) start += "-";
  const form = turnable(m) >= 0 ? (m.cis ? "cis-" : "trans-") : "";
  return { name: form + start + body, numbers: m.subs.map((_, k) => no(k)) };
}

// --- Atoms -------------------------------------------------------------------
const masses = { C: 12.011, H: 1.008, O: 15.999, N: 14.007, F: 18.998, Cl: 35.45, Br: 79.904, I: 126.904 };
// Every atom: { e, kids: [[atom, order]], k: its carbon } as a tree from the first carbon.
function tree(m) {
  const atom = (e, k, kids = []) => ({ e, k, kids });
  const H = (count, k) => Array.from({ length: count }, () => [atom("H", k), 1]);
  const part = { O: (k) => [atom("O", k), 2], OH: (k) => [atom("O", k, H(1, k)), 1], NH2: (k) => [atom("N", k, H(2, k)), 1], Me: (k) => [atom("C", k, H(3, k)), 1], Et: (k) => [atom("C", k, [[atom("C", k, H(3, k)), 1], ...H(2, k)]), 1] };
  const carbons = m.subs.map((list, k) => atom("C", k, [...list.map((g) => part[g]?.(k) ?? [atom(g, k), 1]), ...H(roomAt(m, k), k)]));
  // Ethyl groups turn on their own bond: after those of the chain, two places for each carbon.
  carbons.forEach((one, k) => { let n = 0; for (const [kid] of one.kids) if (kid.e === "C" && kid.kids.some(([far]) => far.e === "C")) { kid.spin = m.bonds.length + k * 2 + n; n += 1; } });
  carbons.forEach((one, k) => { one.main = true; if (carbons[k + 1]) one.kids.unshift([carbons[k + 1], m.bonds[k], k]); });
  return carbons[0];
}
export function counts(m) {
  const out = {};
  (function go(one) { out[one.e] = (out[one.e] ?? 0) + 1; one.kids.forEach(([kid]) => go(kid)); }(tree(m)));
  return out;
}
export const formula = (m) => { const all = counts(m); return ["C", "H", ...Object.keys(all).filter((e) => e !== "C" && e !== "H").sort()].filter((e) => all[e]).map((e) => e + (all[e] > 1 ? all[e] : "")).join(""); };
export const mass = (m) => sum(Object.entries(counts(m)).map(([e, n]) => masses[e] * n));

// --- The shape: lengths in ångström, angles by the number of directions (109.5°, 120°, 180°) ---
const lengths = { CC1: 1.54, CC2: 1.34, CC3: 1.2, CH1: 1.09, CO1: 1.43, CO2: 1.21, OH1: 0.96, CN1: 1.47, NH1: 1.01, CF1: 1.35, CCl1: 1.77, CBr1: 1.94, CI1: 2.14 };
const add = (a, b, k = 1) => a.map((v, n) => v + b[n] * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const RAD = Math.PI / 180;
function built(m, twist) {
  const atoms = [], bonds = [];
  const first = tree(m);
  const swap = turnable(m) >= 0 && m.cis ? turnable(m) : -1;
  const put3 = (one, at) => { one.id = atoms.length; one.at = at; atoms.push({ e: one.e, at, k: one.k, main: Boolean(one.main) }); };
  const order = (one, back) => Math.max(back, ...one.kids.map(([, n]) => n));
  // kids of `one`, which hangs at `from`; `side`: across the bond, where the neighbour of `from` is.
  const spread = (one, from, kids, side, cis) => {
    const axis = unit(add(one.at, from.at, -1));
    const back = add(from.at, one.at, -1);
    const sp = kids.length + 1 - (one.e === "O" || one.e === "N" ? -2 : 0);
    const flat = one.e === "C" && kids.length === 2, line = one.e === "C" && kids.length === 1;
    const lean = (line ? 0 : flat ? 60 : one.e === "O" ? 71.5 : one.e === "N" ? 73 : sp ? 70.53 : 0) * RAD;
    const away = side.map((v) => -v), third = cross(axis, away);
    const own = flat || line ? 0 : one.main && from.main ? twist[Math.min(one.k, from.k)] : twist[one.spin] ?? 0;
    const turns = flat ? (cis ? [180, 0] : [0, 180]) : [own, own + 120, own + 240];
    kids.forEach(([kid, n, bond], slot) => {
      const turn = turns[slot] * RAD;
      const across = add(away.map((v) => v * Math.cos(turn)), third, Math.sin(turn));
      const way = add(axis.map((v) => v * Math.cos(lean)), across, Math.sin(lean));
      const long = lengths[`${[one.e, kid.e].join("")}${n}`] ?? 1.5;
      put3(kid, add(one.at, way, one.e === "C" && kid.e === "O" && n === 1 && order(one, 1) === 2 ? 1.34 : long));
      bonds.push({ a: one.id, b: kid.id, order: n, bond, flat: cross(way, side) });
      const next = line ? side : unit(add(back, way, -dot(back, way)));
      if (kid.kids.length) spread(kid, one, kid.kids, next, bond === swap && bond !== undefined);
    });
  };
  const [[second, n, bond], ...rest] = first.kids;
  put3(first, [0, 0, 0]);
  put3(second, [lengths[`C${second.e}${n}`], 0, 0]);
  bonds.push({ a: 0, b: 1, order: n, bond, flat: [0, 0, 1] });
  const step = (order(first, 1) < 3 ? 1 : 0);
  spread(first, second, rest, [0, -1, 0]);
  if (second.kids.length) spread(second, first, second.kids, [0, step || 1, 0], bond === swap && bond !== undefined);
  // The plane of a multiple bond, in which its parts do not lie.
  for (const one of bonds) { const way = unit(add(atoms[one.b].at, atoms[one.a].at, -1)); one.up = unit(Math.hypot(...one.flat) > 0.01 ? cross(one.flat, way) : cross(way, [0, 0, 1])); delete one.flat; }
  return { atoms, bonds };
}
// Laid along the x axis with its middle at 0. wide, high: how much room it takes.
function laid({ atoms, bonds }) {
  const main = atoms.filter((one) => one.main);
  const x = unit(main.length > 1 ? add(main.at(-1).at, main[0].at, -1) : [1, 0, 0]);
  const z = unit(cross(x, Math.abs(x[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), y = cross(z, x);
  const turned = (v) => [dot(v, x), dot(v, y), dot(v, z)];
  const at = atoms.map((one) => turned(one.at));
  const low = [0, 1, 2].map((k) => Math.min(...at.map((v) => v[k]))), high = [0, 1, 2].map((k) => Math.max(...at.map((v) => v[k])));
  return { atoms: atoms.map((one, n) => ({ ...one, at: at[n].map((v, k) => v - (low[k] + high[k]) / 2) })), bonds: bonds.map((one) => ({ ...one, up: turned(one.up) })), wide: high[0] - low[0], high: Math.hypot(high[1] - low[1], (high[2] - low[2]) * 0.5) };
}
// Pairs of atoms that are neither bound nor at the same atom, with the room they want.
function strangers({ atoms, bonds }) {
  const links = atoms.map(() => []);
  for (const { a, b } of bonds) { links[a].push(b); links[b].push(a); }
  const out = [];
  for (let a = 0; a < atoms.length; a += 1) for (let b = a + 1; b < atoms.length; b += 1) if (!links[a].includes(b) && !links[a].some((n) => links[n].includes(b))) out.push([a, b, atoms[a].e === "H" && atoms[b].e === "H" ? 2 : 2.4]);
  return out;
}
const press = ({ atoms }, pairs) => {
  let all = 0;
  for (const [a, b, wanted] of pairs) { const [p, q] = [atoms[a].at, atoms[b].at]; const far = Math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2); if (far < wanted) all += (wanted - far) ** 2; }
  return all;
};
// The chain lies in a zigzag; where branches would be in each other it turns, as real ones do.
export function shape(m) {
  let twist = Array(m.bonds.length + m.subs.length * 2).fill(0);
  let best = built(m, twist);
  const pairs = strangers(best);
  const moving = twist.map((_, n) => n).filter((n) => n < m.bonds.length || m.subs[(n - m.bonds.length) >> 1].filter((g) => g === "Et").length > (n - m.bonds.length) % 2);
  let least = press(best, pairs);
  for (let round = 0; round < 5 && least > 0.1; round += 1) for (const n of moving) for (const turn of round ? [-40, -25, -12, 12, 25, 40, 90, 120, 240, 270] : [120, 240]) {
    const next = [...twist];
    next[n] += turn;
    const made = built(m, next), now = press(made, pairs);
    if (now < least - 1e-6) { twist = next; best = made; least = now; }
  }
  return laid(best);
}

// Names from daily life, by the English name without cis/trans.
export const common = {
  methane: ["Metan: doğal gazın ana bileşeni", "The main part of natural gas"], ethane: ["Doğal gazda bulunur", "Found in natural gas"], propane: ["Tüp gazda (LPG) bulunur", "Found in bottled gas (LPG)"], butane: ["Çakmak gazı; tüp gazda bulunur", "Lighter gas; found in bottled gas"],
  "2-methylpropane": ["İzobütan", "Isobutane"], "2,2,4-trimethylpentane": ["İzooktan: benzinin oktan sayısı ona göre ölçülür", "Isooctane: the octane rating of petrol is measured against it"],
  ethene: ["Etilen: polietilen plastiğin yapı taşı; meyveleri olgunlaştırır", "Ethylene: makes polyethylene; ripens fruit"], propene: ["Propilen: polipropilen plastiğin yapı taşı", "Propylene: makes polypropylene"], ethyne: ["Asetilen: kaynakçılıkta yakılır", "Acetylene: burnt for welding"], "buta-1,3-diene": ["Yapay kauçuğun yapı taşı", "Makes synthetic rubber"], "2-methylbuta-1,3-diene": ["İzopren: doğal kauçuğun yapı taşı", "Isoprene: the unit of natural rubber"],
  methanol: ["Metil alkol (odun ruhu): çok zehirlidir", "Methyl alcohol (wood spirit): very poisonous"], ethanol: ["Etil alkol: kolonya ve dezenfektanda bulunur", "Ethyl alcohol: in cologne and disinfectant"], "propan-2-ol": ["İzopropil alkol: temizlikte kullanılır", "Isopropyl alcohol: used for cleaning"], "ethane-1,2-diol": ["Etilen glikol: antifriz; zehirlidir", "Ethylene glycol: antifreeze; poisonous"], "propane-1,2,3-triol": ["Gliserin: krem ve sabunda bulunur", "Glycerine: in creams and soap"],
  methanal: ["Formaldehit: sudaki çözeltisi formoldür", "Formaldehyde: formalin in water"], ethanal: ["Asetaldehit", "Acetaldehyde"], propanone: ["Aseton: oje çıkarıcı", "Acetone: nail varnish remover"],
  "methanoic acid": ["Formik asit: karınca ve ısırgan otunda bulunur", "Formic acid: in ants and nettles"], "ethanoic acid": ["Asetik asit: sirkenin asidi", "Acetic acid: the acid of vinegar"], "butanoic acid": ["Bütirik asit: bozulmuş tereyağının kokusu", "Butyric acid: the smell of rancid butter"], "ethanedioic acid": ["Okzalik asit: kuzukulağında bulunur", "Oxalic acid: in sorrel"], "2-hydroxypropanoic acid": ["Laktik asit: yoğurtta bulunur", "Lactic acid: in yoghurt"], "2-hydroxybutanedioic acid": ["Malik asit: elmada bulunur", "Malic acid: in apples"], "2,3-dihydroxybutanedioic acid": ["Tartarik asit: üzümde bulunur", "Tartaric acid: in grapes"],
  "2-aminoethanoic acid": ["Glisin: en küçük amino asit", "Glycine: the smallest amino acid"], "2-aminopropanoic acid": ["Alanin: bir amino asit", "Alanine: an amino acid"], methanamine: ["Metilamin: balık kokulu gaz", "Methylamine: a gas that smells of fish"],
  trichloromethane: ["Kloroform", "Chloroform"], tetrachloromethane: ["Karbon tetraklorür: zehirlidir", "Carbon tetrachloride: poisonous"], chloroethene: ["Vinil klorür: PVC plastiğin yapı taşı", "Vinyl chloride: makes PVC"], "1,1,2,2-tetrafluoroethene": ["Teflonun yapı taşı", "Makes PTFE (non-stick coating)"],
};
export const commonOf = (m) => common[named(m).name.replace(/^(cis|trans)-/, "")];

// What the class may be asked to build: [carbons, bonds { place: order }, groups { carbon: [...] }].
const make = (n, bonds = {}, subs = {}) => tidy({ ...plain(n), bonds: Array.from({ length: n - 1 }, (_, k) => bonds[k] ?? 1), subs: Array.from({ length: n }, (_, k) => subs[k] ?? []) });
export const tasks = [
  make(3), make(4, {}, { 1: ["Me"] }), make(5, {}, { 1: ["Me"] }), make(4, { 0: 2 }), make(4, { 1: 2 }), make(4, { 0: 3 }), make(3, {}, { 1: ["OH"] }), make(4, {}, { 1: ["OH"] }), make(4, {}, { 1: ["O"] }), make(3, {}, { 1: ["O"] }), make(2, {}, { 1: ["O", "OH"] }), make(4, {}, { 3: ["O"] }),
  make(2, {}, { 0: ["Cl"], 1: ["Cl"] }), make(3, {}, { 0: ["OH"], 1: ["OH"], 2: ["OH"] }), make(5, {}, { 1: ["Me", "Me"], 3: ["Me"] }), make(4, {}, { 1: ["OH"], 2: ["Me"] }), make(5, {}, { 2: ["NH2"] }), make(3, {}, { 0: ["O", "OH"], 1: ["OH"] }), make(6, {}, { 2: ["Et"] }), make(4, { 0: 2, 2: 2 }),
];
export const examples = {
  methane: make(1), ethene: make(2, { 0: 2 }), ethyne: make(2, { 0: 3 }), isooctane: tasks[14], ethanol: make(2, {}, { 1: ["OH"] }), glycerol: tasks[13], acetone: tasks[9], formaldehyde: make(1, {}, { 0: ["O"] }), acetic: tasks[10], lactic: tasks[17], glycine: make(2, {}, { 0: ["O", "OH"], 1: ["NH2"] }), chloroform: make(1, {}, { 0: ["Cl", "Cl", "Cl"] }),
};
export const START = make(4, {}, { 1: ["OH"] });
