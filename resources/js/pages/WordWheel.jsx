import { useEffect, useMemo, useRef, useState } from "react";
import { PiArrowRightBold, PiCheckFatBold, PiCoinsDuotone, PiEyeBold, PiPencilSimpleBold, PiPlayFill, PiUsersBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { usePlan } from "../account";
import { ProNote } from "../components/Account";
import WordListEditor from "../components/space/WordListEditor";
import { alphabetFor, cleanWord, lettersOf, loadSaved, parseLines, save, shuffled, upper } from "../utils/words";
import { useShare } from "../pair";

// Word Wheel: teams take turns to spin the wheel and call a consonant; every time it
// appears in the hidden phrase they earn the amount the wheel landed on. Vowels can be
// bought, "Bankrupt" empties the team's points and "Lose a turn" passes play on. The team
// that says the phrase gets a bonus. Phrases are the teacher's, with a category after a colon.

const storageKey = "ftt-wordwheel";
const VOWEL_PRICE = 200;
const SOLVE_BONUS = 500;
// The wheel, clockwise from the top. Numbers are points per letter.
const slices = [500, 200, 800, "bankrupt", 300, 600, 1000, "pass", 400, 250, 700, 150];
const SLICE = 360 / slices.length;
// Vowels where the language has a clear set; elsewhere every letter is called the same way.
const vowelSets = {
  tr: "AEIİOÖUÜ", en: "AEIOU", es: "AEIOUÁÉÍÓÚ", fr: "AEIOUYÀÂÉÈÊËÎÏÔÙÛ", pt: "AEIOUÁÂÃÉÊÍÓÔÕÚ", de: "AEIOUÄÖÜ",
  id: "AEIOU", ru: "АЕЁИОУЫЭЮЯ",
};
const teamHues = [217, 345, 150, 35];

// One slice of the wheel as an SVG path, from the centre out to radius 100.
const slicePath = (index) => {
  const start = ((index - 0.5) * SLICE - 90) * (Math.PI / 180);
  const end = ((index + 0.5) * SLICE - 90) * (Math.PI / 180);
  return `M0 0 L${100 * Math.cos(start)} ${100 * Math.sin(start)} A100 100 0 0 1 ${100 * Math.cos(end)} ${100 * Math.sin(end)} Z`;
};

export default function WordWheel() {
  const { t, lang } = useI18n();
  const [saved] = useState(() => loadSaved(storageKey));
  const [text, setText] = useState(saved.text ?? "");
  const [editing, setEditing] = useState(!saved.text);
  const [teamCount, setTeamCount] = useState(saved.teamCount ?? 2);
  const [scores, setScores] = useState(saved.scores ?? [0, 0]);
  const [order, setOrder] = useState(saved.order ?? []);
  const [round, setRound] = useState(saved.round ?? 0);
  const [called, setCalled] = useState(saved.called ?? []);
  const [turn, setTurn] = useState(saved.turn ?? 0);
  const [solved, setSolved] = useState(saved.solved ?? false);
  // spin: waiting for a spin · spinning · consonant: pick a consonant for `value` · vowel: pick a vowel
  const [phase, setPhase] = useState("spin");
  const [value, setValue] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [message, setMessage] = useState(null);
  const landing = useRef(null);
  useShare("tool:wordwheel", { text, editing, teamCount, scores, order, round, called, turn, solved, phase, value, rotation, message }, { text: setText, editing: setEditing, teamCount: setTeamCount, scores: setScores, order: setOrder, round: setRound, called: setCalled, turn: setTurn, solved: setSolved, phase: setPhase, value: setValue, rotation: setRotation, message: setMessage });

  const { wordLimit } = usePlan();
  const allPuzzles = useMemo(() => parseLines(text).map(({ front, back }) => ({
    words: front.split(/\s+/).map((part) => lettersOf(cleanWord(part, lang))).filter((word) => word.length),
    category: back,
  })).filter((puzzle) => puzzle.words.flat().length >= 2), [text, lang]);
  const puzzles = useMemo(() => (wordLimit ? allPuzzles.slice(0, wordLimit) : allPuzzles), [allPuzzles, wordLimit]);

  useEffect(() => save(storageKey, { text, teamCount, scores, order, round, called, turn, solved }),
    [text, teamCount, scores, order, round, called, turn, solved]);

  const vowels = vowelSets[lang] ? lettersOf(vowelSets[lang]) : [];
  const isVowel = (letter) => vowels.includes(letter);

  const begin = () => {
    setOrder(shuffled(puzzles.map((_, i) => i)));
    setRound(0);
    setCalled([]);
    setScores(Array(teamCount).fill(0));
    setTurn(0);
    setSolved(false);
    setPhase("spin");
    setMessage(null);
    setEditing(false);
  };

  const puzzle = puzzles[order[round] ?? -1];
  if (editing || !puzzle) {
    return (
      <div className="tool-stack">
        <WordListEditor value={text} onChange={setText} count={puzzles.length} ready={puzzles.length >= 1} secret
          label={t("ww.label")} placeholder={t("ww.placeholder")} hint={t("ww.hint")}
          submitLabel={t("ww.start")} SubmitIcon={PiPlayFill} onSubmit={begin}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="field-label inline-flex items-center gap-1.5"><PiUsersBold aria-hidden="true" />{t("ww.teams")}</span>
            {[2, 3, 4].map((n) => (
              <button key={n} type="button" className="chip" aria-pressed={teamCount === n} onClick={() => setTeamCount(n)}>{n}</button>
            ))}
          </div>
        </WordListEditor>
        <ProNote total={allPuzzles.length} />
      </div>
    );
  }

  const letters = puzzle.words.flat();
  // Letters that aren't in the alphabet (digits, rare signs) are shown from the start.
  const alphabet = alphabetFor(lang);
  const open = (letter) => called.includes(letter) || !alphabet.includes(letter) || solved;
  const complete = letters.every(open);
  const keys = alphabet;
  const team = (n) => t("ww.team", { n: n + 1 });
  const nextTurn = () => setTurn((current) => (current + 1) % teamCount);
  const addPoints = (who, points) => setScores((list) => list.map((score, i) => (i === who ? Math.max(0, score + points) : score)));

  const spin = () => {
    if (phase !== "spin" || solved) return;
    const index = Math.floor(Math.random() * slices.length);
    // Several full turns, then stop with the chosen slice under the pointer at the top.
    const jitter = (Math.random() - 0.5) * SLICE * 0.6;
    const target = rotation + 360 * 5 + ((360 - ((rotation + index * SLICE) % 360)) % 360) + jitter;
    landing.current = index;
    setMessage(null);
    setPhase("spinning");
    setRotation(target);
  };
  const landed = () => {
    if (landing.current === null) return;
    const slice = slices[landing.current];
    landing.current = null;
    if (slice === "bankrupt") {
      setScores((list) => list.map((score, i) => (i === turn ? 0 : score)));
      setMessage({ kind: "bad", text: t("ww.bankrupt") });
      nextTurn();
      setPhase("spin");
    } else if (slice === "pass") {
      setMessage({ kind: "bad", text: t("ww.pass") });
      nextTurn();
      setPhase("spin");
    } else {
      setValue(slice);
      setMessage({ kind: "info", text: t("ww.landed", { n: slice }) });
      setPhase("consonant");
    }
  };
  const call = (letter) => {
    if (called.includes(letter) || solved) return;
    const wanted = phase === "vowel" ? isVowel(letter) : phase === "consonant" && !isVowel(letter);
    if (!wanted) return;
    const count = letters.filter((l) => l === letter).length;
    setCalled((list) => [...list, letter]);
    if (count) {
      if (phase === "consonant") addPoints(turn, value * count);
      setMessage({ kind: "good", text: t("ww.found", { n: count, letter }) });
    } else {
      setMessage({ kind: "bad", text: t("ww.none", { letter }) });
      nextTurn();
    }
    setPhase("spin");
  };
  const buyVowel = () => {
    addPoints(turn, -VOWEL_PRICE);
    setMessage(null);
    setPhase("vowel");
  };
  const solve = () => {
    addPoints(turn, SOLVE_BONUS);
    setSolved(true);
    setMessage({ kind: "good", text: t("ww.solved", { team: team(turn), n: SOLVE_BONUS }) });
    setPhase("spin");
  };
  const reveal = () => {
    setSolved(true);
    setMessage(null);
    setPhase("spin");
  };
  const next = () => {
    if (round + 1 >= order.length) {
      setOrder(shuffled(puzzles.map((_, i) => i)));
      setRound(0);
    } else {
      setRound(round + 1);
    }
    setCalled([]);
    setSolved(false);
    setPhase("spin");
    setMessage(null);
    nextTurn();
  };
  const vowelsLeft = vowels.some((v) => letters.includes(v) && !called.includes(v));
  const consonantsLeft = letters.some((l) => alphabet.includes(l) && !isVowel(l) && !called.includes(l));

  return (
    <div className="tool-stack" onKeyDown={(event) => {
      if (event.target.closest("textarea, input") || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === " " && phase === "spin") { event.preventDefault(); spin(); return; }
      const letter = upper(event.key, lang);
      if (keys.includes(letter)) call(letter);
    }}>
      <ol className="ww-teams">
        {scores.slice(0, teamCount).map((score, i) => (
          <li key={i} className="ww-team" data-turn={i === turn && !solved} style={{ "--hue": teamHues[i] }}>
            <span>{team(i)}</span>
            <b>{score}</b>
          </li>
        ))}
      </ol>

      <div className="ww-stage">
        <div className="ww-wheel-wrap">
          <span className="ww-pointer" aria-hidden="true" />
          <svg viewBox="-104 -104 208 208" className="ww-wheel" aria-hidden="true"
            style={{ transform: `rotate(${rotation}deg)` }} onTransitionEnd={landed}>
            {slices.map((slice, i) => {
              const angle = i * SLICE;
              const special = typeof slice === "string";
              return (
                <g key={i} data-kind={special ? slice : i % 2 ? "b" : "a"} className="ww-slice">
                  <path d={slicePath(i)} />
                  <text transform={`rotate(${angle}) translate(0 -66) rotate(-90)`} textAnchor="middle" dominantBaseline="central">
                    {special ? t(slice === "bankrupt" ? "ww.bankruptShort" : "ww.passShort") : slice}
                  </text>
                </g>
              );
            })}
            <circle r="17" className="ww-hub" />
          </svg>
          <button type="button" className="ww-spin" disabled={phase !== "spin" || solved || !consonantsLeft} onClick={spin}>
            {phase === "spinning" ? "…" : t("ww.spin")}
          </button>
        </div>

        <div className="ww-side">
          {puzzle.category && <p className="ww-category"><span>{t("ww.category")}</span>{puzzle.category}</p>}
          <div className="ww-board" aria-label={solved || complete ? puzzle.words.map((w) => w.join("")).join(" ") : undefined}>
            {puzzle.words.map((word, w) => (
              <span key={w} className="ww-word">
                {word.map((letter, i) => (
                  <span key={i} className="ww-tile" data-open={open(letter)}>{open(letter) ? letter : ""}</span>
                ))}
              </span>
            ))}
          </div>
          <p className="ww-message" data-kind={message?.kind} role="status">
            {message?.text ?? (solved ? "" : phase === "consonant" ? t("ww.pickConsonant") : phase === "vowel" ? t("ww.pickVowel") : t("ww.turn", { team: team(turn) }))}
          </p>
        </div>
      </div>

      <div className="hm-keys ww-keys" role="group" aria-label={t("hm.letters")}>
        {keys.map((letter) => {
          const used = called.includes(letter);
          const vowel = isVowel(letter);
          const active = !used && !solved && (phase === "consonant" ? !vowel : phase === "vowel" ? vowel : false);
          return (
            <button key={letter} type="button" className="hm-key" data-vowel={vowel || undefined} disabled={!active}
              data-result={used ? (letters.includes(letter) ? "hit" : "miss") : undefined} onClick={() => call(letter)}>
              {letter}
            </button>
          );
        })}
      </div>

      <div className="tool-actions">
        {solved || complete ? (
          <button type="button" className="primary-button" onClick={next}>
            <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
            {t("ww.next")}
          </button>
        ) : (
          <>
            <button type="button" className="primary-button" disabled={phase === "spinning"} onClick={solve}>
              <PiCheckFatBold aria-hidden="true" />
              {t("ww.solve", { team: team(turn) })}
            </button>
            {vowels.length > 0 && (
              <button type="button" className="secondary-button" disabled={phase !== "spin" || scores[turn] < VOWEL_PRICE || !vowelsLeft} onClick={buyVowel}>
                <PiCoinsDuotone aria-hidden="true" />
                {t("ww.buyVowel", { n: VOWEL_PRICE })}
              </button>
            )}
            <button type="button" className="secondary-button" disabled={phase === "spinning"} onClick={() => { nextTurn(); setPhase("spin"); setMessage(null); }}>
              {t("ww.nextTeam")}
            </button>
            <button type="button" className="secondary-button px-3" aria-label={t("ww.reveal")} title={t("ww.reveal")} disabled={phase === "spinning"} onClick={reveal}>
              <PiEyeBold aria-hidden="true" />
            </button>
          </>
        )}
        <button type="button" className="secondary-button px-3" aria-label={t("list.edit")} title={t("list.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
