// A breath, 0…1: breathing in takes two fifths of it, breathing out the rest.
export const IN = 0.4;
export const levelAt = (phase) => (phase < IN ? (1 - Math.cos((Math.PI * phase) / IN)) / 2 : (1 + Math.cos((Math.PI * (phase - IN)) / (1 - IN))) / 2);
// The moment of a breath at which the lungs are this full (0…1), going in or coming out.
export const phaseOf = (level, out = false) => { const turn = Math.acos(1 - 2 * Math.min(1, Math.max(0, level))) / Math.PI; return out ? 1 - turn * (1 - IN) : turn * IN; };
// Litres, an adult: what stays in after a calm breath out (2.4), and the breath on top of it.
export const REST = 2.4;
export const volumeAt = (phase, depth) => REST + depth * levelAt(phase);
export const airPerMinute = (rate, depth) => rate * depth;
// Litres per second, in (+) or out (-).
export function flowAt(phase, rate, depth) {
  const turns = rate / 60;
  return phase < IN ? ((depth * Math.PI) / IN / 2) * Math.sin((Math.PI * phase) / IN) * turns : -((depth * Math.PI) / (1 - IN) / 2) * Math.sin((Math.PI * (phase - IN)) / (1 - IN)) * turns;
}
