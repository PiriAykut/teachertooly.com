import { useSyncExternalStore } from "react";

// Accounts, plans and sync. All of it is off unless the site is built with VITE_API_URL
// (the Laravel service in api.teachertooly.com/); without it the site is exactly the free, account-less
// board it has always been. The free plan's limits are switched on in the admin panel, and
// VITE_PRO_URL is where "Go Pro" leads once there is a checkout.

const API = (import.meta.env.VITE_API_URL || window.location.origin).replace(/\/+$/, "");
export const accountsEnabled = Boolean(API);
// The page says whether the panel has switched the paid plan on (app.blade.php).
export const limitsEnabled = accountsEnabled && typeof document !== "undefined" && document.querySelector('meta[name="ftt-pro-active"]')?.content === "1";
// The panel has closed the packages: no prices and nothing to buy, everything is free. Until
// when is known only when the admin shows it.
const closedMark = accountsEnabled && typeof document !== "undefined" ? document.querySelector('meta[name="ftt-plans-closed"]') : null;
export const plansClosed = Boolean(closedMark);
export const freeUntil = closedMark?.content || null;
export const TRIAL_DAYS = 15;
export const proUrl = import.meta.env.VITE_PRO_URL || "";

// What a visitor without an account may do: the free plan in the API's config/plans.php.
const freeLimits = { boards: 1, class_lists: 1, seating_plans: 1, game_words: 8, saved_game_sets: 0 };

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode: signed in for this visit only.
  }
};

let state = { token: accountsEnabled ? read("ftt-token") : null, user: accountsEnabled ? read("ftt-user") : null, sync: "idle", dialog: null };
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};
export const getAccount = () => state;
export const useAccount = () => useSyncExternalStore((listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
}, getAccount);

// The browser's time zone: the server counts days on this clock.
const zone = () => ({ "X-Timezone": Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" });

// A POST whose answer is a file rather than the usual { status, message, data }.
export const apiResponse = (path, body) => fetch(`${API}/api${path}`, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...zone() },
  body: JSON.stringify(body),
});

// The same call giving back the answer as it comes: for files, sent or received.
export const apiRaw = (path, body = {}) => {
  const form = body instanceof FormData;
  return fetch(`${API}/api${path}`, {
    method: "POST",
    headers: { Accept: "application/json", ...(form ? {} : { "Content-Type": "application/json" }), ...zone(), ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}) },
    body: form ? body : JSON.stringify(body),
  });
};

// An upload that says how far it is (`fetch` cannot); gives the API's answer.
export const apiUpload = (path, form, onPart) => new Promise((resolve, reject) => {
  const request = new XMLHttpRequest();
  request.open("POST", `${API}/api${path}`);
  const headers = { Accept: "application/json", ...zone(), ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}) };
  Object.entries(headers).forEach(([key, value]) => request.setRequestHeader(key, value));
  request.upload.onprogress = (event) => event.lengthComputable && onPart?.(event.loaded / event.total);
  request.onload = () => {
    try {
      resolve(JSON.parse(request.responseText));
    } catch {
      resolve({});
    }
  };
  request.onerror = () => reject(new Error("offline"));
  request.send(form);
});

