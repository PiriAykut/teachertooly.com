/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./tournament.css";
import { PiArrowRightBold, PiCaretLeftBold, PiCaretRightBold, PiMinusBold, PiPencilSimpleBold, PiPlusBold, PiShuffleBold, PiStudentBold, PiTrophyDuotone, PiUsersThreeBold } from "react-icons/pi";
import useClassList, { parseNames } from "../../hooks/useClassList";
import { cached } from "../../pair";
import { playEffect } from "../../utils/sounds";
import { AskButton, Rows, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { cleanNames, hueOf, hues, isWhole, mixed, newId, text } from "./logic";
import { useFolds } from "./parts";
import { championsOf, FEWEST, goodResult, MOST, nowPlaying, playable, roundsOf, sideWon, table, tidy, TOP_SCORE } from "./tournament.logic";
import { pick } from "../../words";

const words = {
  title: ["Turnuva Ve Fikstür", "Tournament And Fixtures"], format: ["Turnuva Türü", "Kind"], league: ["Lig", "League"], cup: ["Eleme", "Knockout"], twice: ["Rövanşlı", "Home And Away"], team: ["{c} Takım", "{c} Team"], group: ["{n}. Grup", "Group {n}"],
  round: ["Hafta", "Round"], roundN: ["{n}. Hafta", "Round {n}"], final: ["Final", "Final"], semi: ["Yarı Final", "Semi-Finals"], quarter: ["Çeyrek Final", "Quarter-Finals"], last16: ["Son 16", "Last 16"], prev: ["Önceki Hafta", "Previous Round"], nextRound: ["Sonraki Hafta", "Next Round"],
  rest: ["Bu hafta maçı yok (bay): {t}", "No match this round (bye): {t}"], bye: ["Bay Geçti", "Bye"], open: ["Belli Değil", "Not Known Yet"], versus: ["{a} – {b}", "{a} v {b}"], score: ["{t}: {n}", "{t}: {n}"],
  plus: ["{t} +1", "{t} +1"], minus: ["{t} −1", "{t} −1"], zero: ["0–0 Kaydet", "Save 0–0"], wipe: ["Sonucu Sil", "Delete Result"], next: ["Sonraki Maç", "Next Match"], penalties: ["Berabere Bitti: Penaltıları Kazanan", "A Draw: Who Won On Penalties"], need: ["Elemede beraberlik olmaz; turu geçen takımı seçin.", "A knockout match needs a winner; choose who goes through."],
  table: ["Puan Durumu", "Table"], played: ["O", "P"], won: ["G", "W"], drawn: ["B", "D"], lost: ["M", "L"], goals: ["A–Y", "F–A"], difference: ["Av.", "GD"], points: ["P", "Pts"], tPlayed: ["Oynadığı", "Played"], tWon: ["Galibiyet", "Won"], tDrawn: ["Beraberlik", "Drawn"], tLost: ["Mağlubiyet", "Lost"], tGoals: ["Attığı – Yediği", "For – Against"], tDifference: ["Averaj", "Goal Difference"], tPoints: ["Puan", "Points"],
  rule: ["Galibiyet 3, beraberlik 1 puan. Eşitlikte önce averaja, sonra atılan sayıya bakılır.", "3 points for a win, 1 for a draw. Equal points: goal difference, then goals scored."], done: ["{n}/{m} maç oynandı", "{n}/{m} matches played"],
  sample: ["İlk sonuçlar örnektir; Sonuçları Sil düğmesiyle baştan başlayın.", "The first results are an example; start afresh with Delete Results."],
  draw: ["Kura Çek", "Draw Lots"], drawAsk: ["Takımların yeri karışır ve bütün sonuçlar silinir. Kura çekilsin mi?", "The teams change places and all results are deleted. Draw lots?"], clear: ["Sonuçları Sil", "Delete Results"], clearAsk: ["Bütün maçların sonuçları silinsin mi?", "Delete the results of all matches?"],
  show: ["Şampiyonu Göster", "Show The Champion"], champion: ["Şampiyon", "Champion"], shared: ["Ortak Şampiyonlar", "Joint Champions"], back: ["Turnuvaya Dön", "Back To The Tournament"],
  teams: ["Takımlar", "Teams"], name: ["Takım Adı", "Team Name"], color: ["Renk", "Colour"], addTeam: ["Takım Ekle", "Add Team"], students: ["Öğrencileri Yarıştır (En Çok {n})", "Students As Players (Up To {n})"], groups: ["Grup Oluşturucudaki Grupları Al", "Take Group Maker's Groups"], replaceAsk: ["Şimdiki takımlar ve sonuçlar silinir. Devam edilsin mi?", "The present teams and results are deleted. Go on?"], bracket: ["Eleme tablosu", "Knockout bracket"], matches: ["Maçlar", "Matches"],
};
const makeTeam = (teams, lang) => {
  const hue = [...hues].sort((a, b) => teams.filter(({ color }) => color === a.id).length - teams.filter(({ color }) => color === b.id).length)[0];
  const same = teams.filter(({ color }) => color === hue.id).length;
  return { id: newId(), color: hue.id, name: `${pick(words.team, lang).replace("{c}", pick(hue, lang))}${same ? ` ${same + 1}` : ""}` };
};
const named = (names) => names.slice(0, MOST).map((name, n) => ({ id: newId(), color: hues[n % hues.length].id, name: text(name, 30) }));
const initial = (lang) => {
  const teams = [];
  while (teams.length < 6) teams.push(makeTeam(teams, lang));
  const s = { format: "league", twice: false, teams, results: {}, match: null, champion: false, sample: true };
  const first = [[2, 1, null], [0, 0, null], [1, 3, null]];
  roundsOf(s)[0].matches.forEach(({ key }, n) => { s.results[key] = first[n]; });
  // The same teams in a cup: one match played there too.
  const cup = playable(roundsOf({ ...s, format: "cup" }))[0];
  s.results[cup.key] = [3, 2, null];
  return s;
};
const goodTeams = (teams) => Array.isArray(teams) && teams.length >= FEWEST && teams.length <= MOST && new Set(teams.map((one) => one?.id)).size === teams.length
  && teams.every((one) => one && /^\w{1,20}$/.test(one.id) && typeof one.name === "string" && one.name.length <= 30 && hues.some((hue) => hue.id === one.color));
const fresh = { results: {}, match: null, champion: false, sample: false };

export const def = {
  id: "tournament",
  words,
  initial,
  check: (s) => (["league", "cup"].includes(s.format) && [s.twice, s.champion, s.sample].every((one) => typeof one === "boolean") && goodTeams(s.teams) && (s.match === null || typeof s.match === "string")
    && s.results && typeof s.results === "object" && !Array.isArray(s.results) && Object.keys(s.results).length <= 300 && Object.entries(s.results).every(([key, one]) => /^[lc]:\w+-\w+$/.test(key) && goodResult(one)) ? tidy(s) : null),
  reduce(s, action, value) {
    const rounds = roundsOf(s);
    const match = nowPlaying(s, rounds);
    const old = s.results[match.key];
    // The match stays chosen while its score is written, though it is no longer the first without one.
    const put = (result) => tidy({ ...s, champion: false, match: match.key, results: { ...s.results, [match.key]: result } });
    const score = (side, by) => {
      const next = [old?.[0] ?? 0, old?.[1] ?? 0, null];
      next[side] += by;
      return isWhole(next[side], 0, TOP_SCORE) ? put(next) : s;
    };
    switch (action) {
      case "format": return ["league", "cup"].includes(value) && value !== s.format ? tidy({ ...s, format: value, match: null, champion: false }) : s;
      case "twice": return typeof value === "boolean" ? tidy({ ...s, twice: value, champion: false }) : s;
      case "open": return playable(rounds).some(({ key }) => key === value) ? { ...s, match: value } : s;
      case "round": { const first = isWhole(value, 1, rounds.length) && rounds[value - 1].matches.find(({ key }) => key); return first ? { ...s, match: first.key } : s; }
      case "home+": return score(0, 1);
      case "home-": return old ? score(0, -1) : s;
      case "away+": return score(1, 1);
      case "away-": return old ? score(1, -1) : s;
      case "zero": return old ? s : put([0, 0, null]);
      case "wipe": { if (!old) return s; const results = { ...s.results }; delete results[match.key]; return tidy({ ...s, results, match: match.key, champion: false }); }
      case "penalties": return s.format === "cup" && old && old[0] === old[1] && [0, 1].includes(value) ? put([old[0], old[1], value]) : s;
      case "next": {
        const all = playable(rounds);
        const at = all.findIndex(({ key }) => key === match.key);
        const next = [...all.slice(at + 1), ...all.slice(0, at)].find(({ key }) => !s.results[key]);
        return next ? { ...s, match: next.key } : s;
      }
      case "champion": return typeof value === "boolean" && (!value || championsOf(s, rounds).length) ? { ...s, champion: value } : s;
      case "draw": return { ...s, ...fresh, teams: mixed(s.teams) };
      case "clear": return { ...s, ...fresh };
      case "teams": return goodTeams(value) ? tidy({ ...s, champion: false, teams: value.map(({ id, name, color }) => ({ id, name, color })) }) : s;
      case "replace": return goodTeams(value) ? { ...s, ...fresh, teams: value.map(({ id, name, color }) => ({ id, name, color })) } : s;
      default: return s;
    }
  },
  controls(s, w) {
    const rounds = roundsOf(s);
    const match = nowPlaying(s, rounds);
    const name = (id) => s.teams.find((one) => one.id === id)?.name || "?";
    const result = s.results[match.key];
    const [home, away] = [name(match.home), name(match.away)];
    const open = playable(rounds);
    const inRound = rounds[match.round].matches.filter(({ key }) => key);
    const any = Object.keys(s.results).length > 0;
    return [
      { id: "format", type: "choice", label: w("format"), value: s.format, options: ["league", "cup"].map((id) => ({ id, label: w(id) })) },
      s.format === "league" && { id: "twice", type: "toggle", label: w("twice"), value: s.twice },
      s.format === "league" && { id: "round", type: "step", label: w("round"), value: match.round + 1, min: 1, max: rounds.length },
      { id: "open", type: "choice", label: w("matches"), value: match.key, options: inRound.map((one) => ({ id: one.key, label: w("versus", { a: name(one.home), b: name(one.away) }) })) },
      ...[["home", home], ["away", away]].flatMap(([side, t]) => [{ id: `${side}+`, type: "button", label: w("plus", { t }) }, { id: `${side}-`, type: "button", label: w("minus", { t }), disabled: !result }]),
      result ? { id: "wipe", type: "button", label: w("wipe") } : { id: "zero", type: "button", label: w("zero") },
      s.format === "cup" && result && result[0] === result[1] && { id: "penalties", type: "choice", label: w("penalties"), value: result[2], options: [home, away].map((label, id) => ({ id, label })) },
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true, disabled: !open.some(({ key }) => key !== match.key && !s.results[key]) },
      championsOf(s, rounds).length > 0 && { id: "champion", type: "toggle", label: w("show"), value: s.champion },
      { id: "draw", type: "button", label: w("draw"), icon: PiShuffleBold, ...(any ? { confirm: w("drawAsk") } : {}) },
      { id: "clear", type: "button", label: w("clear"), confirm: w("clearAsk"), disabled: !any },
    ];
  },
};

