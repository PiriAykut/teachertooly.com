// kind: what is in the flask, the strength of the weak partner, and what the burette holds.
export const kinds = { strong: { acid: true }, weak: { acid: true, pKa: 4.74 }, ammonia: { acid: false, pKa: 9.26 } };
export const MAX = 50; // mL in the burette
export const DROP = 0.05;
const KW = 1e-14;
// pH after v mL of the titrant (cb mol/L) to va mL of the sample (ca mol/L): the charges balance.
export function phAt({ kind, ca, cb, va }, v) {
  const all = va + v;
  const [sample, added] = [(ca * va) / all, (cb * v) / all];
  const { acid, pKa } = kinds[kind];
  const Ka = pKa ? 10 ** -pKa : null;
  const extra = (h) => {
    const oh = KW / h;
    if (acid) return h + added - oh - (Ka ? (sample * Ka) / (Ka + h) : sample);
    return h + (sample * h) / (Ka + h) - oh - added;
  };
  let [low, high] = [-1, 15];
  for (let n = 0; n < 60; n += 1) { const mid = (low + high) / 2; if (extra(10 ** -mid) > 0) low = mid; else high = mid; }
  return (low + high) / 2;
}
export const equivalence = ({ ca, cb, va }) => (ca * va) / cb;
