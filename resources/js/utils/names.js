// The Name Picker's draw, shared between paired devices as "tool:spin". The phone app has the
// same rules in .mobile/src/board/remote.ts (`draws`); change both together.
//   names: the names that were in this draw, one per line; prize: which of them was drawn
//   at, ends: when the countdown began and ends (the server's clock); seconds: its length
//   picked: who was picked before this draw, oldest first
export const emptyDraw = { prize: null, names: "", at: 0, ends: 0, seconds: 5, picked: [] };

const linesOf = (text) => text.split("\n").map((name) => name.trim()).filter(Boolean);

// The names not picked yet, and the picked ones still on the list. Two pupils with the same
// name count as two.
const split = (names, picked) => {
  const left = [...names];
  const out = picked.filter((name) => {
    const index = left.indexOf(name);
    if (index >= 0) left.splice(index, 1);
    return index >= 0;
  });
  return { left, picked: out };
};

export function readDraw(draw, names, now) {
  const name = linesOf(draw.names)[draw.prize] ?? null;
  const running = name !== null && now < draw.ends;
  const known = split(names, name === null || running ? draw.picked : [...draw.picked, name]);
  const winner = !running && known.picked.includes(name) ? name : null;
  return { ...known, running, winner, before: running ? linesOf(draw.names) : split(names, winner ? known.picked.slice(0, -1) : known.picked).left };
}

// Another device's draw. Older phone apps send neither the duration nor who was picked.
export const takeDraw = (mine, shared) => ({
  ...emptyDraw,
  seconds: mine.seconds,
  ends: (shared.at ?? 0) + emptyDraw.seconds * 1000,
  picked: readDraw(mine, linesOf(mine.names).concat(mine.picked), Infinity).picked,
  ...shared,
});

export const nextDraw = (draw, names, now, random = Math.random) => {
  const { left, picked } = readDraw(draw, names, now);
  return { prize: Math.floor(random() * left.length), names: left.join("\n"), at: now, ends: now + draw.seconds * 1000, seconds: draw.seconds, picked };
};

// One second at a time up to ten, then five.
export const stepSeconds = (seconds, up, min = 1) => (up ? Math.min(60, seconds < 10 ? seconds + 1 : seconds + 5) : Math.max(min, seconds <= 10 ? seconds - 1 : seconds - 5));

// Another move for the brain break: one not shown yet, and after the last one all but the
// current. The phone app has the same rule (`nextMove`).
export const nextMove = (index, seen, total, random = Math.random) => {
  const shown = [...new Set([...seen, index])];
  const fresh = Array.from({ length: total }, (_, i) => i).filter((i) => !shown.includes(i));
  const pool = fresh.length ? fresh : Array.from({ length: total }, (_, i) => i).filter((i) => i !== index);
  return { index: pool[Math.floor(random() * pool.length)], seen: fresh.length ? shown : [index] };
};
