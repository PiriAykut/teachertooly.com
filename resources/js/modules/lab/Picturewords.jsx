/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newhumanities.css";
import { memo } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiBackspaceBold, PiCheckCircleFill, PiLightbulbBold, PiShuffleBold, PiSpeakerHighBold, PiXCircleFill } from "react-icons/pi";
import { playEffect } from "../../utils/sounds";
import useTool from "../kit/useTool";
import { all, dealRound, idsOf, mixLetters, pictures, themes, withArticle } from "./picturewords.data";
import { flag, oneOf, settings } from "./science.logic";
import { Lab } from "./scienceParts";
import { speak, useVoice } from "./voice";

const words = {
  mode: ["Çalışma", "Activity"], look: ["Bak Ve Dinle", "Look And Listen"], listen: ["Dinle Ve Bul", "Listen And Find"], match: ["Eşleştir", "Match"], spell: ["Yaz", "Spell"],
  theme: ["Konu", "Topic"], all: ["Karışık", "Mixed"], animals: ["Hayvanlar", "Animals"], food: ["Yiyecekler", "Food"], school: ["Okul", "School"], body: ["Vücudumuz", "Body"], family: ["Aile", "Family"], weather: ["Hava Ve Gökyüzü", "Weather And Sky"], clothes: ["Giysiler", "Clothes"], vehicles: ["Taşıtlar", "Vehicles"], home: ["Ev", "Home"],
  lang: ["Sözcüklerin Dili", "Language Of The Words"], tr: ["Türkçe", "Turkish"], en: ["İngilizce", "English"], both: ["İki Dili Birden Göster", "Show Both Languages"], caps: ["Büyük Harf", "Capitals"], hide: ["Sözcüğü Gizle", "Hide The Word"],
  next: ["Sonraki", "Next"], prev: ["Önceki", "Previous"], deal: ["Yeni Resimler", "New Pictures"], again: ["Yeniden Karıştır", "Mix Again"], hint: ["İpucu", "Hint"], back: ["Son Harfi Sil", "Remove Last Letter"],
  sayTr: ["Türkçe Dinle", "Hear It In Turkish"], sayEn: ["İngilizce Dinle", "Hear It In English"], hear: ["Dinle", "Listen"],
  findIt: ["Bu hangi resim?", "Which picture is it?"], pickOne: ["Önce bir resme, sonra sözcüğüne dokunun.", "Tap a picture, then its word."], pickWord: ["Şimdi bu resmin sözcüğünü seçin.", "Now choose the word for this picture."],
  wrong: ["Olmadı, bir daha deneyin.", "Not that one. Try again."], done: ["Harika! Hepsini buldunuz.", "Well done! You found them all."], first: ["Hepsi ilk denemede doğru.", "All right at the first try."], tries: ["Yanlış deneme: {n}", "Wrong tries: {n}"],
  letters: ["Harfleri sırayla seçin.", "Choose the letters in order."], good: ["Doğru yazdınız!", "You spelled it right!"], bad: ["Bir yerde hata var. Yazdığınız harfe dokunup geri alın.", "Something is not right. Tap a letter above to take it back."],
  noVoice: ["Bu cihazda {l} ses yok; sözcükler yazıyla gösterilir.", "This device has no {l} voice, so the words are shown in writing."], picture: ["Resim {n}", "Picture {n}"], empty: ["boş harf yeri", "empty letter"],
  note: ["Sesler bu cihazın kendi seslerinden gelir; söyleyiş cihaza göre değişebilir. Abla ve ağabey sözcüklerinin İngilizcede tek karşılığı yoktur: “sister” küçük kız kardeş, “brother” küçük erkek kardeş için de kullanılır.", "The voices are this device's own, so they sound different from one device to another. Turkish has words of its own for an older sister (abla) and an older brother (ağabey)."],
};
const SIZE = 6;
const fields = settings({ mode: oneOf("look", "listen", "match", "spell"), theme: oneOf(...themes, "all"), lang: oneOf("en", "tr"), both: flag, caps: flag, hide: flag });
const wordOf = (s, id) => pictures[id][s.lang];
const spelled = (s, id = s.at) => ({ mix: mixLetters(wordOf(s, id)), built: [] });
const open = (s, id) => ({ ...s, at: id, spell: spelled(s, id) });
const isRound = (v) => v && Array.isArray(v.ids) && v.ids.length > 0 && v.ids.length <= SIZE && v.ids.every((id) => all.includes(id)) && new Set(v.ids).size === v.ids.length
  && Array.isArray(v.words) && [...v.words].sort().join() === [...v.ids].sort().join() && Array.isArray(v.done) && v.done.every((id) => v.ids.includes(id)) && new Set(v.done).size === v.done.length
  && (v.picked === null || v.ids.includes(v.picked)) && (v.missed === null || v.ids.includes(v.missed)) && Number.isInteger(v.tries) && v.tries >= 0;
