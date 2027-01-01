// Tasks for reading instruments. Every value lies on a line of the scale.
export const cylinders = { 10: 0.2, 50: 1, 100: 1, 250: 2 }; // mL: size and the smallest division
export const weights = [200, 100, 50, 20, 20, 10, 5, 2, 2, 1]; // the box: 410 g in all
export const things = ["pencil", "key", "leaf", "bolt"];
const whole = (from, to, random) => from + Math.floor(random() * (to - from + 1));
const tidy = (value) => Number(value.toFixed(3));
export const makers = {
  ruler: (s, random = Math.random) => { const start = s.offset ? whole(5, 45, random) : 0; return { from: start, to: start + whole(25, 100, random), thing: things[whole(0, things.length - 1, random)] }; },
  cylinder: (s, random = Math.random) => { const step = cylinders[s.size]; const lines = s.size / step; return { level: tidy(whole(Math.ceil(lines * 0.15), Math.floor(lines * 0.92), random) * step) }; },
  thermometer: (s, random = Math.random) => ({ temp: whole(-15, 45, random) }),
  scale: (s, random = Math.random) => ({ mass: whole(12, 380, random), pan: [] }),
};
export const sumOf = (pan) => pan.reduce((sum, n) => sum + weights[n], 0);
export function goodTask(s) {
  const whole2 = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  const step = cylinders[s.size];
  return step && whole2(s.from, 0, 45) && whole2(s.to, s.from + 1, 150) && things.includes(s.thing)
    && typeof s.level === "number" && s.level > 0 && s.level <= s.size && Math.abs(s.level / step - Math.round(s.level / step)) < 1e-6
    && whole2(s.temp, -20, 50) && whole2(s.mass, 1, 400) && Array.isArray(s.pan) && new Set(s.pan).size === s.pan.length && s.pan.every((n) => whole2(n, 0, weights.length - 1));
}