const roundName = (w, left) => w({ 1: "final", 2: "semi", 4: "quarter", 8: "last16" }[left]);

// The match being played, as large as a scoreboard.
function Match({ tool, match, teamOf }) {
  const { state: s, act, w, watching } = tool;
  const result = s.results[match.key];
  const side = sideWon(result);
  const tied = s.format === "cup" && result && result[0] === result[1];
  const sides = [["home", teamOf(match.home)], ["away", teamOf(match.away)]];
  return (
    <section className="cb-tn-match" aria-label={w("versus", { a: sides[0][1].name, b: sides[1][1].name })}>
      {sides.map(([id, team], n) => {
        const hue = hueOf(team.color);
        return (
          <div key={id} data-side={id} data-won={side === n || undefined} style={{ "--c": hue.color, "--s": hue.soft, "--i": hue.ink }}>
            <b>{team.name}</b>
            <output data-none={!result || undefined} aria-label={w("score", { t: team.name, n: result?.[n] ?? "–" })}>{result?.[n] ?? "–"}</output>
            {!watching && <span><button type="button" aria-label={w("minus", { t: team.name })} disabled={!result?.[n]} onClick={() => act(`${id}-`)}><PiMinusBold aria-hidden="true" /></button><button type="button" data-main="" aria-label={w("plus", { t: team.name })} onClick={() => { act(`${id}+`); playEffect("correct"); }}><PiPlusBold aria-hidden="true" /></button></span>}
          </div>
        );
      })}
      {tied && <p role="status"><span>{w("need")}</span>{!watching && sides.map(([id, team], n) => <button key={id} type="button" className="chip" aria-pressed={result[2] === n} onClick={() => act("penalties", n)}>{team.name}</button>)}</p>}
    </section>
  );
}

