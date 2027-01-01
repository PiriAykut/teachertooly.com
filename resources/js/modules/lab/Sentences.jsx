/* eslint-disable react-refresh/only-export-components */
import { PiArrowLeftBold, PiArrowRightBold, PiCheckBold, PiCheckCircleFill, PiChatCircleDotsFill, PiEyeBold, PiKeyBold, PiPaintBrushBold, PiPencilSimpleBold, PiShuffleBold, PiSpeakerHighBold } from "react-icons/pi";
import { useState } from "react";
import "./language.css";
import { Rows, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { isOrder, isWhole, newId, sameSentence, shuffled, text, wordsOf } from "./language";
import { speak, useVoice } from "./voice";

const words = {
  mode: ["Çalışma", "Activity"], build: ["Sırala", "Put In Order"], colour: ["Renklendir", "Colour"], next: ["Sonraki Cümle", "Next Sentence"], prev: ["Önceki Cümle", "Previous Sentence"], mix: ["Yeniden Karıştır", "Mix Again"],
  check: ["Kontrol Et", "Check"], solve: ["Cümleyi Göster", "Show The Sentence"], answer: ["Renkleri Göster", "Show The Colours"], clear: ["Renkleri Sil", "Clear Colours"], scheme: ["Neyi Bulalım?", "What To Find?"], words: ["Sözcük Türleri", "Kinds Of Words"], parts: ["Cümlenin Ögeleri", "Parts Of The Sentence"],
  noun: ["İsim", "Noun"], adj: ["Sıfat", "Adjective"], pron: ["Zamir", "Pronoun"], verb: ["Fiil", "Verb"], adv: ["Zarf", "Adverb"], prep: ["Edat", "Preposition"], conj: ["Bağlaç", "Conjunction"], det: ["Belirteç", "Determiner"],
  subj: ["Özne", "Subject"], pred: ["Yüklem", "Verb"], obj: ["Nesne", "Object"], place: ["Yer Tamlayıcısı", "Place Or Receiver"], advl: ["Zarf Tamlayıcısı", "Adverbial"], comp: ["Tümleç", "Complement"],
  tapBuild: ["Kelimelere sırayla dokunun. Geri almak için cümledeki kelimeye dokunun.", "Tap the words in order. Tap a word in the sentence to take it back."], tapColour: ["Önce bir renk seçin, sonra kelimelere dokunun.", "Choose a colour, then tap the words."],
  good: ["Doğru! Cümle kuruldu.", "Right! That is the sentence."], other: ["Örnekten farklı bir sıra. Anlamlı bir cümle mi? Birlikte konuşun.", "This order differs from the example. Does it make sense? Talk about it."],
  allRight: ["Bütün renkler doğru.", "Every colour is right."], wrong: ["İşaretli kelimelere yeniden bakın.", "Look again at the marked words."], missing: ["Renklendirilmemiş kelimeler var.", "Some words have no colour yet."], noKey: ["Bu cümlenin doğru renkleri henüz belirlenmedi.", "The right colours of this sentence are not set yet."],
  edit: ["Cümleleri Düzenle", "Edit Sentences"], sentence: ["Cümle", "Sentence"], alts: ["Kabul Edilen Başka Sıralar (“|” İle Ayırın)", "Other Accepted Orders (Between “|”)"], add: ["Cümle Ekle", "Add Sentence"], key: ["Bu Renkleri Doğru Cevap Yap", "Use These Colours As The Answer"], keyHint: ["Kelimeleri kendiniz renklendirip bu düğmeye basarsanız sınıfın renkleri bununla karşılaştırılır.", "Colour the words yourself and press this; the class's colours are then compared with yours."],
  count: ["{a} / {b}", "{a} / {b}"], say: ["Seslendir", "Say It"], line: ["Kurulan cümle", "Your sentence"], empty: ["Kelimeleri buraya dizin", "Put the words here"],
};
const tags = {
  words: { noun: "#2563eb", adj: "#15803d", pron: "#0e7490", verb: "#dc2626", adv: "#b45309", prep: "#7c3aed", conj: "#be185d", det: "#475569" },
  parts: { subj: "#2563eb", pred: "#dc2626", obj: "#15803d", place: "#7c3aed", advl: "#b45309", comp: "#0e7490" },
};
const offeredTags = (scheme, lang) => Object.keys(tags[scheme]).filter((id) => !(lang === "tr" ? ["det", "comp"] : ["place"]).includes(id));
const item = (sentence, kinds = "", parts = "", alts = []) => {
  const key = (list) => Object.fromEntries(list.split(" ").filter(Boolean).map((tag, n) => [n, tag]));
  return { id: newId(), text: sentence, alts, keys: { words: key(kinds), parts: key(parts) } };
};
const examples = {
  tr: () => [
    item("Küçük kedi dün bahçede oynadı.", "adj noun adv noun verb", "subj subj advl place pred", ["Dün küçük kedi bahçede oynadı.", "Küçük kedi bahçede dün oynadı."]),
    item("Annem bize güzel bir masal anlattı.", "noun pron adj adj noun verb", "subj place obj obj obj pred"),
    item("Ali okula hızlı yürüdü.", "noun noun adv verb", "subj place advl pred", ["Ali hızlı yürüdü okula.", "Ali okula yürüdü hızlı."]),
    item("Çocuklar ve öğretmen ağaç dikti.", "noun conj noun noun verb", "subj subj subj obj pred"),
    item("Kırmızı balon yavaşça gökyüzüne yükseldi.", "adj noun adv noun verb", "subj subj advl place pred", ["Kırmızı balon gökyüzüne yavaşça yükseldi.", "Yavaşça kırmızı balon gökyüzüne yükseldi."]),
  ],
  en: () => [
    item("The small cat played in the garden yesterday.", "det adj noun verb prep det noun adv", "subj subj subj pred advl advl advl advl", ["Yesterday the small cat played in the garden."]),
    item("My brother reads a funny book.", "det noun verb det adj noun", "subj subj pred obj obj obj"),
    item("She quickly opened the window.", "pron adv verb det noun", "subj advl pred obj obj", ["She opened the window quickly.", "Quickly she opened the window."]),
    item("Tom and Mia planted a tree.", "noun conj noun verb det noun", "subj subj subj pred obj obj", ["Mia and Tom planted a tree."]),
    item("The red balloon is very light.", "det adj noun verb adv adj", "subj subj subj pred comp comp"),
  ],
};
const MOST = 40;
const now = (s) => wordsOf(s.items[s.at].text).words;
const fresh = (s) => {
  const size = now(s).length;
  let mix = shuffled(size);
  for (let n = 0; n < 8 && size > 1 && mix.every((m, at) => m === at); n += 1) mix = shuffled(size);
  return { ...s, mix, placed: [], colours: {}, result: null, wrong: [] };
};
const goodMap = (map, scheme, size) => map && typeof map === "object" && !Array.isArray(map) && Object.entries(map).every(([n, tag]) => isWhole(Number(n), 0, size - 1) && tag in tags[scheme]);
const goodItem = (one) => {
  if (typeof one.id !== "string" || !one.id || typeof one.text !== "string" || one.text.length > 200 || !Array.isArray(one.alts) || one.alts.length > 8 || !one.alts.every((alt) => typeof alt === "string" && alt.length <= 200)) return false;
  const size = wordsOf(one.text).words.length;
  return goodMap(one.keys.words, "words", size) && goodMap(one.keys.parts, "parts", size);
};

export const def = {
  id: "sentences",
  words,
  initial: (lang) => fresh({ lang: lang === "tr" ? "tr" : "en", items: examples[lang === "tr" ? "tr" : "en"](), at: 0, mode: "build", scheme: "words", tag: "noun", mix: [], placed: [], colours: {}, result: null, wrong: [] }),
  secret: true,
  // A screen of the class gets the words in their mixed order, and no right answers.
  view: (s) => {
    const one = s.items[s.at];
    const blank = (old) => ({ ...old, text: "", alts: [], keys: { words: {}, parts: {} } });
    if (s.mode === "colour") return { ...s, items: s.items.map((old, n) => (n === s.at ? { ...blank(old), text: old.text } : blank(old))) };
    const { words: list, end } = wordsOf(one.text);
    return { ...s, colours: {}, items: s.items.map((old, n) => (n === s.at ? { ...blank(old), text: `${s.mix.map((m) => list[m]).join(" ")}${end}` } : blank(old))), mix: s.mix.map((_, n) => n), placed: s.placed.map((m) => s.mix.indexOf(m)) };
  },
  check: (s) => {
    if (!(["tr", "en"].includes(s.lang) && Array.isArray(s.items) && s.items.length > 0 && s.items.length <= MOST && s.items.every(goodItem) && isWhole(s.at, 0, s.items.length - 1) && ["build", "colour"].includes(s.mode) && ["words", "parts"].includes(s.scheme) && (s.tag === null || s.tag in tags[s.scheme]))) return null;
    const size = now(s).length;
    return isOrder(s.mix, size) && Array.isArray(s.placed) && s.placed.every((n) => isWhole(n, 0, size - 1)) && new Set(s.placed).size === s.placed.length && goodMap(s.colours, s.scheme, size) && [null, "good", "other", "wrong", "missing", "noKey"].includes(s.result) && Array.isArray(s.wrong) && s.wrong.every((n) => isWhole(n, 0, size - 1)) ? s : null;
  },
  reduce(s, action, value) {
    const one = s.items[s.at];
    const list = now(s);
    const go = (at) => fresh({ ...s, at: (at + s.items.length) % s.items.length });
    switch (action) {
      case "mode": return ["build", "colour"].includes(value) && value !== s.mode ? { ...s, mode: value, result: null, wrong: [] } : s;
      case "scheme": return value in tags && value !== s.scheme ? { ...s, scheme: value, tag: value === "words" ? "noun" : "subj", colours: {}, result: null, wrong: [] } : s;
      case "next": return go(s.at + 1);
      case "prev": return go(s.at - 1);
      case "mix": return fresh(s);
      case "put": return isWhole(value, 0, list.length - 1) && !s.placed.includes(value) ? { ...s, placed: [...s.placed, value], result: null } : s;
      case "take": return s.placed.includes(value) ? { ...s, placed: s.placed.filter((n) => n !== value), result: null } : s;
      case "solve": return { ...s, placed: list.map((_, n) => n), result: null };
      case "tag": return offeredTags(s.scheme, s.lang).includes(value) ? { ...s, tag: value } : s;
      case "paint": {
        if (!isWhole(value, 0, list.length - 1) || !s.tag) return s;
        const colours = { ...s.colours };
        if (colours[value] === s.tag) delete colours[value];
        else colours[value] = s.tag;
        return { ...s, colours, result: null, wrong: [] };
      }
      case "clear": return { ...s, colours: {}, result: null, wrong: [] };
      case "answer": return Object.keys(one.keys[s.scheme]).length ? { ...s, colours: one.keys[s.scheme], result: null, wrong: [] } : { ...s, result: "noKey" };
      case "key": return Object.keys(s.colours).length ? { ...s, items: s.items.map((old, n) => (n === s.at ? { ...old, keys: { ...old.keys, [s.scheme]: s.colours } } : old)) } : s;
      case "check": {
        if (s.mode === "build") {
          if (s.placed.length < list.length) return s;
          const made = s.placed.map((n) => list[n]).join(" ");
          return { ...s, result: [one.text, ...one.alts].some((other) => sameSentence(made, other, s.lang)) ? "good" : "other" };
        }
        const key = one.keys[s.scheme];
        if (!Object.keys(key).length) return { ...s, result: "noKey", wrong: [] };
        const wrong = list.map((_, n) => n).filter((n) => s.colours[n] && s.colours[n] !== key[n]);
        return { ...s, wrong, result: wrong.length ? "wrong" : list.some((_, n) => key[n] && !s.colours[n]) ? "missing" : "good" };
      }
      case "items": {
        if (!Array.isArray(value) || !value.length || value.length > MOST) return s;
        // Right colours belong to the words as they were.
        const items = value.map((next) => {
          const old = s.items.find((was) => was.id === next.id);
          const same = old && wordsOf(old.text).words.length === wordsOf(text(next.text, 200)).words.length;
          return { ...next, text: text(next.text, 200), alts: next.alts, keys: same ? next.keys : { words: {}, parts: {} } };
        });
        if (!items.every(goodItem)) return s;
        const added = items.length > s.items.length;
        const state = { ...s, items, at: added ? items.length - 1 : Math.min(s.at, items.length - 1) };
        return state.at === s.at && items[state.at].id === one.id && items[state.at].text === one.text ? state : fresh(state);
      }
      default: return s;
    }
  },
  controls: (s, w) => {
    const size = now(s).length;
    return [
      { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["build", "colour"].map((id) => ({ id, label: w(id) })) },
      s.mode === "colour" && { id: "scheme", type: "choice", label: w("scheme"), value: s.scheme, options: ["words", "parts"].map((id) => ({ id, label: w(id) })) },
      { id: "check", type: "button", label: w("check"), icon: PiCheckBold, main: true, disabled: s.mode === "build" ? !size || s.placed.length < size : !Object.keys(s.colours).length },
      { id: "prev", type: "button", label: w("prev"), icon: PiArrowLeftBold, disabled: s.items.length < 2 },
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, disabled: s.items.length < 2 },
      ...(s.mode === "build" ? [
        { id: "mix", type: "button", label: w("mix"), icon: PiShuffleBold, disabled: size < 2 },
        { id: "solve", type: "button", label: w("solve"), icon: PiEyeBold, disabled: !size },
      ] : [
        { id: "answer", type: "button", label: w("answer"), icon: PiEyeBold, disabled: !size },
        { id: "clear", type: "button", label: w("clear"), disabled: !Object.keys(s.colours).length },
      ]),
    ];
  },
};

