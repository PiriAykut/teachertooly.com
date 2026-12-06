import PropTypes from "prop-types";
import { useEffect, useMemo, useState } from "react";
import { PiArrowRightBold, PiEyeBold, PiPencilSimpleBold, PiPlayFill } from "react-icons/pi";
import { useI18n } from "../i18n";
import { usePlan } from "../account";
import { ProNote } from "../components/Account";
import WordListEditor from "../components/space/WordListEditor";
import { alphabetFor, cleanWord, lettersOf, loadSaved, parseLines, save, shuffled, upper } from "../utils/words";
import { useShare } from "../pair";

// Hangman from the teacher's own words, with an optional clue after a colon. The class
// guesses letters on the big keyboard; six wrong guesses and the drawing is complete.

const storageKey = "ftt-hangman";
const LIVES = 6;

// The drawing: the gallows is always there, then one part per wrong guess.
const Drawing = ({ wrong }) => (
  <svg viewBox="0 0 120 130" className="hm-drawing" aria-hidden="true">
    <g className="hm-gallows">
      <path d="M10 124h60M30 124V8h50v16" />
    </g>
    <g className="hm-figure">
      {wrong > 0 && <circle cx="80" cy="35" r="11" />}
      {wrong > 1 && <path d="M80 46v36" />}
      {wrong > 2 && <path d="M80 56l-15 14" />}
      {wrong > 3 && <path d="M80 56l15 14" />}
      {wrong > 4 && <path d="M80 82l-13 22" />}
      {wrong > 5 && <path d="M80 82l13 22" />}
    </g>
  </svg>
);

export default function Hangman() {
  const { t, lang } = useI18n();
  const [saved] = useState(() => loadSaved(storageKey));
  const [text, setText] = useState(saved.text ?? "");
  const [editing, setEditing] = useState(!saved.text);
  const [order, setOrder] = useState(saved.order ?? []);
  const [round, setRound] = useState(saved.round ?? 0);
  const [guessed, setGuessed] = useState(saved.guessed ?? []);
  const [score, setScore] = useState(saved.score ?? { won: 0, lost: 0 });
  const [gaveUp, setGaveUp] = useState(false);
  useShare("tool:hangman", { text, editing, order, round, guessed, score, gaveUp }, { text: setText, editing: setEditing, order: setOrder, round: setRound, guessed: setGuessed, score: setScore, gaveUp: setGaveUp });

  // Each entry keeps its spaces, so "ice cream" shows as two words to guess.
  const { wordLimit } = usePlan();
  const allEntries = useMemo(() => parseLines(text).map(({ front, back }) => {
    const words = front.split(/\s+/).map((part) => cleanWord(part, lang)).filter(Boolean);
    return { words: words.map(lettersOf), clue: back };
  }).filter((entry) => entry.words.flat().length >= 2), [text, lang]);
  const entries = useMemo(() => (wordLimit ? allEntries.slice(0, wordLimit) : allEntries), [allEntries, wordLimit]);

  useEffect(() => save(storageKey, { text, order, round, guessed, score }), [text, order, round, guessed, score]);

  const begin = () => {
    setOrder(shuffled(entries.map((_, i) => i)));
    setRound(0);
    setGuessed([]);
    setGaveUp(false);
    setScore({ won: 0, lost: 0 });
    setEditing(false);
  };

  const entry = entries[order[round] ?? -1];
  if (editing || !entry) {
    return (
      <div className="tool-stack">
        <WordListEditor value={text} onChange={setText} count={entries.length} ready={entries.length >= 1} secret
          label={t("hm.label")} placeholder={t("hm.placeholder")} hint={t("hm.hint")}
          submitLabel={t("hm.make")} SubmitIcon={PiPlayFill} onSubmit={begin} />
        <ProNote total={allEntries.length} />
      </div>
    );
  }

  const letters = entry.words.flat();
  const wrong = guessed.filter((letter) => !letters.includes(letter)).length;
  const won = letters.every((letter) => guessed.includes(letter));
  const lost = !won && (wrong >= LIVES || gaveUp);
  const over = won || lost;
  // The language's alphabet, plus any letters of this word it doesn't have.
  const alphabet = alphabetFor(lang);
  const keys = [...alphabet, ...[...new Set(letters)].filter((letter) => !alphabet.includes(letter))];
  const answer = entry.words.map((word) => word.join("")).join(" ");

  const guess = (letter) => {
    if (over || guessed.includes(letter)) return;
    const next = [...guessed, letter];
    setGuessed(next);
    const nowWon = letters.every((l) => next.includes(l));
    const nowWrong = next.filter((l) => !letters.includes(l)).length;
    if (nowWon) setScore((s) => ({ ...s, won: s.won + 1 }));
    else if (nowWrong >= LIVES) setScore((s) => ({ ...s, lost: s.lost + 1 }));
  };
  const next = () => {
    if (round + 1 >= order.length) {
      // Every word has been played: shuffle them for another go.
      setOrder(shuffled(entries.map((_, i) => i)));
      setRound(0);
    } else {
      setRound(round + 1);
    }
    setGuessed([]);
    setGaveUp(false);
  };

  return (
    <div className="tool-stack" onKeyDown={(event) => {
      if (event.target.closest("textarea, input") || event.ctrlKey || event.metaKey || event.altKey) return;
      const letter = upper(event.key, lang);
      if (keys.includes(letter)) guess(letter);
    }}>
      <div className="hm-top">
        <Drawing wrong={lost ? LIVES : wrong} />
        <div className="hm-info">
          <p className="hm-status" data-state={won ? "won" : lost ? "lost" : undefined} role="status">
            {won ? t("hm.won") : lost ? t("hm.lost", { word: answer }) : t("hm.lives", { n: LIVES - wrong })}
          </p>
          {entry.clue && <p className="hm-clue"><b>{t("hm.clue")}:</b> {entry.clue}</p>}
          <p className="tool-hint">{t("hm.progress", { n: round + 1, total: order.length })} · {t("hm.score", score)}</p>
        </div>
      </div>
      <div className="hm-word" aria-label={over ? answer : undefined}>
        {entry.words.map((word, w) => (
          <span key={w} className="hm-part">
            {word.map((letter, i) => {
              const shown = guessed.includes(letter) || over;
              return (
                <span key={i} className="hm-letter" data-shown={shown} data-missed={over && !guessed.includes(letter)}>
                  {shown ? letter : " "}
                </span>
              );
            })}
          </span>
        ))}
      </div>
      <div className="hm-keys" role="group" aria-label={t("hm.letters")}>
        {keys.map((letter) => {
          const used = guessed.includes(letter);
          return (
            <button key={letter} type="button" className="hm-key" disabled={used || over}
              data-result={used ? (letters.includes(letter) ? "hit" : "miss") : undefined} onClick={() => guess(letter)}>
              {letter}
            </button>
          );
        })}
      </div>
      <div className="tool-actions">
        <button type="button" className={over ? "primary-button" : "secondary-button"} onClick={next}>
          <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
          {t("hm.next")}
        </button>
        {!over && (
          <button type="button" className="secondary-button" onClick={() => {
            setGaveUp(true);
            setScore((s) => ({ ...s, lost: s.lost + 1 }));
          }}>
            <PiEyeBold aria-hidden="true" />
            {t("hm.giveUp")}
          </button>
        )}
        <button type="button" className="secondary-button px-3" aria-label={t("list.edit")} title={t("list.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

Drawing.propTypes = { wrong: PropTypes.number.isRequired };
