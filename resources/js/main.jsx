// A free visit starts from the defaults (session.js). The app is loaded only after that,
// because its modules read what was saved (class list, theme, language) as they load.
import { sessionReady } from "./session";

sessionReady.then(() => import("./boot.jsx"));

// Keeps the site usable offline (public/sw.js is written by the build).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  // Each build asks for it at an address of its own (this file's name has the build's hash), so a
  // copy Cloudflare or the browser still holds of the last one is not taken for the new one.
  const build = import.meta.url.split("/").pop().replace(/\.js.*$/, "");
  window.addEventListener("load", () => navigator.serviceWorker.register(`/sw.js?v=${build}`, { updateViaCache: "none" }));
} else if (import.meta.env.DEV && "serviceWorker" in navigator) {
  // A worker left by an earlier build on this address would keep showing its old pages.
  navigator.serviceWorker.getRegistrations().then((all) => all.forEach((one) => one.unregister()));
}
