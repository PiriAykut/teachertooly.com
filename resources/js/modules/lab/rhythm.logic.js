// Beats as rows of steps: "x" sounds, "." is silent. `groups`: how the steps are counted in beats;
// `each`: steps in one beat of the speed (in 7/8 and 9/8 a step is a quaver and the beat a crotchet).
export const drums = ["bass", "snare", "cymbal", "clap", "darbuka", "triangle"];
export const meters = {
  "2/4": { groups: [4, 4], each: 4 }, "3/4": { groups: [4, 4, 4], each: 4 }, "4/4": { groups: [4, 4, 4, 4], each: 4 },
  "6/8": { groups: [6, 6], each: 6 }, "7/8": { groups: [3, 2, 2], each: 2 }, "9/8": { groups: [2, 2, 2, 3], each: 2 },
};
export const stepsOf = (meter) => meters[meter].groups.reduce((sum, n) => sum + n, 0);
export const stepTime = (meter, bpm) => 60 / bpm / meters[meter].each;
const grid = (rows, size) => Object.fromEntries(drums.map((id) => [id, rows[id] ?? ".".repeat(size)]));
export const presets = {
  rock: { meter: "4/4", bpm: 100, grid: grid({ bass: "x.......x.x.....", snare: "....x.......x...", cymbal: "x.x.x.x.x.x.x.x." }, 16) },
  march: { meter: "2/4", bpm: 110, grid: grid({ bass: "x...x...", snare: "..x...xx", cymbal: "x......." }, 8) },
  waltz: { meter: "3/4", bpm: 120, grid: grid({ bass: "x...........", clap: "....x...x...", triangle: "x..........." }, 12) },
  six: { meter: "6/8", bpm: 70, grid: grid({ bass: "x.....x.....", darbuka: "....x.....x.", triangle: "x.....x....." }, 12) },
  seven: { meter: "7/8", bpm: 120, grid: grid({ bass: "x......", darbuka: "..xx.x.", clap: "...x.x." }, 7) },
  nine: { meter: "9/8", bpm: 120, grid: grid({ bass: "x...x....", darbuka: "..x...x.x", clap: "......x.." }, 9) },
};
// The same beat in another bar: cut off, or begun again from the start.
export const fitRow = (row, size) => row.repeat(Math.ceil(size / row.length)).slice(0, size);
export const flip = (row, n) => row.slice(0, n) + (row[n] === "x" ? "." : "x") + row.slice(n + 1);
// Something that sounds good more often than not.
export function makeBeat(meter, random = Math.random) {
  const size = stepsOf(meter);
  const starts = [];
  meters[meter].groups.reduce((at, n) => { starts.push(at); return at + n; }, 0);
  const row = (strong, weak) => Array.from({ length: size }, (_, n) => (random() < (starts.includes(n) ? strong : n % 2 ? weak / 3 : weak) ? "x" : ".")).join("");
  return { bass: `x${row(0.45, 0.2).slice(1)}`, snare: `.${row(0.4, 0.1).slice(1)}`, cymbal: row(0.8, 0.6), clap: row(0.2, 0.06), darbuka: row(0.15, 0.25), triangle: row(0.15, 0.03) };
}
