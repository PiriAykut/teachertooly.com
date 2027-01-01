// A family: people { id, name, g: "f" | "m" | "", b, d, note, c, pic, from: union or null } and
// unions { id, a, b: person or null }. Who stands where, and what they are to one another.
import { clamp } from "./sound.js";

export const CARD = { w: 148, h: 74, gap: 26, row: 148 };

export function levels({ people, unions }) {
  const level = new Map(people.map((one) => [one.id, 0]));
  for (let round = 0; round < people.length + 2; round += 1) {
    let moved = false;
    for (const { id, a, b } of unions) {
      const top = Math.max(level.get(a), b ? level.get(b) : 0);
      for (const one of [a, b]) if (one && level.get(one) < top) { level.set(one, top); moved = true; }
      for (const kid of people) if (kid.from === id && level.get(kid.id) < top + 1) { level.set(kid.id, top + 1); moved = true; }
    }
    if (!moved) break;
    // Two families joined in different generations can push each other for ever: then it stops here.
  }
  // Parents stand right above their children, not at the top of the page.
  for (let round = 0; round < people.length; round += 1) {
    let moved = false;
    for (const { id, a, b } of unions) {
      const pair = [a, b].filter(Boolean);
      const kids = people.filter((one) => one.from === id);
      if (!kids.length || pair.some((one) => people.find((other) => other.id === one).from || unions.some((other) => other.id !== id && (other.a === one || other.b === one)))) continue;
      const want = Math.min(...kids.map((one) => level.get(one.id))) - 1;
      for (const one of pair) if (level.get(one) < want) { level.set(one, want); moved = true; }
    }
    if (!moved) break;
  }
  return level;
}

// Blocks in a row as near to where they want to be as their widths allow (pooling neighbours).
function spread(wants, widths, gap) {
  const offset = [];
  let sum = 0;
  widths.forEach((w, n) => { offset[n] = sum; sum += w + gap; });
  const pools = [];
  wants.forEach((want, n) => {
    pools.push({ sum: want - offset[n], count: 1 });
    while (pools.length > 1 && pools[pools.length - 2].sum / pools[pools.length - 2].count > pools[pools.length - 1].sum / pools[pools.length - 1].count) {
      const last = pools.pop();
      pools[pools.length - 1].sum += last.sum;
      pools[pools.length - 1].count += last.count;
    }
  });
  const out = [];
  pools.forEach(({ sum: total, count }) => { for (let n = 0; n < count; n += 1) out.push(total / count + offset[out.length]); });
  return out;
}

