/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { PiArrowCounterClockwiseBold, PiCheckCircleBold, PiPaperPlaneTiltBold, PiSignOutBold, PiTrashBold } from "react-icons/pi";
import "../modules.css";
import "./live.css";
import { api } from "../../account";
import { useI18n } from "../../i18n";
import { IconButton } from "../kit/ui";
import { useWords } from "../kit/useTool";
import { Ask } from "../studio/QuestionViews";
import { answerText, mark } from "../studio/questions";
import { COLORS } from "./core";
import { MOODS } from "./moods";
import { Drawing } from "./parts";
import { studentWords } from "./words";

// A student's screen: the code, a nickname, then whatever the teacher's device shows. Opened on
// a phone by the QR code; no account, and nothing kept but the place in this one session.

const KEY = "ftt-join";
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};
const write = (value) => {
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value));
    else localStorage.removeItem(KEY);
  } catch {
    // Joined until the page is closed.
  }
};

function Join({ w, onJoined }) {
  const [code, setCode] = useState(() => (new URLSearchParams(window.location.search).get("code") ?? "").replace(/\D/g, "").slice(0, 6));
  const [name, setName] = useState("");
  const [found, setFound] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const say = ({ error: why }) => setError(studentWords[why] ? why : "failed");
  const run = async (job) => {
    setBusy(true);
    setError(null);
    await job().catch(say);
    setBusy(false);
  };
  const find = useCallback(async (value) => setFound(await api("/live/find", { code: value })), []);
  const join = (given) => run(async () => onJoined({ ...(await api("/live/join", { code, name: given })), code, mine: {} }));
  // Came by the QR code: the code need not be typed.
  const first = useRef(code);
  useEffect(() => {
    if (first.current.length === 6) find(first.current).catch(say);
    first.current = "";
  }, [find]);
  return (
    <form className="jn-card" onSubmit={(event) => { event.preventDefault(); if (!found) run(() => find(code)); else join(name); }}>
      <h1>{w("title")}</h1>
      {!found ? (
        <>
          <p className="jn-lead">{w("lead")}</p>
          <input className="tool-input jn-code" value={code} inputMode="numeric" autoComplete="off" autoFocus dir="ltr" aria-label={w("code")} placeholder="000000" onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
        </>
      ) : !found.anonymous && (
        <label className="kit-field"><span className="kit-label">{w("name")}</span>
          <input className="tool-input" value={name} maxLength={24} autoFocus autoComplete="off" onChange={(event) => setName(event.target.value)} />
          <span className="tool-hint">{w("nameHint")}</span></label>
      )}
      {error && <p className="tool-error" role="alert">{w(error)}</p>}
      <button type="submit" className="primary-button" disabled={busy || (found ? !found.anonymous && !name.trim() : code.length !== 6)}>{w(found ? "join" : "go")}</button>
    </form>
  );
}

function Left({ ends, offset, w }) {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((ends - Date.now() - offset) / 1000)));
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [ends, offset]);
  return <p className="jn-time" role="timer" data-late={left <= 5 || undefined}>{w("left", { n: left ?? "" })}</p>;
}
const Sent = ({ children }) => <p className="jn-big" role="status"><PiCheckCircleBold className="lv-inline" aria-hidden="true" /> {children}</p>;
const Send = ({ w, busy, disabled, onClick }) => <button type="button" className="primary-button" disabled={busy || disabled} onClick={onClick}><PiPaperPlaneTiltBold aria-hidden="true" />{w("send")}</button>;
const empty = (value) => value === null || value === undefined || value === "" || (Array.isArray(value) && !value.some((one) => one !== null && one !== ""));
const valueOf = (q, value) => (q.type === "order" && empty(value) ? q.keys : value);

