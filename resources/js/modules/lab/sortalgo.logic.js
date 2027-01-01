// Sorting, one look or one move at a time.
// A step: { a: the bars, look: [places compared], move: [places written], fixed: places surely right, c: comparisons so far, m: moves so far, span: part being worked on }
export const methods = ["bubble", "selection", "insertion", "merge", "quick"];
export function stepsOf(method, list) {
  const a = [...list];
  const n = a.length;
  const fixed = new Set();
  const out = [];
  let [c, m] = [0, 0];
  const note = (more = {}) => out.push({ a: [...a], look: [], move: [], fixed: [...fixed], c, m, span: null, ...more });
  const less = (i, j, more) => { c += 1; note({ look: [i, j], ...more }); return a[i] < a[j]; };
  const swap = (i, j, more) => { if (i === j) return; [a[i], a[j]] = [a[j], a[i]]; m += 1; note({ move: [i, j], ...more }); };
  note();
  if (method === "bubble") {
    for (let end = n - 1; end > 0; end -= 1) {
      let moved = false;
      for (let i = 0; i < end; i += 1) if (less(i + 1, i)) { swap(i, i + 1); moved = true; }
      fixed.add(end);
      if (!moved) break;
    }
  } else if (method === "selection") {
    for (let i = 0; i < n - 1; i += 1) {
      let low = i;
      for (let j = i + 1; j < n; j += 1) if (less(j, low, { best: low })) low = j;
      swap(i, low);
      fixed.add(i);
    }
  } else if (method === "insertion") {
    for (let i = 1; i < n; i += 1) for (let j = i; j > 0 && less(j, j - 1, { span: [0, i] }); j -= 1) swap(j, j - 1, { span: [0, i] });
  } else if (method === "merge") {
    const sort = (from, to) => {
      if (to - from < 1) return;
      const middle = (from + to) >> 1;
      sort(from, middle);
      sort(middle + 1, to);
      const span = [from, to];
      const [left, right] = [a.slice(from, middle + 1), a.slice(middle + 1, to + 1)];
      let [i, j] = [0, 0];
      const merged = [];
      while (i < left.length && j < right.length) {
        c += 1;
        note({ look: [from + i, middle + 1 + j], span });
        merged.push(right[j] < left[i] ? right[j++] : left[i++]);
      }
      merged.push(...left.slice(i), ...right.slice(j));
      // Back to their places one by one; the bars still to be written stay in sight.
      const before = a.slice(from, to + 1);
      merged.forEach((one, k) => {
        if (before[k] === one) return;
        const at = a.indexOf(one, from + k);
        a.splice(from + k, 0, ...a.splice(at, 1));
        m += 1;
        note({ move: [from + k], span });
      });
    };
    sort(0, n - 1);
  } else {
    const sort = (from, to) => {
      if (from > to) return;
      if (from === to) { fixed.add(from); return; }
      const span = [from, to];
      swap((from + to) >> 1, to, { span, pivot: to });
      let place = from;
      for (let i = from; i < to; i += 1) if (less(i, to, { span, pivot: to })) { swap(i, place, { span, pivot: to }); place += 1; }
      swap(place, to, { span, pivot: place });
      fixed.add(place);
      sort(from, place - 1);
      sort(place + 1, to);
    };
    sort(0, n - 1);
  }
  for (let i = 0; i < n; i += 1) fixed.add(i);
  note({ over: true });
  return out;
}
export const orders = ["mixed", "reversed", "nearly"];
// Bars 1 … size, each once, so that the eye sees at once what is out of place.
export function makeList(size, order, random = Math.random) {
  const list = Array.from({ length: size }, (_, n) => n + 1);
  if (order === "reversed") return list.reverse();
  if (order === "nearly") {
    for (let k = 0; k < Math.max(1, Math.round(size / 6)); k += 1) { const at = Math.floor(random() * (size - 2)); [list[at], list[at + 2]] = [list[at + 2], list[at]]; }
    return list;
  }
  for (let n = size - 1; n > 0; n -= 1) { const k = Math.floor(random() * (n + 1)); [list[n], list[k]] = [list[k], list[n]]; }
  return list;
}
