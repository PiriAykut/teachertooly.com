// A school microscope with a 10× eyepiece: what each objective shows. Sizes in µm.
export const lenses = {
  40: { field: 4500, division: 25, soft: 0.22, light: 30, shift: 0 },
  100: { field: 1800, division: 10, soft: 0.55, light: 50, shift: 4 },
  400: { field: 450, division: 2.5, soft: 1.5, light: 80, shift: 9 },
};
// Where each slide is sharp (its thickness differs) and how large its cells are.
export const samples = { onion: { sharp: 46, size: [250, 400] }, cheek: { sharp: 54, size: [50, 80] }, blood: { sharp: 60, size: [7, 8] }, leaf: { sharp: 40, size: [25, 35] }, pond: { sharp: 50, size: [50, 300] } };
export const REACH = 2500; // how far the slide can be moved from its middle
export const sharpAt = (sample, lens) => samples[sample].sharp + lenses[lens].shift;
// Blur on the screen, in points of a picture 400 wide.
export const blurOf = (s) => Math.min(16, Math.abs(s.focus - sharpAt(s.sample, s.lens)) * lenses[s.lens].soft);
// −1 (dark) … 0 (right) … 1 (too bright)
export const glareOf = (s) => { const ratio = s.light / lenses[s.lens].light; return ratio < 1 ? ratio - 1 : Math.min(1, (ratio - 1) / 2); };
// Random numbers that are the same each time.
export function seeded(seed) {
  let a = seed;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