function Question({ view, look, send, busy, w }) {
  const [value, setValue] = useState(null);
  const ready = valueOf(view.q, value);
  return (
    <>
      <p className="jn-lead">{w("question", view)}</p>
      {look.sent > 0 ? <><Sent>{w("sent")}</Sent><p className="jn-lead">{w("waitNext")}</p></> : (
        <>
          {look.ends && <Left ends={look.ends} offset={look.offset} w={w} />}
          <Ask q={view.q} value={value} onChange={setValue} />
          <Send w={w} busy={busy} disabled={empty(ready)} onClick={() => send(ready)} />
        </>
      )}
    </>
  );
}
function Result({ view, mine, w, lang, yes, no }) {
  const share = empty(mine) ? null : mark(view.full, mine, lang);
  return (
    <>
      <p className="jn-lead">{w("question", view)}</p>
      <p className={`jn-big ${share >= 1 ? "kit-good" : share === 0 ? "kit-bad" : ""}`} role="status">{w(share === null ? "noAnswer" : share >= 1 ? "right" : share > 0 ? "half" : "wrong")}</p>
      <p className="jn-lead">{view.full.text}</p>
      <p className="kit-good">{w("answer")}: {answerText(view.full, yes, no)}</p>
      {view.full.note && <p className="jn-lead">{view.full.note}</p>}
    </>
  );
}
function Moods({ value, onPick, w, disabled }) {
  return <div className="jn-moods" role="group" aria-label={w("mood")}>{MOODS.map(({ id, Icon, color }, n) => <button key={id} type="button" aria-pressed={value === n} disabled={disabled} onClick={() => onPick(n)}><Icon style={{ color }} aria-hidden="true" />{w(id)}</button>)}</div>;
}
function Ticket({ view, look, send, busy, w }) {
  const [answers, setAnswers] = useState([]);
  const [mood, setMood] = useState(null);
  if (look.sent > 0) return <Sent>{w("sent")}</Sent>;
  const all = view.questions.map((q, n) => valueOf(q, answers[n] ?? null));
  return (
    <>
      <p className="jn-big">{view.title}</p>
      {view.mood && <><p className="jn-lead">{w("mood")}</p><Moods w={w} value={mood} onPick={setMood} /></>}
      {view.questions.map((q, n) => <Ask key={q.id} q={q} value={answers[n] ?? null} onChange={(value) => setAnswers((old) => view.questions.map((_, at) => (at === n ? value : old[at] ?? null)))} />)}
      <Send w={w} busy={busy} disabled={mood === null && all.every(empty)} onClick={() => send({ mood, answers: all.map((one) => (empty(one) ? null : one)) })} />
    </>
  );
}
// One line of text, more than once: a question or a word.
function Text({ look, send, busy, w, lead, long }) {
  const [text, setText] = useState("");
  const over = look.sent >= look.max;
  return (
    <>
      <p className="jn-big">{lead}</p>
      {look.sent > 0 && <p className="kit-good" role="status">{w(over ? "noMore" : "sent")}</p>}
      {!over && (
        <form className="lv-form" onSubmit={async (event) => { event.preventDefault(); if (text.trim() && (await send(text.trim()))) setText(""); }}>
          {long ? <textarea className="tool-input ask-open" rows={4} maxLength={300} value={text} aria-label={lead} onChange={(event) => setText(event.target.value)} />
            : <input className="tool-input" maxLength={30} value={text} aria-label={w("word")} placeholder={w("word")} onChange={(event) => setText(event.target.value)} />}
          <button type="submit" className="primary-button" disabled={busy || !text.trim()}><PiPaperPlaneTiltBold aria-hidden="true" />{w("send")}</button>
        </form>
      )}
    </>
  );
}
function Draw({ view, look, send, busy, w }) {
  const [lines, setLines] = useState([]);
  const [color, setColor] = useState(0);
  const [wide, setWide] = useState(8);
  const [sent, setSent] = useState(null);
  const line = useRef(null);
  const at = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    return [((event.clientX - box.left) / box.width) * 1000, ((event.clientY - box.top) / box.height) * 750].map((n, one) => Math.round(Math.min(one ? 750 : 1000, Math.max(0, n))));
  };
  const down = (event) => {
    if (event.button) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    line.current = event.pointerId;
    const point = at(event);
    setLines((old) => [...old, [color, wide, ...point]]);
  };
  const move = (event) => {
    if (line.current !== event.pointerId) return;
    const [x, y] = at(event);
    setLines((old) => {
      const last = old.at(-1);
      // Points closer than this are not seen, only sent.
      if (!last || Math.hypot(x - last.at(-2), y - last.at(-1)) < 7) return old;
      return [...old.slice(0, -1), [...last, x, y]];
    });
  };
  const up = () => { line.current = null; };
  const over = look.sent >= look.max;
  return (
    <>
      <p className="jn-big">{view.task}</p>
      <Drawing value={{ s: lines }} back={view.back} label={w("board")} className="lv-drawing jn-draw" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <div className="jn-tools">
        {COLORS.map((one, n) => <button key={one} type="button" className="jn-color" style={{ background: one }} aria-label={w("colour", { n: n + 1 })} aria-pressed={color === n} onClick={() => setColor(n)} />)}
        {[["thin", 8], ["thick", 22]].map(([id, size]) => <button key={id} type="button" className="chip" aria-pressed={wide === size} onClick={() => setWide(size)}>{w(id)}</button>)}
        <IconButton Icon={PiArrowCounterClockwiseBold} label={w("undo")} disabled={!lines.length} onClick={() => setLines(lines.slice(0, -1))} />
        <IconButton Icon={PiTrashBold} label={w("clear")} disabled={!lines.length} onClick={() => setLines([])} />
      </div>
      {sent !== null && sent === lines && <p className="kit-good" role="status">{w("sent")}</p>}
      {over ? <p className="jn-lead">{w("noMore")}</p> : <Send w={w} busy={busy} disabled={!lines.length || sent === lines} onClick={async () => { const now = lines; if (await send({ s: now })) setSent(now); }} />}
    </>
  );
}