function League({ tool, rounds, match, teamOf }) {
  const { state: s, act, w, watching } = tool;
  const { matches, rest } = rounds[match.round];
  const rows = table(s.teams.map(({ id }) => id), playable(rounds), s.results);
  const number = new Intl.NumberFormat(tool.locale, { signDisplay: "exceptZero" });
  const columns = [["played", "tPlayed"], ["won", "tWon"], ["drawn", "tDrawn"], ["lost", "tLost"], ["goals", "tGoals"], ["difference", "tDifference"], ["points", "tPoints"]];
  const dot = (team) => <i style={{ background: hueOf(team.color).color }} />;
  return (
    <div className="cb-tn-league">
      <section>
        <header>
          {!watching && <button type="button" className="icon-button" aria-label={w("prev")} title={w("prev")} disabled={match.round === 0} onClick={() => act("round", match.round)}><PiCaretLeftBold aria-hidden="true" /></button>}
          <h3>{w("roundN", { n: match.round + 1 })}<small>/{rounds.length}</small></h3>
          {!watching && <button type="button" className="icon-button" aria-label={w("nextRound")} title={w("nextRound")} disabled={match.round === rounds.length - 1} onClick={() => act("round", match.round + 2)}><PiCaretRightBold aria-hidden="true" /></button>}
        </header>
        <ul className="cb-tn-list">
          {matches.map((one) => {
            const result = s.results[one.key];
            const [home, away] = [teamOf(one.home), teamOf(one.away)];
            return <li key={one.key}><button type="button" disabled={watching} aria-pressed={one.key === match.key} onClick={() => act("open", one.key)}><span>{home.name}{dot(home)}</span><b>{result ? `${result[0]} – ${result[1]}` : "–"}</b><span>{dot(away)}{away.name}</span></button></li>;
          })}
        </ul>
        {rest && <p>{w("rest", { t: teamOf(rest).name })}</p>}
      </section>
      <section>
        <table>
          <caption>{w("table")}</caption>
          <thead><tr><th /><th>{w("teams")}</th>{columns.map(([id, full]) => <th key={id} data-col={id}><abbr title={w(full)}>{w(id)}</abbr></th>)}</tr></thead>
          <tbody>
            {rows.map((row) => { const team = teamOf(row.id); return <tr key={row.id} data-first={(row.place === 1 && row.points > 0) || undefined}><td>{row.place}</td><th scope="row"><span>{dot(team)}{team.name}</span></th>{columns.map(([id]) => <td key={id} data-col={id}>{id === "goals" ? `${row.scored}–${row.against}` : id === "difference" ? number.format(row.scored - row.against) : row[id]}</td>)}</tr>; })}
          </tbody>
        </table>
        <p>{w("rule")}</p>
      </section>
    </div>
  );
}

