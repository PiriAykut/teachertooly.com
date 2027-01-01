/* eslint-disable react-refresh/only-export-components */
import "./science.css";
import "./studioarts.css";
import { useEffect, useRef, useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiCheckBold, PiCheckCircleFill, PiEraserBold, PiEyeBold, PiSpeakerHighBold, PiXCircleFill } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { sentences, twins } from "./punctuation.data";
import { answersOf, MARKS, marksCheck, partsOf, spoken } from "./punctuation.logic";
import { hush, speak } from "./voice";

const words = {
  mode: ["Çalışma", "Activity"], place: ["İşaretleri Koy", "Put The Marks"], meaning: ["İşaret Anlamı Değiştirir", "Marks Change Meaning"], hard: ["Yerlerini Söyleme", "Do Not Show The Places"], lang: ["Cümlelerin Dili", "Language Of The Sentences"], tr: ["Türkçe", "Turkish"], en: ["İngilizce", "English"],
  check: ["Kontrol Et", "Check"], show: ["Cevabı Göster", "Show The Answer"], next: ["Sonraki", "Next"], back: ["Önceki", "Previous"], clear: ["Temizle", "Clear"], say: ["Sesli Oku", "Read Aloud"], variant: ["İşaret", "Marks"],
  good: ["Doğru!", "Right!"], shown: ["Doğrusu Bu", "This Is How"], wrong: ["{n} yer düzeltilmeli", "{n} places to correct"], start: ["Bir işaret seçin, sonra yerine dokunun.", "Choose a mark, then tap its place."], startHard: ["Bir işaret seçin, sonra kelimelerin arasındaki yerine dokunun. Bazı yerler boş kalmalı.", "Choose a mark, then tap its place between the words. Some places stay empty."],
  "m.": ["Nokta", "Full Stop"], "m,": ["Virgül", "Comma"], "m?": ["Soru İşareti", "Question Mark"], "m!": ["Ünlem", "Exclamation"], "m:": ["İki Nokta", "Colon"], "m;": ["Noktalı Virgül", "Semicolon"], "m'": ["Kesme İşareti", "Apostrophe"], "m“": ["Tırnak Aç", "Open Quotes"], "m”": ["Tırnak Kapat", "Close Quotes"], "m…": ["Üç Nokta", "Ellipsis"],
  slot: ["{n}. yer: {mark}", "Place {n}: {mark}"], emptySlot: ["boş", "empty"], silent: ["Bu cihazda bu dilde konuşan bir ses yok.", "This device has no voice for this language."],
  hint: ["Sesli okutun: işaretler değişince duraklama ve vurgu da değişir.", "Let it read aloud: other marks give other pauses and another tone."],
};
const marks = (sentence) => [...sentence].filter((letter) => MARKS.includes(letter)).join(" ") || "—";
const sound = (placed) => placed && typeof placed === "object" && !Array.isArray(placed) && Object.entries(placed).length <= 40 && Object.entries(placed).every(([slot, mark]) => /^\d{1,2}$/.test(slot) && MARKS.includes(mark));
const fresh = { placed: {}, checked: false, shown: false };
const initial = (lang) => ({ lang: lang === "tr" ? "tr" : "en", mode: "place", hard: false, n: 0, twin: 0, variant: 0, ...fresh, placed: lang === "tr" ? { 0: "," } : { 0: "," }, said: 0 });
export const def = {
  id: "punctuation",
  words,
  quiet: ["say"],
  initial,
  check: (s) => (["tr", "en"].includes(s.lang) && ["place", "meaning"].includes(s.mode) && typeof s.hard === "boolean" && sentences[s.lang][s.n] && twins[s.lang][s.twin]?.[s.variant] && sound(s.placed) && typeof s.checked === "boolean" && typeof s.shown === "boolean" && Number.isFinite(s.said) ? s : null),
  reduce(s, action, value) {
    const list = s.mode === "place" ? sentences[s.lang] : twins[s.lang];
    const go = (by) => (s.mode === "place" ? { ...s, ...fresh, n: (s.n + by + list.length) % list.length } : { ...s, twin: (s.twin + by + list.length) % list.length, variant: 0 });
    switch (action) {
      case "put": {
        const { slot, mark } = value ?? {};
        if (!partsOf(sentences[s.lang][s.n][0]).some((part) => part.slot === slot) || !(mark === null || MARKS.includes(mark)) || (s.placed[slot] ?? null) === mark) return s;
        const placed = { ...s.placed };
        if (mark) placed[slot] = mark;
        else delete placed[slot];
        return { ...s, placed, checked: false, shown: false };
      }
      case "check": return s.checked ? s : { ...s, checked: true };
      case "show": return { ...s, placed: answersOf(sentences[s.lang][s.n][0]), checked: true, shown: true };
      case "clear": return Object.keys(s.placed).length ? { ...s, ...fresh } : s;
      case "next": return go(1);
      case "back": return go(-1);
      case "say": return { ...s, said: serverNow() };
      case "variant": return twins[s.lang][s.twin][value] && value !== s.variant ? { ...s, variant: value } : s;
      case "mode": return ["place", "meaning"].includes(value) && value !== s.mode ? { ...s, mode: value } : s;
      case "hard": return typeof value === "boolean" && value !== s.hard ? { ...s, ...fresh, hard: value } : s;
      case "lang": return ["tr", "en"].includes(value) && value !== s.lang ? { ...initial(value), mode: s.mode } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    s.mode === "place" && { id: "check", type: "button", label: w("check"), icon: PiCheckBold, main: true, disabled: s.checked },
    { id: "say", type: "button", label: w("say"), icon: PiSpeakerHighBold, main: s.mode === "meaning" },
    { id: "back", type: "button", label: w("back"), icon: PiArrowLeftBold },
    { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold },
    s.mode === "place" && { id: "show", type: "button", label: w("show"), icon: PiEyeBold },
    s.mode === "place" && { id: "clear", type: "button", label: w("clear"), icon: PiEraserBold, disabled: !Object.keys(s.placed).length },
    s.mode === "meaning" && { id: "variant", type: "choice", label: w("variant"), value: s.variant, options: twins[s.lang][s.twin].map(([sentence], id) => ({ id, label: marks(sentence) })) },
    { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["place", "meaning"].map((id) => ({ id, label: w(id) })) },
    s.mode === "place" && { id: "hard", type: "toggle", label: w("hard"), value: s.hard },
    { id: "lang", type: "choice", label: w("lang"), value: s.lang, options: ["tr", "en"].map((id) => ({ id, label: w(id) })) },
  ],
};

export default function Punctuation() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const [mark, setMark] = useState(null);
  const [mute, setMute] = useState(false);
  const [sentence, why] = sentences[s.lang][s.n];
  const pair = twins[s.lang][s.twin];
  const text = s.mode === "place" ? spoken(sentence, s.placed) : pair[s.variant][0];
  const first = useRef(s.said);
  const latest = useRef(text);
  latest.current = text;
  // Read only when it was asked for while this is open, and never on a screen that only watches.
  useEffect(() => {
    if (watching || s.said === first.current || Math.abs(serverNow() - s.said) > 3000) return;
    first.current = s.said;
    setMute(!speak(latest.current, s.lang === "tr" ? "tr-TR" : "en-GB"));
  }, [s.said, s.lang, watching]);
  useEffect(() => hush, []);
  const result = marksCheck(sentence, s.placed);
  const parts = partsOf(sentence);
  const press = (slot) => act("put", { slot, mark: mark && s.placed[slot] !== mark ? mark : null });
  const good = s.checked && result.right;
  return (
    <Stage tool={tool} className="lab-sc">
      {s.mode === "place" ? (
        <>
          <div className="lab-ar-sentence" lang={s.lang} dir="ltr" data-good={good || undefined}>
            {parts.map((part, at) => {
              if (part.word) return <span key={at} data-near={part.near || undefined}>{part.word}</span>;
              const now = s.placed[part.slot];
              if (!s.hard && !part.answer && !now) return null;
              const state = !s.checked ? undefined : result.wrong.includes(part.slot) ? "bad" : result.missing.includes(part.slot) && !s.hard ? "bad" : now ? "good" : undefined;
              return watching ? <i key={at} data-near={part.near || undefined} data-state={state} data-full={now ? "" : undefined} data-quiet={s.hard || undefined}>{now}</i>
                : <button key={at} type="button" data-near={part.near || undefined} data-state={state} data-full={now ? "" : undefined} data-quiet={s.hard || undefined} aria-label={w("slot", { n: part.slot + 1, mark: now ? w(`m${now}`) : w("emptySlot") })} onClick={() => press(part.slot)}>{now}</button>;
            })}
          </div>
          {!watching && <div className="lab-ar-marks" role="group" aria-label={w("start")}>{MARKS.map((one) => <button key={one} type="button" aria-pressed={mark === one} onClick={() => setMark(mark === one ? null : one)}><b>{one}</b><small>{w(`m${one}`)}</small></button>)}</div>}
          <div className="lab-ar-tell" role="status" data-tone={good ? "good" : s.checked ? "bad" : undefined}>
            {s.checked ? <><b>{good ? <PiCheckCircleFill aria-hidden="true" /> : <PiXCircleFill aria-hidden="true" />}{good ? w(s.shown ? "shown" : "good") : w("wrong", { n: result.wrong.length + result.missing.filter((slot) => !result.wrong.includes(slot)).length })}</b>{good && <p>{why}</p>}</> : <p>{w(s.hard ? "startHard" : "start")}</p>}
            <small>{s.n + 1} / {sentences[s.lang].length}</small>
          </div>
        </>
      ) : (
        <div className="lab-ar-twins" lang={s.lang}>
          {pair.map(([line, means], n) => (
            <button key={line} type="button" disabled={watching} aria-pressed={n === s.variant} onClick={() => act("variant", n)}>
              <span>{line.split(/(?<=[,])\s/).map((group, at, all) => <span key={at}><em data-at={at % 3}>{[...group].map((letter, k) => (MARKS.includes(letter) && letter !== "'" ? <mark key={k}>{letter}</mark> : letter))}</em>{at < all.length - 1 && " "}</span>)}</span>
              <small>{means}</small>
            </button>
          ))}
        </div>
      )}
      {mute ? <p className="tool-error">{w("silent")}</p> : !watching && <p className="tool-hint">{w("hint")}</p>}
    </Stage>
  );
}
