/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useState } from "react";
import { PiArrowRightBold, PiCrownDuotone, PiMinusBold, PiPencilSimpleBold, PiPlusBold, PiShuffleBold, PiTrophyDuotone } from "react-icons/pi";
import useClassList, { parseNames } from "../../hooks/useClassList";
import { cached } from "../../pair";
import { playEffect } from "../../utils/sounds";
import { Rows, Stage, Step } from "../kit/ui";
import useTool from "../kit/useTool";
import { cleanNames, deal, freeHue, hueOf, hues, isWhole, newId, placesOf, text } from "./logic";
import { namesFold, useFolds } from "./parts";
import { pick } from "../../words";

const words = {
  team: ["{c} Takım", "{c} Team"], title: ["Takım Puanları", "Team Scores"], step: ["Puan Adımı", "Points At A Time"], add: ["{t} +{n}", "{t} +{n}"], take: ["{t} −{n}", "{t} −{n}"],
  winner: ["Kazananı Göster", "Show The Winner"], winnerIs: ["Kazanan", "Winner"], draw: ["Berabere", "It Is A Draw"], noPoints: ["Henüz puan yok.", "No points yet."], back: ["Puanlara Dön", "Back To Scores"],
  next: ["Yeni Tur", "New Round"], round: ["{n}. Tur", "Round {n}"], thisRound: ["Bu tur: {n}", "This round: {n}"], clear: ["Puanları Sıfırla", "Clear Scores"], clearAsk: ["Bütün takımların puanları sıfırlansın mı?", "Put every team's points back to zero?"],
  place: ["{n}. sıra", "Place {n}"], points: ["{t}: {n} puan", "{t}: {n} points"], teams: ["Takımlar", "Teams"], name: ["Takım Adı", "Team Name"], color: ["Renk", "Colour"], addTeam: ["Takım Ekle", "Add Team"],
  names: ["Sınıf Listesi", "Class List"], deal: ["Sınıfı Takımlara Dağıt", "Share The Class Out"], groups: ["Grup Oluşturucudaki Grupları Al", "Take Group Maker's Groups"], members: ["Üyeleri Kaldır", "Remove Members"], sort: ["Puana Göre Sırala", "Order By Points"],
};
const MOST = 8;
const LIMIT = 99999;
const team = (used, lang) => {
  const hue = freeHue(used);
  return { id: newId(), name: pick(words.team, lang).replace("{c}", pick(hue, lang)), color: hue.id, score: 0, before: 0, members: [] };
};
const initial = (lang) => {
  const teams = [];
  while (teams.length < 4) teams.push(team(teams.map((one) => one.color), lang));
  return { teams, step: 1, round: 1, sort: false, winner: false };
};
const total = (one) => one.score + one.before;
const good = (one) => typeof one.id === "string" && one.id && typeof one.name === "string" && one.name.length <= 40 && hues.some((hue) => hue.id === one.color)
  && isWhole(one.score, -LIMIT, LIMIT) && isWhole(one.before, -LIMIT, LIMIT) && Array.isArray(one.members) && one.members.length <= 60 && one.members.every((name) => typeof name === "string" && name.length <= 60);

