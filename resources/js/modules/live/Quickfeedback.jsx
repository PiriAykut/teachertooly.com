/* eslint-disable react-refresh/only-export-components */
import { useEffect } from "react";
import { Stage, Step, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import useLive, { cleanLive, liveControls, liveQuiet, liveReduce, liveStart } from "./core";
import { MOODS, moodWords } from "./moods";
import { forStage, JoinCard, LivePanel } from "./parts";
import { liveWords } from "./words";
import { pick } from "../../words";

const words = {
  ...liveWords, ...moodWords,
  ask: ["Soru", "Question"], exampleAsk: ["Konuyu ne kadar anladınız?", "How well did you understand?"], again: ["Yeniden Sor", "Ask Again"], hidden: ["Sonucu Gizle", "Hide Results"], total: ["Toplam {n} cevap", "{n} answers in total"],
  before: ["Önceki Turlar", "Earlier Rounds"], round: ["{n}. Tur", "Round {n}"], secret: ["Sonuç gizli; cevaplar toplanıyor.", "Results are hidden while answers come in."],
};
const three = (list) => (Array.isArray(list) && list.length === 3 ? list.map((n) => (Number.isInteger(n) && n >= 0 ? Math.min(n, 999) : 0)) : [0, 0, 0]);
const totals = (s) => three(s.live?.tally).map((n, at) => n + s.hand[at]);

export const def = {
  id: "quickfeedback",
  words,
  secret: true,
  quiet: liveQuiet,
  initial: (lang) => ({ ...liveStart, locked: false, ask: pick(words.exampleAsk, lang), round: 1, hand: [0, 0, 0], hidden: false, past: [] }),
  check: (s) => ({ ...cleanLive(s), locked: s.locked === true, ask: String(s.ask ?? "").slice(0, 200), round: Number.isInteger(s.round) && s.round > 0 ? s.round : 1, hand: three(s.hand), hidden: s.hidden === true, past: Array.isArray(s.past) ? s.past.slice(-8).map(three) : [] }),
  view: (s) => (s.hidden ? { ...s, hand: [0, 0, 0], past: [], live: s.live && { ...s.live, tally: undefined } } : s),
  reduce(s, action, value) {
    const live = liveReduce(s, action, value);
    if (live) return action === "start" && live !== s ? { ...live, round: 1, hand: [0, 0, 0], past: [] } : live;
    switch (action) {
      case "ask": return { ...s, ask: String(value).slice(0, 200) };
      case "hidden": return { ...s, hidden: value === true };
      case "got": case "unsure": case "lost": {
        const at = MOODS.findIndex((one) => one.id === action);
        return Number.isInteger(value) && value >= 0 ? { ...s, hand: s.hand.map((n, one) => (one === at ? Math.min(99, value) : n)) } : s;
      }
      case "again": return totals(s).some(Boolean) ? { ...s, round: s.round + 1, past: [...s.past, totals(s)].slice(-8), hand: [0, 0, 0], live: s.live && { ...s.live, tally: [0, 0, 0] } } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    ...liveControls(s, w),
    { id: "again", type: "button", label: w("again"), disabled: !totals(s).some(Boolean) },
    { id: "hidden", type: "toggle", label: w("hidden"), value: s.hidden },
    ...MOODS.map(({ id }, n) => ({ id, type: "step", label: w(id), value: s.hand[n], min: 0, max: 99 })),
  ],
};

export default function Quickfeedback() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const round = `r${s.round}`;
  const live = useLive(tool, { settings: { anonymous: true }, screen: { view: { t: "mood", ask: s.ask }, round } });
  const given = live.answers.filter((one) => one.round === round);
  const summary = live.host && s.on && given.length ? JSON.stringify({ tally: [0, 1, 2].map((n) => given.filter((one) => one.value === n).length) }) : null;
  useEffect(() => { if (summary) act("live", JSON.parse(summary)); }, [summary, act]);
  const now = totals(s);
  const sum = now.reduce((a, b) => a + b, 0);
  return (
    <Stage tool={forStage(tool)} title={s.ask} controls={false} aside={!watching && (
      <>
        <LivePanel tool={tool} live={live} only={["start", "stop", "lock", "again", "hidden"]} names={false} />
        <TextField label={w("ask")} value={s.ask} max={200} onChange={(value) => act("ask", value)} />
        <div className="kit-controls" role="group" aria-label={w("noDevices")}>
          <p className="tool-hint">{w("noDevicesHint")}</p>
          {MOODS.map(({ id }, n) => <Step key={id} label={w(id)} value={s.hand[n]} max={99} onChange={(value) => act(id, value)} />)}
        </div>
      </>
    )}>
      <h2 className="kit-big">{s.ask}</h2>
      <JoinCard s={s} w={w} watching={tool.watching} small={sum > 0} />
      <ul className="lv-moods">{MOODS.map(({ id, Icon, color }, n) => <li key={id} style={{ color }}><Icon aria-hidden="true" /><span>{w(id)}</span><strong>{s.hidden ? "?" : now[n]}</strong><small>{s.hidden || !sum ? "" : `${Math.round((now[n] / sum) * 100)}%`}</small></li>)}</ul>
      <p className="kit-note" role="status">{s.hidden ? w("secret") : w("total", { n: sum })}</p>
      {!s.hidden && s.past.length > 0 && <p className="tool-hint"><b>{w("before")}:</b> {s.past.map((one, n) => `${w("round", { n: s.round - s.past.length + n })} ${one.join(" / ")}`).join(" · ")}</p>}
    </Stage>
  );
}
