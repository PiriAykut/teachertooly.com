import { useEffect, useMemo, useRef, useState } from "react";
import { PiArrowsClockwiseBold, PiCheckBold, PiEraserBold, PiEyeBold, PiEyeSlashBold, PiPencilSimpleBold, PiPuzzlePieceBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { usePlan } from "../account";
import { ProNote } from "../components/Account";
import { useShare } from "../pair";

// A crossword from the teacher's own words. Each line is "word: clue"; the words are
// fitted into a grid automatically, and the class solves it on the board, cell by cell
// or by revealing a word at a time.

const storageKey = "ftt-crossword";

// "güneş: Gündüz parlar" → { answer: "GÜNEŞ", clue: "Gündüz parlar" }.
const parse = (text, lang) => text.split("\n").map((line) => {
  const at = line.search(/[:\-–—=]/);
  if (at < 1) return null;
  const answer = line.slice(0, at).trim().toLocaleUpperCase(lang).replace(/[^\p{L}\p{N}]/gu, "");
  const clue = line.slice(at + 1).trim();
  return answer.length >= 2 && clue ? { answer, clue } : null;
}).filter(Boolean);

const key = (x, y) => `${x},${y}`;

// Lays the words out: longest first, each crossing an earlier one where the letters agree
// and nothing else touches. Of the spots that fit, the one with the most crossings and
// the smallest grid wins. Words that fit nowhere are handed back as `skipped`.
// A small seeded random number generator, so one seed always gives the same grid.
const randomFrom = (seed) => {
  let state = seed * 2654435761 % 4294967296 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
};

const attempt = (entries, random) => {
  // Mostly longest first (long words are the easiest to cross), with a little chance mixed in.
  const order = [...entries].sort((a, b) => b.answer.length - a.answer.length + (random() - 0.5) * 3);
  const cells = new Map();
  const placed = [];
  const skipped = [];

  const fits = (word, x, y, across) => {
    let crossings = 0;
    for (let i = 0; i < word.length; i++) {
      const cx = across ? x + i : x;
      const cy = across ? y : y + i;
      const here = cells.get(key(cx, cy));
      if (here) {
        if (here.letter !== word[i] || here[across ? "across" : "down"]) return -1;
        crossings += 1;
      } else {
        // An empty cell may not have neighbours alongside the word.
        const side = across ? [key(cx, cy - 1), key(cx, cy + 1)] : [key(cx - 1, cy), key(cx + 1, cy)];
        if (side.some((k) => cells.has(k))) return -1;
      }
    }
    const before = across ? key(x - 1, y) : key(x, y - 1);
    const after = across ? key(x + word.length, y) : key(x, y + word.length);
    if (cells.has(before) || cells.has(after)) return -1;
    return crossings;
  };

  const put = (entry, x, y, across) => {
    for (let i = 0; i < entry.answer.length; i++) {
      const k = across ? key(x + i, y) : key(x, y + i);
      const cell = cells.get(k) ?? { letter: entry.answer[i] };
      cell[across ? "across" : "down"] = true;
      cells.set(k, cell);
    }
    placed.push({ ...entry, x, y, across });
  };

  const bounds = () => {
    const xs = [...cells.keys()].map((k) => Number(k.split(",")[0]));
    const ys = [...cells.keys()].map((k) => Number(k.split(",")[1]));
    return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
  };

  order.forEach((entry, index) => {
    if (index === 0) {
      put(entry, 0, 0, true);
      return;
    }
    let best = null;
    for (const p of placed) {
      for (let i = 0; i < p.answer.length; i++) {
        for (let j = 0; j < entry.answer.length; j++) {
          if (p.answer[i] !== entry.answer[j]) continue;
          const across = !p.across;
          const x = p.across ? p.x + i : p.x - j;
          const y = p.across ? p.y - j : p.y + i;
          const crossings = fits(entry.answer, x, y, across);
          if (crossings < 1) continue;
          const b = bounds();
          const w = Math.max(b.maxX, across ? x + entry.answer.length - 1 : x) - Math.min(b.minX, x);
          const h = Math.max(b.maxY, across ? y : y + entry.answer.length - 1) - Math.min(b.minY, y);
          const score = crossings * 100 - Math.max(w, h) * 3 - (w + h);
          if (!best || score > best.score) best = { x, y, across, score };
        }
      }
    }
    if (best) put(entry, best.x, best.y, best.across);
    else skipped.push(entry);
  });

  // A word that found no partner the first time may cross one placed after it.
  for (let pass = 0; pass < 2 && skipped.length; pass++) {
    const waiting = skipped.splice(0);
    waiting.forEach((entry) => {
      let best = null;
      for (const p of placed) {
        for (let i = 0; i < p.answer.length; i++) {
          for (let j = 0; j < entry.answer.length; j++) {
            if (p.answer[i] !== entry.answer[j]) continue;
            const across = !p.across;
            const x = p.across ? p.x + i : p.x - j;
            const y = p.across ? p.y - j : p.y + i;
            const crossings = fits(entry.answer, x, y, across);
            if (crossings > 0 && (!best || crossings > best.crossings)) best = { x, y, across, crossings };
          }
        }
      }
      if (best) put(entry, best.x, best.y, best.across);
      else skipped.push(entry);
    });
  }

  // Move to a grid that starts at 0,0 and number the starts in reading order.
  const { minX, maxX, minY, maxY } = bounds();
  const words = placed.map((word) => ({ ...word, x: word.x - minX, y: word.y - minY }));
  const starts = [...new Set(words.map((word) => key(word.x, word.y)))]
    .map((k) => k.split(",").map(Number))
    .sort(([ax, ay], [bx, by]) => ay - by || ax - bx);
  const numberOf = new Map(starts.map(([x, y], index) => [key(x, y), index + 1]));
  words.forEach((word) => { word.number = numberOf.get(key(word.x, word.y)); });
  const grid = new Map();
  words.forEach((word) => {
    for (let i = 0; i < word.answer.length; i++) {
      grid.set(key(word.across ? word.x + i : word.x, word.across ? word.y : word.y + i), word.answer[i]);
    }
  });
  return { cols: maxX - minX + 1, rows: maxY - minY + 1, words, grid, numberOf, skipped: skipped.map((entry) => entry.answer) };
};

// Tries many orders and keeps the grid that fits the most words, then the most square one.
const build = (entries, seed) => {
  const random = randomFrom(seed);
  let best = null;
  for (let i = 0; i < 60; i++) {
    const result = attempt(entries, random);
    const score = result.skipped.length * 1000 + Math.max(result.cols, result.rows) * 10 + result.cols * result.rows / 10;
    if (!best || score < best.score) best = { ...result, score };
    if (!result.skipped.length && i > 20) break;
  }
  return best;
};

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) ?? {};
  } catch {
    return {};
  }
};