// { at: id → { x, y } (middle of the card), width, height }
export function arrange(family) {
  const { people, unions } = family;
  if (!people.length) return { at: new Map(), width: 0, height: 0 };
  const level = levels(family);
  const rows = [];
  const orderOf = new Map(people.map((one, n) => [one.id, n]));
  // Partners stand side by side; who has two stands between them.
  const done = new Set();
  for (const one of [...people].sort((a, b) => level.get(a.id) - level.get(b.id))) {
    if (done.has(one.id)) continue;
    const near = (id) => unions.filter((u) => u.a === id || u.b === id).map((u) => (u.a === id ? u.b : u.a)).filter((other) => other && level.get(other) === level.get(id));
    const group = [];
    const visit = (id) => { if (done.has(id)) return; done.add(id); group.push(id); near(id).forEach(visit); };
    visit(one.id);
    const end = group.find((id) => near(id).length < 2) ?? group[0];
    const chain = [];
    const walk = (id) => { if (chain.includes(id)) return; chain.push(id); near(id).filter((other) => !chain.includes(other)).forEach(walk); };
    walk(end);
    // As entered: who comes first in the list stands to the left.
    if (chain.length > 1 && orderOf.get(chain[0]) > orderOf.get(chain[chain.length - 1])) chain.reverse();
    (rows[level.get(one.id)] ??= []).push({ ids: chain, x: 0, width: chain.length * (CARD.w + CARD.gap) - CARD.gap });
  }
  const x = new Map();
  const place = (block) => block.ids.forEach((id, n) => x.set(id, block.x + n * (CARD.w + CARD.gap) + CARD.w / 2));
  const middleOf = (union) => (union.b ? (x.get(union.a) + x.get(union.b)) / 2 : x.get(union.a));
  const byId = new Map(unions.map((one) => [one.id, one]));
  const parentsAt = (id) => { const from = people.find((one) => one.id === id).from; return from ? middleOf(byId.get(from)) : null; };
  rows.forEach((row, r) => {
    // First from the top: each block under its parents, brothers and sisters as entered.
    if (r) {
      const key = (block) => { const list = block.ids.map(parentsAt).filter((v) => v !== null); return list.length ? list.reduce((sum, v) => sum + v, 0) / list.length : Infinity; };
      row.forEach((block) => { block.key = key(block); block.rank = Math.min(...block.ids.filter((id) => parentsAt(id) !== null).map((id) => orderOf.get(id)), orderOf.get(block.ids[0]) + 1000); });
      row.sort((a, b) => a.key - b.key || a.rank - b.rank);
      // Partners turn so that each is on the side of their own parents.
      for (const block of row) {
        const [first, last] = [parentsAt(block.ids[0]), parentsAt(block.ids[block.ids.length - 1])];
        if (block.ids.length > 1 && first !== null && last !== null && first > last) block.ids.reverse();
      }
    }
    let at = 0;
    row.forEach((block) => { block.x = at; at += block.width + CARD.gap; place(block); });
  });
  const settle = (row, wantOf) => {
    const wants = row.map((block) => {
      const pulls = wantOf(block);
      return pulls.length ? block.x + pulls.reduce((sum, v) => sum + v, 0) / pulls.length : block.x;
    });
    spread(wants, row.map((block) => block.width), CARD.gap * 1.6).forEach((to, n) => { row[n].x = to; place(row[n]); });
  };
  const up = (block) => block.ids.flatMap((id) => { const to = parentsAt(id); return to === null ? [] : [to - x.get(id)]; });
  const down = (block) => unions.filter((u) => block.ids.includes(u.a) && (!u.b || block.ids.includes(u.b))).flatMap((u) => {
    const kids = people.filter((one) => one.from === u.id);
    return kids.length ? [kids.reduce((sum, one) => sum + x.get(one.id), 0) / kids.length - middleOf(u)] : [];
  });
  for (let round = 0; round < 60; round += 1) {
    rows.forEach((row) => settle(row, round % 2 ? (block) => [...up(block), ...down(block)] : up));
    [...rows].reverse().forEach((row) => settle(row, down));
  }
  const all = [...x.values()];
  const left = Math.min(...all) - CARD.w / 2;
  const at = new Map(people.map((one) => [one.id, { x: x.get(one.id) - left, y: level.get(one.id) * CARD.row + CARD.h / 2 }]));
  return { at, width: Math.max(...all) - left + CARD.w / 2, height: (rows.length - 1) * CARD.row + CARD.h };
}

// --- What one is to another ------------------------------------------------
const pick = (g, f, m, any) => (g === "f" ? f : g === "m" ? m : any);
const tr = {
  up: (n, g, side) => (n === 1 ? pick(g, "Anne", "Baba", "Ebeveyn") : n === 2 ? pick(g, side === "f" ? "Anneanne" : side === "m" ? "Babaanne" : "Büyükanne", "Dede", "Büyükebeveyn") : pick(g, "Büyük Büyükanne", "Büyük Dede", "Ata")),
  down: (n, g) => (n === 1 ? pick(g, "Kız Çocuk", "Oğul", "Çocuk") : n === 2 ? "Torun" : "Torunun Çocuğu"),
  sibling: (g) => pick(g, "Kız Kardeş", "Erkek Kardeş", "Kardeş"),
  aunt: (g, side) => pick(g, side === "f" ? "Teyze" : side === "m" ? "Hala" : "Teyze / Hala", side === "f" ? "Dayı" : side === "m" ? "Amca" : "Dayı / Amca", "Ebeveynin Kardeşi"),
  nephew: () => "Yeğen", cousin: () => "Kuzen", spouse: () => "Eş",
  siblingSpouse: (g) => pick(g, "Yenge", "Enişte", "Kardeşin Eşi"), auntSpouse: (g) => pick(g, "Yenge", "Enişte", "Akraba"), childSpouse: (g) => pick(g, "Gelin", "Damat", "Çocuğun Eşi"),
  spouseParent: (g) => pick(g, "Kayınvalide", "Kayınpeder", "Eşin Ebeveyni"), spouseSibling: (g, spouse) => (g === "f" ? pick(spouse, "Baldız", "Görümce", "Eşin Kardeşi") : g === "m" ? "Kayınbirader" : "Eşin Kardeşi"), step: (g) => pick(g, "Üvey Anne", "Üvey Baba", "Ebeveynin Eşi"), half: () => "Üvey Kardeş", me: "Ben",
};
const greats = (n, word) => `${"Great-".repeat(Math.max(0, n))}${word}`;
const en = {
  up: (n, g) => (n === 1 ? pick(g, "Mother", "Father", "Parent") : greats(n - 2, pick(g, "Grandmother", "Grandfather", "Grandparent"))),
  down: (n, g) => (n === 1 ? pick(g, "Daughter", "Son", "Child") : greats(n - 2, pick(g, "Granddaughter", "Grandson", "Grandchild"))),
  sibling: (g) => pick(g, "Sister", "Brother", "Sibling"), aunt: (g) => pick(g, "Aunt", "Uncle", "Parent's Sibling"), nephew: (g) => pick(g, "Niece", "Nephew", "Sibling's Child"), cousin: () => "Cousin", spouse: (g) => pick(g, "Wife", "Husband", "Partner"),
  siblingSpouse: (g) => pick(g, "Sister-In-Law", "Brother-In-Law", "Sibling's Partner"), auntSpouse: (g) => pick(g, "Aunt", "Uncle", "Relative"), childSpouse: (g) => pick(g, "Daughter-In-Law", "Son-In-Law", "Child's Partner"),
  spouseParent: (g) => pick(g, "Mother-In-Law", "Father-In-Law", "Partner's Parent"), spouseSibling: (g) => pick(g, "Sister-In-Law", "Brother-In-Law", "Partner's Sibling"), step: (g) => pick(g, "Stepmother", "Stepfather", "Parent's Partner"), half: (g) => pick(g, "Half-Sister", "Half-Brother", "Half-Sibling"), me: "Me",
};