export default function Sentences() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const [editing, setEditing] = useState(false);
  const speech = s.lang === "tr" ? "tr-TR" : "en-US";
  const voice = useVoice(speech);
  const { words: list, end } = wordsOf(s.items[s.at].text);
  const full = list.length > 0 && s.placed.length === list.length;
  const good = s.result === "good";
  const told = s.result === null ? null : s.mode === "build" ? w(s.result) : w(good ? "allRight" : s.result);
  const tone = (n) => (s.colours[n] ? { "--c": tags[s.scheme][s.colours[n]] } : undefined);
  return (
    <Stage tool={tool} title={w("sentence")} controls={[]} aside={editing && (
      <div className="kit-card ln-fold">
        <Rows items={s.items} max={MOST} min={1} addLabel={w("add")} make={() => item("")} onChange={(items) => act("items", items)}
          render={(one, put) => (
            <>
              <input className="tool-input" value={one.text} maxLength={200} placeholder={w("sentence")} aria-label={w("sentence")} onChange={(event) => put({ ...one, text: event.target.value })} />
              <input className="tool-input" value={one.alts.join("|")} maxLength={900} placeholder={w("alts")} aria-label={w("alts")} onChange={(event) => put({ ...one, alts: event.target.value ? event.target.value.split("|").slice(0, 8).map((alt) => alt.slice(0, 200)) : [] })} />
            </>
          )} />
      </div>
    )} extra={<>
      <button type="button" className="chip" aria-pressed={editing} onClick={() => setEditing(!editing)}><PiPencilSimpleBold aria-hidden="true" />{w("edit")}</button>
      {s.mode === "colour" && <button type="button" className="chip" title={w("keyHint")} disabled={!Object.keys(s.colours).length} onClick={() => act("key")}><PiKeyBold aria-hidden="true" />{w("key")}</button>}
    </>}>
      <section className="ln-board ln-sentence" data-result={s.result === null ? undefined : good ? "good" : "look"}>
        <span className="ln-count">{w("count", { a: s.at + 1, b: s.items.length })}</span>
        {s.mode === "build" ? (
          <>
            <div className="ln-line" role="group" aria-label={w("line")}>
              {!s.placed.length && <em>{w("empty")}</em>}
              {s.placed.map((n) => <button key={n} type="button" disabled={watching} onClick={() => act("take", n)}>{list[n]}</button>)}
              {full && end && <b>{end}</b>}
              {full && voice === "ready" && !watching && <button type="button" className="icon-button ln-say" aria-label={w("say")} title={w("say")} onClick={() => speak(s.placed.map((n) => list[n]).join(" "), speech)}><PiSpeakerHighBold aria-hidden="true" /></button>}
            </div>
            <div className="ln-words">{s.mix.map((n) => <button key={n} type="button" disabled={watching || s.placed.includes(n)} onClick={() => act("put", n)}>{list[n]}</button>)}</div>
          </>
        ) : (
          <>
            <div className="ln-paint">
              {list.map((word, n) => (
                <button key={n} type="button" style={tone(n)} disabled={watching} data-on={s.colours[n] ? "" : undefined} data-wrong={s.wrong.includes(n) || undefined} onClick={() => act("paint", n)}>
                  <span>{word}{n === list.length - 1 && end}</span><small>{s.colours[n] ? w(s.colours[n]) : "\u00a0"}</small>
                </button>
              ))}
            </div>
            <div className="ln-tags" role="group" aria-label={w(s.scheme)}>
              {offeredTags(s.scheme, s.lang).map((id) => <button key={id} type="button" style={{ "--c": tags[s.scheme][id] }} aria-pressed={s.tag === id} disabled={watching} onClick={() => act("tag", id)}>{s.tag === id && <PiPaintBrushBold aria-hidden="true" />}{w(id)}</button>)}
            </div>
          </>
        )}
        {told ? <p className={good ? "kit-good" : "ln-look"} role="status">{good ? <PiCheckCircleFill aria-hidden="true" /> : <PiChatCircleDotsFill aria-hidden="true" />}{told}</p>
          : !watching && <p className="kit-note">{w(s.mode === "build" ? "tapBuild" : "tapColour")}</p>}
      </section>
    </Stage>
  );
}
