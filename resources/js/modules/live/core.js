import { useCallback, useEffect, useRef, useState } from "react";
import { deviceRequest, usePair } from "../../pair";

// The teacher's side of a live session (the server's is LiveClass.php). The device that owns the
// board runs it: it opens the session, tells the students' screens what to show and fetches what
// they send. A paired phone or second board only changes the tool's contents, as with any tool.
//
// In the contents of every live tool:
//   on     a session is wanted
//   live   what the class sees of it: { code, here, … } and what the tool counts from the answers

export const liveStart = { on: false, live: null };
export const cleanLive = (s) => ({ on: s.on === true, live: s.live && typeof s.live === "object" && !Array.isArray(s.live) ? s.live : null });
export const liveQuiet = ["start", "stop", "live", "lock"];

export function liveReduce(s, action, value) {
  switch (action) {
    case "start": return s.on ? s : { ...s, on: true, live: null, locked: false };
    case "stop": return s.on ? { ...s, on: false, live: s.live ? { ...s.live, code: null } : null } : s;
    case "lock": return s.on ? { ...s, locked: value === true } : s;
    case "live": {
      if (!s.on || !value || typeof value !== "object") return s;
      const live = { ...s.live, ...value };
      return JSON.stringify(live) === JSON.stringify(s.live) ? s : { ...s, live };
    }
    default: return null;
  }
}
export const liveControls = (s, w) => [
  !s.on && { id: "start", type: "button", label: w("start"), main: true },
  s.on && { id: "lock", type: "toggle", label: w("locked"), value: s.locked === true },
  s.on && { id: "stop", type: "button", label: w("stop"), confirm: w("stopAsk") },
];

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
    // The session goes on until the page is closed.
  }
};

// `screen`: what the students see now, { view, round, max, seconds }; sent whenever it changes.
export default function useLive(tool, { settings = {}, screen }) {
  const { room } = usePair();
  const { id: kind, act, watching } = tool;
  const { on, locked = false } = tool.state;
  // One device runs the session: the board's own, not one that joined it.
  const host = !watching && (!room || room.is_owner);
  const key = `ftt-live-${kind}`;
  const [people, setPeople] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [problem, setProblem] = useState(null);
  const session = useRef(null);
  const since = useRef(0);
  const sent = useRef(null);
  const wanted = useRef(null);
  const options = useRef(settings);
  wanted.current = JSON.stringify(screen);
  options.current = settings;
  const call = useCallback((action, body = {}) => deviceRequest(`/live/${action}`, { id: session.current, ...body }), []);

  useEffect(() => {
    if (!host || !on) return undefined;
    let timer = null;
    let over = false;
    const begin = () => {
      since.current = 0;
      sent.current = null;
      setAnswers([]);
    };
    const round = async () => {
      let wait = document.hidden ? 4000 : 1300;
      try {
        if (!session.current) {
          begin();
          session.current = read(key)?.id ?? null;
        }
        if (!session.current) {
          const opened = await deviceRequest("/live/open", { kind, settings: options.current });
          session.current = opened.id;
          write(key, { id: opened.id });
        }
        if (over) return;
        if (sent.current !== wanted.current) {
          const now = wanted.current;
          await call("show", JSON.parse(now));
          sent.current = now;
        }
        const found = await call("watch", { since: since.current });
        if (over) return;
        if (found.ended) throw { error: "not_found" };
        since.current = found.answers.at(-1)?.id ?? since.current;
        setPeople(found.people);
        if (found.answers.length) setAnswers((old) => [...old, ...found.answers.filter((one) => !old.some((other) => other.id === one.id))]);
        act("live", { code: found.code, here: found.people.filter((one) => one.state === "in").length });
        setProblem(null);
        if (found.more) wait = 50;
      } catch ({ error }) {
        if (over) return;
        // Ended or deleted meanwhile: the next start opens a new one.
        if (error === "not_found" || error === "tool_off") {
          session.current = null;
          write(key, null);
          act("stop");
        }
        setProblem(error ?? "failed");
        wait = 4000;
      }
      if (!over) timer = setTimeout(round, wait);
    };
    round();
    return () => {
      over = true;
      clearTimeout(timer);
    };
  }, [host, on, kind, key, act, call]);

  // Ended here: the server closes it. Closing the page or the tool is not ending it.
  useEffect(() => {
    if (on || !host) return;
    const id = session.current ?? read(key)?.id;
    if (!id) return;
    session.current = null;
    write(key, null);
    deviceRequest("/live/end", { id }).catch(() => {});
  }, [on, host, key]);
  useEffect(() => {
    if (host && on && session.current) call("lock", { locked }).catch(() => {});
  }, [host, on, locked, call]);

  const person = (one, state) => call("person", { person: one, state }).then(() => setPeople((list) => (state === "out" ? list.filter((other) => other.id !== one) : list.map((other) => (other.id === one ? { ...other, state } : other)))), () => {});
  const drop = (answer) => {
    setAnswers((list) => list.filter((one) => one.id !== answer));
    call("drop", { answer }).catch(() => {});
  };
  return { host, people, answers, problem, person, drop };
}

// Words that do not belong in a classroom, and what looks like somebody's contact details. Only a
// first sieve: the teacher decides.
const rude = ["amk", "aq", "amına", "amina", "sik", "sikik", "siktir", "orospu", "piç", "yarrak", "göt", "ibne", "kahpe", "salak", "aptal", "gerizekalı", "fuck", "fucking", "shit", "bitch", "asshole", "cunt", "dick", "bastard", "whore", "slut", "nigger", "faggot", "idiot", "stupid"];
export const doubtful = (text) => {
  const plain = String(text).toLocaleLowerCase("tr").normalize("NFC");
  return plain.split(/[^\p{L}]+/u).some((word) => rude.includes(word)) || /@|https?:|www\./.test(plain) || plain.replace(/\D/g, "").length >= 7;
};

// The join page's address, without the code's spaces.
export const joinUrl = (code) => `${window.location.origin}/join?code=${code}`;
export const spaced = (code) => String(code ?? "").replace(/(\d{3})(\d{3})/, "$1 $2");

// A drawing: { s: [[colour, width, x, y, x, y…]…] }, places from 0 to 1000 by 750.
export const COLORS = ["#1e293b", "#dc2626", "#2563eb", "#16a34a", "#f59e0b", "#9333ea"];
export function cleanDrawing(raw) {
  if (!Array.isArray(raw?.s)) return null;
  const s = raw.s.slice(0, 400).filter((line) => Array.isArray(line) && line.length >= 4 && line.length % 2 === 0 && line.every(Number.isFinite));
  return s.length ? { s } : null;
}
export const pathOf = (line) => {
  const points = [];
  for (let n = 2; n < line.length; n += 2) points.push(`${line[n]} ${line[n + 1]}`);
  // A dot is a line to itself.
  return `M${points.join("L")}${points.length === 1 ? `L${points[0]}` : ""}`;
};
