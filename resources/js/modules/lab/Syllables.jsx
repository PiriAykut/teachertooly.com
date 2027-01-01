/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiArrowsInLineHorizontalBold, PiArrowsOutLineHorizontalBold, PiBackspaceBold, PiCheckCircleFill, PiPencilSimpleBold, PiShuffleBold, PiSpeakerHighBold, PiXCircleFill } from "react-icons/pi";
import "./language.css";
import { Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { isOrder, isVowel, isWhole, shuffled, splitWord } from "./language";
import { speak, useVoice } from "./voice";

const words = {
  mode: ["Çalışma", "Activity"], split: ["Hecele", "Syllables"], sounds: ["Harfler", "Letters"], build: ["Kelimeyi Kur", "Build The Word"], table: ["Hece Tablosu", "Syllable Table"],
  language: ["Kelimelerin Dili", "Language Of The Words"], tr: ["Türkçe", "Turkish"], en: ["İngilizce", "English"], caps: ["Büyük Harf", "Capitals"], next: ["Sonraki Kelime", "Next Word"], prev: ["Önceki Kelime", "Previous Word"],
  join: ["Birleştir", "Join"], cut: ["Hecelere Ayır", "Split"], say: ["Seslendir", "Say It"], mix: ["Yeniden Karıştır", "Mix Again"], nSyllables: ["{n} hece", "{n} syllables"], one: ["1 hece", "1 syllable"],
  letters: ["{n} harf: {v} ünlü, {c} ünsüz", "{n} letters: {v} vowels, {c} consonants"], vowel: ["Ünlü", "Vowel"], consonant: ["Ünsüz", "Consonant"], good: ["Doğru: {w}", "Right: {w}"], bad: ["Bu sıra kelimeyi vermiyor. Hecelere dokunup geri alın.", "This order does not make the word. Tap the syllables to take them back."],
  tapBuild: ["Heceleri doğru sırayla seçin.", "Choose the syllables in the right order."], edit: ["Kelimeleri Düzenle", "Edit Words"], list: ["Kelimeler", "Words"],
  hintTr: ["Her satıra bir kelime yazın. Türkçe kelimeler kuralla hecelenir; başka türlü bölmek için araya çizgi koyun: kon-trol.", "One word on each line. Turkish words are split by rule; to split one another way put lines in it: kon-trol."],
  hintEn: ["Her satıra bir kelime yazın ve heceleri çizgiyle ayırın: ap-ple. İngilizcenin hece kuralı kesin olmadığı için bölmeyi siz belirlersiniz.", "One word on each line, with lines between the syllables: ap-ple. English has no sure rule for this, so you decide."],
  letter: ["Ünsüz Seçin", "Choose A Consonant"], typed: ["Kurulan kelime", "Your word"], empty: ["Hecelere dokunarak kelime kurun.", "Tap syllables to build a word."], back: ["Son Parçayı Sil", "Remove Last Part"], wipe: ["Temizle", "Clear"],
  none: ["Bu cihazda {l} ses yok; seslendirme yapılamıyor.", "This device has no {l} voice, so it cannot read aloud."],
};
const examples = {
  tr: ["elma", "kalem", "kelebek", "araba", "Türkçe", "çiçek", "saat", "kitap", "karpuz", "öğretmen", "bilgisayar", "uçurtma"],
  en: ["ap-ple", "rab-bit", "but-ter-fly", "ti-ger", "pen-cil", "sun", "ba-na-na", "wa-ter", "el-e-phant", "sum-mer", "to-ma-to", "kite"],
};
const letters = {
  tr: { vowels: [..."aeıioöuü"], consonants: [..."bcçdfghjklmnprsştvyz"] },
  en: { vowels: [..."aeiou"], consonants: [..."bcdfghjklmnpqrstvwxyz"] },
};
const MOST = 60;
const modes = ["split", "sounds", "build", "table"];
const clean = (list) => (Array.isArray(list) ? list : []).map((one) => (typeof one === "string" ? one.replace(/[^\p{L}\p{M}' ’-]/gu, "").replace(/^[-\s]+|[-\s]+$/g, "").slice(0, 30) : "")).filter((one) => /\p{L}/u.test(one)).slice(0, MOST);
const partsOf = (s) => splitWord(s.words[s.at], s.lang);
// Mixed so that it is not already the word, when that can be.
const mixUp = (s) => {
  const parts = partsOf(s);
  let mix = shuffled(parts.length);
  for (let n = 0; n < 8 && new Set(parts).size > 1 && mix.map((m) => parts[m]).join() === parts.join(); n += 1) mix = shuffled(parts.length);
  return { ...s, mix, built: [] };
};
const open = (lang) => mixUp({ lang, mode: "split", words: examples[lang], at: 2, joined: false, caps: false, mix: [], built: [], base: "l", typed: [] });

export const def = {
  id: "syllables",
  words,
  initial: (lang) => open(lang === "tr" ? "tr" : "en"),
  check: (s) => (["tr", "en"].includes(s.lang) && modes.includes(s.mode) && Array.isArray(s.words) && s.words.length > 0 && clean(s.words).join("\n") === s.words.join("\n") && isWhole(s.at, 0, s.words.length - 1) && typeof s.joined === "boolean" && typeof s.caps === "boolean"
    && isOrder(s.mix, partsOf(s).length) && Array.isArray(s.built) && s.built.every((n) => s.mix.includes(n)) && new Set(s.built).size === s.built.length && letters[s.lang].consonants.includes(s.base) && Array.isArray(s.typed) && s.typed.length <= 12 && s.typed.every((one) => typeof one === "string" && one.length <= 3) ? s : null),
  reduce(s, action, value) {
    const go = (at) => mixUp({ ...s, at: (at + s.words.length) % s.words.length, joined: false });
    switch (action) {
      case "mode": return modes.includes(value) && value !== s.mode ? { ...s, mode: value } : s;
      case "next": return go(s.at + 1);
      case "prev": return go(s.at - 1);
      case "joined": return { ...s, joined: Boolean(value) };
      case "caps": return { ...s, caps: Boolean(value) };
      case "mix": return mixUp(s);
      case "lang": return ["tr", "en"].includes(value) && value !== s.lang ? { ...open(value), mode: s.mode, caps: s.caps } : s;
      case "words": {
        const list = clean(value);
        return list.length ? mixUp({ ...s, words: list, at: Math.min(s.at, list.length - 1) }) : s;
      }
      case "put": return s.mix.includes(value) && !s.built.includes(value) ? { ...s, built: [...s.built, value] } : s;
      case "take": return s.built.includes(value) ? { ...s, built: s.built.filter((n) => n !== value) } : s;
      case "base": return letters[s.lang].consonants.includes(value) ? { ...s, base: value } : s;
      case "type": return typeof value === "string" && value.length <= 3 && /^\p{L}+$/u.test(value) && s.typed.length < 12 ? { ...s, typed: [...s.typed, value] } : s;
      case "back": return s.typed.length ? { ...s, typed: s.typed.slice(0, -1) } : s;
      case "wipe": return s.typed.length ? { ...s, typed: [] } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: modes.map((id) => ({ id, label: w(id) })) },
    ...(s.mode === "table" ? [
      { id: "base", type: "choice", label: w("letter"), value: s.base, options: letters[s.lang].consonants.map((id) => ({ id, label: id.toLocaleUpperCase(s.lang) })) },
      { id: "back", type: "button", label: w("back"), icon: PiBackspaceBold, disabled: !s.typed.length },
      { id: "wipe", type: "button", label: w("wipe"), disabled: !s.typed.length },
    ] : [
      { id: "prev", type: "button", label: w("prev"), icon: PiArrowLeftBold, disabled: s.words.length < 2 },
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true, disabled: s.words.length < 2 },
    ]),
    s.mode === "split" && { id: "joined", type: "toggle", label: w("join"), value: s.joined },
    s.mode === "build" && { id: "mix", type: "button", label: w("mix"), icon: PiShuffleBold, disabled: partsOf(s).length < 2 },
    { id: "caps", type: "toggle", label: w("caps"), value: s.caps },
    { id: "lang", type: "choice", label: w("language"), value: s.lang, options: ["tr", "en"].map((id) => ({ id, label: w(id) })) },
  ],
};

export default function Syllables() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const speech = { tr: "tr-TR", en: "en-US" }[s.lang];
  const voice = useVoice(speech);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const show = (part) => (s.caps ? part.toLocaleUpperCase(s.lang) : part);
  const say = (part) => voice === "ready" && speak(part, speech, { rate: 0.75 });
  const parts = partsOf(s);
  const whole = parts.join("");
  const chars = [...whole];
  const vowels = chars.filter((one) => isVowel(one, s.lang)).length;
  const full = s.built.length === parts.length;
  const right = full && s.built.map((n) => parts[n]).join("") === whole;
  const typed = s.typed.join("");
  const typedParts = s.lang === "tr" ? splitWord(typed, "tr") : s.typed;
  const { vowels: all } = letters[s.lang];
  const size = { "--n": Math.max(4, chars.length + (s.mode === "split" && !s.joined ? parts.length * 0.9 : 0)) };
  const SayButton = ({ of }) => voice === "ready" && <button type="button" className="icon-button ln-say" aria-label={w("say")} title={w("say")} onClick={() => say(of)}><PiSpeakerHighBold aria-hidden="true" /></button>;
  return (
    <Stage tool={tool} title={s.mode === "table" ? typed : whole} controls={["base", "joined"]}
      extra={<button type="button" className="chip" aria-pressed={editing} onClick={() => { setEditing(!editing); setDraft(null); }}><PiPencilSimpleBold aria-hidden="true" />{w("edit")}</button>}
      aside={editing && (
        <div className="kit-card">
          <label className="kit-field"><span className="kit-label">{w("list")}</span>
            <textarea className="tool-input" rows={6} value={draft ?? s.words.join("\n")} onChange={(event) => { setDraft(event.target.value); act("words", event.target.value.split("\n")); }} /></label>
          <p className="tool-hint">{w(s.lang === "tr" ? "hintTr" : "hintEn")}</p>
        </div>
      )}>
      {s.mode === "split" && (
        <section className="ln-board" style={size}>
          <div className="ln-syllables" data-joined={s.joined || undefined} role="group" aria-label={parts.join("-")}>
            {parts.map((part, n) => <button key={`${s.at}-${n}`} type="button" data-tone={n % 2} onClick={() => say(part)}>{show(part)}</button>)}
          </div>
          <div className="ln-claps">{parts.map((_, n) => <i key={n} data-tone={n % 2} />)}<span>{parts.length === 1 ? w("one") : w("nSyllables", { n: parts.length })}</span><SayButton of={whole} /></div>
          {!watching && parts.length > 1 && <button type="button" className="secondary-button" onClick={() => act("joined", !s.joined)}>{s.joined ? <PiArrowsOutLineHorizontalBold aria-hidden="true" /> : <PiArrowsInLineHorizontalBold aria-hidden="true" />}{w(s.joined ? "cut" : "join")}</button>}
        </section>
      )}
      {s.mode === "sounds" && (
        <section className="ln-board" style={{ "--n": Math.max(4, chars.length * 1.75) }}>
          <div className="ln-letters">{chars.map((one, n) => <button key={`${s.at}-${n}`} type="button" data-vowel={isVowel(one, s.lang) || undefined} aria-label={`${one}: ${w(isVowel(one, s.lang) ? "vowel" : "consonant")}`} onClick={() => say(one)}>{show(one)}</button>)}</div>
          <div className="ln-claps"><span>{w("letters", { n: chars.length, v: vowels, c: chars.length - vowels })}</span><SayButton of={whole} /></div>
          <div className="ln-key"><span><i data-vowel="" />{w("vowel")}</span><span><i />{w("consonant")}</span></div>
        </section>
      )}
      {s.mode === "build" && (
        <section className="ln-board" style={size} data-result={full ? (right ? "good" : "bad") : undefined}>
          <div className="ln-slots">
            {parts.map((_, n) => {
              const at = s.built[n];
              return at === undefined ? <span key={n} className="ln-slot">{"\u00a0"}</span> : <button key={n} type="button" data-tone={n % 2} disabled={watching} onClick={() => act("take", at)}>{show(parts[at])}</button>;
            })}
          </div>
          <div className="ln-tray">{s.mix.map((n) => <button key={n} type="button" disabled={watching || s.built.includes(n)} onClick={() => { act("put", n); say(parts[n]); }}>{show(parts[n])}</button>)}</div>
          <p className={full ? (right ? "kit-good" : "kit-bad") : "kit-note"} role="status">
            {full && (right ? <PiCheckCircleFill aria-hidden="true" /> : <PiXCircleFill aria-hidden="true" />)}{full ? w(right ? "good" : "bad", { w: show(whole) }) : w("tapBuild")}
          </p>
        </section>
      )}
      {s.mode === "table" && (
        <section className="ln-board ln-table" style={{ "--n": Math.max(8, typed.length + 2) }}>
          <div className="ln-typed">{typed ? <b>{typedParts.map((part, n) => <span key={n} data-tone={n % 2}>{show(part)}</span>)}</b> : <p>{w("empty")}</p>}{typed && <SayButton of={typed} />}</div>
          {!watching && <div className="ln-consonants" role="group" aria-label={w("letter")}>{letters[s.lang].consonants.map((one) => <button key={one} type="button" aria-pressed={one === s.base} onClick={() => act("base", one)}>{show(one)}</button>)}</div>}
          <div className="ln-grid" style={{ "--cols": all.length }}>
            {[(v) => v, (v) => s.base + v, (v) => v + s.base].map((make, row) => all.map((v) => <button key={`${row}${v}`} type="button" data-row={row} disabled={watching} onClick={() => { act("type", make(v)); say(make(v)); }}>{row === 2 ? <><em>{show(v)}</em>{show(s.base)}</> : row ? <>{show(s.base)}<em>{show(v)}</em></> : <em>{show(v)}</em>}</button>))}
          </div>
        </section>
      )}
      {voice !== "ready" && !watching && <p className="tool-hint">{w("none", { l: w(s.lang) })}</p>}
    </Stage>
  );
}
