import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The installed Edge or Chrome, without a window, driven over its debugging protocol.
const browsers = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function openBrowser(flags = []) {
  const profile = mkdtempSync(join(process.env.TT_TMP ?? tmpdir(), "tt-browser-"));
  const child = spawn(process.env.TT_BROWSER ?? browsers.find(existsSync), ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", ...(process.env.TT_GPU ? [] : ["--disable-gpu", "--enable-unsafe-swiftshader"]), "--hide-scrollbars", "--mute-audio", ...flags, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const address = await new Promise((resolve, reject) => {
    let text = "";
    child.stderr.on("data", (data) => {
      text += data;
      const found = text.match(/ws:\/\/\S+/);
      if (found) {
        clearTimeout(late);
        resolve(found[0]);
      }
    });
    child.on("exit", () => reject(new Error("the browser closed: " + text)));
    const late = setTimeout(() => reject(new Error("the browser did not start")), 20000);
  });
  const socket = new WebSocket(address);
  await new Promise((resolve) => { socket.onopen = resolve; });
  let last = 0;
  const waiting = new Map();
  const pages = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const { resolve, reject } = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    } else pages.get(message.sessionId)?.(message);
  };
  const send = (method, params = {}, sessionId = undefined) => new Promise((resolve, reject) => {
    last += 1;
    waiting.set(last, { resolve, reject });
    socket.send(JSON.stringify({ id: last, method, params, sessionId }));
  });

  // A page in a visit of its own: its storage is not shared with the others'.
  async function newPage({ width = 1280, height = 800, mobile = false } = {}) {
    const { browserContextId } = await send("Target.createBrowserContext");
    const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId, width, height });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const problems = [];
    pages.set(sessionId, ({ method, params }) => {
      if (method === "Runtime.exceptionThrown") problems.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
      if (method === "Runtime.consoleAPICalled" && params.type === "error") problems.push(params.args.map((arg) => arg.value ?? arg.description ?? "").join(" ").slice(0, 600));
      if (method === "Page.javascriptDialogOpening") call("Page.handleJavaScriptDialog", { accept: true });
    });
    await Promise.all([call("Page.enable"), call("Runtime.enable"), call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile })]);
    const evaluate = async (code) => {
      const answer = await call("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true });
      if (answer.exceptionDetails) throw new Error(answer.exceptionDetails.exception?.description ?? answer.exceptionDetails.text);
      return answer.result.value;
    };
    const until = async (code, ms = 8000) => {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        const value = await evaluate(code).catch(() => null);
        if (value) return value;
        await wait(80);
      }
      throw new Error(`waited in vain for: ${code}`);
    };
    const mouse = (type, x, y, more = {}) => call("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1, buttons: type === "mouseReleased" ? 0 : 1, ...more });
    const page = {
      problems, evaluate, until, wait,
      go: async (url) => { await call("Page.navigate", { url }); await until("document.readyState === 'complete'", 40000); },
      // The middle of an element: a selector, or `text=…` for a button by its words or label.
      at: (target) => until(`(() => { const t = ${JSON.stringify(target)};
        const all = t.startsWith("text=") ? [...document.querySelectorAll("button, a, [role=button], label, option")].filter((e) => (e.getAttribute("aria-label") ?? e.textContent).trim() === t.slice(5) || e.textContent.trim() === t.slice(5)) : [...document.querySelectorAll(t)];
        const e = all.find((one) => one.getClientRects().length); if (!e) return null; e.scrollIntoView({ block: "nearest" }); const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`),
      clickAt: async (x, y) => { await mouse("mouseMoved", x, y, { buttons: 0 }); await mouse("mousePressed", x, y); await mouse("mouseReleased", x, y); await wait(60); },
      click: async (target) => { const { x, y } = await page.at(target); await page.clickAt(x, y); },
      drag: async (x, y, toX, toY) => { await mouse("mouseMoved", x, y, { buttons: 0 }); await mouse("mousePressed", x, y); for (let n = 1; n <= 8; n += 1) { await mouse("mouseMoved", x + ((toX - x) * n) / 8, y + ((toY - y) * n) / 8); await wait(12); } await mouse("mouseReleased", toX, toY); await wait(60); },
      // Fingers on the glass: "touchStart" | "touchMove" | "touchEnd" with [[x, y], …].
      touch: (type, points) => call("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) }),
      type: async (text) => { await call("Input.insertText", { text }); await wait(40); },
      key: async (key) => { await call("Input.dispatchKeyEvent", { type: "keyDown", key, code: key, windowsVirtualKeyCode: { Enter: 13, Escape: 27, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, PageUp: 33, PageDown: 34 }[key] ?? 0, ...(key === "Enter" ? { text: "\r" } : {}) }); await call("Input.dispatchKeyEvent", { type: "keyUp", key, code: key }); await wait(40); },
      // Requests to these addresses ("*" stands for anything) get no answer.
      block: async (...urls) => { await call("Network.enable"); await call("Network.setBlockedURLs", { urls }); },
      offline: (on) => call("Network.emulateNetworkConditions", { offline: on, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }),
      shot: async (file, full = false) => {
        const clip = full ? await evaluate("({ x: 0, y: 0, width: document.documentElement.scrollWidth, height: Math.min(4000, document.documentElement.scrollHeight), scale: 1 })") : undefined;
        const { data } = await call("Page.captureScreenshot", { format: "png", clip, captureBeyondViewport: full });
        writeFileSync(file, Buffer.from(data, "base64"));
      },
      call,
      close: () => send("Target.disposeBrowserContext", { browserContextId }),
    };
    return page;
  }
  return {
    newPage,
    close: async () => {
      await send("Browser.close").catch(() => {});
      socket.close();
      await wait(500);
      try { rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); } catch { /* Still held for a moment; it is a temporary folder. */ }
    },
  };
}
