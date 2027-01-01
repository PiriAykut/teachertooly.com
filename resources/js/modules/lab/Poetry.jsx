/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newhumanities.css";
import { useEffect, useState } from "react";
import { PiArrowCounterClockwiseBold, PiPencilSimpleBold } from "react-icons/pi";
import { stillness, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { cleanText, cutsOf, findPause, fits, metreOf, MOST_LINES, patternName, pausesFor, poemIds, poems, readLines, rhymeOf, schemeOf } from "./poetry.logic";
import { flag, settings } from "./science.logic";
import { Facts, Lab } from "./scienceParts";

const words = {
  poem: ["Şiir", "Poem"], karacaoglan: ["Karacaoğlan: Koşma", "Karacaoğlan: Koşma (Turkish)"], elif: ["Karacaoğlan: Elif", "Karacaoğlan: Elif (Turkish)"], mani: ["Mani: Börülce", "Folk Mani (Turkish)"], school: ["Mani: Okul", "School Mani (Turkish)"], sea: ["Deniz (Zengin Kafiye)", "The Sea (Turkish)"], free: ["Serbest Şiir", "Free Verse (Turkish)"], star: ["Twinkle, Twinkle (İngilizce)", "Twinkle, Twinkle"], wind: ["Who Has Seen The Wind? (İngilizce)", "Who Has Seen The Wind?"], own: ["Kendi Şiirim", "My Own Poem"],
  "by.karacaoglan": ["Karacaoğlan, 17. yüzyıl", "Karacaoğlan, 17th century"], "by.elif": ["Karacaoğlan, 17. yüzyıl", "Karacaoğlan, 17th century"], "by.mani": ["Anonim mani", "Anonymous folk verse"], "by.school": ["TeacherTooly için yazıldı", "Written for TeacherTooly"], "by.sea": ["TeacherTooly için yazıldı", "Written for TeacherTooly"], "by.free": ["TeacherTooly için yazıldı", "Written for TeacherTooly"], "by.star": ["Jane Taylor, 1806", "Jane Taylor, 1806"], "by.wind": ["Christina Rossetti, 1872", "Christina Rossetti, 1872"], "by.own": ["Sizin metniniz", "Your own text"],
  syllables: ["Heceleri Göster", "Show Syllables"], pauses: ["Durakları Göster", "Show Pauses"], rhyme: ["Kafiyeyi Göster", "Show Rhymes"], pause: ["Durak", "Pause"], auto: ["Kendisi Bulsun", "Find It"],
  edit: ["Şiiri Yaz", "Write The Poem"], text: ["Dizeler (her satıra bir dize)", "Lines of the poem, one on each line"], lang: ["Şiirin Dili", "Language Of The Poem"], tr: ["Türkçe", "Turkish"], en: ["İngilizce", "English"], back: ["Kendi Bulduğuna Dön", "Back To What It Found"],
  metre: ["Hece Ölçüsü", "Syllables In A Line"], free2: ["Serbest", "Free Verse"], pauseIs: ["Durak", "Pause"], noPause: ["Ortak durak yok", "No common pause"], scheme: ["Kafiye Düzeni", "Rhyme Scheme"], hidden: ["?", "?"], none: ["Kafiye yok", "No rhyme"],
  maniType: ["Mani Tipi", "Mani"], cross: ["Çapraz", "Alternate"], wrapped: ["Sarma", "Enclosed"], straight: ["Düz", "Couplets"], kosma: ["Düz (Koşma Tipi)", "Koşma"], ballad: ["Koşmanın İlk Dörtlüğü", "Ballad"],
  yarim: ["Yarım Kafiye", "Half Rhyme (1 Sound)"], tam: ["Tam Kafiye", "Full Rhyme (2 Sounds)"], zengin: ["Zengin Kafiye", "Rich Rhyme (3+ Sounds)"], tunc: ["Tunç Kafiye", "Rich Rhyme (A Whole Word)"], onlyRedif: ["Yalnız Redif", "Only Repeated Words Or Suffixes"], redif: ["Redif", "Repeated Ending (Redif)"],
  redifSize: ["Redif Harf Sayısı ({l})", "Letters Of Redif ({l})"], letter: ["{n}. dizenin kafiye harfi: {l}. Değiştirmek için dokunun.", "Rhyme letter of line {n}: {l}. Tap to change it."], count: ["{n}. dizeyi say: {c} hece", "Count line {n}: {c} syllables"], odd: ["Ölçüye uymuyor", "Does not fit the metre"],
  hint: ["Hece sayısına dokununca dize hece hece sayılır; kafiye harfine dokunarak düzeni değiştirebilirsiniz.", "Tap a number to count that line aloud together; tap a rhyme letter to change the scheme."], empty: ["Ayarlardan “Şiiri Yaz” düğmesiyle dizeleri yazın.", "Write some lines with “Write The Poem”."],
  hintEn: ["İngilizcede hece sayısı tahmindir; düzeltmek için heceleri çizgiyle ayırın: won-der.", "Syllables of English are an estimate; to correct one, put lines in the word: won-der."],
  note: ["Hece sayısı ünlü sayısından bulunur ve kesindir. Redif önerisi, yinelenen sözcüklere ve yaygın eklere bakar; ekin görevini bilemez, bu yüzden harf sayısını siz düzeltebilirsiniz. Uzun ünlüler (â, î, û) iki ses sayılır. Aruz ölçüsü ve ulama incelenmez. Karacaoğlan dizelerinin başka söyleyişleri de vardır.", "Turkish syllables are counted by their vowels, which is exact. Repeated endings (redif) are suggested from repeated words and common suffixes and can be corrected. Half, full and rich rhyme are the terms of Turkish schools: 1, 2, 3 or more shared sounds. Karacaoğlan's lines are also sung in other versions."],
};
const LETTERS = "abcdef";
const fields = settings({ syllables: flag, pauses: flag, rhyme: flag });
const start = (poem) => ({ poem, lang: poems[poem].lang, text: poems[poem].text, pause: "auto", scheme: null, redif: {} });
const goodRedif = (v) => v && typeof v === "object" && !Array.isArray(v) && Object.entries(v).every(([key, n]) => /^[a-z]$/.test(key) && Number.isInteger(n) && n >= 0 && n <= 30);

// Everything the screen and the controls show, worked out from the text.
function study(s) {
  const lines = readLines(s.text, s.lang);
  const metre = metreOf(lines);
  const found = metre ? findPause(lines, metre) : null;
  const pause = s.pause === "auto" || !pausesFor(metre).includes(s.pause) ? found : s.pause;
  const own = s.poem === "own" ? {} : poems[s.poem];
  const scheme = s.scheme ?? own.scheme ?? schemeOf(lines, s.lang);
  const groups = [...new Set(scheme)].map((letter) => {
    const at = lines.map((_, n) => n).filter((n) => scheme[n] === letter);
    if (at.length < 2) return null;
    const made = s.lang === "tr" ? rhymeOf(at.map((n) => lines[n].text), s.lang, s.redif[letter] ?? own.redif?.[letter] ?? null) : null;
    return { letter, at, made };
  }).filter(Boolean);
  return { lines, metre, pause, scheme, groups };
}

export const def = {
  id: "poetry",
  words,
  initial: (lang) => ({ ...start(lang === "tr" ? "karacaoglan" : "star"), syllables: true, pauses: true, rhyme: true }),
  check: (s) => (fields.check(s) && (s.poem === "own" || poemIds.includes(s.poem)) && ["tr", "en"].includes(s.lang) && typeof s.text === "string" && cleanText(s.text) === s.text && typeof s.pause === "string" && /^(auto|\d+(\+\d+)+)$/.test(s.pause)
    && (s.scheme === null || (typeof s.scheme === "string" && /^[a-z]*$/.test(s.scheme) && s.scheme.length === readLines(s.text, s.lang).length)) && goodRedif(s.redif) ? s : null),
  reduce(s, action, value) {
    const [name, letter] = action.split(":");
    if (name === "redif" && /^[a-z]$/.test(letter ?? "") && Number.isInteger(value) && value >= 0 && value <= 30) return { ...s, redif: { ...s.redif, [letter]: value } };
    switch (action) {
      // The teacher's own poem starts from the one that is open, to be written over.
      case "poem": return value === s.poem ? s : value === "own" ? { ...s, poem: "own", scheme: study(s).scheme } : poemIds.includes(value) ? { ...s, ...start(value) } : s;
      case "text": {
        const text = cleanText(value);
        return text === s.text ? s : { ...s, poem: "own", text, scheme: null, redif: {} };
      }
      case "lang": return ["tr", "en"].includes(value) && value !== s.lang ? { ...s, poem: "own", lang: value, scheme: null, redif: {} } : s;
      case "pause": return typeof value === "string" && /^(auto|\d+(\+\d+)+)$/.test(value) && value !== s.pause ? { ...s, pause: value } : s;
      case "letter": {
        const { scheme } = study(s);
        if (!scheme[value]) return s;
        const next = LETTERS[(LETTERS.indexOf(scheme[value]) + 1) % LETTERS.length];
        return { ...s, scheme: scheme.slice(0, value) + next + scheme.slice(value + 1), redif: {} };
      }
      case "back": return s.scheme === null && !Object.keys(s.redif).length ? s : { ...s, scheme: null, redif: {} };
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const { metre, groups } = study(s);
    const choices = pausesFor(metre);
    return [
      { id: "poem", type: "choice", label: w("poem"), value: s.poem, options: [...[...poemIds].sort((a, b) => (poems[b].lang === w.lang) - (poems[a].lang === w.lang)), "own"].map((id) => ({ id, label: w(id) })) },
      ...fields.controls(s, w, ["syllables", s.lang === "tr" && "pauses", "rhyme"]),
      s.lang === "tr" && choices.length > 0 && { id: "pause", type: "choice", label: w("pause"), value: choices.includes(s.pause) ? s.pause : "auto", options: [{ id: "auto", label: w("auto") }, ...choices.map((id) => ({ id, label: id }))] },
      s.poem === "own" && { id: "lang", type: "choice", label: w("lang"), value: s.lang, options: ["tr", "en"].map((id) => ({ id, label: w(id) })) },
      ...(s.rhyme ? groups.filter(({ made }) => made).slice(0, 6).map(({ letter, made }) => ({ id: `redif:${letter}`, type: "step", label: w("redifSize", { l: letter.toUpperCase() }), value: Math.min(30, made.redifSize), min: 0, max: 30, step: 1 })) : []),
      { id: "back", type: "button", label: w("back"), icon: PiArrowCounterClockwiseBold, disabled: s.scheme === null && !Object.keys(s.redif).length },
    ];
  },
};

// Pieces of a syllable with and without a mark.
const pieces = (chars, markOf) => chars.reduce((out, { ch, at }) => {
  const mark = markOf(at);
  if (out.length && out[out.length - 1].mark === mark) out[out.length - 1].text += ch;
  else out.push({ mark, text: ch });
  return out;
}, []);

export default function Poetry() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const [editing, setEditing] = useState(false);
  const [beat, setBeat] = useState(null); // { line, n }: the syllable being counted
  const { lines, metre, pause, scheme, groups } = study(s);
  const showPause = s.lang === "tr" && s.pauses && pause;
  useEffect(() => {
    if (!beat) return undefined;
    const timer = setTimeout(() => setBeat(beat.n >= (lines[beat.line]?.count ?? 0) ? null : { ...beat, n: beat.n + 1 }), stillness() ? 700 : 420);
    return () => clearTimeout(timer);
  }, [beat, lines]);
  const color = (letter) => { const at = groups.findIndex((one) => one.letter === letter); return at < 0 ? undefined : at % 6; };
  const cuts = showPause ? cutsOf(pause) : [];
  const names = [...new Set(lines.map((line) => line.stanza))].map((stanza) => patternName([...scheme].filter((_, n) => lines[n]?.stanza === stanza).join("")));
  const name = names.length && names.every((one) => one === names[0]) ? names[0] : null;

  const Line = ({ n }) => {
    const line = lines[n];
    const group = groups.find((one) => one.letter === scheme[n]);
    const marks = s.rhyme && group?.made ? group.made.marks[group.at.indexOf(n)] : null;
    const markOf = (at) => (marks?.rhyme.includes(at) ? "rhyme" : marks?.redif.includes(at) ? "redif" : undefined);
    let at = 0;
    let syllable = 0;
    return (
      <span className="lab-nh-verse" lang={s.lang}>
        {line.words.map((word, k) => {
          const before = syllable;
          const cut = k > 0 && cuts.includes(before);
          const parts = word.parts.map((part) => {
            const chars = [...part].map((ch) => { const one = { ch, at }; at += 1; return one; });
            if (s.lang === "en" && word.parts.length > 1) at += 1;
            syllable += word.parts.length > 1 ? 1 : word.n;
            return { chars, n: syllable };
          });
          at = [...line.words.slice(0, k + 1).map((one) => one.token).join(" ")].length + 1;
          return (
            <span key={k}>
              {cut && <i className="lab-nh-cut" aria-hidden="true" />}
              <span className="lab-nh-wordbox">{parts.map(({ chars, n: count }, m) => <span key={m} className="lab-nh-syl" data-show={s.syllables || undefined} data-tone={count % 2} data-beat={(beat?.line === n && beat.n <= count && beat.n > (parts[m - 1]?.n ?? before)) || undefined}>{pieces(chars, markOf).map((one, p) => <span key={p} data-mark={one.mark} data-hue={one.mark ? color(scheme[n]) : undefined}>{one.text}</span>)}</span>)}</span>{" "}
            </span>
          );
        })}
      </span>
    );
  };
  return (
    <Lab tool={tool} more={["pause", "lang", "back", ...groups.map(({ letter }) => `redif:${letter}`)]} note={w("note")} title={w(s.poem)} hint={lines.length ? w(s.lang === "en" ? "hintEn" : "hint") : undefined}
      top={(
        <>
          <button type="button" className="chip lab-nh-start" aria-expanded={editing} aria-pressed={editing} onClick={() => setEditing(!editing)}><PiPencilSimpleBold aria-hidden="true" />{w("edit")}</button>
          {editing && <div className="kit-card"><TextField area rows={6} label={w("text")} value={s.text} max={1600} onChange={(text) => act("text", text)} /></div>}
        </>
      )}>
      <div className="lab-nh-page">
        {!lines.length && <p className="kit-empty">{w("empty")}</p>}
        <ol>
          {lines.map((line, n) => {
            const bad = metre && line.count !== metre;
            return (
              <li key={n} data-gap={(n > 0 && lines[n - 1].stanza !== line.stanza) || undefined}>
                <Line n={n} />
                {showPause && line.count === metre && !fits(line, pause) && <em>{w("noPause")}</em>}
                {s.syllables && <button type="button" className="lab-nh-count" data-bad={bad || undefined} title={bad ? w("odd") : undefined} aria-label={w("count", { n: n + 1, c: line.count })} onClick={() => setBeat({ line: n, n: 1 })}>{beat?.line === n ? beat.n : line.count}</button>}
                {s.rhyme && <button type="button" className="lab-nh-letter" data-hue={color(scheme[n])} disabled={watching} aria-label={w("letter", { n: n + 1, l: scheme[n] })} onClick={() => act("letter", n)}>{scheme[n]}</button>}
              </li>
            );
          })}
        </ol>
        <p className="lab-nh-by">{w(`by.${s.poem}`)}</p>
      </div>
      {lines.length > 1 && (
        <>
          <Facts items={[
            { label: w("metre"), value: !s.syllables ? w("hidden") : metre ?? w("free2") },
            s.lang === "tr" && metre && { label: w("pauseIs"), value: !s.pauses ? w("hidden") : pause ?? w("noPause") },
            { label: w("scheme"), value: !s.rhyme ? w("hidden") : !groups.length ? w("none") : lines.length <= 12 ? `${scheme.replace(/(....)(?=.)/g, "$1 ")}${name ? ` · ${w(name)}` : ""}` : name ? w(name) : scheme },
          ]} />
          {s.rhyme && groups.some(({ made }) => made) && (
            <ul className="lab-nh-rhymes">
              {groups.filter(({ made }) => made).map(({ letter, made }) => (
                <li key={letter}><b className="lab-nh-letter" data-hue={color(letter)}>{letter}</b>
                  {made.sounds > 0 && <span><strong data-mark="rhyme" data-hue={color(letter)}>{made.letters}</strong> {w(made.tunc ? "tunc" : made.type)}</span>}
                  {!made.sounds && <span>{w(made.redif ? "onlyRedif" : "none")}</span>}
                  {made.redif && <span><strong data-mark="redif" data-hue={color(letter)}>{made.redif}</strong> {w("redif")}</span>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {lines.length >= MOST_LINES && <p className="tool-hint">{`${MOST_LINES} / ${MOST_LINES}`}</p>}
    </Lab>
  );
}
