import { ease } from "./biology.logic.js";
// One beat, 0…1. At 75 beats a minute it takes 0.8 s: the atria squeeze for 0.1 s, the ventricles
// for 0.3 s, and then all of it rests. In a fast heart it is mostly the rest that gets shorter.
export function parts(bpm) {
  const whole = 60 / bpm;
  const squeeze = Math.sqrt(whole / 0.8);
  return { atria: (0.1 * squeeze) / whole, ventricles: (0.3 * squeeze) / whole };
}
export function beat(bpm, phase) {
  const { atria: a, ventricles: v } = parts(bpm);
  const end = a + v;
  const stage = phase < a ? "atria" : phase < end ? "ventricles" : "rest";
  const fill = ease(phase, end + 0.02, end + (1 - end) * 0.55);
  return {
    stage,
    atria: Math.sin(Math.PI * Math.min(1, phase / (a * 1.5))),
    ventricles: phase < end ? ease(phase, a, a + v * 0.85) : 1 - fill, // how far emptied
    av: phase < end ? 1 - ease(phase, a, a + 0.035) : ease(phase, end, end + 0.05),
    sl: phase < end ? ease(phase, a + 0.02, a + 0.06) : 1 - ease(phase, end - 0.01, end + 0.03),
    filling: phase < a ? 0.8 + 0.2 * ease(phase, 0, a) : phase < end ? 1 : 1 + 0.8 * fill, // how far blood has come, counted over beats
    ejected: ease(phase, a + 0.02, end),
  };
}
// The blood one ventricle sends out: about 70 mL at rest, up to about 110 mL in effort (an adult, untrained).
export const stroke = (bpm) => Math.round(70 + 40 * ease(bpm, 70, 130));
export const perMinute = (bpm) => (stroke(bpm) * bpm) / 1000; // litres
const bump = (x, at, wide, high) => high * Math.exp(-(((x - at) / wide) ** 2));
// The electric signal (mV, lead II, schematic): P, QRS and T in the time of the squeezes they start and end.
export function ecg(bpm, phase) {
  const { atria: a, ventricles: v } = parts(bpm);
  return bump(phase, a * 0.35, a * 0.3, 0.14) + bump(phase, a * 0.9, 0.008, -0.12) + bump(phase, a + 0.012, 0.011, 1.05) + bump(phase, a + 0.036, 0.01, -0.25) + bump(phase, a + v * 0.78, v * 0.15, 0.28);
}
