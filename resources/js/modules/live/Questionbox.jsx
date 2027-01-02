/* eslint-disable react-refresh/only-export-components */
import { useEffect } from "react";
import { PiCheckBold, PiEyeSlashBold, PiFileCsvBold, PiMegaphoneSimpleBold, PiTrashBold, PiWarningBold } from "react-icons/pi";
import { download, fileName } from "../kit/output";
import { IconButton, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import useLive, { cleanLive, doubtful, liveControls, liveQuiet, liveReduce, liveStart } from "./core";
import { csvOf, forStage, JoinCard, LivePanel } from "./parts";
import { liveWords } from "./words";
import { pick } from "../../words";

const words = {
  ...liveWords,
  topic: ["Konu", "Topic"], exampleTopic: ["Sorularınız", "Your Questions"], empty: ["Onayladığınız sorular burada görünür.", "Questions you approve appear here."], big: ["Öne Çıkar", "Spotlight"], small: ["Listeye Dön", "Back To List"],
  approved: ["Görünen Sorular", "Shown Questions"], question: ["Soru", "Question"], student: ["Öğrenci", "Student"], moderated: ["Gelen soru siz onaylamadan yansıtılmaz.", "No question is shown before you approve it."], count: ["Onay bekleyen: {n}", "Waiting: {n}"],
};
const ids = (list) => (Array.isArray(list) ? [...new Set(list.filter(Number.isInteger))].slice(-1000) : []);
const items = (list) => (Array.isArray(list) ? list.filter((one) => one && Number.isInteger(one.id) && typeof one.text === "string") : []);

export const def = {
  id: "questionbox",
  words,
  secret: true,
  quiet: [...liveQuiet, "spot", "drop"],
  initial: (lang) => ({ ...liveStart, locked: false, topic: pick(words.exampleTopic, lang), anonymous: true, shown: [], dropped: [], spot: null }),
  check: (s) => {
    const live = cleanLive(s);
    return { ...live, live: live.live && { ...live.live, items: items(live.live.items) }, locked: s.locked === true, topic: String(s.topic ?? "").slice(0, 120), anonymous: s.anonymous !== false, shown: ids(s.shown), dropped: ids(s.dropped), spot: Number.isInteger(s.spot) ? s.spot : null };
  },
  // Only what was approved leaves the teacher's devices.
  view: (s) => ({ ...s, dropped: [], live: s.live && { ...s.live, items: (s.live.items ?? []).filter((one) => s.shown.includes(one.id)) } }),
  reduce(s, action, value) {
    const live = liveReduce(s, action, value);
    if (live) return action === "start" && live !== s ? { ...live, shown: [], dropped: [], spot: null } : live;
    switch (action) {
      case "topic": return { ...s, topic: String(value).slice(0, 120) };
      case "anonymous": return s.on ? s : { ...s, anonymous: value === true };
      case "approve": return Number.isInteger(value) && !s.shown.includes(value) ? { ...s, shown: [...s.shown, value] } : s;
      case "hide": return s.shown.includes(value) ? { ...s, shown: s.shown.filter((id) => id !== value), spot: s.spot === value ? null : s.spot } : s;
      case "spot": return value === null || s.shown.includes(value) ? { ...s, spot: value } : s;
      case "nextOne": {
        if (!s.shown.length) return s;
        return { ...s, spot: s.shown[(s.shown.indexOf(s.spot) + 1) % s.shown.length] };
      }
      case "list": return s.spot === null ? s : { ...s, spot: null };
      case "drop": return Number.isInteger(value) ? { ...s, dropped: ids([...s.dropped, value]), shown: s.shown.filter((id) => id !== value), spot: s.spot === value ? null : s.spot, live: s.live && { ...s.live, items: (s.live.items ?? []).filter((one) => one.id !== value) } } : s;
      // The oldest one that waits, from the phone.
      case "approveNext": {
        const next = (s.live?.items ?? []).find((one) => !s.shown.includes(one.id));
        return next ? { ...s, shown: [...s.shown, next.id] } : s;
      }
      default: return s;
    }
  },
  controls: (s, w) => {
    const waiting = (s.live?.items ?? []).filter((one) => !s.shown.includes(one.id));
    return [
      ...liveControls(s, w),
      !s.on && { id: "anonymous", type: "toggle", label: w("anonymous"), value: s.anonymous },
      waiting.length > 0 && { id: "waiting", type: "info", label: w("count", { n: waiting.length }), value: waiting[0].text.slice(0, 120) },
      waiting.length > 0 && { id: "approveNext", type: "button", label: w("approveOne") },
      s.shown.length > 0 && { id: "nextOne", type: "button", label: w("big") },
      s.spot !== null && { id: "list", type: "button", label: w("small") },
    ];
  },
};

export default function Questionbox() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const live = useLive(tool, { settings: { anonymous: s.anonymous }, screen: { view: { t: "box", topic: s.topic, anonymous: s.anonymous }, round: "box", max: 20 } });
  const names = new Map(live.people.map((one) => [one.id, one.name]));
  const summary = live.host && s.on && live.answers.length
    ? JSON.stringify({ items: live.answers.filter((one) => !s.dropped.includes(one.id) && typeof one.value === "string" && one.value.trim()).slice(-300).map((one) => ({ id: one.id, text: one.value.trim().slice(0, 300), ...(one.person ? { name: names.get(one.person) ?? "" } : {}) })) }) : null;
  useEffect(() => { if (summary) act("live", JSON.parse(summary)); }, [summary, act]);
  // Deleted here or on another of the teacher's devices: gone from the server too.
  const gone = live.host ? live.answers.filter((one) => s.dropped.includes(one.id)) : [];
  useEffect(() => { gone.forEach((one) => live.drop(one.id)); });

  const all = s.live?.items ?? [];
  const shown = all.filter((one) => s.shown.includes(one.id));
  const waiting = all.filter((one) => !s.shown.includes(one.id));
  const spot = shown.find((one) => one.id === s.spot);
  const line = (one) => <span>{one.text}{one.name && !watching && <small> · {one.name}</small>}</span>;
  return (
    <Stage tool={forStage(tool)} title={s.topic} controls={false}
      extra={!watching && all.length > 0 && <button type="button" className="chip" onClick={() => download(fileName(s.topic, "csv"), csvOf([[w("question"), w("student")], ...all.map((one) => [one.text, one.name ?? ""])]), "text/csv;charset=utf-8")}><PiFileCsvBold aria-hidden="true" />{w("csv")}</button>}
      aside={!watching && (
        <>
          <LivePanel tool={tool} live={live} only={["start", "stop", "lock", "anonymous", "nextOne", "list"]} names={!s.anonymous} />
          {!s.on && <TextField label={w("topic")} value={s.topic} max={120} onChange={(value) => act("topic", value)} />}
          <p className="tool-hint">{w("moderated")}</p>
          {waiting.length > 0 && <><h3 className="lv-sub">{w("pending")} · {waiting.length}</h3>
            <ul className="lv-items lv-scroll">{waiting.map((one) => (
              <li key={one.id} className="lv-item" data-doubt={doubtful(one.text) || undefined}>{line(one)}
                {doubtful(one.text) && <em><PiWarningBold className="lv-inline" aria-hidden="true" /> {w("doubt")}</em>}
                <button type="button" className="chip" onClick={() => act("approve", one.id)}><PiCheckBold aria-hidden="true" />{w("approveOne")}</button>
                <IconButton Icon={PiTrashBold} label={`${w("drop")}: ${one.text}`} onClick={() => act("drop", one.id)} /></li>))}</ul></>}
        </>
      )}>
      {s.topic && <h2 className="kit-big">{s.topic}</h2>}
      <JoinCard s={s} w={w} watching={tool.watching} small={shown.length > 0} />
      {spot ? <p className="kit-card kit-big">{spot.text}</p> : shown.length ? (
        <ul className="lv-items" aria-label={w("approved")}>{shown.map((one) => (
          <li key={one.id} className="lv-item">{line(one)}
            {!watching && <><IconButton Icon={PiMegaphoneSimpleBold} label={`${w("big")}: ${one.text}`} onClick={() => act("spot", one.id)} /><IconButton Icon={PiEyeSlashBold} label={`${w("hide")}: ${one.text}`} onClick={() => act("hide", one.id)} /><IconButton Icon={PiTrashBold} label={`${w("drop")}: ${one.text}`} onClick={() => act("drop", one.id)} /></>}
          </li>))}</ul>
      ) : <p className="kit-empty">{w("empty")}</p>}
    </Stage>
  );
}
