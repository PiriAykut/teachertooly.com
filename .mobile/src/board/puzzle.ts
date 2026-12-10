// The jigsaw puzzle's shared value ("tool:puzzle"), as the board keeps it
// (resources/js/utils/puzzle.js). The phone starts, resets and finishes games and spends
// jokers; the pieces themselves are dragged on the board.

export const levels = [
  { id: "easy", pieces: 9, jokers: 3 },
  { id: "medium", pieces: 16, jokers: 3 },
  { id: "hard", pieces: 25, jokers: 4 },
  { id: "expert", pieces: 36, jokers: 4 },
  { id: "master", pieces: 64, jokers: 5 },
  { id: "legend", pieces: 120, jokers: 6 },
] as const;
export const levelOf = (id: string) => levels.find((level) => level.id === id) ?? levels[0];

export const jokerTime = { light: 15000, ghost: 10000 };
export type Joker = keyof typeof jokerTime;

export type Pic = { kind: "stock"; id: string } | { kind: "own"; key: string };
export type Game = {
  level: string; seed: number; startedAt: number; pos: Record<string, number[]>; order: number[]; done: number[];
  moves: number; misses: number; used: Record<Joker, number>; light: number; ghost: number;
};
export type Result = {
  level: string; total: number; found: number; left: number; score: number; seconds: number;
  jokers: number; jokersTotal: number; moves: number; misses: number; pic: Pic | null;
};
export type Puzzle = { pic: Pic | null; level: string; game: Game | null; result: Result | null };

export const newGame = (level: string, now: number, seed = 1 + Math.floor(Math.random() * 1e9)): Game => ({
  level, seed, startedAt: now, pos: {}, order: [], done: [], moves: 0, misses: 0, used: { light: 0, ghost: 0 }, light: 0, ghost: 0,
});

export const jokersLeft = (game: Game) => Math.max(0, levelOf(game.level).jokers - game.used.light - game.used.ghost);

export const spendJoker = (game: Game, kind: Joker, now: number): Game =>
  !jokersLeft(game) || game[kind] > now ? game : { ...game, [kind]: now + jokerTime[kind], used: { ...game.used, [kind]: game.used[kind] + 1 } };

// Out of 100, whole numbers only: the share of the pieces in their place.
export const resultOf = (game: Game, now: number, pic: Pic | null): Result => {
  const { pieces: total, jokers } = levelOf(game.level);
  const found = game.done.length;
  return {
    level: game.level, total, found, left: total - found, score: Math.floor((found * 100) / total),
    seconds: Math.max(0, Math.round((now - game.startedAt) / 1000)),
    jokers: game.used.light + game.used.ghost, jokersTotal: jokers, moves: game.moves, misses: game.misses, pic,
  };
};

// The part of a picture that is used when it is very wide or very tall (as on the board).
export const middle = (width: number, height: number) => {
  const ratio = Math.min(1.8, Math.max(0.6, width / height));
  const w = Math.round(Math.min(width, height * ratio));
  const h = Math.round(Math.min(height, width / ratio));
  return { originX: Math.floor((width - w) / 2), originY: Math.floor((height - h) / 2), width: w, height: h };
};
