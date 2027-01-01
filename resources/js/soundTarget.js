// Which of the paired devices a sound is heard from. Every device works it out from the same
// facts and comes to the same answer: the one that was chosen while it is there, else the one
// that is most likely the classroom's board. The phone app shows no board, so it has no sound.

const BOARD = /tahta|pano|projek|board|panel|beamer|pizarra|lousa|tableau|lavagna|доска|سبورة|黒板|\btv\b/iu;

// The name a device goes by: the one its manager gave it, else its own.
export const soundName = (device) => (device.via === "managed" ? device.title || device.name : device.name || device.title) || "";

const likeness = (device) =>
  (device.kind === "phone" ? -16 : 0)
  + (BOARD.test(soundName(device)) ? 8 : 0)
  // A screen that only shows the lesson.
  + (device.role === "view" ? 4 : 0)
  // Someone typed the code this device shows, or it holds the code the others joined with.
  + (device.via === "managed" ? 2 : 0)
  + (device.is_owner ? 1 : 0);

// `away(id)`: that device has paused syncing, so nothing reaches it.
export const soundDevices = (room, away = () => false) =>
  (room?.devices ?? []).filter((one) => one.kind !== "app" && (one.id === room.me || (one.online && !away(one.id))));

export function pickSound(room, chosen, away) {
  const there = soundDevices(room, away);
  return there.find((one) => one.id === chosen)?.id
    ?? [...there].sort((a, b) => likeness(b) - likeness(a) || a.id - b.id)[0]?.id ?? null;
}

// Many sounds are made by every device by itself (a bell when the time is up) and passed on as
// well. Says whether one that comes in, or is made here, has just been heard the other way.
export function echoes() {
  const own = new Map();
  const given = new Map();
  const within = (at, ms) => at !== undefined && Date.now() - at < ms;
  return {
    own(id) {
      const again = within(given.get(id)?.at, 2000);
      if (!again) own.set(id, Date.now());
      return again;
    },
    given(id, from) {
      const before = given.get(id);
      if (within(own.get(id), 4000) || (before && before.from !== from && within(before.at, 3000))) return true;
      given.set(id, { from, at: Date.now() });
      return false;
    },
  };
}
