// A population by age and sex, moved on five years at a time (cohort component method, without migration).
export const GROUPS = 18; // 0–4, 5–9 … 85+
export const STEP = 5;
// Shares of the age groups in percent, both sexes together; people in millions.
const shares = {
  turkiye: { people: 85.7, year: 2024, births: 1.5, life: 78, parts: [5.9, 7.6, 7.7, 7.4, 7.6, 7.7, 7.4, 7.5, 7.7, 6.8, 6.4, 5.3, 4.8, 3.8, 2.8, 1.8, 1, 0.8] },
  young: { people: 27, year: 2024, births: 6, life: 61, parts: [18.5, 16, 13.5, 11, 8.6, 6.9, 5.6, 4.6, 3.8, 3, 2.4, 1.9, 1.5, 1.1, 0.8, 0.45, 0.2, 0.1] },
  old: { people: 124, year: 2024, births: 1.2, life: 84, parts: [3.2, 3.9, 4.2, 4.5, 5, 5.2, 5.1, 5.6, 6.2, 7.2, 7.7, 6.6, 6, 5.8, 6.6, 6.3, 5, 5.5] },
};
const tidy = (v) => Number(v.toFixed(5));

// Chance to be alive at age x. The yearly risk is high for babies, then grows with age.
const tables = {};
export function lifeTable(years) {
  const key = years.toFixed(1);
  if (tables[key]) return tables[key];
  const baby = 0.004 + 0.2 * Math.max(0, (80 - years) / 40) ** 1.6;
  const run = (b) => {
    const alive = [1];
    for (let x = 0; x < 110; x += 1) alive.push(alive[x] * Math.exp(-(baby * (x === 0 ? 0.75 : Math.exp(-0.9 * x) * 0.4) + 0.0004 + b * Math.exp(0.096 * x))));
    return alive;
  };
  const mean = (alive) => alive.reduce((sum, v) => sum + v, 0) - 0.5;
  let [low, high] = [1e-7, 0.02];
  for (let n = 0; n < 60; n += 1) { const mid = Math.sqrt(low * high); if (mean(run(mid)) > years) low = mid; else high = mid; }
  const alive = run(high);
  const lived = Array.from({ length: GROUPS }, (_, g) => alive.slice(g * 5, g === GROUPS - 1 ? undefined : g * 5 + 5).reduce((sum, v, n) => sum + (v + (alive[g * 5 + n + 1] ?? 0)) / 2, 0));
  tables[key] = { lived, mean: mean(alive) };
  return tables[key];
}
const women = (life) => lifeTable(life + 2.5).lived;
const men = (life) => lifeTable(life - 2.5).lived;
// When in life children are born: 15–19 … 45–49.
const WHEN = [0.05, 0.19, 0.29, 0.27, 0.15, 0.045, 0.005];
const BOYS = 105 / 205;

export function startOf(id) {
  if (id === "steady") {
    const parts = { m: men(80).map((v) => v * BOYS), f: women(80).map((v) => v * (1 - BOYS)) };
    const all = [...parts.m, ...parts.f].reduce((a, b) => a + b, 0);
    return { year: 2024, births: 2.1, life: 80, m: parts.m.map((v) => tidy((v / all) * 100)), f: parts.f.map((v) => tidy((v / all) * 100)) };
  }
  const { people, year, births, life, parts } = shares[id];
  const all = parts.reduce((a, b) => a + b, 0);
  // Women live longer: among the old there are more of them.
  const male = (g) => 0.512 - 0.15 * Math.max(0, (g - 10) / 7) ** 1.3;
  return { year, births, life, m: parts.map((v, g) => tidy((v / all) * people * male(g))), f: parts.map((v, g) => tidy((v / all) * people * (1 - male(g)))) };
}
export const presets = ["turkiye", "young", "old", "steady"];

// Five years on. Also gives the births and deaths of those years.
export function forward({ m, f }, { births, life }) {
  const age = (list, lived) => list.map((_, g) => {
    if (g === 0) return 0;
    const moved = list[g - 1] * (lived[g] / lived[g - 1]);
    // The last group has no end: some of those already in it live on, and the younger ones enter it.
    return g === GROUPS - 1 ? list[g - 1] * (lived[g] / (lived[g - 1] + lived[g])) + list[g] * (lived[g] / (lived[g - 1] + lived[g])) : moved;
  });
  const [lm, lf] = [men(life), women(life)];
  const nextF = age(f, lf);
  const nextM = age(m, lm);
  const born = WHEN.reduce((sum, part, n) => sum + part * births * ((f[3 + n] + nextF[3 + n]) / 2), 0);
  nextM[0] = born * BOYS * (lm[0] / 5);
  nextF[0] = born * (1 - BOYS) * (lf[0] / 5);
  const people = (one) => [...one.m, ...one.f].reduce((a, b) => a + b, 0);
  const next = { m: nextM.map(tidy), f: nextF.map(tidy) };
  return { ...next, born, died: people({ m, f }) + born - people(next) };
}
export const advance = (pop, rules, steps) => { let now = { m: pop.m, f: pop.f }; for (let n = 0; n < steps; n += 1) { const { m, f } = forward(now, rules); now = { m, f }; } return now; };

export function facts(pop, rules) {
  const both = pop.m.map((v, g) => v + pop.f[g]);
  const all = both.reduce((a, b) => a + b, 0) || 1e-9;
  const part = (from, to) => both.slice(from, to).reduce((a, b) => a + b, 0) / all;
  let [sum, g] = [0, 0];
  while (g < GROUPS - 1 && sum + both[g] < all / 2) { sum += both[g]; g += 1; }
  const [young, work, old] = [part(0, 3), part(3, 13), part(13)];
  const { born, died } = forward(pop, rules);
  // The base against the parents' ages.
  const base = part(0, 2) / (part(6, 8) || 1e-9);
  return { all, young, work, old, median: g * 5 + ((all / 2 - sum) / (both[g] || 1)) * 5, burden: (young + old) / (work || 1e-9), births: (born / 5 / all) * 1000, deaths: (died / 5 / all) * 1000, type: base > 1.25 ? "grow" : base < 0.95 ? "shrink" : "stay" };
}
