// A movement with a beginning and an end: { way: 1 | -1, clock: { at: 0–1, since } }. It stops by
// itself at either end, so nothing has to be told when it is over.
export const partOf = (s, now, seconds) => Math.min(1, Math.max(0, s.clock.at + (s.clock.since === null ? 0 : (s.way * Math.max(0, now - s.clock.since)) / 1000 / seconds)));
export const travel = (s, way, now, seconds, from = partOf(s, now, seconds)) => ({ ...s, way, clock: { at: from, since: now } });
export const stay = (s, at) => ({ ...s, clock: { at: Math.min(1, Math.max(0, at)), since: null } });
export const goodTravel = (s) => (s.way === 1 || s.way === -1) && typeof s.clock.at === "number" && s.clock.at >= 0 && s.clock.at <= 1 && (s.clock.since === null || (typeof s.clock.since === "number" && s.clock.since >= 0 && s.clock.since < 1e15));
export const travelling = (s, now, seconds) => { const at = partOf(s, now, seconds); return s.clock.since !== null && (s.way > 0 ? at < 1 : at > 0); };
export const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
