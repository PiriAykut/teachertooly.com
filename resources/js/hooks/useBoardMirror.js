import { useEffect, useRef } from "react";
import { adopt, cached, isReady, keys, onRemote, publish, serverNow, takeBoard, usePair } from "../pair";

// Keeps the board in view the same on every paired device. A few times a second the
// board is read and what differs is shared; what others share is put on the board.
// Pairing is tied to one board, so the teacher's other boards stay their own. A phone
// remote can move the pairing to another board of the owner (`cmd:board`).

const lists = ["texts", "stickers", "shapes", "notes", "links", "images", "media"];
const singles = ["curtain", "ruler", "protractor"];
// After a change is received the widgets settle; only then is this device read again.
const SETTLE = 900;
// Time for the screen to draw a board that was just put in view.
const rest = () => new Promise((resolve) => setTimeout(resolve, 800));
// A command older than this was meant for another moment and is ignored.
const COMMAND_AGE = 30000;

const dataUrls = new WeakMap();
const asText = (blob) => new Promise((resolve) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.readAsDataURL(blob);
});
// Shared entries are limited in size: a large picture (a photo) is sent smaller.
const FITS = 1300000;
async function shareable(blob) {
  const text = await asText(blob);
  if (text.length <= FITS) return text;
  const picture = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  for (let edge = 1600; ; edge = Math.round(edge * 0.7)) {
    const scale = Math.min(1, edge / Math.max(picture.width, picture.height));
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
    // WebP keeps transparency; a browser without it answers with PNG, so go on shrinking.
    const smaller = canvas.toDataURL("image/webp", 0.85);
    if (smaller.length <= FITS || edge < 200) return smaller;
  }
}
// A picture as text. Reading it takes a moment: until then, undefined.
const urlOf = (blob) => {
  if (!dataUrls.has(blob)) {
    dataUrls.set(blob, undefined);
    shareable(blob).then((text) => dataUrls.set(blob, text)).catch(() => {});
  }
  return dataUrls.get(blob);
};
const blobOf = (url) => {
  const [head, body] = url.split(",");
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  const blob = new Blob([bytes], { type: head.slice(5, head.indexOf(";")) });
  dataUrls.set(blob, url);
  return blob;
};

// Which board of this device showed each room, so connecting again does not add another.
const mirrors = () => {
  try {
    return JSON.parse(localStorage.getItem("ftt-pair-mirrors")) ?? {};
  } catch {
    return {};
  }
};

const readStored = () => {
  try {
    return JSON.parse(localStorage.getItem("ftt-pair-board"));
  } catch {
    return null;
  }
};

// The board as shared entries. Entries that cannot be read yet are left out.
function snapshot(board) {
  const { latest, live } = board;
  const state = latest.current;
  const parts = live.current;
  const entries = {};
  for (const name of lists) {
    for (const item of state[name]) {
      const { blob, url, id, ...rest } = { ...item, ...parts[name][item.id] };
      delete rest.fresh;
      delete rest.rev;
      if (name !== "images") {
        // A link keeps its address; `url` is only left out for pictures.
        entries[`${name}:${id}`] = url === undefined ? rest : { ...rest, url };
        continue;
      }
      const data = blob && urlOf(blob);
      if (data) entries[`images:${id}`] = { x: rest.x, y: rest.y, size: rest.size, data };
    }
  }
  const image = state.backgroundBlob ? urlOf(state.backgroundBlob) : state.backgroundImage;
  if (image !== undefined) entries.bg = { color: state.backgroundColor, pattern: state.backgroundPattern, image: image ?? null };
  entries.panels = state.panels;
  entries.traffic = state.showTrafficLight ? parts.traffic ?? null : null;
  for (const name of singles) entries[name] = state.boardTools[name] ? parts[name] ?? state.boardTools[name] : null;
  return entries;
}

