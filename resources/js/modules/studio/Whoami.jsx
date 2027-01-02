/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowLeftBold, PiArrowRightBold, PiDetectiveDuotone, PiEyeBold, PiImageBold, PiLightbulbBold, PiRepeatBold, PiTrashBold } from "react-icons/pi";
import { newId, pickPicture, Rows, Stage, TextField, useKitWords } from "../kit/ui";
import useTool from "../kit/useTool";
import { common, Podium, Tabs, TeamNames, Teams } from "./parts";
import { addScore, goodTeams, makeTeams, nameTeam } from "./session";
import { sets } from "./whoami.data";

const words = {
  ...common,
  clue: ["İpucu Ver", "Give A Clue"], who: ["Ben kimim, neyim?", "Who or what am I?"], worth: ["Şimdi bilen {n} puan alır", "Worth {n} points now"], award: ["Bilen Takım", "Team That Got It"], awardHint: ["Bilen takımın adına dokunun.", "Tap the name of the team that got it."], gotIt: ["{name} bildi: +{n}", "{name} got it: +{n}"], nobody: ["Kimse bilemedi.", "Nobody got it."],
  of: ["Kart {n} / {all}", "Card {n} of {all}"], finish: ["Sonucu Gör", "See Result"], answer: ["Cevap", "Answer"], clues: ["İpuçları (Her Satıra Bir Tane, Zordan Kolaya)", "Clues (One A Line, Hardest First)"], addCard: ["Kart Ekle", "Add Card"], picture: ["Resim Ekle", "Add Picture"], noPicture: ["Resmi Kaldır", "Remove Picture"], none: ["Henüz kart yok. Düzenle görünümünden ekleyin.", "No cards yet. Add some in the Edit view."], hiddenClue: ["{n}. ipucu", "Clue {n}"],
};
const picture = (url) => (typeof url === "string" && /^data:image\/(png|jpeg|webp|gif);base64,/.test(url) && url.length < 800000 ? url : null);
const cleanCard = (one) => ({ id: typeof one?.id === "string" ? one.id.slice(0, 40) : newId(), answer: String(one?.answer ?? "").slice(0, 120), clues: (Array.isArray(one?.clues) ? one.clues : []).slice(0, 8).map((text) => String(text ?? "").slice(0, 300)), image: picture(one?.image) });
const cluesOf = (card) => card.clues.filter((text) => text.trim());
const playable = (s) => s.cards.filter((card) => card.answer.trim() && cluesOf(card).length);
// The fewer clues were needed, the more it is worth.
const worthOf = (size, shown) => Math.max(1, size - shown + 1) * 10;
const fresh = (s) => ({ ...s, at: 0, shown: 1, open: false, by: null, gain: 0, teams: s.teams.map((team) => ({ ...team, score: 0 })) });
export function screenOf(s) {
  const list = playable(s);
  const card = list[s.at];
  if (!card) return { size: list.length, clues: [], all: 0, answer: null, image: null, worth: 0 };
  const clues = cluesOf(card);
  return { size: list.length, clues: s.open ? clues : clues.slice(0, s.shown), all: clues.length, answer: s.open ? card.answer : null, image: s.open ? card.image : null, worth: worthOf(clues.length, Math.min(s.shown, clues.length)) };
}

