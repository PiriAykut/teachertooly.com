// The sums behind the economy tool. Amounts are made up and round.

// --- Budget ---------------------------------------------------------------
// kind: need, want or save. In Turkish lira; dollar amounts are a tenth of them.
const lira = {
  pocket: { income: 500, most: 1000, step: 10, goal: 1500, goalMost: 5000, items: { snack: ["need", 150], travel: ["need", 90], supplies: ["need", 50], games: ["want", 80], treats: ["want", 60], saving: ["save", 70] } },
  family: { income: 50000, most: 100000, step: 500, goal: 60000, goalMost: 300000, items: { rent: ["need", 17000], groceries: ["need", 12000], bills: ["need", 4000], transport: ["need", 3500], fun: ["want", 4000], clothing: ["want", 3500], saving: ["save", 6000] } },
};
const tenth = ({ items, ...rest }) => ({ ...Object.fromEntries(Object.entries(rest).map(([key, n]) => [key, n / 10])), items: Object.fromEntries(Object.entries(items).map(([id, [kind, n]]) => [id, [kind, n / 10]])) });
export const plans = { "₺": lira, $: Object.fromEntries(Object.entries(lira).map(([id, plan]) => [id, tenth(plan)])) };
export const planIds = Object.keys(lira);
export const freshPlan = (id, money = "₺") => ({ income: plans[money][id].income, goal: plans[money][id].goal, items: Object.fromEntries(Object.entries(plans[money][id].items).map(([item, [, amount]]) => [item, amount])) });
export const kindOf = (plan, item) => lira[plan].items[item][0];
export function summary(plan, { income, goal, items }) {
  const by = { need: 0, want: 0, save: 0 };
  Object.entries(items).forEach(([item, amount]) => { by[kindOf(plan, item)] += amount; });
  const left = income - by.need - by.want - by.save;
  // Saving is what is put aside; it only counts while the budget is not in the red.
  const saved = left < 0 ? 0 : by.save;
  return { ...by, left, spent: by.need + by.want, turns: saved > 0 ? Math.ceil(goal / saved) : null };
}
// Things that happen: an extra expense or an extra income, as a part of the income.
export const events = { bike: -0.16, gift: 0.2, school: -0.12, sale: 0.1, broken: -0.2 };
export const eventIds = Object.keys(events);
export const eventAmount = (plan, income, id, money = "₺") => Math.round((income * events[id]) / plans[money][plan].step) * plans[money][plan].step;

// --- Supply and demand ----------------------------------------------------
// Straight lines through (50 pieces, 10) that the teacher moves sideways by d and s.
export const MIDDLE = { price: 10, amount: 50 };
export const TOP = { price: 20, amount: 110 };
export const MOVE = 30;
// How many pieces fewer are wanted when the price goes up by 1.
export const slopes = { low: 2.5, normal: 5, high: 8 };
export const SUPPLY = 5;
const atLeast0 = (value) => Math.max(0, value);
export const wanted = (price, d, slope = "normal") => atLeast0(MIDDLE.amount + d - slopes[slope] * (price - MIDDLE.price));
export const offered = (price, s) => atLeast0(MIDDLE.amount + s + SUPPLY * (price - MIDDLE.price));
export function balance(d, s, slope = "normal") {
  const price = MIDDLE.price + (d - s) / (slopes[slope] + SUPPLY);
  return { price, amount: offered(price, s) };
}
// What happens, and which line it moves.
export const news = {
  hot: { d: 20, s: 0 }, rain: { d: -20, s: 0 }, income: { d: 15, s: 0 }, rival: { d: -15, s: 0 },
  harvest: { d: 0, s: 20 }, frost: { d: 0, s: -20 }, machine: { d: 0, s: 15 }, cost: { d: 0, s: -15 },
};
export const newsIds = Object.keys(news);
// Price elasticity of demand at a point: how many percent the amount changes for one percent of price.
export const elasticity = (price, d, slope) => { const q = wanted(price, d, slope); return q > 0 ? (slopes[slope] * price) / q : Infinity; };
