/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiArrowsClockwiseBold, PiBookOpenTextDuotone, PiCardsBold, PiCheckCircleFill, PiImageBold, PiMagnifyingGlassBold, PiPencilSimpleBold, PiSpeakerHighBold, PiXBold, PiXCircleFill } from "react-icons/pi";
import "./language.css";
import { parseLines } from "../../utils/words";
import { IconButton, pickPicture, Rows, Stage, useKitWords } from "../kit/ui";
import useTool from "../kit/useTool";
import { isOrder, isWhole, newId, shuffled, text } from "./language";
import { speak, useVoice } from "./voice";

const words = {
  mode: ["Görünüm", "View"], list: ["Sözlük", "Dictionary"], card: ["Kartlar", "Cards"], quiz: ["Alıştırma", "Practice"], search: ["Kelime Ara", "Search Words"], none: ["Aramaya uyan kelime yok.", "No word matches."], empty: ["Sözlük boş. “Kelimeleri Düzenle” ile ilk kelimeyi ekleyin.", "The dictionary is empty. Add the first word with “Edit Words”."],
  next: ["Sonraki", "Next"], prev: ["Önceki", "Previous"], turn: ["Anlamı Göster", "Show The Meaning"], hide: ["Anlamı Gizle", "Hide The Meaning"], mix: ["Karıştır", "Shuffle"], say: ["Seslendir", "Say It"], which: ["Hangi Kelime?", "Which Word?"], need: ["Alıştırma için en az iki kelimenin anlamı yazılmış olmalı.", "Practice needs at least two words with a meaning."],
  right: ["Doğru!", "Right!"], wrong: ["Doğrusu: {w}", "It is: {w}"], score: ["{b} sorudan {a} doğru", "{a} right out of {b}"], choose: ["{n}. Seçenek: {w}", "Option {n}: {w}"], again: ["Sayacı Sıfırla", "Clear The Count"], count: ["{n} kelime", "{n} words"],
  edit: ["Kelimeleri Düzenle", "Edit Words"], word: ["Kelime", "Word"], meaning: ["Anlamı", "Meaning"], example: ["Örnek Cümle", "Example Sentence"], add: ["Kelime Ekle", "Add Word"], picture: ["Resim Ekle", "Add Picture"], noPicture: ["Resmi Kaldır", "Remove Picture"], pictures: ["Resimler için ayrılan yer doldu.", "There is no room for more pictures."],
  cards: ["Bilgi Kartlarından Al", "Take From Flashcards"], toCards: ["Kelimelerin Dili", "Language Of The Words"], tr: ["Türkçe", "Turkish"], en: ["İngilizce", "English"],
};
const row = (word, meaning, example) => ({ id: newId(), word, meaning, example, image: null });
const examples = {
  tr: () => [
    row("cesur", "Korkusuna rağmen tehlikeye ya da güçlüğe karşı koyabilen.", "Cesur itfaiyeci kediyi ağaçtan indirdi."),
    row("keşfetmek", "Var olan ama bilinmeyen bir şeyi ilk kez bulmak.", "Çocuklar ormanda küçük bir dere keşfetti."),
    row("meraklı", "Bir şeyi öğrenmeyi, anlamayı çok isteyen.", "Meraklı öğrenci durmadan soru sorar."),
    row("nadir", "Az bulunan, seyrek görülen.", "Bu çiçek yalnız bu dağda yetişen nadir bir türdür."),
    row("ortak", "Birden çok kişinin paylaştığı, birlikte kullandığı.", "Ortak bahçemizi sırayla suluyoruz."),
    row("sabır", "Acele etmeden, söylenmeden bekleyebilme gücü.", "Yapboz yapmak sabır ister."),
  ],
  en: () => [
    row("brave", "Ready to face danger or difficulty although it is frightening.", "The brave firefighter brought the cat down from the tree."),
    row("curious", "Wanting very much to know or learn something.", "A curious student keeps asking questions."),
    row("discover", "To find something that was there but not known before.", "The children discovered a small stream in the forest."),
    row("patient", "Able to wait calmly without complaining.", "You need to be patient to finish a jigsaw."),
    row("rare", "Not found or seen very often.", "This rare flower grows only on this mountain."),
    row("share", "To use something together, or to give a part of it to others.", "We share the garden and water it in turn."),
  ],
};
const MOST = 200;
const ROOM = 700000;
const modes = ["list", "card", "quiz"];
const good = (one) => typeof one.id === "string" && one.id && typeof one.word === "string" && one.word.length <= 60 && typeof one.meaning === "string" && one.meaning.length <= 400 && typeof one.example === "string" && one.example.length <= 400 && (one.image === null || (typeof one.image === "string" && /^data:image\/(png|jpeg);base64,/.test(one.image)));
const weight = (list) => list.reduce((sum, one) => sum + (one.image?.length ?? 0), 0);
// A meaning and up to four words: the right one and others from the same dictionary.
const ask = (s) => {
  const ready = s.items.filter((one) => one.word.trim() && one.meaning.trim());
  const texts = new Set(ready.map((one) => one.word.trim()));
  if (texts.size < 2) return { ...s, quiz: null };
  const fresh = ready.length > 1 && s.quiz ? ready.filter((one) => one.id !== s.quiz.id) : ready;
  const right = fresh[Math.floor(Math.random() * fresh.length)];
  const others = shuffled(ready.length).map((n) => ready[n]).filter((one, n, all) => one.word.trim() !== right.word.trim() && all.findIndex((two) => two.word.trim() === one.word.trim()) === n).slice(0, 3);
  const all = [right, ...others];
  return { ...s, quiz: { id: right.id, options: shuffled(all.length).map((n) => all[n].id), pick: null } };
};
const settle = (s) => ({ ...s, order: s.order.length === s.items.length ? s.order : s.items.map((_, n) => n), at: Math.min(s.at, Math.max(0, s.items.length - 1)) });