function Cup({ tool, rounds, match, teamOf }) {
  const { state: s, act, w, watching } = tool;
  return (
    <div className="cb-tn-scroll" role="group" aria-label={w("bracket")} tabIndex={0}>
      <div className="cb-tn-cup" style={{ "--rounds": rounds.length }} data-many={s.teams.length > 8 || undefined}>
        {rounds.map(({ matches }, at) => (
          <section key={at} data-last={at === rounds.length - 1 || undefined}>
            <h3>{roundName(w, matches.length)}</h3>
            <ol>
              {matches.map((one, n) => {
                const result = one.key && s.results[one.key];
                const line = (id, side) => {
                  const team = id && teamOf(id);
                  return <span data-won={(one.winner && one.winner === id) || undefined} data-out={(one.winner && id && one.winner !== id) || undefined}><i style={{ background: team ? hueOf(team.color).color : "#cbd5e1" }} /><em data-none={!team || undefined}>{team ? team.name : w(one.bye ? "bye" : "open")}</em>{result && <b>{result[side]}{result[2] === side && "*"}</b>}</span>;
                };
                return <li key={n}><button type="button" disabled={watching || !one.key} aria-pressed={Boolean(one.key) && one.key === match.key} data-bye={one.bye || undefined} onClick={() => act("open", one.key)}>{line(one.home, 0)}{line(one.away, 1)}</button></li>;
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

export default function Tournament() {
  const tool = useTool(def);
  const { state: s, act, w, lang, watching } = tool;
  const [list] = useClassList();
  const names = cleanNames(parseNames(list));
  const groups = cached("tool:groups")?.groups;
  const rounds = roundsOf(s);
  const match = nowPlaying(s, rounds);
  const all = playable(rounds);
  const teamOf = (id) => s.teams.find((one) => one.id === id);
  const champions = championsOf(s, rounds).map(teamOf);
  const total = s.format === "cup" ? s.teams.length - 1 : all.length;
  const played = all.filter(({ key }) => s.results[key]).length;
  const folds = useFolds([
    { id: "teams", label: w("teams"), Icon: PiPencilSimpleBold, body: () => (
      <div className="kit-card cb-fold">
        <Rows items={s.teams} max={MOST} min={FEWEST} addLabel={w("addTeam")} make={() => makeTeam(s.teams, lang)} onChange={(teams) => act("teams", teams)}
          render={(one, put) => (
            <div className="kit-row cb-tight">
              <input className="tool-input" value={one.name} maxLength={30} aria-label={w("name")} onChange={(event) => put({ ...one, name: event.target.value })} />
              <span className="cb-swatches" role="group" aria-label={w("color")}>{hues.map((hue) => <button key={hue.id} type="button" aria-label={pick(hue, lang)} title={pick(hue, lang)} aria-pressed={hue.id === one.color} style={{ background: hue.color }} onClick={() => put({ ...one, color: hue.id })} />)}</span>
            </div>
          )} />
        <div className="kit-row cb-tight">
          {names.length >= FEWEST && <AskButton label={w("students", { n: MOST })} ask={w("replaceAsk")} onYes={() => act("replace", named(mixed(names)))}><PiStudentBold aria-hidden="true" />{w("students", { n: MOST })}</AskButton>}
          {Array.isArray(groups) && groups.length >= FEWEST && <AskButton label={w("groups")} ask={w("replaceAsk")} onYes={() => act("replace", named(groups.map((_, n) => w("group", { n: n + 1 }))))}><PiUsersThreeBold aria-hidden="true" />{w("groups")}</AskButton>}
        </div>
      </div>
    ) },
  ]);
  return (
    <Stage tool={tool} title={w("title")} controls={["round", "open", "home+", "home-", "away+", "away-", "penalties"]} extra={folds.buttons} aside={folds.body}>
      {s.champion && champions.length ? (
        <div className="cb-winner" role="status" style={{ "--c": champions.length === 1 ? hueOf(champions[0].color).color : "#b45309" }}>
          <PiTrophyDuotone aria-hidden="true" /><span>{w(champions.length === 1 ? "champion" : "shared")}</span><h3>{champions.map(({ name }) => name).join(" · ")}</h3>
          {!watching && <button type="button" className="secondary-button" onClick={() => act("champion", false)}>{w("back")}</button>}
        </div>
      ) : (
        <div className="cb-tn">
          <Match tool={tool} match={match} teamOf={teamOf} />
          <p className="cb-tn-info"><span>{w("done", { n: played, m: total })}</span><i><u style={{ width: `${(played / total) * 100}%` }} /></i>{s.sample && !watching && <small>{w("sample")}</small>}</p>
          {s.format === "cup" ? <Cup tool={tool} rounds={rounds} match={match} teamOf={teamOf} /> : <League tool={tool} rounds={rounds} match={match} teamOf={teamOf} />}
        </div>
      )}
    </Stage>
  );
}
