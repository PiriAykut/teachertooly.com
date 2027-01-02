/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiCheckBold, PiClockCountdownBold, PiDoorOpenDuotone, PiKeyBold, PiKeyDuotone, PiLockKeyDuotone, PiLockKeyOpenDuotone, PiPauseBold, PiPlayBold, PiQuestionBold, PiRepeatBold } from "react-icons/pi";
import { AskButton, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { escapeQuestions } from "./games.data";
import { Clock, common, Tabs, TakeQuestions, useTimeUp } from "./parts";
import { Ask, QuestionsEditor } from "./QuestionViews";
import { cleanQuestions, mark, plain, TYPES } from "./questions";
import { goodSeed, newSeed, rng, shuffle } from "./seeded";
import { askable, cleanAnswer, cleanNow, clockOver, clockSet, clockStart, clockStop, given, goodClock, nowOf, secondsLeft } from "./session";

const words = {
  ...common,
  enter: ["Odaya Gir", "Enter The Room"], tryKey: ["Kilidi Dene", "Try The Lock"], hint: ["İpucu", "Hint"], skip: ["Kilidi Aç", "Open The Lock"], skipAsk: ["Bu kilit cevapsız açılsın mı?", "Open this lock without an answer?"], tryDoor: ["Kapıyı Dene", "Try The Door"], more: ["5 Dakika Ekle", "Add 5 Minutes"],
  time: ["Toplam Süre", "Total Time"], noLimit: ["Sınırsız", "No Limit"], penalty: ["Yanlışta Süre Cezası", "Time Lost For A Mistake"], lock: ["Kilit {n} / {all}", "Lock {n} of {all}"], isOpen: ["Kilit {n} açık: {letters}", "Lock {n} open: {letters}"], isShut: ["Kilit {n} kapalı", "Lock {n} closed"],
  wrongTry: ["Kilit açılmadı. Yeniden deneyin.", "The lock did not open. Try again."], door: ["Son Kapı", "The Last Door"], doorAsk: ["Kilitlerden çıkan harflerle şifreyi bulun.", "Use the letters from the locks to find the password."], password: ["Şifre", "Password"], out: ["Kaçtınız!", "You are out!"], outText: ["{m} dakika {s} saniyede, {w} yanlış deneme ve {h} ipucuyla.", "In {m} min {s} s, with {w} wrong tries and {h} hints."], lost: ["Süre bitti, kapı kapalı kaldı.", "Time is up and the door stays shut."],
  story: ["Hikâye", "Story"], code: ["Kapının Şifresi (Tek Kelime)", "Password Of The Door (One Word)"], codeHint: ["Harfler kilitlere dağıtılır ve karışık verilir. Boş bırakılırsa son kilit açılınca oda biter.", "Its letters are shared out among the locks, mixed. Leave it empty and the room ends with the last lock."], ready: ["Hazır Odalar", "Ready Rooms"], readyAsk: ["Bu oda açılsın mı? Şimdiki hikâye, şifre ve sorular onunla değişir.", "Open this room? It replaces the story, the password and the questions there now."], museum: ["Kayıp Müze", "The Lost Museum"], space: ["Uzay İstasyonu", "The Space Station"], pirate: ["Korsan Mağarası", "The Pirate Cave"],
  locks: ["Kilitlerin Soruları (En Çok 10)", "Questions On The Locks (Up To 10)"], openHint: ["Açık uçlu sorular kilit olamaz. Sorulara ipucu da yazabilirsiniz.", "Open questions cannot be locks. You can also write a hint for each question."],
};
const TYPES_HERE = TYPES.filter((type) => type !== "open");
const TIMES = [0, 600, 1200, 1800, 2400];
const PENALTIES = [0, 30, 60];
const rooms = {
  museum: {
    tr: { title: "Kayıp Müze", story: "Gece müzede kapalı kaldınız. Çıkış kapısı ancak şifreyle açılıyor. Şifrenin harfleri beş kilitli dolapta saklı. Birlikte düşünün, kilitleri sırayla açın!", code: "BİLİM" },
    en: { title: "The Lost Museum", story: "You have been locked in the museum at night. The door opens only with a password, and its letters are hidden in five locked cases. Think together and open the locks one by one!", code: "BRAIN" },
  },
  space: {
    tr: { title: "Uzay İstasyonu", story: "İstasyonun ana bilgisayarı kapandı ve kapılar kilitlendi. Beş sistemi sırayla çalıştırın, harfleri toplayın ve mekiğin kapısını açıp Dünya'ya dönün!", code: "YILDIZ" },
    en: { title: "The Space Station", story: "The main computer has shut down and every door is locked. Start the five systems one by one, collect the letters, open the shuttle and fly home to Earth!", code: "COMET" },
  },
  pirate: {
    tr: { title: "Korsan Mağarası", story: "Gelgit yükseliyor ve mağaranın ağzı taş bir kapıyla kapandı. Kaptanın beş sandığını açın, içlerindeki harflerle sihirli kelimeyi bulun ve su gelmeden çıkın!", code: "HAZİNE" },
    en: { title: "The Pirate Cave", story: "The tide is rising and a stone door has closed the cave. Open the captain's five chests, find the magic word with the letters inside and get out before the water comes!", code: "TREASURE" },
  },
};
const ROOMS = Object.keys(rooms);
const locksOf = (s) => askable(s.questions).filter((q) => q.type !== "open").slice(0, 10);
const codeOf = (s) => [...s.code.replace(/\s+/g, "").toLocaleUpperCase(s.lang)];
// Which letters each lock hides: the word, mixed, dealt out one after another.
export function lettersOf(s) {
  const count = locksOf(s).length;
  const code = codeOf(s);
  let mixed = shuffle(rng(s.seed), code);
  for (let more = 1; more < 9 && mixed.join("") === code.join("") && new Set(code).size > 1; more += 1) mixed = shuffle(rng(s.seed + more), code);
  return Array.from({ length: count }, (_, n) => mixed.filter((_, at) => at % count === n).join(""));
}
const fresh = (s) => ({ ...s, seed: newSeed(), phase: "story", at: 0, answer: null, door: "", bad: false, wrong: 0, hints: 0, hint: false, added: 0, lost: 0, took: null, clock: clockSet(s.time) });
export function screenOf(s) {
  const locks = locksOf(s);
  const letters = lettersOf(s);
  const q = s.phase === "play" ? locks[s.at] : null;
  return { all: locks.length, letters: letters.slice(0, s.at), now: q ? nowOf(q, s.seed) : null, canHint: Boolean(q?.hint), hint: q && s.hint ? q.hint ?? "" : "", size: codeOf(s).length, code: s.phase === "out" ? codeOf(s).join("") : "" };
}
const spent = (s) => (s.time ? Math.max(0, s.time + s.added - s.lost - secondsLeft(s.clock)) : null);
const end = (s) => ({ ...s, phase: "out", bad: false, took: spent(s), clock: clockStop(s.clock) });
const openLock = (s) => {
  const next = { ...s, at: s.at + 1, answer: null, bad: false, hint: false };
  return next.at < locksOf(s).length ? next : codeOf(s).length ? { ...next, phase: "door" } : end(next);
};
// A mistake is counted, and may cost time.
function miss(s) {
  const counted = { ...s, bad: true, wrong: s.wrong + 1 };
  if (!s.penalty || !s.time || s.clock.ends === null) return counted;
  const left = Math.max(0, secondsLeft(s.clock) - s.penalty);
  return { ...counted, lost: s.lost + Math.min(s.penalty, secondsLeft(s.clock)), ...(left > 0 ? { clock: clockStart(left) } : { clock: clockSet(0), phase: "late", was: s.phase }) };
}

export const def = {
  id: "escaperoom",
  words,
  initial(lang) {
    const own = lang === "tr" ? "tr" : "en";
    return fresh({ lang: own, mode: "play", ...rooms.museum[own], questions: escapeQuestions(own), time: 1200, penalty: 0 });
  },
  check(s) {
    const count = (n) => Number.isFinite(n) && n >= 0;
    if (!["play", "edit"].includes(s.mode) || typeof s.title !== "string" || typeof s.story !== "string" || typeof s.code !== "string" || !goodSeed(s.seed) || !["story", "play", "door", "out", "late"].includes(s.phase) || !Number.isInteger(s.at) || s.at < 0 || ![s.wrong, s.hints, s.added, s.lost].every(count) || !TIMES.includes(s.time) || !PENALTIES.includes(s.penalty) || !goodClock(s.clock)) return null;
    const out = {
      lang: s.lang === "tr" ? "tr" : "en", mode: s.mode, title: s.title.slice(0, 120), story: s.story.slice(0, 2000), code: s.code.slice(0, 20), questions: cleanQuestions(s.questions, 30), time: s.time, penalty: s.penalty, seed: s.seed, phase: s.phase, at: s.at, answer: cleanAnswer(s.answer), door: String(s.door ?? "").slice(0, 30),
      bad: s.bad === true, wrong: s.wrong, hints: s.hints, hint: s.hint === true, added: s.added, lost: s.lost, took: count(s.took) ? s.took : null, clock: s.clock, ...(s.phase === "late" ? { was: s.was === "door" ? "door" : "play" } : {}),
    };
    if (s.screen && Array.isArray(s.screen.letters)) out.screen = { all: Number(s.screen.all) || 0, letters: s.screen.letters.slice(0, 10).map(String), now: cleanNow(s.screen.now), canHint: s.screen.canHint === true, hint: String(s.screen.hint ?? ""), size: Number(s.screen.size) || 0, code: String(s.screen.code ?? "") };
    else if (["play", "door"].includes(out.phase) && (out.phase === "play" ? out.at >= locksOf(out).length : !codeOf(out).length)) return fresh(out);
    return out;
  },
  reduce(s, action, value) {
    const q = s.phase === "play" ? locksOf(s)[s.at] : null;
    const running = !s.time || s.clock.ends !== null;
    switch (action) {
      case "mode": return ["play", "edit"].includes(value) && value !== s.mode ? { ...s, mode: value } : s;
      case "enter": return s.phase === "story" && locksOf(s).length ? { ...s, phase: "play", clock: s.time ? clockStart(s.time) : clockSet(0) } : s;
      case "answer": return q && running ? { ...s, answer: cleanAnswer(value), bad: false } : s;
      case "tryKey": return !q || !running ? s : mark(q, given(nowOf(q, s.seed), s.answer), s.lang) >= 1 ? openLock(s) : miss(s);
      case "hint": return q?.hint && !s.hint ? { ...s, hint: true, hints: s.hints + 1 } : s;
      case "skip": return q ? openLock(s) : s;
      case "door": return s.phase === "door" && running && typeof value === "string" && value !== s.door ? { ...s, door: value.slice(0, 30), bad: false } : s;
      case "tryDoor": return s.phase !== "door" || !running || !s.door.trim() ? s : plain(s.door, s.lang).replace(/\s/g, "") === plain(codeOf(s).join(""), s.lang) ? end(s) : miss(s);
      case "clock": return ["play", "door"].includes(s.phase) && s.time ? { ...s, clock: s.clock.ends !== null ? clockStop(s.clock) : clockStart(Math.max(1, secondsLeft(s.clock))) } : s;
      case "timeup": return ["play", "door"].includes(s.phase) && clockOver(s.clock) ? { ...s, phase: "late", was: s.phase, clock: clockSet(0) } : s;
      case "more": { if (s.phase !== "late") return s; const { was, ...rest } = s; return { ...rest, phase: was, added: s.added + 300, clock: clockStart(300) }; }
      case "time": return TIMES.includes(value) && value !== s.time ? fresh({ ...s, time: value }) : s;
      case "penalty": return PENALTIES.includes(value) && value !== s.penalty ? { ...s, penalty: value } : s;
      case "title": case "story": return typeof value === "string" && value !== s[action] ? { ...s, [action]: value.slice(0, action === "title" ? 120 : 2000) } : s;
      case "code": return typeof value === "string" && value !== s.code ? fresh({ ...s, code: value.slice(0, 20) }) : s;
      case "questions": return fresh({ ...s, questions: cleanQuestions(value, 30) });
      case "restart": return fresh(s);
      default: return ROOMS.includes(action) ? fresh({ ...s, ...rooms[action][s.lang], questions: escapeQuestions(s.lang, action) }) : s;
    }
  },
  controls(s, w) {
    const mode = { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["play", "edit"].map((id) => ({ id, label: w(id) })) };
    const setup = [
      { id: "time", type: "choice", label: w("time"), value: s.time, options: TIMES.map((id) => ({ id, label: id ? w("min", { n: id / 60 }) : w("noLimit") })) },
      s.time > 0 && { id: "penalty", type: "choice", label: w("penalty"), value: s.penalty, options: PENALTIES.map((id) => ({ id, label: id ? w("sec", { n: id }) : w("off") })) },
    ];
    if (s.mode === "edit") return [mode, ...setup, ...ROOMS.map((id) => ({ id, type: "button", label: w(id), confirm: w("readyAsk") }))];
    const locks = locksOf(s);
    if (s.phase === "story") return [mode, { id: "enter", type: "button", label: w("enter"), icon: PiKeyBold, main: true, disabled: !locks.length }, ...setup];
    const restart = { id: "restart", type: "button", label: w("again"), icon: PiRepeatBold, main: s.phase === "out", confirm: s.phase === "out" ? undefined : w("againAsk") };
    if (s.phase === "out") return [mode, restart];
    if (s.phase === "late") return [mode, { id: "more", type: "button", label: w("more"), icon: PiClockCountdownBold, main: true }, restart];
    const stands = s.time > 0 && s.clock.ends === null;
    return [
      mode, s.phase === "play" ? { id: "tryKey", type: "button", label: w("tryKey"), icon: PiKeyBold, main: true, disabled: stands } : { id: "tryDoor", type: "button", label: w("tryDoor"), icon: PiCheckBold, main: true, disabled: stands || !s.door.trim() },
      s.phase === "play" && Boolean(locks[s.at]?.hint) && { id: "hint", type: "button", label: w("hint"), icon: PiQuestionBold, disabled: s.hint }, s.phase === "play" && { id: "skip", type: "button", label: w("skip"), confirm: w("skipAsk") },
      s.time > 0 && { id: "clock", type: "button", label: w(stands ? "resume" : "pause"), icon: stands ? PiPlayBold : PiPauseBold }, restart,
    ];
  },
  quiet: ["mode", "answer", "door", "timeup"],
  secret: true,
  view: (s) => ({ ...s, mode: "play", questions: [], code: "", seed: 1, screen: screenOf(s) }),
};

function Play({ tool, screen }) {
  const { state: s, act, w } = tool;
  const { watching } = tool;
  if (!screen.all) return <p className="kit-empty">{w("noQuestions")}</p>;
  if (s.phase === "story") return <div className="su-room su-room-story"><PiLockKeyDuotone aria-hidden="true" /><h2>{s.title}</h2><p>{s.story}</p></div>;
  if (s.phase === "out") {
    const told = { m: Math.floor((s.took ?? 0) / 60), s: Math.round((s.took ?? 0) % 60), w: s.wrong, h: s.hints };
    return <div className="su-room su-room-story" data-out=""><PiDoorOpenDuotone aria-hidden="true" /><h2 role="status">{w("out")}</h2>{screen.code && <p className="su-code" dir="ltr">{[...screen.code].map((char, n) => <b key={n}>{char}</b>)}</p>}{s.took !== null && <p>{w("outText", told)}</p>}</div>;
  }
  const stands = s.time > 0 && s.clock.ends === null;
  return (
    <div className="su-room">
      <div className="su-top">
        <ol className="su-locks">{Array.from({ length: screen.all }, (_, n) => <li key={n} data-open={n < s.at || undefined} aria-current={n === s.at ? "step" : undefined} aria-label={n < s.at ? w("isOpen", { n: n + 1, letters: screen.letters[n] }) : w("isShut", { n: n + 1 })}>{n < s.at ? <PiLockKeyOpenDuotone aria-hidden="true" /> : <PiLockKeyDuotone aria-hidden="true" />}<b>{n < s.at ? screen.letters[n] || "–" : n + 1}</b></li>)}</ol>
        {s.time > 0 && <Clock clock={s.clock} total={s.time} />}
      </div>
      {s.phase === "late" ? <div className="su-room-story"><PiClockCountdownBold aria-hidden="true" /><p className="kit-big" role="status">{w("lost")}</p></div> : s.phase === "door" ? (
        <form className="su-door" onSubmit={(event) => { event.preventDefault(); act("tryDoor"); }}>
          <PiKeyDuotone aria-hidden="true" /><h2>{w("door")}</h2><p>{w("doorAsk")}</p>
          <p className="su-code" dir="ltr">{[...screen.letters.join("")].map((char, n) => <b key={n}>{char}</b>)}</p>
          <input value={s.door} maxLength={30} disabled={watching || stands} aria-label={w("password")} placeholder={"•".repeat(Math.min(20, screen.size))} autoComplete="off" spellCheck={false} onChange={(event) => act("door", event.target.value)} />
        </form>
      ) : screen.now && (
        <div className="su-ask"><p className="su-over">{w("lock", { n: s.at + 1, all: screen.all })}</p><Ask key={screen.now.q.id} q={screen.now.q} value={s.answer} disabled={watching || stands} onChange={(value) => act("answer", value)} />{screen.hint && <p className="su-hint"><b>{w("hint")}</b> {screen.hint}</p>}</div>
      )}
      {s.bad && s.phase !== "late" && <p className="su-verdict" data-kind="wrong" role="alert">{w("wrongTry")}</p>}
    </div>
  );
}

export default function Escaperoom() {
  const tool = useTool(def);
  useTimeUp(tool);
  const { state: s, act, w, lang } = tool;
  const edit = s.mode === "edit" && !tool.watching;
  return (
    <Stage tool={tool} keep={edit} picture={!edit} controls={["mode", ...ROOMS]} title={s.title}>
      <Tabs tool={tool} />
      {edit ? (
        <div className="su-form">
          <div><p className="kit-label">{w("ready")}</p><div className="su-chips" role="group" aria-label={w("ready")}>{ROOMS.map((id) => <AskButton key={id} label={w(id)} ask={w("readyAsk")} onYes={() => act(id)} />)}</div></div>
          <div className="su-fields"><TextField label={w("title")} max={120} value={s.title} onChange={(value) => act("title", value)} /><TextField label={w("code")} max={20} value={s.code} onChange={(value) => act("code", value)} /></div>
          <p className="tool-hint">{w("codeHint")}</p>
          <TextField label={w("story")} area rows={3} max={2000} value={s.story} onChange={(value) => act("story", value)} />
          <h3 className="su-sub">{w("locks")}</h3><p className="tool-hint">{w("openHint")}</p>
          <QuestionsEditor lang={lang} max={10} types={TYPES_HERE} questions={s.questions} onChange={(questions) => act("questions", questions)} extra={<TakeQuestions lang={lang} types={TYPES_HERE} onPick={(more, instead) => act("questions", [...(instead ? [] : s.questions), ...more])} />} />
        </div>
      ) : <Play tool={tool} screen={tool.watching && s.screen ? s.screen : screenOf(s)} />}
    </Stage>
  );
}