const isSpell = (v, word) => v && Array.isArray(v.mix) && v.mix.length === [...word].length && [...v.mix].sort((a, b) => a - b).every((at, n) => at === n) && Array.isArray(v.built) && v.built.every((n) => v.mix.includes(n)) && new Set(v.built).size === v.built.length;
// The word asked for in "listen": they come in the order of `words`.
const asked = (round) => round.words.find((id) => !round.done.includes(id)) ?? null;

export const def = {
  id: "picturewords",
  words,
  initial: () => ({ mode: "look", theme: "animals", lang: "en", both: true, caps: false, hide: true, at: "cat", round: dealRound("animals", SIZE), spell: { mix: mixLetters("cat"), built: [] } }),
  check: (s) => (fields.check(s) && all.includes(s.at) && isRound(s.round) && isSpell(s.spell, wordOf(s, s.at)) ? s : null),
  reduce(s, action, value) {
    const { round, spell } = s;
    switch (action) {
      case "theme": { const next = fields.put(s, action, value); return next === s ? s : { ...open(next, idsOf(value)[0]), round: dealRound(value, SIZE) }; }
      case "lang": { const next = fields.put(s, action, value); return next === s ? s : { ...next, spell: spelled(next) }; }
      case "at": return all.includes(value) && value !== s.at ? open(s, value) : s;
      case "next": case "prev": {
        const list = idsOf(s.theme);
        const n = Math.max(0, list.indexOf(s.at)) + (action === "next" ? 1 : -1);
        return open(s, list[(n + list.length) % list.length]);
      }
      case "deal": return { ...s, round: dealRound(s.theme, SIZE) };
      // "Listen": a picture is the answer. "Match": a picture waits for its word.
      case "find": {
        if (!round.ids.includes(value) || round.done.includes(value)) return s;
        return { ...s, round: value === asked(round) ? { ...round, done: [...round.done, value], missed: null } : { ...round, missed: value, tries: round.tries + 1 } };
      }
      case "pick": return round.ids.includes(value) && !round.done.includes(value) ? { ...s, round: { ...round, picked: round.picked === value ? null : value, missed: null } } : s;
      case "word": {
        if (!round.picked || !round.ids.includes(value) || round.done.includes(value)) return s;
        return { ...s, round: value === round.picked ? { ...round, done: [...round.done, value], picked: null, missed: null } : { ...round, missed: value, tries: round.tries + 1 } };
      }
      case "put": return spell.mix.includes(value) && !spell.built.includes(value) ? { ...s, spell: { ...spell, built: [...spell.built, value] } } : s;
      case "take": return spell.built.includes(value) ? { ...s, spell: { ...spell, built: spell.built.slice(0, spell.built.indexOf(value)) } } : s;
      case "back": return spell.built.length ? { ...s, spell: { ...spell, built: spell.built.slice(0, -1) } } : s;
      case "again": return { ...s, spell: spelled(s) };
      // Keeps what is right so far and adds the next letter.
      case "hint": {
        const word = [...wordOf(s, s.at)];
        let good = 0;
        while (good < spell.built.length && word[spell.built[good]] === word[good]) good += 1;
        if (good === word.length) return s;
        const kept = spell.built.slice(0, good);
        return { ...s, spell: { ...spell, built: [...kept, spell.mix.find((n) => !kept.includes(n) && word[n] === word[good])] } };
      }
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => {
    const single = s.mode === "look" || s.mode === "spell";
    return [
      ...fields.controls(s, w, ["mode", "theme"]),
      single && { id: "prev", type: "button", label: w("prev"), icon: PiArrowLeftBold }, single && { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true },
      !single && { id: "deal", type: "button", label: w("deal"), icon: PiShuffleBold, main: true },
      ...(s.mode === "spell" ? [{ id: "hint", type: "button", label: w("hint"), icon: PiLightbulbBold }, { id: "back", type: "button", label: w("back"), icon: PiBackspaceBold, disabled: !s.spell.built.length }, { id: "again", type: "button", label: w("again"), icon: PiShuffleBold }] : []),
      ...fields.controls(s, w, ["lang", s.mode === "listen" && "hide", s.mode !== "match" && "both", "caps"]),
    ];
  },
};

// --- The drawings ---------------------------------------------------------
function Shape({ of: [kind, ...v] }) {
  const turn = (a, x, y) => (a ? `rotate(${a} ${x} ${y})` : undefined);
  if (kind === "c") return <circle cx={v[0]} cy={v[1]} r={v[2]} fill={v[3]} />;
  if (kind === "ring") return <circle cx={v[0]} cy={v[1]} r={v[2]} fill="none" stroke={v[3]} strokeWidth={v[4]} />;
  if (kind === "e") return <ellipse cx={v[0]} cy={v[1]} rx={v[2]} ry={v[3]} fill={v[4]} transform={turn(v[5], v[0], v[1])} />;
  if (kind === "r") return <rect x={v[0]} y={v[1]} width={v[2]} height={v[3]} rx={v[4]} fill={v[5]} transform={turn(v[6], v[0] + v[2] / 2, v[1] + v[3] / 2)} />;
  if (kind === "p") return <path d={v[0]} fill={v[1]} />;
  if (kind === "l") return <path d={v[0]} fill="none" stroke={v[1]} strokeWidth={v[2]} strokeLinecap="round" strokeLinejoin="round" />;
  if (kind === "t") return <text x={v[0]} y={v[1]} style={{ fontSize: v[2], fontWeight: 700, fill: v[4] }} textAnchor="middle">{v[3]}</text>;
  const move = { m: () => ["translate(100 0) scale(-1 1)", v[0]], g: () => [`rotate(${v[0]} 50 50)`, v[1]], at: () => [`translate(${v[0]} ${v[1]})`, v[2]] }[kind]();
  return <g transform={move[0]}>{move[1].map((one, n) => <Shape key={n} of={one} />)}</g>;
}
export const Picture = memo(function Picture({ id }) {
  return <svg viewBox="-3 -3 106 106" className="lab-nh-pic" aria-hidden="true">{pictures[id].draw.map((one, n) => <Shape key={n} of={one} />)}</svg>;
});

export default function Picturewords() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const voices = { tr: useVoice("tr-TR"), en: useVoice("en-GB") };
  const say = (id, lang = s.lang) => voices[lang] === "ready" && speak(pictures[id][lang], lang === "tr" ? "tr-TR" : "en-GB", { rate: 0.8 });
  const show = (text, lang = s.lang) => (s.caps ? text.toLocaleUpperCase(lang) : text);
  const other = s.lang === "tr" ? "en" : "tr";
  const { round, spell } = s;
  const target = asked(round);
  const over = round.done.length === round.ids.length;
  const mute = voices[s.lang] !== "ready";
  const written = !s.hide || mute;
  const press = (action, id, right) => {
    if (watching) return;
    act(action, id);
    if (right === true) playEffect("correct");
  };
  const Say = ({ id, lang, big }) => voices[lang] === "ready" && <button type="button" className="icon-button lab-nh-say" data-big={big || undefined} aria-label={w(lang === "tr" ? "sayTr" : "sayEn")} title={w(lang === "tr" ? "sayTr" : "sayEn")} onClick={() => say(id, lang)}><PiSpeakerHighBold aria-hidden="true" /></button>;

  const Result = () => <p className="lab-nh-status" role="status" data-tone="good"><PiCheckCircleFill aria-hidden="true" /><b>{w("done")}</b><span>{round.tries ? w("tries", { n: round.tries }) : w("first")}</span></p>;
  const Wrong = () => <em data-bad=""><PiXCircleFill aria-hidden="true" />{w("wrong")}</em>;
  let body;
  if (s.mode === "look") {
    body = (
      <div className="lab-nh-look">
        <div className="lab-nh-card" data-theme={pictures[s.at].theme}>
          <button type="button" className="lab-nh-big" aria-label={`${w("hear")}: ${wordOf(s, s.at)}`} onClick={() => say(s.at)}><Picture key={s.at} id={s.at} /></button>
          <p className="lab-nh-word" lang={s.lang}><Say id={s.at} lang={s.lang} /><b>{show(s.lang === "en" ? withArticle(s.at) : pictures[s.at].tr)}</b></p>
          {s.both && <p className="lab-nh-word" data-second="" lang={other}><Say id={s.at} lang={other} /><span>{show(pictures[s.at][other], other)}</span></p>}
        </div>
        <div className="lab-nh-thumbs">
          {idsOf(s.theme).map((id) => <button key={id} type="button" aria-pressed={id === s.at} aria-label={wordOf(s, id)} title={wordOf(s, id)} disabled={watching} onClick={() => { act("at", id); say(id); }}><Picture id={id} /></button>)}
        </div>
      </div>
    );
  } else if (s.mode === "spell") {
    const letters = [...wordOf(s, s.at)];
    const full = spell.built.length === letters.length;
    const right = full && spell.built.every((n, at) => letters[n] === letters[at]);
    body = (
      <div className="lab-nh-card lab-nh-spell" data-theme={pictures[s.at].theme} style={{ "--n": Math.max(5, letters.length) }}>
        <div className="lab-nh-big"><Picture key={s.at} id={s.at} /></div>
        <p className="lab-nh-word" data-second=""><Say id={s.at} lang={s.lang} />{s.both && <span lang={other}>{show(pictures[s.at][other], other)}</span>}</p>
        <div className="lab-nh-slots" data-result={full ? (right ? "good" : "bad") : undefined} lang={s.lang}>
          {letters.map((_, n) => (spell.built[n] === undefined ? <i key={n} aria-label={w("empty")} role="img" /> : <button key={n} type="button" disabled={right || watching} onClick={() => act("take", spell.built[n])}>{show(letters[spell.built[n]])}</button>))}
        </div>
        {right ? <p className="lab-nh-status" role="status" data-tone="good"><PiCheckCircleFill aria-hidden="true" /><b>{w("good")}</b></p> : (
          <>
            <div className="lab-nh-tiles" lang={s.lang}>{spell.mix.map((n) => <button key={n} type="button" disabled={spell.built.includes(n) || watching} onClick={() => press("put", n, spell.built.length === letters.length - 1 && [...spell.built, n].every((m, at) => letters[m] === letters[at]))}>{show(letters[n])}</button>)}</div>
            <p className="lab-nh-status" role="status" data-tone={full ? "bad" : undefined}>{w(full ? "bad" : "letters")}</p>
          </>
        )}
      </div>
    );
  } else {
    const listen = s.mode === "listen";
    body = (
      <>
        {over ? <Result /> : (
          <div className="lab-nh-ask" role="status">
            {listen ? (
              <>
                <span>{w("findIt")}</span>
                {!mute && <button type="button" className="primary-button" onClick={() => say(target)}><PiSpeakerHighBold aria-hidden="true" />{w("hear")}</button>}
                {written && <b lang={s.lang}>{show(wordOf(s, target))}</b>}
                {s.both && written && <small lang={other}>{show(pictures[target][other], other)}</small>}
              </>
            ) : <span>{w(round.picked ? "pickWord" : "pickOne")}</span>}
            {round.missed && <Wrong />}
          </div>
        )}
        <div className="lab-nh-grid">
          {round.ids.map((id, n) => {
            const done = round.done.includes(id);
            return (
              <button key={id} type="button" aria-label={done ? wordOf(s, id) : w("picture", { n: n + 1 })} aria-pressed={round.picked === id} data-done={done || undefined} data-miss={(listen && round.missed === id) || undefined} data-theme={pictures[id].theme} disabled={watching}
                onClick={() => (done ? say(id) : press(listen ? "find" : "pick", id, listen && id === target))}>
                <Picture id={id} />
                {done && <span lang={s.lang}>{show(wordOf(s, id))}</span>}
              </button>
            );
          })}
        </div>
        {!listen && !over && <div className="lab-nh-words" lang={s.lang}>{round.words.filter((id) => !round.done.includes(id)).map((id) => <button key={id} type="button" data-miss={round.missed === id || undefined} disabled={!round.picked || watching} onClick={() => { press("word", id, id === round.picked); say(id); }}>{show(wordOf(s, id))}</button>)}</div>}
      </>
    );
  }
  return (
    <Lab tool={tool} more={["both", "caps", "lang"]} note={w("note")} title={wordOf(s, s.at)} hint={mute && voices[s.lang] !== "none" ? w("noVoice", { l: w(s.lang).toLocaleLowerCase(tool.lang) }) : undefined}>
      <div className="lab-nh-words-tool">{body}</div>
    </Lab>
  );
}
