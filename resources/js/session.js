import { clearAllBoards, listLibrary, removeFromLibrary } from "./boardStore";

// On the free plan nothing is kept between visits: when the site is opened afresh (a new
// tab or window, not a reload), the board, settings, class lists and game lists start from
// their defaults, signed in or not. Pro keeps everything. This only happens while the admin
// panel has the paid plan switched on.
//
// It has to run before anything reads its saved state, so main.jsx imports this file first
// and waits for `sessionReady` before drawing the page.

const limitsOn = document.querySelector('meta[name="ftt-pro-active"]')?.content === "1";
// The account itself, and what has already been shown once, are not "saved work".
const keep = new Set(["ftt-token", "ftt-user", "ftt-welcome-seen", "ftt-seen-update", "ftt-visitor", "ftt-track", "ftt-device", "ftt-pair", "ftt-pair-board", "ftt-pair-mirrors", "ftt-pair-backup", "ftt-pair-paused", "ftt-device-name"]);

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const isPro = () => {
  const user = read("ftt-user");
  return user?.plan === "pro" && !(Date.parse(user.pro_until) < Date.now());
};
// Connected with other devices (a Pro teacher's pairing): their work is not this one's to clear.
const paired = () => {
  const room = read("ftt-pair");
  return Boolean(room && (!room.is_owner || room.manager || room.targets?.length));
};

// Another tab of the site that is still open means the visit has not ended: opening a
// second tab must not empty the board in the first.
function otherTabOpen() {
  return new Promise((resolve) => {
    if (typeof BroadcastChannel === "undefined") return resolve(false);
    const probe = new BroadcastChannel("ftt-session");
    const done = (answer) => {
      probe.close();
      resolve(answer);
    };
    probe.onmessage = (event) => { if (event.data === "here") done(true); };
    probe.postMessage("anyone?");
    setTimeout(() => done(false), 120);
  });
}
function answerOtherTabs() {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel("ftt-session");
  channel.onmessage = (event) => { if (event.data === "anyone?") channel.postMessage("here"); };
}

async function startFresh() {
  try {
    if (!limitsOn) return;
    const sameVisit = sessionStorage.getItem("ftt-session") || await otherTabOpen();
    sessionStorage.setItem("ftt-session", "1");
    answerOtherTabs();
    if (sameVisit || isPro() || paired()) return;
    Object.keys(localStorage).filter((key) => key.startsWith("ftt-") && !keep.has(key)).forEach((key) => localStorage.removeItem(key));
    await clearAllBoards();
    for (const item of await listLibrary()) await removeFromLibrary(item.id);
  } catch {
    // Storage is unavailable (private mode): there is nothing kept to clear.
  }
}

// Whether this visit's work will be gone when the page is closed.
export const sessionOnly = () => limitsOn && !isPro() && !paired();

export const sessionReady = startFresh();
