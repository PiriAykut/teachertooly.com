// Numbers taken apart: primes, factor trees, greatest common factor and least common multiple.
export const smallest = (n) => { for (let d = 2; d * d <= n; d += 1) if (n % d === 0) return d; return n; };
export const isPrime = (n) => n > 1 && smallest(n) === n;
export function primesOf(n) {
  const out = [];
  for (let left = n; left > 1;) { const p = smallest(left); out.push(p); left /= p; }
  return out;
}
// 72 → [[2, 3], [3, 2]]
export const powersOf = (list) => [...new Set(list)].sort((a, b) => a - b).map((p) => [p, list.filter((one) => one === p).length]);
export const divisorsOf = (n) => Array.from({ length: n }, (_, k) => k + 1).filter((d) => n % d === 0);
// Ways to write n as a · b with neither 1, the most even one first.
export const pairsOf = (n) => divisorsOf(n).filter((d) => d > 1 && d * d <= n).map((d) => [d, n / d]).reverse();
export const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export const lcm = (a, b) => (a / gcd(a, b)) * b;

// Both numbers divided by primes, line under line, until both are 1. `common`: it divides both.
export function ladder(a, b) {
  const rows = [];
  while (a > 1 || b > 1) {
    const p = Math.min(a > 1 ? smallest(a) : Infinity, b > 1 ? smallest(b) : Infinity);
    const [left, right] = [a % p === 0, b % p === 0];
    rows.push({ a, b, p, left, right, common: left && right });
    if (left) a /= p;
    if (right) b /= p;
  }
  return rows;
}

// A tree grown from `splits`: { path: left factor }, the top being "r" and its branches "r0" and "r1".
// Null when the splits do not fit the number. x counts leaves from the left.
export function growTree(n, splits) {
  const nodes = [];
  let leaves = 0;
  let used = 0;
  const visit = (path, value, depth) => {
    const left = Object.hasOwn(splits, path) ? splits[path] : null;
    const node = { path, value, depth, prime: isPrime(value), split: left !== null, x: 0 };
    nodes.push(node);
    if (left === null) { node.x = leaves + 0.5; leaves += 1; return node; }
    if (!Number.isInteger(left) || left < 2 || left >= value || value % left) throw new TypeError("split");
    used += 1;
    const children = [visit(`${path}0`, left, depth + 1), visit(`${path}1`, value / left, depth + 1)];
    node.children = children.map((one) => one.path);
    node.x = (children[0].x + children[1].x) / 2;
    return node;
  };
  try { visit("r", n, 0); } catch { return null; }
  return used === Object.keys(splits).length ? { nodes, leaves, depth: Math.max(...nodes.map((one) => one.depth)) } : null;
}
const under = (splits, path) => Object.fromEntries(Object.entries(splits).filter(([key]) => !key.startsWith(path)));
// A press on a number: it splits; one already split splits another way, and after the last way closes.
export function splitAt(n, splits, path) {
  const node = growTree(n, splits)?.nodes.find((one) => one.path === path);
  if (!node || node.prime) return splits;
  const ways = pairsOf(node.value);
  const at = node.split ? ways.findIndex(([a]) => a === splits[path]) + 1 : 0;
  const rest = under(splits, path);
  return at < ways.length ? { ...rest, [path]: ways[at][0] } : rest;
}
export function finish(n, splits) {
  for (let now = splits; ;) {
    const open = growTree(n, now).nodes.find((one) => !one.split && !one.prime);
    if (!open) return now;
    now = { ...now, [open.path]: pairsOf(open.value)[0][0] };
  }
}

// The sieve: which of 2, 3, 5, 7 crosses a number out, or null for a prime (and for 1).
export const SIEVE = [2, 3, 5, 7];
export const crossedBy = (n) => SIEVE.find((p) => n > p && n % p === 0) ?? null;
