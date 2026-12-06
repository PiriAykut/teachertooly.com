// A free visit starts from the defaults (session.js). The app is loaded only after that,
// because its modules read what was saved (class list, theme, language) as they load.
import { sessionReady } from "./session";

sessionReady.then(() => import("./boot.jsx"));

// Keeps the site usable offline (public/sw.js is written by the build).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js"));
} else if (import.meta.env.DEV && "serviceWorker" in navigator) {
  // A worker left by an earlier build on this address would keep showing its old pages.
  navigator.serviceWorker.getRegistrations().then((all) => all.forEach((one) => one.unregister()));
}