export const def = {
  id: "whoami",
  words,
  initial: (lang) => fresh({ lang: lang === "tr" ? "tr" : "en", mode: "play", cards: sets[lang === "tr" ? "tr" : "en"].map(([answer, clues]) => ({ id: newId(), answer, clues, image: null })), teams: makeTeams(2, lang) }),
  check(s) {
    if (!["play", "edit"].includes(s.mode) || !Array.isArray(s.cards) || !goodTeams(s.teams, 1, 6) || !Number.isInteger(s.at) || s.at < 0 || !Number.isInteger(s.shown) || s.shown < 1 || s.shown > 8 || !(s.by === null || s.teams[s.by]) || !Number.isInteger(s.gain)) return null;
    const out = { lang: s.lang === "tr" ? "tr" : "en", mode: s.mode, cards: s.cards.slice(0, 100).map(cleanCard), teams: s.teams, at: s.at, shown: s.shown, open: s.open === true, by: s.by, gain: s.gain };
    if (s.screen && Array.isArray(s.screen.clues)) out.screen = { size: Number(s.screen.size) || 0, clues: s.screen.clues.slice(0, 8).map(String), all: Number(s.screen.all) || 0, answer: typeof s.screen.answer === "string" ? s.screen.answer : null, image: picture(s.screen.image), worth: Number(s.screen.worth) || 0 };
    return out;
  },
  reduce(s, action, value) {
    const list = playable(s);
    const card = list[s.at];
    const go = (at) => ({ ...s, at, shown: 1, open: false, by: null, gain: 0 });
    switch (action) {
      case "mode": return ["play", "edit"].includes(value) && value !== s.mode ? { ...s, mode: value } : s;
      case "clue": return card && !s.open && s.shown < cluesOf(card).length ? { ...s, shown: s.shown + 1 } : s;
      case "award": {
        if (!card || s.by !== null || !s.teams[value] || s.open) return s;
        const gain = worthOf(cluesOf(card).length, s.shown);
        return { ...s, open: true, by: value, gain, teams: addScore(s.teams, value, gain) };
      }
      case "reveal": return card && !s.open ? { ...s, open: true } : s;
      case "next": return s.at < list.length ? go(s.at + 1) : s;
      case "prev": return s.at > 0 ? go(s.at - 1) : s;
      case "restart": return fresh(s);
      case "teams": return [1, 2, 3, 4, 5, 6].includes(value) && value !== s.teams.length ? fresh({ ...s, teams: makeTeams(value, s.lang, s.teams) }) : s;
      case "team": { const teams = nameTeam(s.teams, value); return teams === s.teams ? s : { ...s, teams }; }
      case "point": return s.teams[value?.n] && [10, -10].includes(value.by) ? { ...s, teams: addScore(s.teams, value.n, value.by) } : s;
      case "cards": { if (!Array.isArray(value)) return s; const next = { ...s, cards: value.slice(0, 100).map(cleanCard) }; const at = Math.min(s.at, Math.max(0, playable(next).length - 1)); return at === s.at ? { ...next, shown: Math.min(s.shown, 8) } : { ...next, at, shown: 1, open: false, by: null, gain: 0 }; }
      default: return s;
    }
  },
  controls(s, w) {
    const mode = { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["play", "edit"].map((id) => ({ id, label: w(id) })) };
    const teams = { id: "teams", type: "choice", label: w("teams"), value: s.teams.length, options: [1, 2, 3, 4, 5, 6].map((id) => ({ id, label: String(id) })) };
    const list = playable(s);
    const card = list[s.at];
    if (s.mode === "edit") return [mode, teams];
    const ended = list.length > 0 && !card;
    const restart = { id: "restart", type: "button", label: w("again"), icon: PiRepeatBold, main: ended, confirm: ended ? undefined : w("againAsk") };
    if (ended) return [mode, restart];
    return [
      mode, { id: "prev", type: "button", label: w("prev"), icon: PiArrowLeftBold, disabled: s.at === 0 }, { id: "clue", type: "button", label: w("clue"), icon: PiLightbulbBold, main: !s.open, disabled: !card || s.open || s.shown >= cluesOf(card).length },
      { id: "reveal", type: "button", label: w("reveal"), icon: PiEyeBold, disabled: !card || s.open }, { id: "next", type: "button", label: w(s.at >= list.length - 1 ? "finish" : "next"), icon: PiArrowRightBold, main: s.open, disabled: !card },
      card && !s.open && { id: "award", type: "choice", label: w("award"), value: null, options: s.teams.map((team, n) => ({ id: n, label: team.name.trim() || String(n + 1) })) }, teams, restart,
    ];
  },
  quiet: ["mode"],
  secret: true,
  view: (s) => ({ ...s, mode: "play", cards: [], screen: screenOf(s) }),
};

function Play({ tool, screen }) {
  const { state: s, act, w } = tool;
  if (!screen.size) return <p className="kit-empty">{w("none")}</p>;
  if (s.at >= screen.size) return <Podium teams={s.teams} />;
  const can = !tool.watching && !s.open;
  return (
    <>
      <div className="su-who" data-open={s.open || undefined}>
        <div className="su-who-head">
          {screen.image ? <img src={screen.image} alt="" /> : <PiDetectiveDuotone aria-hidden="true" />}
          <div><small>{w("of", { n: s.at + 1, all: screen.size })}</small><h2 aria-live="polite">{screen.answer ?? w("who")}</h2>{s.open ? <p>{s.by !== null ? w("gotIt", { name: s.teams[s.by].name, n: s.gain }) : w("nobody")}</p> : <p>{w("worth", { n: screen.worth })}</p>}</div>
        </div>
        <ol>{Array.from({ length: screen.all }, (_, n) => <li key={n} data-shown={n < screen.clues.length || undefined}><i>{n + 1}</i>{screen.clues[n] ?? <span aria-label={w("hiddenClue", { n: n + 1 })}>• • •</span>}</li>)}</ol>
      </div>
      <Teams teams={s.teams} onTurn={can ? (n) => act("award", n) : null} by={10} onPoint={tool.watching ? null : (n, by) => act("point", { n, by })} />
      {can && <p className="tool-hint">{w("awardHint")}</p>}
    </>
  );
}
function Edit({ tool }) {
  const { state: s, act, w } = tool;
  const k = useKitWords();
  return (
    <div className="su-form">
      <TeamNames teams={s.teams} onName={(value) => act("team", value)} />
      <Rows clear items={s.cards} max={100} addLabel={w("addCard")} make={() => ({ id: newId(), answer: "", clues: [], image: null })} onChange={(cards) => act("cards", cards)} render={(card, change) => (
        <>
          <TextField label={w("answer")} max={120} value={card.answer} onChange={(answer) => change({ ...card, answer })} />
          <TextField label={w("clues")} area rows={5} max={2500} value={card.clues.join("\n")} onChange={(text) => change({ ...card, clues: text.split("\n").slice(0, 8) })} />
          <div className="su-chips">{card.image && <img className="su-thumb" src={card.image} alt="" />}<button type="button" className="chip" onClick={() => pickPicture(k, (image) => change({ ...card, image }), 600)}><PiImageBold aria-hidden="true" />{w("picture")}</button>{card.image && <button type="button" className="chip" onClick={() => change({ ...card, image: null })}><PiTrashBold aria-hidden="true" />{w("noPicture")}</button>}</div>
        </>)} />
    </div>
  );
}

export default function Whoami() {
  const tool = useTool(def);
  const { state: s } = tool;
  const edit = s.mode === "edit" && !tool.watching;
  return (
    <Stage tool={tool} keep={edit} picture={!edit} controls={["mode", "award"]}>
      <Tabs tool={tool} />
      {edit ? <Edit tool={tool} /> : <Play tool={tool} screen={tool.watching && s.screen ? s.screen : screenOf(s)} />}
    </Stage>
  );
}
