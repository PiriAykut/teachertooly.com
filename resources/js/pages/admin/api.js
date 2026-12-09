import { useSyncExternalStore } from "react";

// The admin panel's own session, apart from the app's account (account.js): its own sign-in,
// token and storage key. The key does not start with "ftt-", so the board never clears it.
const KEY = "tt-admin-session";
const API = (import.meta.env.VITE_API_URL || window.location.origin).replace(/\/+$/, "");

const saved = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};

let session = saved();
const listeners = new Set();
const keep = (next) => {
  session = next;
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    // Private mode: signed in for this visit only.
  }
  listeners.forEach((listener) => listener());
};
// Signing in or out in another tab counts here too.
window.addEventListener("storage", (event) => { if (event.key === KEY) { session = saved(); listeners.forEach((listener) => listener()); } });

export const useAdmin = () => useSyncExternalStore((listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
}, () => session);

// How many requests are waiting for an answer: the panel shows that it is working.
let pending = 0;
const waiters = new Set();
const count = (step) => {
  pending += step;
  waiters.forEach((listener) => listener());
};
export const useLoading = () => useSyncExternalStore((listener) => {
  waiters.add(listener);
  return () => waiters.delete(listener);
}, () => pending > 0);

// A POST answered with { status, message, data }; fails with { error }.
export async function api(path, body = {}) {
  count(1);
  try {
    return await ask(path, body);
  } finally {
    count(-1);
  }
}

async function ask(path, body) {
  let response;
  try {
    response = await fetch(`${API}/api${path}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Timezone": Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw { error: "offline" };
  }
  const answer = await response.json().catch(() => ({}));
  // The token has ended, or the admin right is gone: back to the sign-in screen.
  if (session && (answer.relogin || answer.message === "forbidden")) keep(null);
  if (response.status === 429) throw { error: "too_many" };
  if (!response.ok || !answer.status) throw { error: answer.message || "failed", data: answer.data };
  return answer.data;
}

export const signIn = async (email, password) => keep(await api("/adminauth/login", { email, password }));
export async function signOut() {
  await api("/admin/logout").catch(() => {});
  keep(null);
}

// The letter on the round avatar: from the name, or the e-mail when there is none.
export const initialOf = (user) => (user?.name?.trim() || user?.email || "?").charAt(0).toLocaleUpperCase();