export const def = {
  id: "dictionary",
  words,
  initial: (lang) => {
    const items = examples[lang === "tr" ? "tr" : "en"]();
    return ask({ lang: lang === "tr" ? "tr" : "en", items, mode: "list", order: items.map((_, n) => n), at: 0, open: false, quiz: null, right: 0, asked: 0 });
  },
  secret: true,
  // Practising, the class's screens get the words without the sign of which one is right.
  view: (s) => {
    if (s.mode === "card" && !s.open) return { ...s, items: s.items.map((one) => ({ ...one, meaning: "", example: "", image: null })) };
    if (s.mode !== "quiz" || !s.quiz || s.quiz.pick !== null) return s;
    const right = s.items.find((one) => one.id === s.quiz.id);
    return { ...s, items: s.items.map((one) => ({ ...one, meaning: "", example: "", image: null })), quiz: { ...s.quiz, id: null, ask: right.meaning } };
  },
  check: (s) => {
    if (!(["tr", "en"].includes(s.lang) && modes.includes(s.mode) && Array.isArray(s.items) && s.items.length <= MOST && s.items.every(good) && new Set(s.items.map((one) => one.id)).size === s.items.length && weight(s.items) <= ROOM && isOrder(s.order, s.items.length)
      && isWhole(s.at, 0, Math.max(0, s.items.length - 1)) && typeof s.open === "boolean" && isWhole(s.right, 0, 99999) && isWhole(s.asked, 0, 99999))) return null;
    const has = (id) => s.items.some((one) => one.id === id);
    const q = s.quiz;
    return q === null || ((q.id === null ? typeof q.ask === "string" : has(q.id)) && Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 4 && q.options.every(has) && (q.pick === null || has(q.pick))) ? s : null;
  },
  reduce(s, action, value) {
    const size = s.items.length;
    const [kind, n] = action.split(":");
    if (kind === "pick") {
      const id = s.quiz?.options[n];
      return !id || s.quiz.pick !== null ? s : { ...s, quiz: { ...s.quiz, pick: id }, asked: s.asked + 1, right: s.right + (id === s.quiz.id ? 1 : 0) };
    }
    switch (action) {
      case "mode": return modes.includes(value) && value !== s.mode ? { ...s, mode: value, open: false } : s;
      case "next": return s.mode === "quiz" ? ask(s) : size > 1 ? { ...s, at: (s.at + 1) % size, open: false } : s;
      case "prev": return size > 1 ? { ...s, at: (s.at - 1 + size) % size, open: false } : s;
      case "open": return { ...s, open: Boolean(value) };
      case "mix": return size > 1 ? { ...s, order: shuffled(size), at: 0, open: false } : s;
      case "show": return s.items.some((one) => one.id === value) ? { ...s, mode: "card", open: true, at: s.order.indexOf(s.items.findIndex((one) => one.id === value)) } : s;
      case "again": return s.asked ? { ...s, right: 0, asked: 0 } : s;
      case "lang": return ["tr", "en"].includes(value) ? { ...s, lang: value } : s;
      case "items": {
        if (!Array.isArray(value) || value.length > MOST) return s;
        const items = value.map((one) => ({ ...one, word: text(one.word, 60), meaning: text(one.meaning, 400), example: text(one.example, 400) }));
        if (!items.every(good) || weight(items) > ROOM) return s;
        const next = settle({ ...s, items });
        const has = (id) => items.some((one) => one.id === id && one.word.trim() && one.meaning.trim());
        return next.quiz && next.quiz.options.every(has) ? next : ask({ ...next, quiz: null });
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: modes.map((id) => ({ id, label: w(id) })) },
    ...(s.mode === "card" ? [
      { id: "open", type: "toggle", label: w(s.open ? "hide" : "turn"), value: s.open, disabled: !s.items.length },
      { id: "prev", type: "button", label: w("prev"), icon: PiArrowLeftBold, disabled: s.items.length < 2 },
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true, disabled: s.items.length < 2 },
      { id: "mix", type: "button", label: w("mix"), icon: PiArrowsClockwiseBold, disabled: s.items.length < 2 },
    ] : []),
    ...(s.mode === "quiz" && s.quiz ? [
      ...s.quiz.options.map((id, n) => ({ id: `pick:${n}`, type: "button", label: w("choose", { n: n + 1, w: s.items.find((one) => one.id === id)?.word ?? "" }), disabled: s.quiz.pick !== null })),
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true },
      { id: "again", type: "button", label: w("again"), disabled: !s.asked },
    ] : []),
  ],
};

