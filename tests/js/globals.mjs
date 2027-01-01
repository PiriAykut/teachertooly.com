// The browser, as far as the modules' plain code asks for it when it is loaded in Node.
const store = new Map();
const local = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
  clear: () => store.clear(),
};
const nothing = () => {};
const put = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
put("localStorage", local);
put("sessionStorage", local);
put("BroadcastChannel", undefined);
put("navigator", { language: "en", languages: ["en"], onLine: true, userAgent: "node", platform: "node" });
put("document", { querySelector: () => null, querySelectorAll: () => [], addEventListener: nothing, removeEventListener: nothing, documentElement: { style: { setProperty: nothing }, classList: { add: nothing, remove: nothing } }, visibilityState: "visible", createElement: () => ({ style: {}, dataset: {}, getContext: () => null, setAttribute: nothing, appendChild: nothing, append: nothing }), head: { appendChild: (node) => Object.assign(node, { firstChild: { data: "" } }), append: nothing }, body: {} });
put("location", { origin: "http://localhost", href: "http://localhost/", pathname: "/", search: "", hostname: "localhost" });
put("window", globalThis);
put("addEventListener", nothing);
put("removeEventListener", nothing);
put("matchMedia", () => ({ matches: false, addEventListener: nothing, removeEventListener: nothing }));
export { store };

// The app's own clocks (saving the class list…) must not keep a finished test run open.
const every = globalThis.setInterval;
globalThis.setInterval = (...args) => {
  const timer = every(...args);
  timer.unref?.();
  return timer;
};
