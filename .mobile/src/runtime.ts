import * as Crypto from "expo-crypto";
import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";
import { Alert, Platform } from "react-native";
import { createAccount } from "./account";
import { createDays, type AquariumDay, type AttendanceDay } from "./board/classroom";
import { createApi } from "./sync/api";
import { createEngine } from "./sync/engine";
import { paletteOf } from "./ui/themes";

// A released app always talks to the live site; EXPO_PUBLIC_API_URL is for development.
const LIVE = "https://teachertooly.com";
export const API_URL = (__DEV__ && process.env.EXPO_PUBLIC_API_URL) || LIVE;

export const store = {
  get: (key: string) => Storage.getItemSync(key),
  set: (key: string, value: string | null) => {
    if (value === null) Storage.removeItemSync(key);
    else Storage.setItemSync(key, value);
  },
};

// This phone's own identity; the secret proves later calls come from it. It stays in the
// app's private storage (backups are off in app.config).
export function credentials() {
  const found = store.get("device");
  if (found) return JSON.parse(found) as { device_id: string; secret: string };
  const hex = (bytes: number) => Array.from(Crypto.getRandomBytes(bytes), (n) => n.toString(16).padStart(2, "0")).join("");
  const made = { device_id: hex(16), secret: hex(32) };
  store.set("device", JSON.stringify(made));
  return made;
}

const system = Platform.constants as { Model?: string; Release?: string };
/** The name the teacher gave this phone, else its model. */
export const deviceTitle = () => store.get("title")?.trim() || system.Model || "Mobil";

// Signed in, every call carries the account's token. The user agent tells the other side of a
// pairing what system this is.
const api = createApi(API_URL, fetch, 20000, () => account.get()?.token, `TeacherTooly (${Platform.OS === "ios" ? "iPhone" : "Android"} ${system.Release ?? Platform.Version})`, () => {
  account.ended();
  engine.drop();
});

export type Profile = { avatar: string | null; plan: "free" | "pro"; pro_until: string | null; full?: boolean };
/** The account as the site has it now: its picture and plan. */
export const profile = async () => (await api<{ user: Profile }>("/profile/info", {})).user;

/** Pro bought in the app (Google Play): the server asks Play, never takes the app's word. */
export const billing = {
  account: () => api<{ account_id: string; products: string[] }>("/billing/account", {}),
  verify: async (token: string) => (await api<{ user: Profile }>("/billing/play", { token })).user,
};

export type Session = { id: number; current: boolean; name: string | null; platform: string | null; user_agent: string | null; ip: string | null; last_used: string | null };
/** Where the account is signed in; ending one signs that device out. */
export const sessions = {
  list: async () => (await api<{ sessions: Session[] }>("/authprivate/sessions", {})).sessions,
  end: async (id: number) => (await api<{ sessions: Session[] }>("/authprivate/end", { id })).sessions,
};

export const account = createAccount({
  api,
  store,
  // Loaded only when used: a build without the native module still opens.
  google: () => require("@react-native-google-signin/google-signin").GoogleSignin,
});

export const useAccount = () => {
  useSyncExternalStore(account.subscribe, account.version);
  return account.get();
};

export const engine = createEngine({
  api,
  store,
  credentials,
  openSocket: (url) => new WebSocket(url) as any,
  name: deviceTitle,
});

export const useEngine = () => {
  useSyncExternalStore(engine.subscribe, engine.version);
  return engine.state();
};

let palette = paletteOf(store.get("theme"));
const listeners = new Set<() => void>();
export const setTheme = (id: string) => {
  store.set("theme", id);
  palette = paletteOf(id);
  listeners.forEach((l) => l());
};
export const useTheme = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => palette,
  );

// Attendance and the aquarium, per class and day, with the signed-in teacher's account.
// Saving them is Pro: said once while the app is open.
let told = false;
const saving = <T,>(path: string, body: Record<string, unknown>) =>
  api<T>(path, body).catch((error) => {
    if (error?.error === "pro_required" && !told) {
      told = true;
      // Asked for here: the words themselves import this file.
      const { t } = require("./i18n") as typeof import("./i18n");
      Alert.alert("TeacherTooly Pro", t("pro_required"));
    }
    throw error;
  });
const days = { api: saving, store, who: () => account.get()?.email ?? null };
export const attendanceDays = createDays<AttendanceDay>({ ...days, kind: "attendance" });
export const aquariumDays = createDays<AquariumDay>({ ...days, kind: "aquarium" });

export type Classes = { list: { id: string; name: string; names: string }[]; active: string | null };
/** The teacher's classes as last read, kept for offline use. */
export const savedClasses = (): Classes => JSON.parse(store.get(`classes:${account.get()?.email}`) ?? "null") ?? { list: [], active: null };
export async function loadClasses(): Promise<Classes> {
  const who = account.get()?.email;
  if (!who) return savedClasses();
  try {
    const data = await api<{ classes: Classes["list"]; active: string | null }>("/classes/list", {});
    store.set(`classes:${who}`, JSON.stringify({ list: data.classes, active: data.active }));
  } catch {
    // Offline: the phone's copy is used.
  }
  return savedClasses();
}
