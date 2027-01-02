/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from "react";
import { PiCheckBold, PiEyeSlashBold, PiPlusBold, PiWarningBold } from "react-icons/pi";
import { Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import useLive, { cleanLive, doubtful, liveControls, liveQuiet, liveReduce, liveStart } from "./core";
import { forStage, JoinCard, LivePanel } from "./parts";
import { wordsOf } from "./results";
import { liveWords } from "./words";
import { pick } from "../../words";

const words = {
  ...liveWords,
  ask: ["Soru", "Question"], exampleAsk: ["Bahar denince aklınıza ne geliyor?", "What comes to mind when you think of spring?"], ok: ["Önce Ben Onaylayayım", "Approve Words First"], most: ["Kişi Başı Kelime", "Words Per Student"], empty: ["Kelimeler geldikçe bulut büyür.", "The cloud grows as words come in."],
  add: ["Kelime Ekle", "Add Word"], addHint: ["Cihazı olmayanların kelimelerini buradan ekleyin.", "Add the words of students without a device here."], clear: ["Bulutu Temizle", "Clear Cloud"], clearAsk: ["Bütün kelimeler silinsin mi?", "Remove all words?"], approveAll: ["Uygun Olanları Onayla", "Approve All Suitable"], cloud: ["Kelime bulutu: {list}", "Word cloud: {list}"],
  sifted: ["Uygunsuz görünen kelimeler her zaman onayınızı bekler.", "Words that look unsuitable always wait for your approval."], inCloud: ["Buluttaki Kelimeler", "Words In The Cloud"],
};
const keys = (list) => (Array.isArray(list) ? [...new Set(list.filter((one) => typeof one === "string"))].slice(-500) : []);
const found = (list) => (Array.isArray(list) ? list.filter((one) => one && typeof one.key === "string" && typeof one.text === "string" && Number.isInteger(one.n)).slice(0, 300) : []);

// Every word with the teacher's own among them, and whether it may be seen.
function allWords(s) {
  const words = new Map(found(s.live?.words).map((one) => [one.key, { ...one }]));
  for (const text of s.own) {
    const key = text.toLocaleLowerCase(s.lang);
    if (words.has(key)) words.get(key).n += 1;
    else words.set(key, { key, text, n: 1, own: true });
  }
  return [...words.values()].map((one) => ({ ...one, doubt: !one.own && doubtful(one.text), open: !s.no.includes(one.key) && (one.own || s.yes.includes(one.key) || (!s.ok && !doubtful(one.text))) }));
}
const shownOf = (s) => s.shown ?? allWords(s).filter((one) => one.open).map(({ key, text, n }) => ({ key, text, n }));
const waitingOf = (s) => allWords(s).filter((one) => !one.open && !s.no.includes(one.key));

export const def = {
  id: "wordcloud",
  words,
  secret: true,
  quiet: liveQuiet,
  initial: (lang) => ({ ...liveStart, locked: false, lang, ask: pick(words.exampleAsk, lang), ok: true, most: 3, own: [], yes: [], no: [] }),
  check: (s) => ({ ...cleanLive(s), locked: s.locked === true, lang: String(s.lang ?? "en").slice(0, 5), ask: String(s.ask ?? "").slice(0, 200), ok: s.ok !== false, most: [1, 2, 3, 5].includes(s.most) ? s.most : 3, own: Array.isArray(s.own) ? s.own.filter((one) => typeof one === "string" && one).slice(0, 300) : [], yes: keys(s.yes), no: keys(s.no), ...(s.shown ? { shown: found(s.shown) } : {}) }),
  view: (s) => ({ ...s, own: [], yes: [], no: [], shown: shownOf(s), live: s.live && { ...s.live, words: undefined } }),
  reduce(s, action, value) {
    const live = liveReduce(s, action, value);
    if (live) return action === "start" && live !== s ? { ...live, own: [], yes: [], no: [] } : live;
    switch (action) {
      case "ask": return { ...s, ask: String(value).slice(0, 200) };
      case "ok": return { ...s, ok: value === true };
      case "most": return !s.on && [1, 2, 3, 5].includes(value) ? { ...s, most: value } : s;
      case "add": {
        const text = String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
        return text && s.own.length < 300 ? { ...s, own: [...s.own, text], no: s.no.filter((one) => one !== text.toLocaleLowerCase(s.lang)) } : s;
      }
      case "approve": return typeof value === "string" ? { ...s, yes: keys([...s.yes, value]), no: s.no.filter((one) => one !== value) } : s;
      case "hide": return typeof value === "string" ? { ...s, no: keys([...s.no, value]), yes: s.yes.filter((one) => one !== value) } : s;
      case "approveAll": {
        const more = waitingOf(s).filter((one) => !one.doubt).map((one) => one.key);
        return more.length ? { ...s, yes: keys([...s.yes, ...more]) } : s;
      }
      // What came so far stays out; new words may come.
      case "clear": return { ...s, own: [], yes: [], no: keys(allWords(s).map((one) => one.key)) };
      default: return s;
    }
  },
  controls: (s, w) => [
    ...liveControls(s, w),
    waitingOf(s).some((one) => !one.doubt) && { id: "approveAll", type: "button", label: w("approveAll"), main: true },
    { id: "ok", type: "toggle", label: w("ok"), value: s.ok },
    !s.on && { id: "most", type: "choice", label: w("most"), value: s.most, options: [1, 2, 3, 5].map((n) => ({ id: n, label: String(n) })) },
    shownOf(s).length > 0 && { id: "clear", type: "button", label: w("clear"), confirm: w("clearAsk") },
  ],
};

const COLORS = ["rgb(var(--brand-700))", "#0f766e", "#b45309", "#be185d", "#1d4ed8", "#4d7c0f"];

export default function Wordcloud() {
  const tool = useTool(def);
  const { state: s, act, w, lang, watching } = tool;
  const [text, setText] = useState("");
  const live = useLive(tool, { settings: { anonymous: true }, screen: { view: { t: "word", ask: s.ask }, round: "words", max: s.most } });
  const summary = live.host && s.on && live.answers.length ? JSON.stringify({ words: wordsOf(live.answers.map((one) => one.value), lang).slice(0, 300) }) : null;
  useEffect(() => { if (summary) act("live", JSON.parse(summary)); }, [summary, act]);
  const cloud = shownOf(s).sort((a, b) => b.n - a.n).slice(0, 80);
  const most = Math.max(1, ...cloud.map((one) => one.n));
  const waiting = waitingOf(s);
  // The largest in the middle, the others to both sides of it.
  const placed = cloud.reduce((row, one, n) => (n % 2 ? [...row, one] : [one, ...row]), []);
  return (
    <Stage tool={forStage(tool)} title={s.ask} controls={false} aside={!watching && (
      <>
        <LivePanel tool={tool} live={live} only={["start", "stop", "lock", "approveAll", "ok", "most", "clear"]} names={false} />
        {waiting.length > 0 && <><h3 className="lv-sub">{w("pending")} · {waiting.length}</h3><ul className="lv-items lv-scroll">{waiting.map((one) => (
          <li key={one.key} className="lv-item" data-doubt={one.doubt || undefined}><span>{one.text} <small>× {one.n}</small></span>{one.doubt && <em><PiWarningBold className="lv-inline" aria-hidden="true" /> {w("doubt")}</em>}
            <button type="button" className="chip" onClick={() => act("approve", one.key)}><PiCheckBold aria-hidden="true" />{w("approveOne")}</button>
            <button type="button" className="chip" onClick={() => act("hide", one.key)}><PiEyeSlashBold aria-hidden="true" />{w("hide")}</button></li>))}</ul></>}
        {cloud.length > 0 && <div className="kit-controls" role="group" aria-label={w("inCloud")}>{cloud.slice(0, 40).map((one) => <button key={one.key} type="button" className="chip" aria-label={`${w("hide")}: ${one.text}`} title={w("hide")} onClick={() => act("hide", one.key)}>{one.text} <PiEyeSlashBold aria-hidden="true" /></button>)}</div>}
        <TextField label={w("ask")} value={s.ask} max={200} onChange={(value) => act("ask", value)} />
        <form className="kit-row" onSubmit={(event) => { event.preventDefault(); act("add", text); setText(""); }}>
          <input className="tool-input" value={text} maxLength={30} placeholder={w("add")} aria-label={w("add")} onChange={(event) => setText(event.target.value)} />
          <button type="submit" className="chip" disabled={!text.trim()}><PiPlusBold aria-hidden="true" />{w("add")}</button>
        </form>
        <p className="tool-hint">{w("addHint")} {w("sifted")}</p>
      </>
    )}>
      <h2 className="kit-big">{s.ask}</h2>
      <JoinCard s={s} w={w} watching={tool.watching} small={cloud.length > 0} />
      <div className="lv-cloud" role="img" aria-label={w("cloud", { list: cloud.map((one) => `${one.text} ${one.n}`).join(", ") })}>
        {placed.map((one) => <span key={one.key} style={{ fontSize: `${1.1 + 2.3 * Math.sqrt((one.n - 1) / Math.max(1, most - 1) || 0)}rem`, color: COLORS[[...one.key].reduce((sum, char) => sum + char.codePointAt(0), 0) % COLORS.length] }}>{one.text}</span>)}
        {!cloud.length && <p className="kit-empty">{w("empty")}</p>}
      </div>
    </Stage>
  );
}
