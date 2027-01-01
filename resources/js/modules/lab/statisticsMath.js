// Describing a list of numbers.
export const sorted = (list) => [...list].sort((a, b) => a - b);
const tidy = (n) => Number(n.toFixed(10));
const middle = (list) => (list.length % 2 ? list[(list.length - 1) / 2] : tidy((list[list.length / 2 - 1] + list[list.length / 2]) / 2));

// Quartiles: the medians of the lower and the upper half, the middle value being in neither.
export function describe(data) {
  const n = data.length;
  if (!n) return null;
  const list = sorted(data);
  const sum = tidy(list.reduce((a, b) => a + b, 0));
  const mean = sum / n;
  const half = Math.floor(n / 2);
  const counts = new Map();
  list.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  const most = Math.max(...counts.values());
  const low = half ? middle(list.slice(0, half)) : list[0];
  const high = half ? middle(list.slice(n - half)) : list[0];
  return {
    n, sum, mean, list, median: middle(list),
    // When every value comes equally often there is none (a single value repeated is its own mode).
    modes: most === 1 || (counts.size > 1 && [...counts.values()].every((c) => c === most)) ? [] : [...counts].filter(([, c]) => c === most).map(([v]) => v),
    most, min: list[0], max: list[n - 1], range: tidy(list[n - 1] - list[0]), q1: low, q3: high, iqr: tidy(high - low),
    deviation: n > 1 ? Math.sqrt(list.reduce((a, v) => a + (v - mean) ** 2, 0) / (n - 1)) : 0,
  };
}
// A round step that gives at most `most` of them over a width.
export function niceStep(width, most) {
  const rough = width / most;
  const power = 10 ** Math.floor(Math.log10(rough));
  return tidy(([1, 2, 5, 10].find((m) => m * power >= rough * 0.999999) ?? 10) * power);
}
// Bars [from, to): a value on a border belongs to the bar that begins there.
export function bins(data, width, from) {
  const last = Math.max(...data);
  const out = [];
  for (let n = 0; n === 0 || from + n * width <= last + 1e-9; n += 1) out.push({ from: tidy(from + n * width), to: tidy(from + (n + 1) * width), count: 0 });
  data.forEach((v) => { out[Math.min(out.length - 1, Math.max(0, Math.floor((v - from) / width + 1e-9)))].count += 1; });
  return out;
}
// "12, 15 18;20,5": numbers as they are typed. A comma between digits without a space after it
// is a decimal comma only when the list is otherwise divided by spaces, semicolons or lines.
export function readNumbers(text, max = 200) {
  const clean = text.replace(/[−–]/g, "-");
  const loose = /[;\n]|\d\s+-?\d/.test(clean.trim()) && !/,\s/.test(clean);
  const parts = clean.split(loose ? /[;\s]+/ : /[,;\s]+/).filter(Boolean);
  return parts.map((part) => Number(part.replace(",", "."))).filter((v) => Number.isFinite(v) && Math.abs(v) <= 1e6).map((v) => Number(v.toFixed(2)) || 0).slice(0, max);
}
