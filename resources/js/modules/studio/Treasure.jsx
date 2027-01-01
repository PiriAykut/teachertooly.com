/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowBendUpLeftBold, PiEyeBold, PiMapTrifoldBold, PiQuestionBold, PiRepeatBold, PiTreasureChestDuotone } from "react-icons/pi";
import { Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { treasureQuestions } from "./games.data";
import { common, Podium, Tabs, TakeQuestions, TeamNames, Teams, Verdict } from "./parts";
import { Ask, QuestionsEditor } from "./QuestionViews";
import { cleanQuestions, mark, TYPES } from "./questions";
import { goodSeed, newSeed, rng, shuffle } from "./seeded";
import { askable, cleanAnswer, cleanNow, given, goodTeams, makeTeams, nameTeam, nowOf } from "./session";

const words = {
  ...common,
  ask: ["Soruyu Aç", "Open Question"], back: ["Haritaya Dön", "Back To Map"], cancel: ["Soruyu Kapat", "Close Question"], stops: ["Durak Sayısı", "Stops"], map: ["Hazine haritası: {text}", "Treasure map: {text}"], at: ["{name} {n}. durakta", "{name} at stop {n}"], atStart: ["{name} başlangıçta", "{name} at the start"], start: ["Başla", "Start"],
  forward: ["{name} bir durak ilerledi!", "{name} moves on one stop!"], stay: ["{name} yerinde kaldı.", "{name} stays where it is."], found: ["Hazine bulundu!", "The treasure is found!"], go: ["Sıra: {name}. Doğru cevap bir durak ilerletir.", "{name} to play. A right answer moves you one stop."], mix: ["Soruları Karıştır", "Mix Questions"],
  openHint: ["Açık uçlu sorular burada kullanılmaz; cevabı kendiliğinden kontrol edilen türler seçin. Sorular bitince baştan sorulur.", "Open questions are not used here: choose types that can be checked. When the questions run out, they start again."],
};
const TYPES_HERE = TYPES.filter((type) => type !== "open");
const usable = (questions) => askable(questions).filter((q) => q.type !== "open");
// Everybody at the start; the score of a team is how many stops it has made.
const fresh = (s) => ({ ...s, seed: newSeed(), turn: 0, asked: 0, now: null, answer: null, share: null, won: null, teams: s.teams.map((team) => ({ ...team, score: 0 })) });
function questionNow(s) {
  const list = usable(s.questions);
  if (!list.length) return null;
  const round = Math.floor(s.asked / list.length);
  return (s.mix ? shuffle(rng(s.seed + round), list) : list)[s.asked % list.length];
}
export function screenOf(s) {
  const q = s.now ? usable(s.questions).find((one) => one.id === s.now) : null;
  return { ready: usable(s.questions).length > 0, now: q ? nowOf(q, s.seed, s.share !== null) : null };
}
const MIN = 4;
const MAX = 10;

export const def = {
  id: "treasure",
  words,
  initial: (lang) => fresh({ lang: lang === "tr" ? "tr" : "en", mode: "play", questions: treasureQuestions(lang), teams: makeTeams(2, lang), stops: 6, mix: true }),
  check(s) {
    if (!["play", "edit"].includes(s.mode) || !goodTeams(s.teams, 1, 4) || !s.teams[s.turn] || !goodSeed(s.seed) || !Number.isInteger(s.asked) || s.asked < 0 || !Number.isInteger(s.stops) || s.stops < MIN || s.stops > MAX || !(s.won === null || s.teams[s.won])) return null;
    if (!s.teams.every((team) => Number.isInteger(team.score) && team.score >= 0 && team.score <= s.stops)) return null;
    const out = { lang: s.lang === "tr" ? "tr" : "en", mode: s.mode, questions: cleanQuestions(s.questions, 100), teams: s.teams, turn: s.turn, seed: s.seed, asked: s.asked, stops: s.stops, mix: s.mix === true, won: s.won, now: typeof s.now === "string" ? s.now : null, answer: cleanAnswer(s.answer), share: Number.isFinite(s.share) ? s.share : null };
    if (s.screen) out.screen = { ready: s.screen.ready === true, now: cleanNow(s.screen.now) };
    else if (out.now && !usable(out.questions).some((q) => q.id === out.now)) Object.assign(out, { now: null, answer: null, share: null });
    return out;
  },
  reduce(s, action, value) {
    const q = s.now ? usable(s.questions).find((one) => one.id === s.now) : null;
    switch (action) {
      case "mode": return ["play", "edit"].includes(value) && value !== s.mode ? { ...s, mode: value } : s;
      case "ask": { const next = questionNow(s); return next && !s.now && s.won === null ? { ...s, now: next.id, answer: null, share: null } : s; }
      case "answer": return q && s.share === null ? { ...s, answer: cleanAnswer(value) } : s;
      case "reveal": {
        if (!q || s.share !== null) return s;
        const share = mark(q, given(nowOf(q, s.seed), s.answer), s.lang);
        return { ...s, share, teams: share >= 1 ? s.teams.map((team, n) => (n === s.turn ? { ...team, score: Math.min(s.stops, team.score + 1) } : team)) : s.teams };
      }
      case "back": {
        if (!s.now) return s;
        const closed = { ...s, now: null, answer: null, share: null };
        if (s.share === null) return closed;
        return { ...closed, asked: s.asked + 1, ...(s.teams[s.turn].score >= s.stops ? { won: s.turn } : { turn: (s.turn + 1) % s.teams.length }) };
      }
      case "stops": return Number.isInteger(value) && value >= MIN && value <= MAX && value !== s.stops ? fresh({ ...s, stops: value }) : s;
      case "teams": return [1, 2, 3, 4].includes(value) && value !== s.teams.length ? fresh({ ...s, teams: makeTeams(value, s.lang, s.teams) }) : s;
      case "team": { const teams = nameTeam(s.teams, value); return teams === s.teams ? s : { ...s, teams }; }
      case "mix": return typeof value === "boolean" && value !== s.mix ? { ...s, mix: value } : s;
      case "questions": { const questions = cleanQuestions(value, 100); return { ...s, questions, now: null, answer: null, share: null }; }
      case "restart": return fresh(s);
      default: return s;
    }
  },
  controls(s, w) {
    const mode = { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["play", "edit"].map((id) => ({ id, label: w(id) })) };
    const setup = [{ id: "stops", type: "step", label: w("stops"), value: s.stops, min: MIN, max: MAX }, { id: "teams", type: "choice", label: w("teams"), value: s.teams.length, options: [1, 2, 3, 4].map((id) => ({ id, label: String(id) })) }, { id: "mix", type: "toggle", label: w("mix"), value: s.mix }];
    if (s.mode === "edit") return [mode, ...setup];
    const over = s.won !== null;
    const restart = { id: "restart", type: "button", label: w("again"), icon: PiRepeatBold, main: over, confirm: over ? undefined : w("againAsk") };
    if (over) return [mode, restart];
    if (s.now) return [mode, { id: "reveal", type: "button", label: w("check"), icon: PiEyeBold, main: s.share === null, disabled: s.share !== null }, { id: "back", type: "button", label: w(s.share === null ? "cancel" : "back"), icon: s.share === null ? PiArrowBendUpLeftBold : PiMapTrifoldBold, main: s.share !== null }];
    return [mode, { id: "ask", type: "button", label: w("ask"), icon: PiQuestionBold, main: true, disabled: !usable(s.questions).length }, ...setup, restart];
  },
  quiet: ["mode", "answer"],
  secret: true,
  view: (s) => ({ ...s, mode: "play", questions: [], screen: screenOf(s) }),
};

// The way over the island: from the boat at the bottom left, winding up to the chest.
const way = (part) => [84 + part * 560 + Math.sin(part * Math.PI) * 10, 300 - part * 185 + Math.sin(part * Math.PI * 3) * 62];
const colours = ["#2563eb", "#d94614", "#0f825a", "#9333c8"];
const Palm = ({ x, y, k = 1 }) => <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M0 0C4 -18 2 -34 10 -50" fill="none" stroke="#8a5a2b" strokeWidth="7" strokeLinecap="round" />{[-165, -125, -60, -15, 25].map((a) => <path key={a} d="M0 0C14 -12 30 -10 42 4C28 2 12 4 0 0Z" fill="#2f9e58" stroke="#217a42" strokeWidth="1.5" transform={`translate(10 -50) rotate(${a})`} />)}</g>;
function Map({ s, w }) {
  const points = Array.from({ length: s.stops + 1 }, (_, n) => way(n / s.stops));
  const line = Array.from({ length: 81 }, (_, n) => way(n / 80)).map(([x, y], n) => `${n ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  const text = s.teams.map((team) => (team.score ? w("at", { name: team.name, n: team.score }) : w("atStart", { name: team.name }))).join(", ");
  return (
    <svg className="su-map" viewBox="0 0 760 400" role="img" aria-label={w("map", { text })}>
      <rect width="760" height="400" rx="26" fill="#bfe6f5" />
      {[[60, 46], [150, 372], [640, 366], [700, 262], [318, 30], [540, 24]].map(([x, y]) => <path key={x} d={`M${x} ${y}q9 -8 18 0t18 0t18 0`} fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />)}
      <path d="M50 268C34 190 108 176 158 138C214 94 252 52 344 62C430 70 470 34 560 44C664 56 728 104 706 176C690 232 636 244 598 288C556 338 470 356 372 346C300 340 250 366 168 358C94 350 60 322 50 268Z" fill="#f6dfa4" stroke="#e5c478" strokeWidth="6" />
      <path d="M152 236C158 182 222 180 268 142C320 102 384 116 446 96C520 74 616 76 642 130C662 176 594 196 560 238C520 290 452 306 380 296C312 288 268 314 214 302C170 292 148 272 152 236Z" fill="#cfe8a9" />
      <path d="M286 132l34 -52l20 24l14 -18l38 50Z" fill="#a8a29a" /><path d="M320 80l20 24l-14 6l-8 -8l-12 8Z" fill="#fff" />
      <Palm x={124} y={220} /><Palm x={690} y={196} k={0.9} /><Palm x={452} y={318} k={0.9} /><Palm x={228} y={334} k={0.7} /><Palm x={522} y={110} k={0.7} />
      <path d={line} fill="none" stroke="#fff" strokeWidth="13" strokeLinecap="round" opacity=".75" /><path d={line} fill="none" stroke="#a04a1c" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 14" />
      {points.map(([x, y], n) => (n === s.stops ? <g key={n}><circle cx={x} cy={y} r="42" fill="#fff6d8" stroke="#d99100" strokeWidth="5" /><PiTreasureChestDuotone x={x - 29} y={y - 30} size={58} color="#a65f00" /></g> : n === 0 ? <g key={n}><circle cx={x} cy={y} r="14" fill="#a04a1c" /><text x={x} y={y + 50} className="su-map-start">{w("start")}</text></g> : <g key={n}><circle cx={x} cy={y} r="19" fill="#fff" stroke="#a04a1c" strokeWidth="4" /><text x={x} y={y + 7}>{n}</text></g>))}
      {s.teams.map((team, n) => {
        const [x, y] = points[team.score];
        const beside = s.teams.filter((other, m) => m < n && other.score === team.score).length;
        const many = s.teams.filter((other) => other.score === team.score).length;
        return <g key={n} className="su-pawn" style={{ transform: `translate(${x + (beside - (many - 1) / 2) * 34}px, ${y - 16}px)` }}><path d="M0 0C-9 -14 -17 -20 -17 -32A17 17 0 0 1 17 -32C17 -20 9 -14 0 0Z" fill={colours[n]} stroke="#fff" strokeWidth="3" /><text y="-26" fill="#fff">{n + 1}</text></g>;
      })}
    </svg>
  );
}

function Play({ tool, screen }) {
  const { state: s, act, w } = tool;
  const team = s.teams[s.turn];
  if (!screen.ready) return <p className="kit-empty">{w("noQuestions")}</p>;
  if (s.won !== null) return <><Map s={s} w={w} /><Podium teams={s.teams}><p>{w("found")}</p></Podium></>;
  if (screen.now) {
    return (
      <div className="su-ask">
        <p className="su-over">{w("turn", { name: team.name })}</p>
        <Ask key={`${s.asked}-${screen.now.q.id}`} q={screen.now.q} right={screen.now.right} value={s.answer} disabled={tool.watching} onChange={(value) => act("answer", value)} />
        {s.share !== null && <><Verdict share={s.share} w={w} /><p className="su-over">{w(s.share >= 1 ? "forward" : "stay", { name: team.name })}</p></>}
      </div>
    );
  }
  return <><Map s={s} w={w} /><p className="su-over" role="status">{w("go", { name: team.name })}</p><Teams teams={s.teams} turn={s.turn} /></>;
}

export default function Treasure() {
  const tool = useTool(def);
  const { state: s, act, w, lang } = tool;
  const edit = s.mode === "edit" && !tool.watching;
  return (
    <Stage tool={tool} keep={edit} picture={!edit} controls={["mode"]}>
      <Tabs tool={tool} />
      {edit ? (
        <div className="su-form">
          <TeamNames teams={s.teams} onName={(value) => act("team", value)} />
          <p className="tool-hint">{w("openHint")}</p>
          <QuestionsEditor lang={lang} types={TYPES_HERE} questions={s.questions} onChange={(questions) => act("questions", questions)} />
          <div className="su-chips"><TakeQuestions lang={lang} types={TYPES_HERE} onPick={(more) => act("questions", [...s.questions, ...more])} /></div>
        </div>
      ) : <Play tool={tool} screen={tool.watching && s.screen ? s.screen : screenOf(s)} />}
    </Stage>
  );
}
