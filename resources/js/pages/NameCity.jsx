import { useEffect, useRef, useState } from "react";
import { PiArrowClockwiseBold, PiHandPalmBold, PiPencilSimpleBold, PiPlayFill, PiShuffleBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { alphabetFor, loadSaved, save } from "../utils/words";
import { playEffect } from "../utils/sounds";
import { useShare } from "../pair";

// İsim-Şehir (Stop): a letter is drawn, the clock starts, and everyone writes a word for each
// category on paper. The board shows the letter, the categories and the time; marking is on
// paper (usually 10 for a unique answer, 5 for one someone else also wrote).

const storageKey = "ftt-namecity";
const durations = [60, 90, 120, 180];
// Letters that start almost no words in the language, left out of the draw.
const skipped = { tr: "ĞJ", en: "QXZ", es: "ÑKWXY", de: "QXY", fr: "KQWXYZ", pt: "KWXY", id: "QXVZ", ru: "ЁЪЫЬЙ" };

export default function NameCity() {
  const { t, lang } = useI18n();
  const [saved] = useState(() => loadSaved(storageKey));
  const [text, setText] = useState(saved.text ?? t("nc.defaults"));
  const [seconds, setSeconds] = useState(saved.seconds ?? 90);
  const [editing, setEditing] = useState(false);
  const [used, setUsed] = useState(saved.used ?? []);
  const [letter, setLetter] = useState(saved.letter ?? null);
  const [rolling, setRolling] = useState(false);
  const [ends, setEnds] = useState(null);
  const [left, setLeft] = useState(null);
  const roll = useRef(null);
  useShare("tool:namecity", { text, seconds, editing, used, letter, ends, left: ends ? null : left }, { text: setText, seconds: setSeconds, editing: setEditing, used: setUsed, letter: setLetter, ends: setEnds, left: setLeft });

  const categories = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const pool = alphabetFor(lang).filter((l) => !(skipped[lang] ?? "").includes(l));
  const fresh = pool.filter((l) => !used.includes(l));

  useEffect(() => save(storageKey, { text, seconds, used, letter }), [text, seconds, used, letter]);

  // The countdown, and a sound when time is up.
  useEffect(() => {
    if (!ends) return undefined;
    const tick = () => {
      const rest = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
      setLeft(rest);
      if (rest === 0) {
        setEnds(null);
        playEffect("timeup");
      }
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [ends]);
  useEffect(() => () => clearInterval(roll.current), []);

  const draw = () => {
    if (rolling || !fresh.length) return;
    const chosen = fresh[Math.floor(Math.random() * fresh.length)];
    setRolling(true);
    setEnds(null);
    setLeft(null);
    // Letters flick past for a moment before the chosen one stays.
    let steps = 0;
    roll.current = setInterval(() => {
      steps += 1;
      setLetter(pool[Math.floor(Math.random() * pool.length)]);
      if (steps >= 14) {
        clearInterval(roll.current);
        setLetter(chosen);
        setUsed((list) => [...list, chosen]);
        setRolling(false);
        setEnds(Date.now() + seconds * 1000);
        playEffect("attention");
      }
    }, 70);
  };
  const stop = () => {
    setEnds(null);
    setLeft(0);
    playEffect("timeup");
  };
  const clock = left === null ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
    : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  if (editing) {
    return (
      <form className="tool-stack" onSubmit={(event) => { event.preventDefault(); setEditing(false); }}>
        <label className="tool-stack">
          <span className="field-label">{t("nc.categories")}</span>
          <textarea className="tool-input word-list-input" value={text} spellCheck={false} onChange={(event) => setText(event.target.value)} />
        </label>
        <p className="tool-hint">{t("nc.categoriesHint")}</p>
        <button className="primary-button" disabled={!categories.length}>{t("nc.done")}</button>
      </form>
    );
  }

  return (
    <div className="tool-stack">
      <div className="nc-top">
        <button type="button" className="nc-letter" data-rolling={rolling} disabled={rolling || !fresh.length} onClick={draw}
          aria-label={t("nc.draw")}>
          {letter ?? "?"}
        </button>
        <div className="nc-side">
          <p className="nc-clock" data-state={left === 0 ? "up" : ends ? "running" : undefined} role="timer">
            {left === 0 ? t("nc.timeUp") : clock}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="primary-button nc-draw" disabled={rolling || !fresh.length} onClick={draw}>
              {letter ? <PiShuffleBold aria-hidden="true" /> : <PiPlayFill aria-hidden="true" />}
              {letter ? t("nc.newLetter") : t("nc.draw")}
            </button>
            {ends && (
              <button type="button" className="secondary-button nc-draw" onClick={stop}>
                <PiHandPalmBold aria-hidden="true" />
                {t("nc.stop")}
              </button>
            )}
          </div>
          {!fresh.length && <p className="tool-hint">{t("nc.allUsed")}</p>}
        </div>
      </div>

      <ul className="nc-cats">
        {categories.map((category) => (
          <li key={category}>
            <span>{category}</span>
            {letter && !rolling && <b aria-hidden="true">{letter}…</b>}
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-2">
        <span className="field-label">{t("nc.time")}</span>
        {durations.map((n) => (
          <button key={n} type="button" className="chip" aria-pressed={seconds === n} disabled={Boolean(ends)} onClick={() => setSeconds(n)}>
            {n < 120 ? t("nc.seconds", { n }) : t("nc.minutes", { n: n / 60 })}
          </button>
        ))}
      </div>

      {used.length > 0 && (
        <p className="nc-used"><span>{t("nc.used")}</span>{used.map((l) => <b key={l}>{l}</b>)}</p>
      )}
      <p className="tool-hint">{t("nc.scoring")}</p>

      <div className="tool-actions">
        <button type="button" className="secondary-button" disabled={rolling} onClick={() => { setUsed([]); setLetter(null); setEnds(null); setLeft(null); }}>
          <PiArrowClockwiseBold aria-hidden="true" />
          {t("nc.reset")}
        </button>
        <button type="button" className="secondary-button" disabled={Boolean(ends)} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
          {t("nc.edit")}
        </button>
      </div>
    </div>
  );
}