export default function Crossword() {
  const { t, lang } = useI18n();
  const saved = useMemo(load, []);
  const [text, setText] = useState(saved.text ?? "");
  const [seed, setSeed] = useState(saved.seed ?? 1);
  const [editing, setEditing] = useState(!saved.text);
  const [guesses, setGuesses] = useState(saved.guesses ?? {});
  const [revealed, setRevealed] = useState({});
  const [checking, setChecking] = useState(false);
  const [active, setActive] = useState(null);
  const inputs = useRef(new Map());
  useShare("tool:crossword", { text, seed, editing, guesses, revealed, checking }, { text: setText, seed: setSeed, editing: setEditing, guesses: setGuesses, revealed: setRevealed, checking: setChecking });

  const { wordLimit } = usePlan();
  const allEntries = useMemo(() => parse(text, lang), [text, lang]);
  const entries = useMemo(() => (wordLimit ? allEntries.slice(0, wordLimit) : allEntries), [allEntries, wordLimit]);
  const puzzle = useMemo(() => (entries.length ? build(entries, seed) : null), [entries, seed]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ text, seed, guesses }));
    } catch {
      // Kept for this visit only.
    }
  }, [text, seed, guesses]);

  if (editing || !puzzle) {
    return (
      <form className="tool-stack" onSubmit={(event) => {
        event.preventDefault();
        if (entries.length) {
          setEditing(false);
          setGuesses({});
          setRevealed({});
        }
      }}>
        <label className="tool-stack">
          <span className="flex items-baseline justify-between gap-2">
            <span className="field-label">{t("cw.label")}</span>
            <span className="text-sm text-slate-500">{t("cw.count", { n: entries.length })}</span>
          </span>
          <textarea className="tool-input min-h-48 font-medium" value={text} placeholder={t("cw.placeholder")} spellCheck={false}
            onChange={(event) => setText(event.target.value)} />
        </label>
        <p className="tool-hint">{t("cw.hint")}</p>
        <ProNote total={allEntries.length} />
        <button className="primary-button" disabled={entries.length < 2}>
          <PiPuzzlePieceBold aria-hidden="true" />
          {t("cw.make")}
        </button>
      </form>
    );
  }

  const { cols, rows, words, grid, numberOf, skipped } = puzzle;
  const shown = (k) => revealed.all || words.some((word) => revealed[word.number + (word.across ? "a" : "d")] && covers(word, k));
  const covers = (word, k) => {
    const [x, y] = k.split(",").map(Number);
    return word.across ? y === word.y && x >= word.x && x < word.x + word.answer.length : x === word.x && y >= word.y && y < word.y + word.answer.length;
  };
  const activeWord = active && words.find((word) => word.number === active.number && word.across === active.across);
  const solved = [...grid.entries()].every(([k, letter]) => guesses[k] === letter);

  // Typing moves along the word being filled in.
  const step = (k, delta) => {
    if (!activeWord) return;
    const [x, y] = k.split(",").map(Number);
    const next = activeWord.across ? key(x + delta, y) : key(x, y + delta);
    if (grid.has(next) && covers(activeWord, next)) inputs.current.get(next)?.focus();
  };
  const choose = (word) => {
    setActive({ number: word.number, across: word.across });
    inputs.current.get(key(word.x, word.y))?.focus();
  };

  const clueList = (across) => (
    <div>
      <h3 className="cw-clue-title">{across ? t("cw.across") : t("cw.down")}</h3>
      <ol className="cw-clues">
        {words.filter((word) => word.across === across).sort((a, b) => a.number - b.number).map((word) => {
          const id = word.number + (across ? "a" : "d");
          return (
            <li key={id} data-active={activeWord === word}>
              <button type="button" className="cw-clue" onClick={() => choose(word)}>
                <b>{word.number}</b> {word.clue} <span className="text-slate-400">({word.answer.length})</span>
              </button>
              <button type="button" className="cw-reveal" aria-pressed={Boolean(revealed[id])} title={t("cw.revealWord")} aria-label={t("cw.revealWord")}
                onClick={() => setRevealed((r) => ({ ...r, [id]: !r[id] }))}>
                {revealed[id] ? <PiEyeSlashBold aria-hidden="true" /> : <PiEyeBold aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );

  return (
    <div className="tool-stack">
      {solved && <p className="winner-banner">{t("cw.solved")}</p>}
      <div className="cw-layout">
        <div className="cw-grid" dir="ltr" style={{ "--cols": cols, "--rows": rows }}>
          {Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) => {
            const k = key(x, y);
            const letter = grid.get(k);
            if (!letter) return <span key={k} className="cw-gap" />;
            const value = shown(k) ? letter : guesses[k] ?? "";
            const inWord = activeWord && covers(activeWord, k);
            const wrong = checking && guesses[k] && guesses[k] !== letter;
            return (
              <label key={k} className="cw-cell" data-active={inWord} data-wrong={wrong} data-shown={shown(k)}>
                {numberOf.get(k) && <span className="cw-number">{numberOf.get(k)}</span>}
                <input ref={(element) => (element ? inputs.current.set(k, element) : inputs.current.delete(k))}
                  value={value} readOnly={shown(k)} maxLength={2} autoComplete="off" autoCapitalize="characters" spellCheck={false}
                  aria-label={`${x + 1}, ${y + 1}`}
                  onFocus={() => {
                    if (activeWord && covers(activeWord, k)) return;
                    const word = words.find((w) => covers(w, k) && w.across) ?? words.find((w) => covers(w, k));
                    setActive({ number: word.number, across: word.across });
                  }}
                  onClick={() => {
                    // A second tap on a crossing switches between across and down.
                    const both = words.filter((w) => covers(w, k));
                    if (both.length > 1 && activeWord && covers(activeWord, k)) {
                      const other = both.find((w) => w !== activeWord);
                      setActive({ number: other.number, across: other.across });
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Backspace" && !guesses[k]) step(k, -1);
                    if (event.key === "ArrowRight" || event.key === "ArrowDown") step(k, 1);
                    if (event.key === "ArrowLeft" || event.key === "ArrowUp") step(k, -1);
                  }}
                  onChange={(event) => {
                    const typed = event.target.value.toLocaleUpperCase(lang).replace(/[^\p{L}\p{N}]/gu, "").slice(-1);
                    setChecking(false);
                    setGuesses((g) => ({ ...g, [k]: typed }));
                    if (typed) step(k, 1);
                  }} />
              </label>
            );
          }))}
        </div>
        <div className="cw-clue-columns">
          {clueList(true)}
          {clueList(false)}
        </div>
      </div>
      {skipped.length > 0 && <p className="tool-hint">{t("cw.skipped", { words: skipped.join(", ") })}</p>}
      <div className="tool-actions">
        <button type="button" className="primary-button" onClick={() => setChecking(true)}>
          <PiCheckBold aria-hidden="true" />
          {t("cw.check")}
        </button>
        <button type="button" className="secondary-button" aria-pressed={Boolean(revealed.all)} onClick={() => setRevealed((r) => (r.all ? {} : { all: true }))}>
          {revealed.all ? <PiEyeSlashBold aria-hidden="true" /> : <PiEyeBold aria-hidden="true" />}
          {revealed.all ? t("cw.hide") : t("cw.reveal")}
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("cw.clear")} title={t("cw.clear")}
          onClick={() => { setGuesses({}); setRevealed({}); setChecking(false); }}>
          <PiEraserBold aria-hidden="true" />
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("cw.newLayout")} title={t("cw.newLayout")}
          onClick={() => { setSeed((s) => s + 1); setGuesses({}); setRevealed({}); }}>
          <PiArrowsClockwiseBold aria-hidden="true" />
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("cw.edit")} title={t("cw.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
