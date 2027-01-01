// The address of a shared material (/studio?tool=library&material=…), read when the page opens:
// the board tidies the address before the library is there to look.
const first = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("material");
let waiting = /^[A-Za-z0-9]{24}$/.test(first ?? "") ? first : null;

export function takeShared() {
  const uid = waiting;
  waiting = null;
  return uid;
}
export const shareUrl = (uid) => `${window.location.origin}/studio?tool=library&material=${uid}`;
export const uidIn = (text) => String(text).trim().match(/(?:^|[?&]material=)([A-Za-z0-9]{24})(?:$|&)/)?.[1] ?? null;
