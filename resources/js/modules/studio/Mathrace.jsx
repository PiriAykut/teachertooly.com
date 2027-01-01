/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useReducer } from "react";
import { PiBackspaceBold, PiCheckBold, PiFlagCheckeredBold, PiPlayBold, PiRepeatBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { common } from "./parts";
import { goodSeed, newSeed, remembered, rng, shuffle } from "./seeded";
import { goodTeams, makeTeams, nameTeam } from "./session";
import { makeSums, SIGNS } from "./sums";

const words = {
  ...common,
  race: ["Yarışı Başlat", "Start Race"], again: ["Yeni Yarış", "New Race"], stopAsk: ["Yarış bırakılıp yenisi hazırlansın mı?", "Stop this race and set up a new one?"], topic: ["İşlem", "Operation"], add: ["Toplama", "Addition"], sub: ["Çıkarma", "Subtraction"], addsub: ["Toplama Ve Çıkarma", "Add And Subtract"], mul: ["Çarpma", "Multiplication"], div: ["Bölme", "Division"], mix: ["Karışık", "Mixed"],
  name: ["{n}. Takımın Adı", "Name Of Team {n}"],
  goal: ["Bitiş İçin Doğru", "Right Answers To Win"], getReady: ["Hazır olun!", "Get ready!"], ready: ["Her takım kendi bölümünde işlemleri çözer. İlk bitiren kazanır.", "Each team solves the sums on its own side. The first to finish wins."],
  place: ["{n}. Oldu", "Place {n}"], time: ["{n} sn", "{n} s"], misses: ["{n} hata", "{n} mistakes"], enter: ["Tamam", "OK"], erase: ["Sil", "Erase"], wrongTry: ["Tekrar deneyin", "Try again"], level1: ["Çok Kolay", "Very Easy"], won: ["{name} kazandı!", "{name} wins!"],
};
const TOPICS = ["add", "sub", "addsub", "mul", "div", "mix"];
const GOALS = [5, 10, 15, 20];
const WAIT = 3000;
const sumsOf = remembered((topic, level, goal, seed) => makeSums({ topic, level }, seed, goal));
// Everybody gets the same sums, each team in an order of its own: fair, and no copying.
export const rowOf = (s, n) => shuffle(rng(s.seed * 7 + n), sumsOf(s.topic, s.level, s.goal, s.seed));
const lane = () => ({ at: 0, text: "", misses: 0, wrong: false, time: null });
const fresh = (s) => ({ ...s, seed: newSeed(), started: null, lanes: s.teams.map(lane) });
const wholeNumber = (n) => Number.isInteger(n) && n >= 0;

export const def = {
  id: "mathrace",
  words,
  initial: (lang) => fresh({ lang: lang === "tr" ? "tr" : "en", teams: makeTeams(2, lang), topic: "addsub", level: 2, goal: 10 }),
  check(s) {
    if (!goodTeams(s.teams, 2, 4) || !TOPICS.includes(s.topic) || ![1, 2, 3, 4].includes(s.level) || !GOALS.includes(s.goal) || !goodSeed(s.seed) || !(s.started === null || Number.isFinite(s.started)) || !Array.isArray(s.lanes) || s.lanes.length !== s.teams.length) return null;
    if (!s.lanes.every((one) => wholeNumber(one.at) && one.at <= s.goal && wholeNumber(one.misses) && typeof one.text === "string" && /^\d{0,7}$/.test(one.text) && (one.time === null || Number.isFinite(one.time)))) return null;
    return { lang: s.lang === "tr" ? "tr" : "en", teams: s.teams, topic: s.topic, level: s.level, goal: s.goal, seed: s.seed, started: s.started, lanes: s.lanes.map(({ at, text, misses, wrong, time }) => ({ at, text, misses, wrong: wrong === true, time })) };
  },
  reduce(s, action, value) {
    const set = (key, list) => (list.includes(value) && value !== s[key] ? fresh({ ...s, [key]: value }) : s);
    switch (action) {
      case "race": return s.started === null ? { ...s, started: serverNow() + WAIT } : s;
      case "again": return fresh(s);
      case "topic": return set("topic", TOPICS);
      case "level": return set("level", [1, 2, 3, 4]);
      case "goal": return set("goal", GOALS);
      case "teams": return [2, 3, 4].includes(value) && value !== s.teams.length ? fresh({ ...s, teams: makeTeams(value, s.lang, s.teams) }) : s;
      case "team": { const teams = nameTeam(s.teams, value); return teams === s.teams ? s : { ...s, teams }; }
      case "press": {
        const one = s.lanes[value?.n];
        if (!one || s.started === null || serverNow() < s.started || one.time !== null) return s;
        const put = (patch) => ({ ...s, lanes: s.lanes.map((old, n) => (n === value.n ? { ...old, wrong: false, ...patch } : old)) });
        if (/^\d$/.test(value.key)) return one.text.length < 7 ? put({ text: (one.text === "0" ? "" : one.text) + value.key }) : s;
        if (value.key === "back") return one.text ? put({ text: one.text.slice(0, -1) }) : s;
        if (value.key !== "ok" || !one.text) return s;
        if (Number(one.text) !== rowOf(s, value.n)[one.at].answer) return put({ text: "", wrong: true, misses: one.misses + 1 });
        const at = one.at + 1;
        return put({ text: "", at, time: at >= s.goal ? Math.max(0, serverNow() - s.started) : null });
      }
      default: return s;
    }
  },
  controls(s, w) {
    const over = s.lanes.every((one) => one.time !== null);
    const pick = (id, list, value = s[id]) => ({ id, type: "choice", label: w(id), value, options: list });
    return [
      s.started === null ? { id: "race", type: "button", label: w("race"), icon: PiPlayBold, main: true } : { id: "again", type: "button", label: w("again"), icon: PiRepeatBold, main: over, confirm: over ? undefined : w("stopAsk") },
      ...(s.started === null ? [
        pick("topic", TOPICS.map((id) => ({ id, label: w(id) }))), pick("level", [1, 2, 3, 4].map((id) => ({ id, label: w(["level1", "easy", "normal", "hard"][id - 1]) }))),
        pick("teams", [2, 3, 4].map((id) => ({ id, label: String(id) })), s.teams.length), pick("goal", GOALS.map((id) => ({ id, label: String(id) }))),
      ] : []),
    ];
  },
  quiet: ["press"],
};

const KEYS = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "back", "0", "ok"];
function Panel({ tool, n, live, place }) {
  const { state: s, act, w } = tool;
  const one = s.lanes[n];
  const sum = rowOf(s, n)[Math.min(one.at, s.goal - 1)];
  const press = (key) => act("press", { n, key });
  // Pressed when the finger comes down, so that several teams can tap at the same moment.
  const keys = KEYS.map((key) => (
    <button key={key} type="button" data-key={key} disabled={!live || tool.watching} aria-label={key === "ok" ? w("enter") : key === "back" ? w("erase") : key} onPointerDown={(event) => { event.preventDefault(); press(key); }} onClick={(event) => event.detail === 0 && press(key)}>
      {key === "ok" ? <PiCheckBold aria-hidden="true" /> : key === "back" ? <PiBackspaceBold aria-hidden="true" /> : key}
    </button>));
  const typed = (event) => {
    const key = event.key === "Backspace" ? "back" : event.key === "Enter" ? "ok" : event.key;
    if (!live || event.ctrlKey || event.metaKey || event.altKey || !KEYS.includes(key) || (key === "ok" && event.target !== event.currentTarget)) return;
    event.preventDefault();
    press(key);
  };
  return (
    <section className="su-lane" data-team={n} aria-label={s.teams[n].name} tabIndex={0} onKeyDown={typed}>
      <h3><i>{n + 1}</i>{s.started === null && !tool.watching ? <input value={s.teams[n].name} maxLength={40} aria-label={w("name", { n: n + 1 })} onChange={(event) => act("team", { n, name: event.target.value })} /> : <span>{s.teams[n].name}</span>}<b>{one.at}/{s.goal}</b></h3>
      {one.time !== null ? (
        <div className="su-lane-done"><PiFlagCheckeredBold aria-hidden="true" /><b>{w("place", { n: place })}</b><span>{w("time", { n: new Intl.NumberFormat(tool.locale, { maximumFractionDigits: 1 }).format(one.time / 1000) })} · {w("misses", { n: one.misses })}</span></div>
      ) : (
        <>
          <p className="su-lane-sum" dir="ltr">{live ? `${sum.a} ${SIGNS[sum.op]} ${sum.b} = ` : "? "}<output data-wrong={one.wrong || undefined}>{one.text || "\u00a0"}</output></p>
          <p className="su-lane-note" role="status">{one.wrong ? w("wrongTry") : "\u00a0"}</p>
          <div className="su-keys" dir="ltr">{keys}</div>
        </>
      )}
    </section>
  );
}

