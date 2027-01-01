// Fixtures, knockout brackets and tables. A match is { key, round, home, away } with the ids of
// its teams; a result is [home score, away score, side that won on penalties or null].
import { isWhole } from "./logic";

export const FEWEST = 3;
export const MOST = 16;
export const TOP_SCORE = 199;
export const goodResult = (one) => Array.isArray(one) && one.length === 3 && isWhole(one[0], 0, TOP_SCORE) && isWhole(one[1], 0, TOP_SCORE) && [null, 0, 1].includes(one[2]);

// The circle method: the first team stays, the others move on by one place each round. With an
// odd number somebody meets the empty place and has no match. → [{ matches, rest }]
export function fixtures(ids, twice = false) {
  let circle = ids.length % 2 ? [...ids, null] : [...ids];
  const n = circle.length;
  const rounds = [];
  for (let round = 0; round < n - 1; round += 1) {
    const matches = [];
    let rest = null;
    for (let at = 0; at < n / 2; at += 1) {
      const pair = [circle[at], circle[n - 1 - at]];
      // Turned round now and then, so that nobody plays at home all the time.
      const [home, away] = (at === 0 ? round % 2 : at % 2) ? [pair[1], pair[0]] : pair;
      if (home === null || away === null) rest = home ?? away;
      else matches.push({ key: `l:${home}-${away}`, round, home, away });
    }
    rounds.push({ matches, rest });
    circle = [circle[0], circle[n - 1], ...circle.slice(1, n - 1)];
  }
  if (!twice) return rounds;
  return [...rounds, ...rounds.map(({ matches, rest }) => ({ rest, matches: matches.map(({ home, away, round }) => ({ key: `l:${away}-${home}`, round: round + n - 1, home: away, away: home })) }))];
}

// Who stands where in a bracket: 1 meets the last, and 1 and 2 cannot meet before the final.
export function seeds(size) {
  let order = [0];
  while (order.length < size) order = order.flatMap((one) => [one, order.length * 2 - 1 - one]);
  return order;
}
export const sizeFor = (count) => 2 ** Math.ceil(Math.log2(count));
export const sideWon = (result) => (!result ? null : result[0] > result[1] ? 0 : result[1] > result[0] ? 1 : result[2]);

// Every round of the knockout. Where a place is empty the other team goes through (`bye`);
// teams not known yet are null, and such a match has no key.
export function bracket(ids, results) {
  const places = seeds(sizeFor(ids.length)).map((n) => ids[n] ?? null);
  const rounds = [];
  let line = places;
  for (let round = 0; line.length > 1; round += 1) {
    const matches = [];
    for (let at = 0; at < line.length; at += 2) {
      const [home, away] = [line[at], line[at + 1]];
      const bye = round === 0 && (home === null) !== (away === null);
      const key = home && away ? `c:${home}-${away}` : null;
      const side = key ? sideWon(results[key]) : null;
      matches.push({ key, round, home, away, bye, winner: bye ? home ?? away : side === null ? null : [home, away][side] });
    }
    rounds.push({ matches, rest: null });
    line = matches.map((one) => one.winner);
  }
  return rounds;
}
export const roundsOf = (s) => (s.format === "cup" ? bracket(s.teams.map(({ id }) => id), s.results) : fixtures(s.teams.map(({ id }) => id), s.twice));
export const playable = (rounds) => rounds.flatMap(({ matches }) => matches).filter(({ key }) => key);

// 3 points for a win, 1 for a draw. Order: points, goal difference, goals scored; equal teams share a place.
export function table(ids, matches, results) {
  const rows = new Map(ids.map((id) => [id, { id, played: 0, won: 0, drawn: 0, lost: 0, scored: 0, against: 0, points: 0 }]));
  matches.forEach(({ key, home, away }) => {
    const result = results[key];
    if (!result) return;
    [[home, 0], [away, 1]].forEach(([id, side]) => {
      const row = rows.get(id);
      const [own, other] = [result[side], result[1 - side]];
      row.played += 1;
      row.scored += own;
      row.against += other;
      if (own > other) { row.won += 1; row.points += 3; } else if (own === other) { row.drawn += 1; row.points += 1; } else row.lost += 1;
    });
  });
  const order = (a, b) => b.points - a.points || (b.scored - b.against) - (a.scored - a.against) || b.scored - a.scored;
  const all = [...rows.values()];
  return all.map((row) => ({ ...row, place: 1 + all.filter((other) => order(other, row) < 0).length })).sort(order);
}

// Results of matches that are no longer played are dropped; those of the other format stay
// as long as their teams are there. Later rounds of a cup hang on earlier ones, so once is not enough.
export function tidy(s) {
  const teams = new Set(s.teams.map(({ id }) => id));
  const mine = s.format === "cup" ? "c:" : "l:";
  let results = Object.fromEntries(Object.entries(s.results).filter(([key]) => key.slice(2).split("-").every((id) => teams.has(id))));
  for (;;) {
    const keys = new Set(playable(roundsOf({ ...s, results })).map(({ key }) => key));
    // With one round only, the return matches are kept for when they are wanted again.
    const kept = Object.entries(results).filter(([key]) => !key.startsWith(mine) || keys.has(key) || (mine === "l:" && !s.twice && keys.has(`l:${key.slice(2).split("-").reverse().join("-")}`)));
    if (kept.length === Object.keys(results).length) break;
    results = Object.fromEntries(kept);
  }
  return { ...s, results };
}
export const nowPlaying = (s, rounds = roundsOf(s)) => {
  const all = playable(rounds);
  return all.find(({ key }) => key === s.match) ?? all.find(({ key }) => !s.results[key]) ?? all[0];
};
export function championsOf(s, rounds = roundsOf(s)) {
  if (s.format === "cup") { const { winner } = rounds.at(-1).matches[0]; return winner ? [winner] : []; }
  const all = playable(rounds);
  return all.every(({ key }) => s.results[key]) ? table(s.teams.map(({ id }) => id), all, s.results).filter(({ place }) => place === 1).map(({ id }) => id) : [];
}