// What `id` is to `me`, as a word of the language; "" when it is too far for one.
export function kin(family, me, id, lang) {
  const w = lang === "tr" ? tr : en;
  if (me === id) return w.me;
  const person = new Map(family.people.map((one) => [one.id, one]));
  const union = new Map(family.unions.map((one) => [one.id, one]));
  const parents = (one) => { const u = union.get(person.get(one)?.from); return u ? [u.a, u.b].filter(Boolean) : []; };
  const partners = (one) => family.unions.filter((u) => u.a === one || u.b === one).map((u) => (u.a === one ? u.b : u.a)).filter(Boolean);
  // Everybody above, with how far and through whom first.
  const above = (one) => {
    const out = new Map([[one, { n: 0, side: null }]]);
    for (const [at, { n, side }] of out) for (const up of parents(at)) if (!out.has(up)) out.set(up, { n: n + 1, side: side ?? person.get(up).g });
    return out;
  };
  const blood = (from, to) => {
    const [mine, theirs] = [above(from), above(to)];
    let best = null;
    for (const [who, { n, side }] of mine) if (theirs.has(who)) { const far = { up: n, down: theirs.get(who).n, side }; if (!best || far.up + far.down < best.up + best.down) best = far; }
    return best;
  };
  const sexOf = (one) => person.get(one).g;
  const g = sexOf(id);
  const own = blood(me, id);
  if (own) {
    const { up, down, side } = own;
    if (!down) return w.up(up, g, side);
    if (!up) return w.down(down, g);
    if (up === 1 && down === 1) { const [a, b] = [parents(me), parents(id)]; return a.length === 2 && b.length === 2 && a.some((one) => !b.includes(one)) ? w.half(g) : w.sibling(g); }
    if (up === 2 && down === 1) return w.aunt(g, side);
    if (up === 1 && down === 2) return w.nephew(g);
    if (up === 2 && down === 2) return w.cousin(g);
    return "";
  }
  if (partners(me).includes(id)) return w.spouse(g);
  for (const other of partners(id)) {
    const far = blood(me, other);
    if (!far) continue;
    if (far.up === 1 && !far.down) return w.step(g);
    if (far.up === 1 && far.down === 1) return w.siblingSpouse(g);
    if (far.up === 2 && far.down === 1) return w.auntSpouse(g);
    if (!far.up && far.down === 1) return w.childSpouse(g);
  }
  for (const other of partners(me)) {
    const far = blood(other, id);
    if (!far) continue;
    if (far.up === 1 && !far.down) return w.spouseParent(g);
    if (far.up === 1 && far.down === 1) return w.spouseSibling(g, sexOf(other));
  }
  return "";
}
export const yearsOf = ({ b, d }, died = "†") => (b === null && d === null ? "" : d === null ? `${b}` : b === null ? `${died} ${d}` : `${b} – ${d}`);
export const safeYear = (text) => { const n = Number(String(text).trim()); return String(text).trim() === "" ? null : Number.isInteger(n) ? clamp(n, -5000, 3000) : undefined; };
