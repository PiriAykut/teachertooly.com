/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiCheckBold, PiEyeBold, PiEyeSlashBold, PiFlagCheckeredBold, PiPauseBold, PiPlayBold, PiProhibitBold, PiRepeatBold, PiSkipForwardBold } from "react-icons/pi";
import { newId, Paper, Rows, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { Clock, common, Pages, Podium, Quick, Tabs, TeamNames, Teams, useTimeUp } from "./parts";
import { goodSeed, newSeed, rng, shuffle } from "./seeded";
import { addScore, clockOver, clockSet, clockStart, clockStop, goodClock, goodTeams, makeTeams, nameTeam, secondsLeft } from "./session";
import { wordsOf } from "./taboo.data";

const words = {
  ...common,
  paper: ["Kartlar", "Cards"], deck: ["Kelimeler", "Words"], ready: ["Hazır", "Ready Made"], own: ["Benimkiler", "My Own"], both: ["Hepsi", "All"], begin: ["Turu Başlat", "Start Round"], right: ["Bildi", "Got It"], taboo: ["Yasak Kelime", "Taboo Word"], pass: ["Pas", "Pass"],
  hide: ["Kelimeyi Gizle", "Hide Word"], show: ["Kelimeyi Göster", "Show Word"], rounds: ["Tur Sayısı", "Rounds"], round: ["{n}. Tur / {all}", "Round {n} of {all}"], passes: ["Kalan pas: {n}", "Passes left: {n}"], after: ["{name} bu turda {n} puan aldı.", "{name} scored {n} this round."],
  how: ["Anlatan oyuncu kelimeyi, altındaki yasak kelimeleri söylemeden anlatır. Takımı ekrana arkasını dönsün.", "The speaker explains the word without the forbidden ones below it. The team turns its back to the screen."], secretWord: ["Kelime gizli", "The word is hidden"], dont: ["Söylemek Yasak", "Do Not Say"],
  word: ["Anlatılacak Kelime", "Word To Explain"], banned: ["Yasak Kelimeler (Virgülle)", "Forbidden Words (With Commas)"], addWord: ["Kelime Ekle", "Add Word"], quick: ["Hızlı Ekle", "Quick Add"], quickHint: ["Her satıra bir kelime: Kitap = okumak, sayfa, yazar", "One word a line: Book = read, page, author"], addThese: ["Ekle", "Add"], ownHint: ["Kendi kelimelerinizi yazın; oyunda “Benimkiler” ya da “Hepsi” seçiliyken çıkarlar.", "Write words of your own; they come up when “My Own” or “All” is chosen."],
  none: ["Bu destede kelime yok. Düzenle görünümünden ekleyin ya da hazır desteyi seçin.", "There are no words in this deck. Add some in the Edit view, or choose the ready-made deck."], restart: ["Yeni Oyun", "New Game"],
};
const DECKS = ["ready", "own", "both"];
const TIMES = [30, 60, 90, 120];
const PASSES = 3;
const cleanWord = (one) => ({ id: typeof one?.id === "string" ? one.id.slice(0, 40) : newId(), word: String(one?.word ?? "").slice(0, 60), banned: (Array.isArray(one?.banned) ? one.banned : []).slice(0, 8).map((text) => String(text ?? "").slice(0, 40)) });
const deckOf = (s) => [...(s.deck !== "own" ? wordsOf(s.lang) : []), ...(s.deck !== "ready" ? s.own.filter((one) => one.word.trim()) : [])];
// The word that is on, from a deck shuffled once; after the last word it begins again.
export function wordNow(s) {
  const deck = deckOf(s);
  return deck.length ? shuffle(rng(s.seed), deck)[s.at % deck.length] : null;
}
const fresh = (s) => ({ ...s, seed: newSeed(), at: 0, turn: 0, round: 1, phase: "wait", got: 0, passes: PASSES, clock: clockSet(s.seconds), teams: s.teams.map((team) => ({ ...team, score: 0 })) });
const endTurn = (s) => ({ ...s, phase: "after", at: s.at + 1, clock: clockSet(0) });

export const def = {
  id: "wordtaboo",
  words,
  initial: (lang) => fresh({ lang: lang === "tr" ? "tr" : "en", mode: "play", deck: "ready", own: [], teams: makeTeams(2, lang), seconds: 60, rounds: 3, hidden: false }),
  check(s) {
    const count = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
    if (!["play", "edit", "paper"].includes(s.mode) || !DECKS.includes(s.deck) || !Array.isArray(s.own) || !goodTeams(s.teams, 2, 6) || !goodSeed(s.seed) || !count(s.at, 1e6) || !s.teams[s.turn] || !count(s.round, 10) || !TIMES.includes(s.seconds) || ![1, 2, 3, 4, 5].includes(s.rounds) || !["wait", "play", "after", "end"].includes(s.phase) || !Number.isInteger(s.got) || !count(s.passes, PASSES) || !goodClock(s.clock)) return null;
    return { lang: s.lang === "tr" ? "tr" : "en", mode: s.mode, deck: s.deck, own: s.own.slice(0, 200).map(cleanWord), teams: s.teams, seconds: s.seconds, rounds: s.rounds, hidden: s.hidden === true, seed: s.seed, at: s.at, turn: s.turn, round: s.round, phase: s.phase, got: s.got, passes: s.passes, clock: s.clock };
  },
  reduce(s, action, value) {
    const running = s.phase === "play" && s.clock.ends !== null;
    const score = (by) => ({ ...s, at: s.at + 1, got: s.got + by, teams: addScore(s.teams, s.turn, by) });
    switch (action) {
      case "mode": return ["play", "edit", "paper"].includes(value) && value !== s.mode ? { ...s, mode: value } : s;
      case "begin": {
        if (!deckOf(s).length) return s;
        if (s.phase === "wait") return { ...s, phase: "play", got: 0, passes: PASSES, clock: clockStart(s.seconds) };
        if (s.phase !== "after") return s;
        const last = s.turn === s.teams.length - 1;
        if (last && s.round >= s.rounds) return { ...s, phase: "end" };
        return { ...s, turn: last ? 0 : s.turn + 1, round: last ? s.round + 1 : s.round, phase: "wait", got: 0, passes: PASSES, clock: clockSet(s.seconds) };
      }
      case "right": return running ? score(1) : s;
      case "taboo": return running ? score(-1) : s;
      case "pass": return running && s.passes > 0 ? { ...s, at: s.at + 1, passes: s.passes - 1 } : s;
      case "clock": return s.phase !== "play" ? s : { ...s, clock: running ? clockStop(s.clock) : clockStart(Math.max(1, secondsLeft(s.clock))) };
      case "timeup": return s.phase === "play" && clockOver(s.clock) ? endTurn(s) : s;
      case "hidden": return typeof value === "boolean" && value !== s.hidden ? { ...s, hidden: value } : s;
      case "deck": return DECKS.includes(value) && value !== s.deck ? fresh({ ...s, deck: value }) : s;
      case "seconds": return TIMES.includes(value) && value !== s.seconds ? { ...s, seconds: value, clock: s.phase === "wait" ? clockSet(value) : s.clock } : s;
      case "rounds": return [1, 2, 3, 4, 5].includes(value) && value !== s.rounds && value >= s.round ? { ...s, rounds: value } : s;
      case "teams": return [2, 3, 4, 5, 6].includes(value) && value !== s.teams.length ? fresh({ ...s, teams: makeTeams(value, s.lang, s.teams) }) : s;
      case "team": { const teams = nameTeam(s.teams, value); return teams === s.teams ? s : { ...s, teams }; }
      case "point": return s.teams[value?.n] && [1, -1].includes(value.by) ? { ...s, teams: addScore(s.teams, value.n, value.by) } : s;
      case "own": return Array.isArray(value) ? { ...s, own: value.slice(0, 200).map(cleanWord) } : s;
      case "restart": return fresh(s);
      default: return s;
    }
  },
  controls(s, w) {
    const pick = (id, list, value = s[id]) => ({ id, type: "choice", label: w(id), value, options: list });
    const mode = pick("mode", ["play", "edit", "paper"].map((id) => ({ id, label: w(id) })));
    const deck = pick("deck", DECKS.map((id) => ({ id, label: w(id) })));
    if (s.mode !== "play") return [mode, deck];
    const restart = { id: "restart", type: "button", label: w("restart"), icon: PiRepeatBold, main: s.phase === "end", confirm: s.phase === "end" ? undefined : w("againAsk") };
    if (s.phase === "end") return [mode, restart];
    const running = s.clock.ends !== null;
    if (s.phase === "play") return [
      mode, { id: "right", type: "button", label: w("right"), icon: PiCheckBold, main: true, disabled: !running }, { id: "taboo", type: "button", label: w("taboo"), icon: PiProhibitBold, disabled: !running }, { id: "pass", type: "button", label: w("pass"), icon: PiSkipForwardBold, disabled: !running || !s.passes },
      { id: "clock", type: "button", label: w(running ? "pause" : "resume"), icon: running ? PiPauseBold : PiPlayBold }, { id: "hidden", type: "toggle", label: w("hide"), value: s.hidden },
    ];
    return [
      mode, { id: "begin", type: "button", label: w(s.phase === "wait" ? "begin" : "next"), icon: s.phase === "wait" ? PiPlayBold : PiFlagCheckeredBold, main: true, disabled: !deckOf(s).length },
      deck, pick("seconds", TIMES.map((id) => ({ id, label: w("sec", { n: id }) }))), pick("rounds", [1, 2, 3, 4, 5].map((id) => ({ id, label: String(id) }))), pick("teams", [2, 3, 4, 5, 6].map((id) => ({ id, label: String(id) })), s.teams.length), restart,
    ];
  },
  quiet: ["mode", "timeup"],
  // The class guesses: its screens never get the word. Without the seed the order cannot be worked out either.
  secret: true,
  view: (s) => ({ ...s, mode: "play", hidden: true, seed: 1, at: 0, own: [] }),
};

const Card = ({ one, w }) => <><b>{one.word}</b><small><PiProhibitBold aria-hidden="true" />{w("dont")}</small><ul>{one.banned.filter((text) => text.trim()).map((text, n) => <li key={n}>{text}</li>)}</ul></>;

function Play({ tool }) {
  const { state: s, act, w } = tool;
  const team = s.teams[s.turn];
  const word = tool.watching ? null : wordNow(s);
  if (s.phase === "end") return <Podium teams={s.teams} />;
  return (
    <>
      <Teams teams={s.teams} turn={s.turn} onPoint={tool.watching ? null : (n, by) => act("point", { n, by })} />
      <div className="su-top"><p>{w("round", { n: s.round, all: s.rounds })}{s.phase === "play" && ` · ${w("passes", { n: s.passes })}`}</p><Clock clock={s.clock} total={s.seconds} /></div>
      {s.phase === "play" ? (
        <div className="su-taboo" data-hidden={!word || s.hidden || undefined}>
          {word && !s.hidden ? <Card one={word} w={w} /> : <><PiEyeSlashBold aria-hidden="true" /><p>{w("secretWord")}</p>{word && <button type="button" className="chip" onClick={() => act("hidden", false)}><PiEyeBold aria-hidden="true" />{w("show")}</button>}</>}
        </div>
      ) : (
        <div className="su-ask su-taboo-wait">
          {s.phase === "after" ? <p className="kit-big" role="status">{w("timeUp")}</p> : <p className="kit-big">{w("turn", { name: team.name })}</p>}
          <p className="su-over">{s.phase === "after" ? w("after", { name: team.name, n: s.got }) : !tool.watching && !word ? w("none") : w("how")}</p>
        </div>
      )}
    </>
  );
}
function Edit({ tool }) {
  const { state: s, act, w } = tool;
  return (
    <div className="su-form">
      <TeamNames teams={s.teams} onName={(value) => act("team", value)} />
      <p className="tool-hint">{w("ownHint")}</p>
      <Quick w={w} onAdd={(more) => act("own", [...s.own, ...more.map(({ a, b }) => ({ id: newId(), word: a, banned: b.split(",").map((text) => text.trim()).filter(Boolean) }))])} />
      <Rows clear items={s.own} max={200} addLabel={w("addWord")} make={() => ({ id: newId(), word: "", banned: [] })} onChange={(own) => act("own", own)} render={(one, change) => (
        <div className="su-glossary-row">
          <input className="tool-input" value={one.word} maxLength={60} aria-label={w("word")} placeholder={w("word")} onChange={(event) => change({ ...one, word: event.target.value })} />
          <input className="tool-input" value={one.banned.join(",")} maxLength={300} aria-label={w("banned")} placeholder={w("banned")} onChange={(event) => change({ ...one, banned: event.target.value.split(",").slice(0, 8) })} />
        </div>)} />
    </div>
  );
}
function Sheets({ s, w }) {
  const list = deckOf(s);
  if (!list.length) return <p className="kit-empty">{w("none")}</p>;
  const pages = Array.from({ length: Math.ceil(list.length / 9) }, (_, n) => (
    <div key={n} className="su-cut su-taboo-sheet" style={{ gridTemplate: "repeat(3, 354px) / repeat(3, 244px)", "--tone": "#b91c1c" }}>{list.slice(n * 9, n * 9 + 9).map((one) => <div key={one.id}><div className="su-taboo-card"><Card one={one} w={w} /></div></div>)}</div>));
  return <Pages><Paper pages={pages} /></Pages>;
}

export default function Wordtaboo() {
  const tool = useTool(def);
  useTimeUp(tool);
  const { state: s, w } = tool;
  const mode = tool.watching ? "play" : s.mode;
  return (
    <Stage tool={tool} keep={mode !== "play"} sheets={mode === "paper"} picture={mode !== "edit"} controls={["mode"]}>
      <Tabs tool={tool} />
      {mode === "play" ? <Play tool={tool} /> : mode === "edit" ? <Edit tool={tool} /> : <Sheets s={s} w={w} />}
    </Stage>
  );
}
