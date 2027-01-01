// An electromagnet and two ways of making electricity with a magnet.
export const CLIPS = 15;
// Pull of the coil in paper clips: with an iron core about a hundred times what the coil does alone.
export const pullOf = ({ turns, amps, core }) => (turns * amps * (core ? 1 : 0.01)) / 12;
export const clipsOf = (s) => Math.min(CLIPS, Math.floor(pullOf(s)));

// A bar magnet on the axis of a coil. Places in units of the drawing from the middle of the coil.
export const REACH = 175; // how far the magnet swings to each side
const NEAR = 78;
const FLUX = 1e-4; // Wb through a turn with the magnet in the middle
export const fluxAt = (x) => FLUX / (1 + (x / NEAR) ** 2) ** 1.5;
export const slopeAt = (x) => (-3 * FLUX * (x / NEAR ** 2)) / (1 + (x / NEAR) ** 2) ** 2.5;
// Faraday: turns × change of the flux. v: units a second; side: which pole leads (1 or -1).
export const inducedAt = (x, v, turns, side = 1) => -turns * slopeAt(x) * v * side;
export const swingAt = (cycles) => -REACH * Math.cos(2 * Math.PI * cycles);
export const swingSpeed = (cycles, rate) => REACH * 2 * Math.PI * rate * Math.sin(2 * Math.PI * cycles);

// A magnet turning between two coils.
const TURNING = 2e-4;
export const peakOf = (turns, rate) => turns * TURNING * 2 * Math.PI * rate;
export const turningAt = (cycles, turns, rate) => peakOf(turns, rate) * Math.sin(2 * Math.PI * cycles);