function receive(board, changes) {
  const { live, set, ids } = board;
  for (const { key, value } of changes) {
    const [name, id] = key.split(":");
    if (lists.includes(name)) {
      const number = Number(id);
      if (value === null) {
        delete live.current[name][number];
        set[name]((items) => items.filter((item) => item.id !== number));
        continue;
      }
      let item = { ...value, id: number };
      if (name === "images") {
        const blob = blobOf(value.data);
        item = { id: number, x: value.x, y: value.y, size: value.size, blob, url: URL.createObjectURL(blob) };
        live.current.images[number] = { x: value.x, y: value.y, size: value.size };
      } else {
        live.current[name][number] = item;
      }
      // A new `rev` draws the widget again from what was received.
      set[name]((items) => {
        const found = items.find((old) => old.id === number);
        // Media windows take changes in place, so a video does not start over.
        const next = { ...item, rev: name === "media" ? found?.rev : ++ids.rev.current };
        return items.some((old) => old.id === number) ? items.map((old) => (old.id === number ? next : old)) : [...items, next];
      });
      set.started(true);
    } else if (key === "bg" && value) {
      set.backgroundColor(value.color);
      set.backgroundPattern(value.pattern);
      const blob = value.image?.startsWith("data:") ? blobOf(value.image) : null;
      set.backgroundBlob(blob);
      set.backgroundImage(blob ? URL.createObjectURL(blob) : value.image);
    } else if (key === "panels" && value) {
      set.panels(value.filter(board.isTool));
      if (value.length) set.started(true);
    } else if (key === "traffic") {
      live.current.traffic = value;
      set.trafficStart(value && { ...value, rev: ++ids.rev.current });
      set.trafficLight(Boolean(value));
    } else if (singles.includes(key)) {
      live.current[key] = value;
      const rev = ++ids.rev.current;
      set.boardTools((tools) => ({ ...tools, [key]: value && { ...value, rev } }));
    } else if (key === "ink") {
      board.drawApi.current?.load(value ? blobOf(value) : null);
    }
  }
}

