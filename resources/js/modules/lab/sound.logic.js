// One round of a tone from −1 to 1; `turn` is how far through it, 0–1.
export const shapes = {
  sine: (turn) => Math.sin(turn * 2 * Math.PI),
  square: (turn) => (turn % 1 < 0.5 ? 1 : -1),
  triangle: (turn) => { const at = (turn + 0.25) % 1; return at < 0.5 ? 4 * at - 1 : 3 - 4 * at; },
  sawtooth: (turn) => { const at = (turn + 0.5) % 1; return 2 * at - 1; },
};
// Speed of sound in m/s: air at 20 °C, water at 20 °C, steel (long waves in a rod are slower).
export const speeds = { air: 343, water: 1482, steel: 5960 };
const rows = [["do", "C", 0], ["re", "D", 2], ["mi", "E", 4], ["fa", "F", 5], ["sol", "G", 7], ["la", "A", 9], ["si", "B", 11], ["do2", "C", 12]];
// Equal temperament from A4 = 440 Hz; C4 lies nine half steps below.
export const notes = rows.map(([id, letter, step]) => ({ id, letter, hz: 440 * 2 ** ((step - 9) / 12) }));
// How loud the loudspeaker gets: never full, and quiet unless asked for.
export const gainOf = ({ volume, amplitude }) => (volume / 100) ** 2 * (amplitude / 100) * 0.3;
