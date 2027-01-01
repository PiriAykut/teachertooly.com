/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState } from "react";
import { PiArrowsClockwiseBold, PiBookOpenTextBold, PiFlagCheckeredDuotone, PiKeyDuotone, PiLightningDuotone, PiListBold, PiLockSimpleBold, PiLockSimpleOpenBold, PiMapPinDuotone, PiMaskHappyDuotone, PiNotePencilBold, PiPrinterBold } from "react-icons/pi";
import "./language.css";
import { serverNow } from "../../pair";
import { IconButton, NameLines, Paper, Stage, stillness, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { countWords, isWhole, text } from "./language";
import { readySlots, slotIds } from "./storymaker.data";

const words = {
  spin: ["Hikâye Çek", "Draw A Story"], one: ["{s}: yenisini çek", "{s}: draw another"], draw: ["Yenile: {s}", "Redraw: {s}"], lock: ["Sabitle: {s}", "Keep: {s}"],
  hero: ["Kahraman", "Hero"], place: ["Yer", "Place"], problem: ["Olay", "Problem"], thing: ["Eşya", "Object"], ending: ["Son", "Ending"],
  parts: ["Kart Sayısı", "Number Of Cards"], title: ["Hikâyenin Adı", "Title Of The Story"], noTitle: ["Adsız Hikâye", "Untitled Story"], write: ["Hikâyeyi Yaz", "Write The Story"], lists: ["Kartları Düzenle", "Edit Cards"], paper: ["Yazma Kâğıdı", "Writing Sheet"], listHint: ["Her satıra bir kart yazın. Boş bırakırsanız hazır kartlar geri gelir.", "One card on each line. Leave it empty to bring the ready cards back."],
  start: ["Giriş", "Beginning"], middle: ["Gelişme", "Middle"], end: ["Sonuç", "End"], "start.h": ["Kahraman kim, nerede ve ne istiyor?", "Who is the hero, where, and what do they want?"], "middle.h": ["Ne ters gitti? Kahraman neyi denedi?", "What went wrong? What did the hero try?"], "end.h": ["Sorun nasıl çözüldü? Kim, nasıl değişti?", "How was it solved? Who has changed, and how?"],
  link: ["Bağlayan Kelimeler", "Linking Words"], count: ["{n} kelime", "{n} words"], story: ["Hikâyemiz", "Our Story"],
};
const links = { start: [["Bir zamanlar", "Once"], ["Her sabah", "Every morning"], ["Bir gün", "One day"]], middle: [["Birdenbire", "Suddenly"], ["Ama", "But"], ["Bu yüzden", "So"], ["O sırada", "Meanwhile"]], end: [["Sonunda", "At last"], ["O günden sonra", "From that day on"], ["Meğer", "It turned out that"]] };
const icons = { hero: PiMaskHappyDuotone, place: PiMapPinDuotone, problem: PiLightningDuotone, thing: PiKeyDuotone, ending: PiFlagCheckeredDuotone };
const tones = { hero: "#7c3aed", place: "#0f766e", problem: "#dc2626", thing: "#b45309", ending: "#1d4ed8" };
const partIds = ["start", "middle", "end"];
const MOST = 60;
const goodList = (list) => Array.isArray(list) && list.length > 0 && list.length <= MOST && list.every((one) => typeof one === "string" && one.trim() && one.length <= 120);
// Another card than the one that lies there, when there is another.
const another = (list, old) => {
  const others = list.filter((one) => one !== old);
  return others.length ? others[Math.floor(Math.random() * others.length)] : list[0];
};

export const def = {
  id: "storymaker",
  words,
  initial: (lang) => {
    const lists = readySlots(lang);
    return { lang: lang === "tr" ? "tr" : "en", lists, picks: Object.fromEntries(slotIds.map((id) => [id, lists[id][id === "hero" ? 1 : 0]])), locked: [], size: 4, spun: null, moved: [], title: "", story: { start: "", middle: "", end: "" } };
  },
  check: (s) => (["tr", "en"].includes(s.lang) && slotIds.every((id) => goodList(s.lists[id]) && typeof s.picks[id] === "string" && s.picks[id].length <= 120) && [s.locked, s.moved].every((list) => Array.isArray(list) && list.length <= 5 && list.every((id) => slotIds.includes(id))) && isWhole(s.size, 2, 5)
    && (s.spun === null || Number.isFinite(s.spun)) && typeof s.title === "string" && s.title.length <= 100 && partIds.every((id) => typeof s.story[id] === "string" && s.story[id].length <= 4000) ? s : null),
  reduce(s, action, value) {
    const [kind, id] = action.split(":");
    const deal = (ids) => (ids.length ? { ...s, spun: serverNow(), moved: ids, picks: { ...s.picks, ...Object.fromEntries(ids.map((one) => [one, another(s.lists[one], s.picks[one])])) } } : s);
    if (slotIds.includes(id)) {
      if (kind === "draw") return deal([id]);
      if (kind === "lock") return { ...s, locked: value ? [...s.locked.filter((one) => one !== id), id] : s.locked.filter((one) => one !== id) };
      if (kind === "list") {
        const list = (Array.isArray(value) ? value : []).map((one) => text(one, 120).trim()).filter(Boolean).slice(0, MOST);
        return { ...s, lists: { ...s.lists, [id]: list.length ? list : readySlots(s.lang)[id] } };
      }
    }
    if (kind === "story" && partIds.includes(id)) return { ...s, story: { ...s.story, [id]: text(value, 4000) } };
    switch (action) {
      case "spin": return deal(slotIds.slice(0, s.size).filter((one) => !s.locked.includes(one)));
      case "size": return isWhole(value, 2, 5) ? { ...s, size: value, spun: null } : s;
      case "title": return { ...s, title: text(value, 100) };
      default: return s;
    }
  },
  controls: (s, w) => {
    const shown = slotIds.slice(0, s.size);
    return [
      { id: "spin", type: "button", label: w("spin"), icon: PiArrowsClockwiseBold, main: true, disabled: shown.every((id) => s.locked.includes(id)) },
      { id: "size", type: "step", label: w("parts"), value: s.size, min: 2, max: 5 },
      ...shown.flatMap((id) => [
        { id: `draw:${id}`, type: "button", label: w("draw", { s: w(id) }) },
        { id: `lock:${id}`, type: "toggle", label: w("lock", { s: w(id) }), value: s.locked.includes(id) },
      ]),
    ];
  },
};

// How long the cards of a slot run before they stop; each slot a little after the one before.
const TURN = 800;
const STEP = 350;

export default function Storymaker() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const [panel, setPanel] = useState("write");
  const [paper, setPaper] = useState(false);
  const [slot, setSlot] = useState("hero");
  const [draft, setDraft] = useState(null);
  const [, draw] = useState(0);
  const areas = useRef({});
  const shown = slotIds.slice(0, s.size);
  const since = s.spun === null ? Infinity : serverNow() - s.spun;
  const rolling = (id) => !stillness() && s.moved.includes(id) && since < TURN + s.moved.indexOf(id) * STEP;
  const running = shown.some(rolling);
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => draw((n) => n + 1), 85);
    return () => clearInterval(timer);
  }, [running]);
  const face = (id) => (rolling(id) ? s.lists[id][Math.floor(since / 85 + id.length * 3) % s.lists[id].length] : s.picks[id]);
  const all = partIds.map((id) => s.story[id]).join(" ");
  const begun = Boolean(all.trim() || s.title.trim());
  const link = (id, word) => {
    const old = s.story[id];
    act(`story:${id}`, `${old}${old && !/\s$/.test(old) ? " " : ""}${word} `);
    areas.current[id]?.focus();
  };
  const toggle = (id) => setPanel(panel === id ? null : id);
  const column = tool.lang === "tr" ? 0 : 1;
  return (
    <Stage tool={tool} title={s.title || w("story")} sheets={paper} controls={shown.flatMap((id) => [`draw:${id}`, `lock:${id}`])}
      extra={<>
        <button type="button" className="chip" aria-pressed={panel === "write"} onClick={() => toggle("write")}><PiNotePencilBold aria-hidden="true" />{w("write")}</button>
        <button type="button" className="chip" aria-pressed={panel === "lists"} onClick={() => toggle("lists")}><PiListBold aria-hidden="true" />{w("lists")}</button>
        <button type="button" className="chip" aria-pressed={paper} onClick={() => setPaper(!paper)}><PiPrinterBold aria-hidden="true" />{w("paper")}</button>
      </>}
      aside={!paper && <>
        {panel === "write" && (
          <div className="kit-card ln-fold">
            <TextField label={w("title")} value={s.title} max={100} onChange={(next) => act("title", next)} />
            <div className="ln-writing">
              {partIds.map((id) => (
                <div key={id}>
                  <label><b>{w(id)}</b><small>{w(`${id}.h`)}</small>
                    <textarea ref={(node) => { areas.current[id] = node; }} className="tool-input" rows={4} maxLength={4000} value={s.story[id]} onChange={(event) => act(`story:${id}`, event.target.value)} /></label>
                  <div role="group" aria-label={w("link")}>{links[id].map((pair) => <button key={pair[1]} type="button" className="ln-link" onClick={() => link(id, pair[column])}>{pair[column]}</button>)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        {panel === "lists" && (
          <div className="kit-card ln-fold">
            <div className="kit-controls">{slotIds.map((id) => <button key={id} type="button" className="chip" aria-pressed={slot === id} onClick={() => { setSlot(id); setDraft(null); }}>{w(id)}</button>)}</div>
            <TextField label={w(slot)} area rows={7} max={8000} value={draft ?? s.lists[slot].join("\n")} onChange={(next) => { setDraft(next); act(`list:${slot}`, next.split("\n")); }} onBlur={() => setDraft(null)} />
            <p className="tool-hint">{w("listHint")}</p>
          </div>
        )}
      </>}>
      {paper && !watching ? (
        <Paper head={<><NameLines /><h1>{s.title || w("title")}{!s.title && <span className="ln-rule" />}</h1></>}
          blocks={[
            { key: `cards${s.size}${shown.map((id) => s.picks[id]).join()}`, node: <table><tbody>{shown.map((id) => <tr key={id}><th style={{ width: 130 }}>{w(id)}</th><td>{s.picks[id]}</td></tr>)}</tbody></table> },
            ...partIds.map((id) => ({ key: `${id}${s.story[id].length}`, node: <div className="ln-page"><h2>{w(id)}</h2>{s.story[id].trim() ? <p>{s.story[id]}</p> : <><small>{w(`${id}.h`)}</small>{Array.from({ length: id === "middle" ? 8 : 5 }, (_, n) => <i key={n} />)}</>}</div> })),
          ]} />
      ) : (
        <>
          <ul className="ln-story">
            {shown.map((id) => {
              const Icon = icons[id];
              const kept = s.locked.includes(id);
              return (
                <li key={id} style={{ "--c": tones[id] }} data-rolling={rolling(id) || undefined} data-kept={kept || undefined}>
                  <header><Icon aria-hidden="true" /><span>{w(id)}</span>
                    {!watching && <>
                      <IconButton Icon={PiArrowsClockwiseBold} label={w("one", { s: w(id) })} disabled={running} onClick={() => act(`draw:${id}`)} />
                      <IconButton Icon={kept ? PiLockSimpleBold : PiLockSimpleOpenBold} label={w("lock", { s: w(id) })} pressed={kept} onClick={() => act(`lock:${id}`, !kept)} />
                    </>}
                  </header>
                  <p aria-live={running ? "off" : "polite"}>{face(id)}</p>
                </li>
              );
            })}
          </ul>
          {begun && (
            <article className="ln-read">
              <h3><PiBookOpenTextBold aria-hidden="true" />{s.title || w("noTitle")}<small>{w("count", { n: countWords(all) })}</small></h3>
              {partIds.map((id) => s.story[id].trim() && <p key={id}>{s.story[id].trim()}</p>)}
            </article>
          )}
        </>
      )}
    </Stage>
  );
}
