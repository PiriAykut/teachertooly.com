import * as Crypto from "expo-crypto";
import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";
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

export const engine = createEngine({
  api: createApi(API_URL),
  store,
  credentials,
  openSocket: (url) => new WebSocket(url) as any,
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
