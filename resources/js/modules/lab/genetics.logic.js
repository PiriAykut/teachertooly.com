// Crosses of one or two genes. A genotype is a text of letter pairs: "Yy", "YyRr", "AO"; the
// stronger letter stands first.
export const traits = {
  seedColor: { genes: ["Yy"] }, seedShape: { genes: ["Rr"] }, flower: { genes: ["Pp"] }, height: { genes: ["Tt"] },
  snapdragon: { genes: ["RW"], mixed: true }, blood: { genes: ["ABO"] }, two: { genes: ["Yy", "Rr"] },
};
const rank = (set, letter) => set.indexOf(letter);
export const pair = (set, a, b) => (rank(set, a) <= rank(set, b) ? a + b : b + a);
// All genotypes of one gene, in order.
export const kinds = (set) => [...set].flatMap((a, n) => [...set].slice(n).map((b) => a + b));
export const genotypes = (trait) => traits[trait].genes.map(kinds).reduce((all, list) => all.flatMap((one) => list.map((next) => one + next)), [""]);
// What one parent can give: two or four gametes.
export function gametes(trait, type) {
  return traits[trait].genes.reduce((all, _, n) => all.flatMap((one) => [type[n * 2], type[n * 2 + 1]].map((letter) => one + letter)), [""]);
}
export const join = (trait, a, b) => traits[trait].genes.map((set, n) => pair(set, a[n], b[n])).join("");
// What it looks like: a key for each gene.
export function looks(trait, type) {
  if (trait === "blood") return { AA: "A", AO: "A", BB: "B", BO: "B", AB: "AB", OO: "O" }[type];
  if (traits[trait].mixed) return type;
  return traits[trait].genes.map((set, n) => (type[n * 2] === set[0] ? set[0] : set[1])).join("");
}
export function square(trait, mother, father) {
  const [top, side] = [gametes(trait, mother), gametes(trait, father)];
  return { top, side, cells: side.map((b) => top.map((a) => join(trait, a, b))) };
}
// How many of the cells look which way: { looks: count }.
export function shares(trait, mother, father) {
  const out = {};
  for (const type of square(trait, mother, father).cells.flat()) { const key = looks(trait, type); out[key] = (out[key] ?? 0) + 1; }
  return out;
}
export const allLooks = (trait) => [...new Set(genotypes(trait).map((type) => looks(trait, type)))];
export function breed(trait, mother, father, count, random = Math.random) {
  const cells = square(trait, mother, father).cells.flat();
  const out = {};
  for (let n = 0; n < count; n += 1) { const key = looks(trait, cells[Math.floor(random() * cells.length)]); out[key] = (out[key] ?? 0) + 1; }
  return out;
}
