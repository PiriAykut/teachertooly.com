// DNA → DNA, DNA → mRNA, mRNA → protein. Strands are texts of A, T, G, C; the one that is read
// (the template) is written from its 3′ end, so what is made runs from 5′ to 3′, left to right.
const pairs = { A: "T", T: "A", G: "C", C: "G" };
export const BASES = ["A", "T", "G", "C"];
export const partner = (base) => pairs[base];
export const partners = (strand) => [...strand].map(partner).join("");
export const messenger = (template) => partners(template).replaceAll("T", "U");
export const antiOf = (codon) => [...codon].map((base) => ({ A: "U", U: "A", G: "C", C: "G" })[base]).join("");
// The standard genetic code, in the order U, C, A, G for the first, second and third letter.
const order = "UCAG";
const letters = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG";
const short = { F: "Phe", L: "Leu", S: "Ser", Y: "Tyr", C: "Cys", W: "Trp", P: "Pro", H: "His", Q: "Gln", R: "Arg", I: "Ile", M: "Met", T: "Thr", N: "Asn", K: "Lys", V: "Val", A: "Ala", D: "Asp", E: "Glu", G: "Gly" };
export function amino(codon) {
  const [a, b, c] = [...codon].map((base) => order.indexOf(base));
  const letter = letters[a * 16 + b * 4 + c];
  return letter === "*" ? "stop" : short[letter];
}
export const codonsOf = (mrna) => Array.from({ length: Math.floor(mrna.length / 3) }, (_, n) => mrna.slice(n * 3, n * 3 + 3));
// The protein: read from the first codon until a stop.
export function protein(mrna) {
  const out = [];
  for (const codon of codonsOf(mrna)) {
    const one = amino(codon);
    if (one === "stop") return { chain: out, stopped: true };
    out.push(one);
  }
  return { chain: out, stopped: false };
}
// What a change in the gene does to the protein.
export function effect(before, after) {
  if (before === after) return "same";
  const [a, b] = [protein(messenger(before)), protein(messenger(after))];
  if (b.chain[0] !== "Met") return "start";
  if (a.chain.join() === b.chain.join() && a.stopped === b.stopped) return "silent";
  return b.stopped && b.chain.length < a.chain.length ? "nonsense" : "missense";
}