export const def = {
  id: "scoreboard",
  words,
  initial,
  check: (s) => (Array.isArray(s.teams) && s.teams.length >= 1 && s.teams.length <= MOST && s.teams.every(good) && new Set(s.teams.map((one) => one.id)).size === s.teams.length
    && isWhole(s.step, 1, 100) && isWhole(s.round, 1, 999) && typeof s.sort === "boolean" && typeof s.winner === "boolean" ? s : null),
  reduce(s, action, value) {
    const [kind, at] = action.split(":");
    if ((kind === "add" || kind === "take") && s.teams[at]) {
      const change = kind === "add" ? s.step : -s.step;
      return { ...s, winner: false, teams: s.teams.map((one, n) => (n === Number(at) && Math.abs(one.score + change) <= LIMIT ? { ...one, score: one.score + change } : one)) };
    }
    switch (action) {
      case "step": return isWhole(value, 1, 100) ? { ...s, step: value } : s;
      case "sort": return { ...s, sort: Boolean(value) };
      case "winner": return { ...s, winner: Boolean(value) };
      case "next": return s.round >= 999 ? s : { ...s, round: s.round + 1, winner: false, teams: s.teams.map((one) => ({ ...one, before: Math.max(-LIMIT, Math.min(LIMIT, total(one))), score: 0 })) };
      case "clear": return { ...s, round: 1, winner: false, teams: s.teams.map((one) => ({ ...one, score: 0, before: 0 })) };
      case "teams": {
        if (!Array.isArray(value) || !value.length || value.length > MOST) return s;
        const teams = value.map((one) => ({ ...one, name: text(one.name, 40) }));
        return teams.every(good) ? { ...s, teams } : s;
      }
      // Lists of names, one for each team; more lists than teams make more teams.
      case "members": {
        if (!Array.isArray(value?.lists)) return s;
        const teams = [...s.teams];
        while (teams.length < Math.min(MOST, value.lists.length)) teams.push(team(teams.map((one) => one.color), value.lang));
        return { ...s, teams: teams.map((one, n) => ({ ...one, members: cleanNames(value.lists[n]) })) };
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    ...s.teams.flatMap((one, n) => [
      { id: `add:${n}`, type: "button", label: w("add", { t: one.name || n + 1, n: s.step }) },
      { id: `take:${n}`, type: "button", label: w("take", { t: one.name || n + 1, n: s.step }) },
    ]),
    { id: "step", type: "step", label: w("step"), value: s.step, min: 1, max: 100 },
    { id: "winner", type: "toggle", label: w("winner"), value: s.winner },
    { id: "sort", type: "toggle", label: w("sort"), value: s.sort },
    { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, disabled: s.teams.every((one) => !one.score) || s.round >= 999 },
    { id: "clear", type: "button", label: w("clear"), confirm: w("clearAsk"), disabled: s.round === 1 && s.teams.every((one) => !total(one)) },
  ],
};

function Podium({ teams, w, onBack }) {
  const best = Math.max(...teams.map(total));
  const first = teams.filter((one) => total(one) === best);
  const played = teams.some((one) => total(one));
  return (
    <div className="cb-winner" role="status" style={{ "--c": first.length === 1 && played ? hueOf(first[0].color).color : "#b45309" }}>
      <PiTrophyDuotone aria-hidden="true" />
      <span>{!played ? w("noPoints") : w(first.length === 1 ? "winnerIs" : "draw")}</span>
      {played && <h3>{first.map((one) => one.name).join(" · ")}</h3>}
      {played && <b>{best}</b>}
      {onBack && <button type="button" className="secondary-button" onClick={onBack}>{w("back")}</button>}
    </div>
  );
}

export default function Scoreboard() {
  const tool = useTool(def);
  const { state: s, act, w, lang, watching } = tool;
  const [list] = useClassList();
  const [moved, setMoved] = useState(null);
  const names = cleanNames(parseNames(list));
  const made = cached("tool:groups")?.groups;
  const places = placesOf(s.teams.map(total));
  const order = s.teams.map((_, n) => n);
  if (s.sort) order.sort((a, b) => places[a] - places[b] || a - b);
  const change = (kind, n) => {
    act(`${kind}:${n}`);
    setMoved({ n, at: Date.now(), up: kind === "add" });
  };
  const folds = useFolds([
    { id: "teams", label: w("teams"), Icon: PiPencilSimpleBold, body: () => (
      <div className="kit-card cb-fold">
        <Rows items={s.teams} max={MOST} min={1} addLabel={w("addTeam")} make={() => team(s.teams.map((one) => one.color), lang)} onChange={(teams) => act("teams", teams)}
          render={(one, put) => (
            <div className="kit-row cb-tight">
              <input className="tool-input" value={one.name} maxLength={40} aria-label={w("name")} onChange={(event) => put({ ...one, name: event.target.value })} />
              <span className="cb-swatches" role="group" aria-label={w("color")}>
                {hues.map((hue) => <button key={hue.id} type="button" aria-label={pick(hue, lang)} title={pick(hue, lang)} aria-pressed={hue.id === one.color} style={{ background: hue.color }} onClick={() => put({ ...one, color: hue.id })} />)}
              </span>
            </div>
          )} />
        <div className="kit-row cb-tight">
          <button type="button" className="chip" disabled={names.length < s.teams.length} onClick={() => act("members", { lists: deal(names, s.teams.length), lang })}><PiShuffleBold aria-hidden="true" />{w("deal")}</button>
          {Array.isArray(made) && made.length > 1 && <button type="button" className="chip" onClick={() => act("members", { lists: made, lang })}>{w("groups")}</button>}
          {s.teams.some((one) => one.members.length) && <button type="button" className="chip" onClick={() => act("members", { lists: [] })}>{w("members")}</button>}
        </div>
      </div>
    ) },
    namesFold(w("names")),
  ]);
  return (
    <Stage tool={tool} title={w("title")} controls={["step", ...s.teams.flatMap((_, n) => [`add:${n}`, `take:${n}`])]} extra={folds.buttons} aside={<><Step label={w("step")} value={s.step} min={1} max={100} onChange={(n) => act("step", n)} />{folds.body}</>}>
      {s.winner ? <Podium teams={s.teams} w={w} onBack={watching ? null : () => act("winner", false)} /> : (
        <>
          {s.round > 1 && <p className="cb-round">{w("round", { n: s.round })}</p>}
          <ol className="cb-teams" data-many={s.teams.length > 4 || undefined}>
            {order.map((n) => {
              const one = s.teams[n];
              const hue = hueOf(one.color);
              const points = total(one);
              const leads = places[n] === 1 && points > 0;
              return (
                <li key={one.id} style={{ "--c": hue.color, "--s": hue.soft, "--i": hue.ink }} data-leads={leads || undefined}>
                  <div className="cb-team-name">
                    <span aria-label={w("place", { n: places[n] })}>{leads ? <PiCrownDuotone aria-hidden="true" /> : places[n]}</span>
                    <b>{one.name}</b>
                  </div>
                  <output key={`${points}-${moved?.n === n ? moved.at : 0}`} aria-label={w("points", { t: one.name, n: points })} data-pop={moved?.n === n ? (moved.up ? "up" : "down") : undefined}>{points}</output>
                  {s.round > 1 && <small>{w("thisRound", { n: one.score })}</small>}
                  {one.members.length > 0 && <small>{one.members.join(", ")}</small>}
                  {!watching && (
                    <div className="cb-team-tap">
                      <button type="button" aria-label={w("take", { t: one.name, n: s.step })} onClick={() => change("take", n)}><PiMinusBold aria-hidden="true" /></button>
                      <button type="button" data-main="" aria-label={w("add", { t: one.name, n: s.step })} onClick={() => { change("add", n); playEffect("correct"); }}><PiPlusBold aria-hidden="true" />{s.step}</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </Stage>
  );
}