function Session({ me, setMe, w, lang }) {
  const [look, setLook] = useState(null);
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  const rev = useRef(0);
  const wake = useRef(() => {});
  const { token } = me;

  useEffect(() => {
    let over = false;
    let timer = null;
    const round = async () => {
      clearTimeout(timer);
      let wait = document.hidden ? 5000 : 1300 + Math.random() * 500;
      try {
        const found = await api("/live/look", { token, rev: rev.current });
        if (over) return;
        setProblem(null);
        if ("view" in found) rev.current = found.rev;
        setLook((old) => ("view" in found || !old ? { ...found, offset: found.now - Date.now() } : old.state === found.state && old.ended === found.ended ? old : { ...old, state: found.state, ended: found.ended }));
        if (found.ended) {
          write(null);
          return;
        }
      } catch ({ error }) {
        if (over) return;
        setProblem(error === "gone" ? "gone" : "offline");
        if (error === "gone") {
          write(null);
          return;
        }
        wait = 4000;
      }
      if (!over) timer = setTimeout(round, wait);
    };
    wake.current = round;
    const seen = () => { if (!document.hidden) round(); };
    document.addEventListener("visibilitychange", seen);
    round();
    return () => {
      over = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [token]);

  const send = async (value) => {
    setBusy(true);
    try {
      const { sent } = await api("/live/answer", { token, round: look.round, value });
      setLook((old) => (old.round === look.round ? { ...old, sent } : old));
      if (look.view.t === "ask") setMe((old) => ({ ...old, mine: { ...old.mine, [look.round]: value } }));
      setProblem(null);
      return true;
    } catch ({ error }) {
      setProblem(studentWords[error] ? error : "failed");
      return false;
    } finally {
      setBusy(false);
    }
  };
  const leave = () => {
    api("/live/leave", { token }).catch(() => {});
    setMe(null);
  };
  const view = look?.view;
  const props = { view, look, send, busy, w };
  const over = problem === "gone" || look?.ended;
  const body = () => {
    if (problem === "gone") return <p className="jn-big" role="status">{w("gone")}</p>;
    if (look?.ended) return <p className="jn-big" role="status">{w("ended")}</p>;
    if (look?.state === "waiting") return <p className="jn-big" role="status">{w("waiting")}</p>;
    if (view?.t === "ask") return <Question key={look.round} {...props} />;
    if (view?.t === "result") return <Result view={view} mine={me.mine?.[view.key]} w={w} lang={lang} yes={w("yes")} no={w("no")} />;
    if (view?.t === "ticket") return <Ticket {...props} />;
    if (view?.t === "box") return <><Text {...props} lead={view.topic || w("box")} long />{view.anonymous && <p className="jn-lead">{w("boxAnon")}</p>}</>;
    if (view?.t === "word") return <Text {...props} lead={view.ask} />;
    if (view?.t === "draw") return <Draw key={look.round} {...props} />;
    if (view?.t === "mood") return <><p className="jn-big">{view.ask}</p>{look.sent ? <Sent>{w("sent")}</Sent> : <Moods w={w} value={null} disabled={busy} onPick={send} />}</>;
    if (view?.t === "end") return <><p className="jn-big" role="status">{w("finished")}</p>{view.top?.length > 0 && <ol className="lv-board">{view.top.map((row, n) => <li key={row.name} data-me={row.name === me.name || undefined}><b>{n + 1}</b><span>{row.name}</span>{row.points}</li>)}</ol>}</>;
    return <p className="jn-big" role="status">{w("lobby")}</p>;
  };
  return (
    <>
      <div className="jn-head"><b>{me.name}</b><button type="button" className="chip" onClick={leave}><PiSignOutBold className="lv-inline" aria-hidden="true" /> {w(over ? "another" : "leave")}</button></div>
      <main className="jn-card">{body()}{problem && problem !== "gone" && <p className="tool-error" role="alert">{w(problem)}</p>}</main>
    </>
  );
}

export default function Student() {
  const { lang, dir } = useI18n();
  const w = useWords(studentWords);
  const [me, put] = useState(() => {
    const kept = read();
    const code = new URLSearchParams(window.location.search).get("code");
    // The QR code of another session: that one is meant.
    return kept?.token && (!code || code === kept.code) ? kept : null;
  });
  const setMe = useCallback((next) => put((old) => {
    const now = typeof next === "function" ? next(old) : next;
    write(now);
    return now;
  }), []);
  return (
    <div className="jn" dir={dir} data-module="studio">
      <Helmet><title>{`${w("title")} · TeacherTooly`}</title></Helmet>
      {me ? <Session key={me.token} me={me} setMe={setMe} w={w} lang={lang} /> : <Join w={w} onJoined={setMe} />}
    </div>
  );
}