export default function Mathrace() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const [, tick] = useReducer((n) => n + 1, 0);
  const wait = s.started === null ? 0 : s.started - serverNow();
  // Redrawn while the count runs: 3, 2, 1.
  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(tick, wait % 1000 || 1000);
    return () => clearTimeout(timer);
  });
  const live = s.started !== null && wait <= 0;
  const places = s.lanes.map((one, n) => ({ n, time: one.time })).filter((one) => one.time !== null).sort((a, b) => a.time - b.time).map((one) => one.n);
  return (
    <Stage tool={tool}>
      <div className="su-track" dir="ltr">{s.teams.map((team, n) => (
        <div key={n} data-team={n}><span style={{ width: `${(s.lanes[n].at / s.goal) * 100}%` }} /><i style={{ left: `calc(${s.lanes[n].at / s.goal} * (100% - 3.6rem))` }}>{n + 1}</i><PiFlagCheckeredBold aria-hidden="true" /></div>))}</div>
      {places.length > 0 && <p className="su-verdict" data-kind="correct" role="status">{w("won", { name: s.teams[places[0]].name })}</p>}
      <div className="su-lanes" data-count={s.teams.length}>
        {s.teams.map((team, n) => <Panel key={n} tool={tool} n={n} live={live} place={places.indexOf(n) + 1} />)}
        {wait > 0 && <div className="su-count" role="status"><b key={Math.ceil(wait / 1000)}>{Math.ceil(wait / 1000)}</b><span>{w("getReady")}</span></div>}
      </div>
      {s.started === null && <p className="su-over">{w("ready")}</p>}
    </Stage>
  );
}