export default function useBoardMirror(board) {
  const latest = useRef(board);
  latest.current = board;
  const { room, paused } = usePair();
  const loaded = board.loaded;

  useEffect(() => {
    if (!room || paused || !loaded) return undefined;
    const settling = new Map();
    let applied = false;
    let inkBusy = false;
    let binding = false;
    let commanding = false;
    let lastCommand = null;
    const waiting = [];
    // A plan page just put in view: shared once it has drawn itself.
    let seen = null;

    const everything = () => keys().map((key) => ({ key, value: cached(key) }));
    const take = (changes) => {
      receive(latest.current, changes);
      changes.forEach(({ key }) => settling.set(key, Date.now() + SETTLE));
    };
    const bound = () => {
      const stored = readStored();
      return stored?.room === room.id ? stored.board : null;
    };

    const bind = (board) => localStorage.setItem("ftt-pair-board", JSON.stringify({ room: room.id, board }));

    // The remote's board buttons: show, add, delete or clear. The board in view
    // afterwards is the shared one, and the other devices follow it.
    const run = async (command) => {
      const { id, at, action, board } = command ?? {};
      const ids = latest.current.boardIds();
      if (!room.is_owner || !isReady() || commanding || latest.current.switching.current) return;
      if (id === lastCommand || !(Math.abs(serverNow() - at) < COMMAND_AGE)) return;
      if (!["show", "add", "delete", "clear", "plan", "module"].includes(action)) return;
      if (action === "module" && !latest.current.modules().includes(board)) return;
      if ((action === "show" || action === "delete") && !ids.includes(board)) return;
      if ((action === "add" && !latest.current.canAddBoard) || (action === "delete" && ids.length < 2)) return;
      lastCommand = id;
      commanding = true;
      // Done once: a reload reading the room again must not repeat it.
      publish("cmd:board", null);
      // Another module leaves the board as it is: with the shared one in view there is nothing to wait for.
      if (action === "module" && bound() === latest.current.activeBoard.current) {
        commanding = false;
        latest.current.showModule(board);
        return;
      }
      try {
        // What arrived while the teacher was on another board goes onto the shared one
        // first, so moving the pairing does not drop it.
        const shared = bound();
        if (shared && ids.includes(shared) && latest.current.activeBoard.current !== shared) {
          await latest.current.showBoard(shared);
          await rest();
          take(everything());
          await rest();
        }
        if (action === "show" && board !== latest.current.activeBoard.current) await latest.current.showBoard(board);
        else if (action === "add") await latest.current.addBoard();
        else if (action === "delete") await latest.current.removeBoard(board);
        else if (action === "clear") await latest.current.clearBoard();
        else if (action === "module") await latest.current.showModule(board);
        else if (action === "plan") await latest.current.planCommand(command.op, command.value);
        await rest();
        settling.clear();
        bind(latest.current.activeBoard.current);
        applied = true;
        latest.current.inkDirty.current = true;
        if (waiting.length) {
          take(waiting.splice(0));
          await rest();
        }
      } finally {
        commanding = false;
      }
    };

    const step = () => {
      const now = latest.current;
      if (!isReady() || binding || commanding || now.switching.current) return;
      // The remote lists the owner's boards.
      if (room.is_owner) publish("meta:boards", { ids: now.boardIds(), active: now.activeBoard.current, shared: bound(), canAdd: now.canAddBoard, module: now.module(), modules: now.modules(), off: now.off() });
      if (room.is_owner) publish("meta:plans", now.planState());
      // A projected plan's pages are what everyone looks at: the pairing goes with them.
      if (room.is_owner && now.following() && bound() && bound() !== now.activeBoard.current) {
        if (seen?.id !== now.activeBoard.current) seen = { id: now.activeBoard.current, at: Date.now() };
        if (Date.now() - seen.at < SETTLE) return;
        bind(now.activeBoard.current);
        applied = true;
        now.inkDirty.current = true;
      }
      // Resumed here: the board in view is shared as it is, nothing is taken first.
      if (takeBoard()) {
        bind(now.activeBoard.current);
        applied = true;
        now.inkDirty.current = true;
      }
      let target = bound();
      if (!target || !now.boardIds().includes(target)) {
        // The owner shares the board in view; a device joining gets a board of its own,
        // so nothing it had is replaced.
        const before = !room.is_owner && mirrors()[room.id];
        if (before && now.boardIds().includes(before)) {
          bind(before);
          applied = false;
          now.showBoard(before);
          return;
        }
        binding = !room.is_owner && keys().length > 0;
        // The owner deleted the shared board: the one now in view takes its place as it
        // is, without receiving what was on the deleted one.
        applied = Boolean(room.is_owner && target);
        if (applied) now.inkDirty.current = true;
        target = binding ? now.newBoard() : now.activeBoard.current;
        bind(target);
        if (binding) localStorage.setItem("ftt-pair-mirrors", JSON.stringify({ ...mirrors(), [room.id]: target }));
        if (binding) setTimeout(() => { binding = false; }, 800);
        return;
      }
      if (now.activeBoard.current !== target) {
        applied = false;
        return;
      }
      // The owner went to another module: this screen goes there too.
      const module = !room.is_owner && cached("meta:boards")?.module;
      // One picked here is already in view; the owner has as long to follow as the command counts.
      const picked = now.picked.current;
      if (picked && (module === picked.id || Date.now() - picked.at > COMMAND_AGE)) now.picked.current = null;
      if (module && module !== now.module() && !now.picked.current) now.becomeModule(module);
      // Each device numbers new things in its own range, so two never collide. Another tab
      // of this browser shares the range: numbering goes on after what it made.
      const base = room.me * 1000000;
      for (const name of lists) {
        const next = now.ids.next[name];
        const used = now.latest.current[name].map((item) => item.id).filter((id) => id >= base && id < base + 1000000);
        // A reload counts on from the highest id on the board, which may be another device's.
        const own = next.current >= base && next.current < base + 1000000 ? next.current : base + (next.current % 1000000);
        next.current = Math.max(own, ...used.map((id) => id + 1));
      }
      if (!applied) {
        applied = true;
        take(everything());
        // The page was opened for a tool (/?tool=…) just before: it stays open, and
        // opens on the other devices too.
        const asked = now.linked.current;
        now.linked.current = null;
        if (asked && Date.now() - asked.at < 15000) {
          now.set.panels((items) => [...items.filter((item) => item !== asked.id), asked.id]);
          now.set.started(true);
          settling.delete("panels");
        }
        return;
      }

      const entries = snapshot(now);
      const present = new Set(Object.keys(entries));
      // Things that were shared and are gone from the board were removed here.
      for (const key of keys()) {
        const [name, id] = key.split(":");
        if (lists.includes(name) && cached(key) !== null && !now.latest.current[name].some((item) => item.id === Number(id))) {
          entries[key] = null;
          present.add(key);
        }
      }
      for (const key of present) {
        const until = settling.get(key);
        if (until === undefined) publish(key, entries[key]);
        else if (Date.now() >= until) {
          // Something removed here while it settled (an empty text closes itself) is still
          // news for the others; anything else is just how this device holds what it got.
          if (entries[key] === null && lists.includes(key.split(":")[0])) publish(key, null);
          else adopt(key, entries[key]);
          settling.delete(key);
        }
      }

      const ink = now.drawApi.current;
      // The drawing is not one of the entries above, so its settling time ends here.
      if (now.inkDirty.current && ink && !inkBusy && Date.now() >= (settling.get("ink") ?? 0)) {
        settling.delete("ink");
        now.inkDirty.current = false;
        if (ink.isEmpty()) publish("ink", null);
        else {
          inkBusy = true;
          ink.toBlob().then((blob) => {
            const reader = new FileReader();
            reader.onload = () => {
              publish("ink", reader.result);
              inkBusy = false;
            };
            reader.readAsDataURL(blob);
          });
        }
      }
    };

    // The owner's drawing goes out with the rest of the board when pairing starts.
    latest.current.inkDirty.current = Boolean(room.is_owner && latest.current.drawApi.current && !latest.current.drawApi.current.isEmpty());
    const timer = setInterval(step, 250);
    const unsubscribe = onRemote((changes) => {
      if (commanding) waiting.push(...changes);
      else if (applied && latest.current.activeBoard.current === bound()) take(changes);
      const command = changes.find((change) => change.key === "cmd:board");
      if (command) run(command.value);
    });
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
    // Only joining or leaving a room matters, not each device list refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.id, paused, loaded]);
}
