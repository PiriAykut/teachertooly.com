// The Name Picker's draw, shared between paired devices as "tool:spin". The phone app has the
// same rules in .mobile/src/board/remote.ts (`draws`); change both together.
//   names: the names that were in this draw, one per line; prize: which of them was drawn
//   at, ends: when the countdown began and ends (the server's clock); seconds: its length
//   picked: who was picked before this draw, oldest first
//   view: "wheel", or "names" for names running past; a long list always runs (`viewOf`)
export const emptyDraw = { prize: null, names: "", at: 0, ends: 0, seconds: 5, picked: [], view: "wheel" };

// More names than this cannot be read on a wheel.
export const wheelLimit = 20;
export const viewOf = (draw, count) => (count > wheelLimit ? "names" : draw.view);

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
  view: mine.view,
  ends: (shared.at ?? 0) + emptyDraw.seconds * 1000,
  picked: readDraw(mine, linesOf(mine.names).concat(mine.picked), Infinity).picked,
  ...shared,
});

// The last name left needs no countdown: it is picked at once.
export const nextDraw = (draw, names, now, random = Math.random) => {
  const { left, picked } = readDraw(draw, names, now);
  return { prize: Math.floor(random() * left.length), names: left.join("\n"), at: now, ends: now + (left.length > 1 ? draw.seconds * 1000 : 0), seconds: draw.seconds, picked, view: draw.view };
};

/** What the wheel is drawn from: its slices around the pointer on the right, the angle at which the
    picked name rests there, and how many times it turns first. `seed` moves the stop within the slice. */
export const wheelOf = (names, prize, seconds, seed) => {
  const step = 360 / names.length;
  // A palette length that never puts the same color on both sides of the seam.
  const colors = [4, 3, 5].find((size) => names.length % size !== 1) ?? 4;
  const half = (Math.min(step, 359.9) / 2) * (Math.PI / 180);
  const [x, y] = [100 * Math.cos(half), 100 * Math.sin(half)];
  return {
    slices: names.map((name, index) => {
      const text = name.length > 18 ? `${name.slice(0, 17)}…` : name;
      return {
        path: names.length > 1 ? `M0 0L${x} ${-y}A100 100 0 0 1 ${x} ${y}Z` : "",
        turn: index * step, text, color: index % colors, size: Math.min(13, 300 / names.length, 47 / (text.length * 0.6)),
      };
    }),
    rest: -prize * step + (((seed % 71) / 70) - 0.5) * 0.7 * Math.min(step, 60),
    turns: Math.round(3 + seconds * 0.7),
  };
};

/** The names that run past, the picked one last but one: it stops in the middle of the three in view. */
export const reelOf = (names, prize, seconds, random = Math.random) => {
  const items = [];
  const steps = Math.max(12, Math.min(200, Math.round(seconds * 8)));
  const other = (not) => {
    const pool = names.filter((name) => !not.includes(name));
    return (pool.length ? pool : names)[Math.floor(random() * (pool.length || names.length))];
  };
  for (let i = 0; i <= steps; i += 1) items.push(other([items[i - 1], i === steps ? names[prize] : undefined]));
  return [...items, names[prize], other([names[prize]])];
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