// One request to the API: always a POST, answered with { status, message, data }.
// Gives back `data`; fails with { error, data } where error is the API's short code.
export async function api(path, body = {}) {
  let response;
  try {
    response = await fetch(`${API}/api${path}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...zone(),
        ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    // Nothing answered: the API is not running, or it refuses this site's address (CORS).
    if (import.meta.env.DEV) console.warn(`[ftt] No answer from ${API}. Is the API running there, and is ${location.origin} in the API's FTT_ALLOWED_ORIGINS?`);
    throw { error: "offline" };
  }
  const answer = await response.json().catch(() => ({}));
  if (answer.relogin && state.token) signedOut();
  if (answer.message === "pro_required") proWarning();
  if (response.status === 429) throw { error: "too_many" };
  if (!response.ok || !answer.status) throw { error: answer.message || "failed", data: answer.data };
  return answer.data;
}

const signedIn = (token, user) => {
  write("ftt-token", token);
  write("ftt-user", user);
  // A teacher on the free plan is told, once at sign-in, what Pro would keep for them.
  set({ token, user, dialog: limitsEnabled && user.plan !== "pro" ? "promo" : state.dialog });
  window.dispatchEvent(new Event("ftt-signed-in"));
};
const signedOut = () => {
  write("ftt-token", null);
  write("ftt-user", null);
  write("ftt-sync", null);
  set({ token: null, user: null, sync: "idle" });
  window.dispatchEvent(new Event("ftt-signed-out"));
};

const device = () => navigator.platform || "browser";
export async function register(name, email, password, locale) {
  const { token, user } = await api("/auth/register", { name, email, password, locale, device: device() });
  signedIn(token, user);
}
export async function login(email, password) {
  const { token, user } = await api("/auth/login", { email, password, device: device() });
  signedIn(token, user);
}
// The ID token from Google's button (components/GoogleButton.jsx).
export async function loginWithGoogle(credential, locale) {
  const { token, user } = await api("/auth/google", { credential, locale, device: device() });
  signedIn(token, user);
}
export const googleClient = () => document.querySelector('meta[name="ftt-google-client"]')?.content || "";
export const forgotPassword = (email, locale) => api("/auth/forgot", { email, locale });
export async function resetPassword(email, resetToken, password) {
  const { token, user } = await api("/auth/reset", { email, token: resetToken, password, device: device() });
  signedIn(token, user);
}
export async function signOut() {
  await api("/authprivate/logout").catch(() => {});
  signedOut();
}
export async function deleteAccount() {
  await api("/profile/delete");
  try {
    localStorage.removeItem(`ftt-roster-${state.user?.id}`);
  } catch {
    // Nothing kept.
  }
  signedOut();
}
export async function updateProfile(patch) {
  const { user } = await api("/profile/save", patch);
  write("ftt-user", user);
  set({ user });
}
export async function changeEmail(email, current) {
  const { user } = await api("/profile/email", { email, current_password: current });
  write("ftt-user", user);
  set({ user });
}
// The profile picture: cut to a square and made small here, so a phone photo can be chosen.
export async function changeAvatar(file) {
  const picture = await createImageBitmap(file);
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(side, 320);
  const paint = canvas.getContext("2d");
  paint.fillStyle = "#fff";
  paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  const small = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  const form = new FormData();
  form.append("file", small, "avatar.jpg");
  const answer = await (await apiRaw("/profile/avatar", form)).json();
  if (!answer.status) throw { error: answer.message || "failed" };
  write("ftt-user", answer.data.user);
  set({ user: answer.data.user });
}
export async function removeAvatar() {
  const { user } = await api("/profile/avatar_delete");
  write("ftt-user", user);
  set({ user });
}
export const avatarOf = (user) => (user?.avatar ? `${API}${user.avatar}` : null);
// The letter on the round avatar: from the name, or the e-mail when there is none.
export const initialOf = (user) => (user?.name?.trim() || user?.email || "?").charAt(0).toLocaleUpperCase();
export const changePassword = (current, password) => api("/profile/password", { current_password: current, password });
// The plan may have changed since last visit (Pro bought, or ended).
export async function refreshAccount() {
  if (!state.token) return;
  const { user } = await api("/profile/info");
  write("ftt-user", user);
  set({ user });
}

export const openDialog = (dialog) => set({ dialog });
export const closeDialog = () => set({ dialog: null });
// Whether saving, pairing and several devices are open: Pro, or the plan not switched on.
export const isFull = (user = state.user) => !limitsEnabled || user?.plan === "pro";
// "You need Pro", once a visit for what happens by itself (saving in the background).
let warned = false;
export const proWarning = () => {
  if (warned) return;
  warned = true;
  openDialog("need");
};
export const setSyncState = (sync) => set({ sync });

// What Pro costs, in one place: every price on the site comes from here.
export const proPrices = { currency: "USD", monthly: 3.99, yearly: 29 };
// A price in the reader's own number format: "$29", "29 $", "$3.99", "3,99 $"...
export const formatPrice = (amount, locale) => new Intl.NumberFormat(locale, {
  style: "currency",
  currency: proPrices.currency,
  minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  maximumFractionDigits: 2,
}).format(amount);
// How much cheaper a year is than twelve months, in whole percent.
export const yearlySaving = () => Math.round((1 - proPrices.yearly / (proPrices.monthly * 12)) * 100);

// Backgrounds the free plan may use (the rest of the Background panel is Pro): the three
// simplest patterns besides a plain board, three colours and the first three pictures.
export const freeBackgrounds = { patterns: ["plain", "dots", "lines", "grid"], colors: ["white", "cream", "blue"], pictures: 3 };

// The plan in force for whoever is using the site right now.
export function usePlan() {
  const { user } = useAccount();
  const isPro = user?.plan === "pro";
  const limits = user?.limits ?? freeLimits;
  // How many lines a word game may use; null when there is no limit.
  const wordLimit = limitsEnabled && !isPro ? limits.game_words : null;
  return { isPro, limits, wordLimit };
}
