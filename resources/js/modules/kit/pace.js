// The one clock of everything that moves in the tools. All of it is drawn in the same frame, and
// how long a frame takes decides how many there are: a light one is drawn on every refresh of the
// screen (up to 60-75 a second), a heavy one or a slow board gets about 30, at worst 20, so that
// buttons and the drawing pen always have their turn. Movements go by the time passed, so they
// are as fast as before.

const GAPS = [12, 31, 47];
// Milliseconds of work in one frame: above UP it goes a step slower, below DOWN a step faster.
const UP = [6, 16];
const DOWN = [3.5, 10];

// The next step, from the one in use and the usual cost of a frame.
export function nextPace(pace, cost) {
  if (pace < UP.length && cost > UP[pace]) return pace + 1;
  if (pace > 0 && cost < DOWN[pace - 1]) return pace - 1;
  return pace;
}

const runs = new Set();
let frame = 0;
let last = 0;
let pace = 0;
let cost = 0;
let drawn = 0;
let held = false;
let began = 0;

// A message sent in a frame arrives when its drawing, and what React does after it, is over.
const over = typeof MessageChannel === "undefined" ? null : new MessageChannel();
if (over) {
  over.port1.onmessage = () => {
    // One long stop (another tool opening, a file being read) is not the usual cost.
    cost += (Math.min(40, performance.now() - began) - cost) * 0.1;
    drawn += 1;
    if (drawn < 15) return;
    const next = nextPace(pace, cost);
    if (next !== pace) { pace = next; drawn = 0; }
  };
  // Node, in the tests, would wait for it.
  over.port1.unref?.();
}

function turn(now) {
  frame = requestAnimationFrame(turn);
  if (now - last < GAPS[pace]) return;
  last = now;
  began = performance.now();
  for (const run of [...runs]) if (runs.has(run)) run(now);
  over?.port2.postMessage(0);
}
const look = () => {
  const on = runs.size > 0 && !held;
  if (on && !frame) frame = requestAnimationFrame(turn);
  if (!on && frame) { cancelAnimationFrame(frame); frame = 0; }
  if (!runs.size) { pace = 0; cost = 0; drawn = 0; }
};

// Calls run(time) on every frame until what it gives back is called.
export function eachFrame(run) {
  runs.add(run);
  look();
  return () => { runs.delete(run); look(); };
}
// Nothing is drawn while the board is out of view (a page of the account is open).
export function holdFrames(on) {
  held = on;
  look();
}
