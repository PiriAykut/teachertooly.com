// Chance that can be repeated: the same number gives the same sheet on every screen and on paper.
export const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const MAX_SEED = 999999;
export const newSeed = () => 1 + Math.floor(Math.random() * MAX_SEED);
export const goodSeed = (seed) => Number.isInteger(seed) && seed >= 1 && seed <= MAX_SEED;
export const hash = (text) => [...String(text)].reduce((sum, char) => (Math.imul(sum, 31) + char.codePointAt(0)) >>> 0, 7);

export const int = (random, min, max) => min + Math.floor(random() * (max - min + 1));
export const pick = (random, list) => list[Math.floor(random() * list.length)];
export function shuffle(random, list) {
  const out = [...list];
  for (let n = out.length - 1; n > 0; n -= 1) {
    const m = Math.floor(random() * (n + 1));
    [out[n], out[m]] = [out[m], out[n]];
  }
  return out;
}

// The last few results of something slow to make, by what it was made from.
export function remembered(make, limit = 24) {
  const kept = new Map();
  return (...args) => {
    const key = JSON.stringify(args);
    if (!kept.has(key)) {
      if (kept.size >= limit) kept.delete(kept.keys().next().value);
      kept.set(key, make(...args));
    }
    return kept.get(key);
  };
}
