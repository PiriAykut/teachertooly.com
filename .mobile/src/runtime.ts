import * as Crypto from "expo-crypto";
import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { createAccount } from "./account";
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
const api = createApi(API_URL, fetch, 20000, () => account.get()?.token, `TeacherTooly (${Platform.OS === "ios" ? "iPhone" : "Android"} ${system.Release ?? Platform.Version})`);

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