const flashcards = () => {
  try {
    return parseLines(JSON.parse(localStorage.getItem("ftt-flashcards") || "{}").text ?? "").filter((card) => card.front && card.back);
  } catch {
    return [];
  }
};

export default function Dictionary() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const k = useKitWords();
  const [find, setFind] = useState("");
  const [editing, setEditing] = useState(false);
  const speech = s.lang === "tr" ? "tr-TR" : "en-GB";
  const voice = useVoice(speech);
  const low = (word) => word.toLocaleLowerCase(s.lang);
  const shown = s.items.filter((one) => one.word.trim() && (!find.trim() || low(`${one.word} ${one.meaning}`).includes(low(find.trim())))).sort((a, b) => a.word.localeCompare(b.word, s.lang));
  const card = s.items[s.order[s.at]] ?? null;
  const Say = ({ word }) => voice === "ready" && !watching && <IconButton Icon={PiSpeakerHighBold} label={`${w("say")}: ${word}`} onClick={() => speak(word, speech)} />;
  const cards = editing ? flashcards().filter((one) => !s.items.some((item) => low(item.word) === low(one.front))) : [];
  const full = weight(s.items) > ROOM - 90000;
  let letter = null;
  const answer = s.quiz && s.items.find((one) => one.id === s.quiz.id);
  const solved = s.quiz && s.quiz.pick !== null;
  return (
    <Stage tool={tool} title={w("list")} controls={["open", ...(s.quiz?.options ?? []).map((_, n) => `pick:${n}`)]}
      extra={<button type="button" className="chip" aria-pressed={editing} onClick={() => setEditing(!editing)}><PiPencilSimpleBold aria-hidden="true" />{w("edit")}</button>}
      aside={editing && (
        <div className="kit-card ln-fold">
          <div className="kit-controls">
            <span className="kit-label">{w("toCards")}</span>
            {["tr", "en"].map((id) => <button key={id} type="button" className="chip" aria-pressed={s.lang === id} onClick={() => act("lang", id)}>{w(id)}</button>)}
            {cards.length > 0 && <button type="button" className="chip" onClick={() => act("items", [...s.items, ...cards.map((one) => row(text(one.front, 60), text(one.back, 400), ""))].slice(0, MOST))}><PiCardsBold aria-hidden="true" />{w("cards")} ({cards.length})</button>}
          </div>
          <Rows items={s.items} max={MOST} addLabel={w("add")} make={() => row("", "", "")} onChange={(items) => act("items", items)}
            render={(one, put) => (
              <>
                <div className="kit-row ln-tight">
                  <input className="tool-input" value={one.word} maxLength={60} placeholder={w("word")} aria-label={w("word")} onChange={(event) => put({ ...one, word: event.target.value })} />
                  {one.image ? <button type="button" className="ln-thumb" aria-label={w("noPicture")} title={w("noPicture")} onClick={() => put({ ...one, image: null })}><img src={one.image} alt="" /><PiXBold aria-hidden="true" /></button>
                    : <IconButton Icon={PiImageBold} label={w(full ? "pictures" : "picture")} disabled={full} onClick={() => pickPicture(k, (url) => put({ ...one, image: url }), 320)} />}
                </div>
                <input className="tool-input" value={one.meaning} maxLength={400} placeholder={w("meaning")} aria-label={w("meaning")} onChange={(event) => put({ ...one, meaning: event.target.value })} />
                <input className="tool-input" value={one.example} maxLength={400} placeholder={w("example")} aria-label={w("example")} onChange={(event) => put({ ...one, example: event.target.value })} />
              </>
            )} />
        </div>
      )}>
      {!s.items.length && <p className="kit-empty">{w("empty")}</p>}
      {s.mode === "list" && s.items.length > 0 && (
        <>
          <label className="ln-search tool-control"><PiMagnifyingGlassBold aria-hidden="true" /><input className="tool-input" type="search" value={find} placeholder={w("search")} aria-label={w("search")} onChange={(event) => setFind(event.target.value)} /><span>{w("count", { n: shown.length })}</span></label>
          {!shown.length && <p className="kit-empty">{w("none")}</p>}
          <dl className="ln-dictionary">
            {shown.map((one) => {
              const first = one.word.trim()[0].toLocaleUpperCase(s.lang);
              const head = first !== letter;
              letter = first;
              return (
                <div key={one.id}>
                  <i aria-hidden="true">{head ? first : ""}</i>
                  <div><dt><button type="button" disabled={watching} onClick={() => act("show", one.id)}>{one.word}</button><Say word={one.word} /></dt><dd>{one.meaning}{one.example && <em>{one.example}</em>}</dd></div>
                  {one.image && <img src={one.image} alt="" />}
                </div>
              );
            })}
          </dl>
        </>
      )}
      {s.mode === "card" && card && (
        <section className="ln-board ln-card" data-open={s.open || undefined}>
          <span className="ln-count">{s.at + 1} / {s.items.length}</span>
          <h3>{card.word || "–"}<Say word={card.word} /></h3>
          {s.open && card.image && <img src={card.image} alt="" />}
          {s.open && <><p>{card.meaning}</p>{card.example && <em>{card.example}</em>}</>}
          {!watching && <button type="button" className="secondary-button" onClick={() => act("open", !s.open)}><PiBookOpenTextDuotone aria-hidden="true" />{w(s.open ? "hide" : "turn")}</button>}
        </section>
      )}
      {s.mode === "quiz" && !s.quiz && <p className="kit-empty">{w("need")}</p>}
      {s.mode === "quiz" && s.quiz && (
        <section className="ln-board ln-quiz">
          <small>{w("which")}</small>
          {answer?.image && <img src={answer.image} alt="" />}
          <p>{answer?.meaning ?? s.quiz.ask}</p>
          <div>
            {s.quiz.options.map((id, n) => <button key={id} type="button" className="kit-tap" disabled={watching || solved} data-good={(solved && id === s.quiz.id) || undefined} data-bad={(solved && id === s.quiz.pick && id !== s.quiz.id) || undefined} onClick={() => act(`pick:${n}`)}>{solved && id === s.quiz.id && <PiCheckCircleFill aria-hidden="true" />}{solved && id === s.quiz.pick && id !== s.quiz.id && <PiXCircleFill aria-hidden="true" />}{s.items.find((one) => one.id === id)?.word}</button>)}
          </div>
          <span role="status" className={solved ? (s.quiz.pick === s.quiz.id ? "kit-good" : "kit-bad") : "kit-note"}>{solved ? `${s.quiz.pick === s.quiz.id ? w("right") : w("wrong", { w: answer?.word ?? "" })} ` : ""}{s.asked > 0 && <small>{w("score", { a: s.right, b: s.asked })}</small>}</span>
        </section>
      )}
    </Stage>
  );
}
