import { useSyncExternalStore } from "react";
import { cached, getPair, onReady, onRemote, publish, serverNow, usePair, watchPair } from "./pair";
import { pickSound, soundDevices } from "./soundTarget";

// Paired screens show the same thing, but only one of them is heard: the classroom's board,
// until another one is chosen (`sound:out`). Players ask soundHere(); what the browser makes
// itself goes through outlet(), which opens and closes as the choice changes. A sound that
// only this device knows about (a tap on "correct") is passed on with relay().

const away = (id) => cached(`sound:away-${id}`) === true;
export function soundTarget() {
  const { room, paused } = getPair();
  return !room || paused ? null : pickSound(room, cached("sound:out")?.device, away);
}
export function soundHere() {
  const target = soundTarget();
  return target === null || target === getPair().room.me;
}

const listeners = new Set();
let last = null;
const check = () => {
  const now = `${soundHere()}:${soundTarget()}`;
  if (now === last) return;
  last = now;
  listeners.forEach((listener) => listener());
};
export const onSound = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
watchPair(check);
onReady(check);

export function chooseSound(device) {
  publish("sound:out", { device });
  check();
}
export function useSoundHere() {
  return useSyncExternalStore(onSound, soundHere, () => true);
}
// { devices, target, me } to choose from, or null when there is nothing to choose.
export function useSoundOutput() {
  const { room, paused } = usePair();
  const target = useSyncExternalStore(onSound, soundTarget, () => null);
  if (!room || paused || room.role === "view") return null;
  const devices = soundDevices(room, away);
  return devices.length > 1 ? { devices, target, me: room.me } : null;
}

// Stands in for a context's destination: silent while the sound belongs to another device.
const outlets = new Set();
export function outlet(ctx) {
  const gain = ctx.createGain();
  gain.gain.value = soundHere() ? 1 : 0;
  gain.connect(ctx.destination);
  outlets.forEach((one) => { if (one.ctx.state === "closed") outlets.delete(one); });
  outlets.add({ ctx, gain });
  return gain;
}
onSound(() => {
  const level = soundHere() ? 1 : 0;
  outlets.forEach(({ ctx, gain }) => {
    if (ctx.state !== "closed") gain.gain.setTargetAtTime(level, ctx.currentTime, 0.02);
  });
});

// Sounds passed on: the last few, so that quick taps do not replace each other on the way.
const FRESH = 5000;
const players = new Map();
const seen = new Set();
export const onCue = (kind, play) => players.set(kind, play);
export function relay(kind, value) {
  if (soundHere()) return;
  const now = serverNow();
  const cue = { id: `${now.toString(36)}${Math.random().toString(36).slice(2, 8)}`, kind, value, at: now, from: getPair().room.me };
  const list = (cached("sound:cue")?.list ?? []).filter((one) => now - one.at < FRESH);
  publish("sound:cue", { list: [...list, cue].slice(-8) });
}
onRemote((changes) => {
  if (!changes.some(({ key }) => key.startsWith("sound:"))) return;
  check();
  const list = changes.find(({ key }) => key === "sound:cue")?.value?.list;
  if (!Array.isArray(list)) return;
  for (const cue of list) {
    if (seen.has(cue.id)) continue;
    seen.add(cue.id);
    if (seen.size > 200) seen.delete(seen.values().next().value);
    if (soundHere() && Math.abs(serverNow() - cue.at) < FRESH) players.get(cue.kind)?.(cue.value, cue.from);
  }
});
