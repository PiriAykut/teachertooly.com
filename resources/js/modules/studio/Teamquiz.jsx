/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useState } from "react";
import { PiArrowBendUpRightBold, PiCheckBold, PiEyeBold, PiFlagCheckeredBold, PiPauseBold, PiPlayBold, PiPlusBold, PiRepeatBold, PiSquaresFourBold, PiTrashBold } from "react-icons/pi";
import { AskButton, newId, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { quizBoard } from "./games.data";
import { Clock, common, Podium, Tabs, TakeQuestions, TeamNames, Teams, useTimeUp, Verdict } from "./parts";
import { Ask, QuestionsEditor } from "./QuestionViews";
import { cleanQuestions, mark } from "./questions";
import { addScore, askable, cleanAnswer, cleanNow, clockOver, clockSet, clockStart, clockStop, given, goodClock, goodTeams, makeTeams, nameTeam, nowOf, secondsLeft } from "./session";

const words = {
  ...common,
  pass: ["Sırayı Geçir", "Pass On"], back: ["Tahtaya Dön", "Back To Board"], finish: ["Oyunu Bitir", "End Game"], finishAsk: ["Oyun bitsin ve sonuç gösterilsin mi?", "End the game and show the result?"], judge: ["Cevap Doğru Mu?", "Is It Right?"], clock: ["Süreyi Başlat", "Start Timer"], pick: ["Soru Seç", "Choose Question"],
  choose: ["{name}, bir soru seçin.", "{name}, choose a question."], cell: ["{name}, {n} puan", "{name}, {n} points"], used: ["{name}, {n} puan: soruldu", "{name}, {n} points: done"], got: ["{name}: +{n} puan", "{name}: +{n} points"], none: ["{name}: puan yok", "{name}: no points"], waiting: ["Cevabı dinleyin, sonra doğru olup olmadığını seçin.", "Listen to the answer, then say whether it is right."],
  category: ["Kategori Adı", "Category Name"], addCategory: ["Kategori Ekle", "Add Category"], dropCategory: ["Kategoriyi Sil", "Delete Category"], dropAsk: ["Bu kategori sorularıyla birlikte silinsin mi?", "Delete this category and its questions?"], rows: ["İlk {n} soru tahtada yer alır; aşağıdakiler daha çok puan eder.", "The first {n} questions are on the board; the lower, the more points."], newCategory: ["Yeni Kategori", "New Category"],
};
const CATS = 6;
const ROWS = 6;
const TIMES = [0, 15, 30, 60, 90];
const cleanCat = (one) => ({ id: typeof one?.id === "string" ? one.id.slice(0, 40) : newId(), name: String(one?.name ?? "").slice(0, 60), questions: cleanQuestions(one?.questions, 30) });
const rowsOf = (cat) => askable(cat.questions).slice(0, ROWS);
const find = (s, id) => { for (const cat of s.cats) { const row = rowsOf(cat).findIndex((q) => q.id === id); if (row >= 0) return { cat, q: rowsOf(cat)[row], points: (row + 1) * 100 }; } return null; };
const fresh = (s) => ({ ...s, turn: 0, cell: null, answer: null, result: null, used: [], ended: false, clock: clockSet(s.seconds), teams: s.teams.map((team) => ({ ...team, score: 0 })) });
const SEED = 23;
export function screenOf(s) {
  const now = s.cell ? find(s, s.cell) : null;
  return { board: s.cats.map((cat) => ({ name: cat.name, cells: rowsOf(cat).map((q, n) => ({ points: (n + 1) * 100, used: s.used.includes(q.id) })) })), now: now ? nowOf(now.q, SEED, Boolean(s.result)) : null, name: now?.cat.name ?? "", points: now?.points ?? 0 };
}
const give = (s, share) => {
  const gain = Math.round((share * find(s, s.cell).points) / 10) * 10;
  return { ...s, result: { ...s.result, share, gain }, teams: addScore(s.teams, s.turn, gain) };
};

export const def = {
  id: "teamquiz",
  words,
  initial: (lang) => fresh({ lang: lang === "tr" ? "tr" : "en", mode: "play", cats: quizBoard(lang).map((cat) => ({ id: newId(), ...cat })), teams: makeTeams(3, lang), seconds: 0 }),
  check(s) {
    if (!["play", "edit"].includes(s.mode) || !Array.isArray(s.cats) || !goodTeams(s.teams, 2, 6) || !s.teams[s.turn] || !TIMES.includes(s.seconds) || !goodClock(s.clock) || !Array.isArray(s.used)) return null;
    const out = { lang: s.lang === "tr" ? "tr" : "en", mode: s.mode, cats: s.cats.slice(0, CATS).map(cleanCat), teams: s.teams, turn: s.turn, seconds: s.seconds, clock: s.clock, used: s.used.filter((id) => typeof id === "string").slice(0, 200), ended: s.ended === true, answer: cleanAnswer(s.answer), cell: null, result: null };
    if (s.screen && Array.isArray(s.screen.board)) out.screen = { board: s.screen.board.slice(0, CATS).map((cat) => ({ name: String(cat.name), cells: cat.cells.slice(0, ROWS).map((cell) => ({ points: Number(cell.points) || 0, used: cell.used === true })) })), now: cleanNow(s.screen.now), name: String(s.screen.name), points: Number(s.screen.points) || 0 };
    if (typeof s.cell === "string" && (out.screen || find(out, s.cell))) {
      out.cell = s.cell;
      if (s.result) out.result = { share: Number.isFinite(s.result.share) ? s.result.share : null, gain: Number.isFinite(s.result.gain) ? s.result.gain : 0 };
    }
    return out;
  },
  reduce(s, action, value) {
    const now = s.cell ? find(s, s.cell) : null;
    switch (action) {
      case "mode": return ["play", "edit"].includes(value) && value !== s.mode ? { ...s, mode: value } : s;
      case "pick": return !s.cell && !s.ended && !s.used.includes(value) && find(s, value) ? { ...s, cell: value, answer: null, result: null, clock: s.seconds ? clockStart(s.seconds) : clockSet(0) } : s;
      case "answer": return now && !s.result ? { ...s, answer: cleanAnswer(value) } : s;
      case "reveal": {
        if (!now || s.result) return s;
        const share = mark(now.q, given(nowOf(now.q, SEED), s.answer), s.lang);
        const next = { ...s, clock: clockStop(s.clock), result: { share, gain: 0 } };
        return share === null ? next : give(next, share);
      }
      case "judge": return now && s.result && s.result.share === null && [0, 50, 100].includes(value) ? give(s, value / 100) : s;
      case "pass": return now && !s.result ? { ...s, turn: (s.turn + 1) % s.teams.length, answer: null, clock: s.seconds ? clockStart(s.seconds) : s.clock } : s;
      case "back": {
        if (!now) return s;
        const used = [...s.used, s.cell];
        return { ...s, cell: null, answer: null, result: null, used, turn: (s.turn + 1) % s.teams.length, clock: clockSet(s.seconds), ended: s.cats.every((cat) => rowsOf(cat).every((q) => used.includes(q.id))) };
      }
      case "clock": return now && s.seconds && !s.result ? { ...s, clock: s.clock.ends !== null ? clockStop(s.clock) : clockStart(secondsLeft(s.clock) || s.seconds) } : s;
      case "timeup": return clockOver(s.clock) ? { ...s, clock: clockSet(0) } : s;
      case "finish": return s.ended ? s : { ...s, ended: true, cell: null, answer: null, result: null, clock: clockSet(s.seconds) };
      case "restart": return fresh(s);
      case "seconds": return TIMES.includes(value) && value !== s.seconds ? { ...s, seconds: value, clock: clockSet(value) } : s;
      case "teams": return [2, 3, 4, 5, 6].includes(value) && value !== s.teams.length ? { ...s, teams: makeTeams(value, s.lang, s.teams), turn: Math.min(s.turn, value - 1) } : s;
      case "team": { const teams = nameTeam(s.teams, value); return teams === s.teams ? s : { ...s, teams }; }
      case "turn": return s.teams[value] && value !== s.turn && !s.result ? { ...s, turn: value } : s;
      case "point": return s.teams[value?.n] && [50, -50].includes(value.by) ? { ...s, teams: addScore(s.teams, value.n, value.by) } : s;
      case "cats": {
        if (!Array.isArray(value)) return s;
        const next = { ...s, cats: value.slice(0, CATS).map(cleanCat) };
        return s.cell && !find(next, s.cell) ? { ...next, cell: null, answer: null, result: null, clock: clockSet(s.seconds) } : next;
      }
      default: return s;
    }
  },
  controls(s, w) {
    const pick = (id, list, value = s[id]) => ({ id, type: "choice", label: w(id), value, options: list });
    const mode = pick("mode", ["play", "edit"].map((id) => ({ id, label: w(id) })));
    const teams = pick("teams", [2, 3, 4, 5, 6].map((id) => ({ id, label: String(id) })), s.teams.length);
    const seconds = pick("seconds", TIMES.map((id) => ({ id, label: id ? w("sec", { n: id }) : w("off") })));
    if (s.mode === "edit") return [mode, teams, seconds];
    const restart = { id: "restart", type: "button", label: w("again"), icon: PiRepeatBold, main: s.ended, confirm: s.ended ? undefined : w("againAsk") };
    if (s.ended) return [mode, restart];
    if (s.cell) return [
      mode, { id: "reveal", type: "button", label: w("check"), icon: PiEyeBold, main: !s.result, disabled: Boolean(s.result) },
      s.result && s.result.share === null && { id: "judge", type: "choice", label: w("judge"), value: null, options: [[100, "correct"], [50, "partly"], [0, "wrong"]].map(([id, key]) => ({ id, label: w(key) })) },
      !s.result && { id: "pass", type: "button", label: w("pass"), icon: PiArrowBendUpRightBold }, !s.result && s.seconds > 0 && { id: "clock", type: "button", label: w(s.clock.ends !== null ? "pause" : "clock"), icon: s.clock.ends !== null ? PiPauseBold : PiPlayBold },
      { id: "back", type: "button", label: w("back"), icon: PiSquaresFourBold, main: Boolean(s.result) },
    ];
    const free = s.cats.flatMap((cat) => rowsOf(cat).map((q, n) => ({ id: q.id, label: `${cat.name} ${(n + 1) * 100}` }))).filter((one) => !s.used.includes(one.id));
    return [mode, free.length > 0 && { id: "pick", type: "choice", label: w("pick"), value: null, options: free }, teams, seconds, { id: "finish", type: "button", label: w("finish"), icon: PiFlagCheckeredBold, confirm: w("finishAsk") }, restart];
  },
  quiet: ["mode", "answer", "timeup"],
  secret: true,
  view: (s) => ({ ...s, mode: "play", cats: [], used: [], screen: screenOf(s) }),
};

function Play({ tool, screen }) {
  const { state: s, act, w } = tool;
  const { watching } = tool;
  const team = s.teams[s.turn];
  const late = s.seconds > 0 && s.clock.ends === null && s.clock.left === 0 && !s.result;
  const teams = <Teams teams={s.teams} turn={s.turn} by={50} onTurn={watching || s.result ? null : (n) => act("turn", n)} onPoint={watching ? null : (n, by) => act("point", { n, by })} />;
  if (s.ended) return <Podium teams={s.teams} />;
  if (!screen.board.some((cat) => cat.cells.length)) return <p className="kit-empty">{w("noQuestions")}</p>;
  if (screen.now) {
    return (
      <>
        <div className="su-top"><p className="su-cell-name"><b>{screen.points}</b>{screen.name}</p>{s.seconds > 0 && <Clock clock={s.clock} total={s.seconds} />}</div>
        <div className="su-ask">
          <Ask key={screen.now.q.id} q={screen.now.q} right={screen.now.right} value={s.answer} disabled={watching || late} onChange={(value) => act("answer", value)} />
          {late && <p className="su-verdict" data-kind="partly">{w("timeUp")}</p>}
          {s.result && (s.result.share === null ? <p className="kit-note">{w("waiting")}</p> : <><Verdict share={s.result.share} w={w} /><p className="su-over">{w(s.result.gain ? "got" : "none", { name: team.name, n: s.result.gain })}</p></>)}
        </div>
        {teams}
      </>
    );
  }
  const rows = Math.max(...screen.board.map((cat) => cat.cells.length));
  return (
    <>
      <div className="su-board" style={{ "--columns": screen.board.length }}>
        {screen.board.map((cat, c) => <div key={c}><h3>{cat.name}</h3>{Array.from({ length: rows }, (_, n) => {
          const cell = cat.cells[n];
          return cell ? <button key={n} type="button" disabled={cell.used || watching} data-used={cell.used || undefined} aria-label={w(cell.used ? "used" : "cell", { name: cat.name, n: cell.points })} onClick={() => act("pick", rowsOf(s.cats[c])[n].id)}>{cell.used ? <PiCheckBold aria-hidden="true" /> : cell.points}</button> : <span key={n} />;
        })}</div>)}
      </div>
      <p className="su-over" role="status">{w("choose", { name: team.name })}</p>
      {teams}
    </>
  );
}
function Edit({ tool }) {
  const { state: s, act, w, lang } = tool;
  const [at, setAt] = useState(0);
  const cat = s.cats[Math.min(at, s.cats.length - 1)];
  const change = (patch) => act("cats", s.cats.map((one) => (one.id === cat.id ? { ...one, ...patch } : one)));
  // The same question in two places would be asked and ticked off together.
  const apart = (questions) => { const others = new Set(s.cats.filter((one) => one.id !== cat.id).flatMap((one) => one.questions.map((q) => q.id))); return questions.map((q) => (others.has(q.id) ? { ...q, id: newId() } : q)); };
  return (
    <div className="su-form">
      <TeamNames teams={s.teams} onName={(value) => act("team", value)} />
      <div className="su-chips" role="group" aria-label={w("category")}>
        {s.cats.map((one, n) => <button key={one.id} type="button" className="chip" aria-pressed={one === cat} onClick={() => setAt(n)}>{one.name || n + 1}</button>)}
        {s.cats.length < CATS && <button type="button" className="chip" onClick={() => { act("cats", [...s.cats, { id: newId(), name: w("newCategory"), questions: [] }]); setAt(s.cats.length); }}><PiPlusBold aria-hidden="true" />{w("addCategory")}</button>}
      </div>
      {cat && (
        <div className="su-box" key={cat.id}>
          <div className="kit-row"><TextField label={w("category")} max={60} value={cat.name} onChange={(name) => change({ name })} /><AskButton label={w("dropCategory")} ask={w("dropAsk")} disabled={s.cats.length < 2} onYes={() => { act("cats", s.cats.filter((one) => one.id !== cat.id)); setAt(0); }}><PiTrashBold aria-hidden="true" />{w("dropCategory")}</AskButton></div>
          <p className="tool-hint">{w("rows", { n: ROWS })}</p>
          <QuestionsEditor lang={lang} max={30} questions={cat.questions} onChange={(questions) => change({ questions })} />
          <div className="su-chips"><TakeQuestions lang={lang} onPick={(more) => change({ questions: apart([...cat.questions, ...more]) })} /></div>
        </div>
      )}
    </div>
  );
}

export default function Teamquiz() {
  const tool = useTool(def);
  useTimeUp(tool);
  const { state: s } = tool;
  const edit = s.mode === "edit" && !tool.watching;
  return (
    <Stage tool={tool} keep={edit} picture={!edit} controls={["mode", "pick"]}>
      <Tabs tool={tool} />
      {edit ? <Edit tool={tool} /> : <Play tool={tool} screen={tool.watching && s.screen ? s.screen : screenOf(s)} />}
    </Stage>
  );
}
