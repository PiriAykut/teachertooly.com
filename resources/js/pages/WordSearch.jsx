import { useEffect, useMemo, useRef, useState } from "react";
import { PiArrowsClockwiseBold, PiBinocularsBold, PiEyeBold, PiEyeSlashBold, PiPencilSimpleBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { usePlan } from "../account";
import { ProNote } from "../components/Account";
import WordListEditor from "../components/space/WordListEditor";
import { alphabetFor, cleanWord, lettersOf, loadSaved, parseLines, randomFrom, save } from "../utils/words";
import { useShare } from "../pair";

// A word search from the teacher's words. The class finds a word by dragging across it,
// or by tapping its first and then its last letter. Found words get their own colour.

const storageKey = "ftt-wordsearch";
const MAX_SIZE = 15;
const easy = [[1, 0], [0, 1]];
const hard = [...easy, [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];
const colors = [205, 140, 30, 330, 265, 0, 175, 55];

const build = (words, seed, lang, diagonal) => {
  const random = randomFrom(seed);
  const total = words.reduce((sum, word) => sum + word.letters.length, 0);
  const longest = Math.max(...words.map((word) => word.letters.length));
  const size = Math.min(MAX_SIZE, Math.max(8, longest, Math.ceil(Math.sqrt(total * 2.2))));
  const grid = Array.from({ length: size }, () => Array(size).fill(null));
  const directions = diagonal ? hard : easy;
  const placed = [];
  const skipped = [];
  [...words].sort((a, b) => b.letters.length - a.letters.length).forEach((word) => {
    const n = word.letters.length;
    for (let tries = 0; tries < 400; tries += 1) {
      const [dx, dy] = directions[Math.floor(random() * directions.length)];
      const x = Math.floor(random() * size);
      const y = Math.floor(random() * size);
      const endX = x + dx * (n - 1);
      const endY = y + dy * (n - 1);
      if (endX < 0 || endY < 0 || endX >= size || endY >= size) continue;
      const cells = word.letters.map((_, i) => [x + dx * i, y + dy * i]);
      if (cells.some(([cx, cy], i) => grid[cy][cx] && grid[cy][cx] !== word.letters[i])) continue;
      cells.forEach(([cx, cy], i) => { grid[cy][cx] = word.letters[i]; });
      placed.push({ ...word, cells });
      return;
    }
    skipped.push(word.text);
  });
  const filler = alphabetFor(lang);
  for (const row of grid) {
    for (let x = 0; x < size; x += 1) row[x] ??= filler[Math.floor(random() * filler.length)];
  }
  return { size, grid, placed, skipped };
};

// The cells on a straight line from one cell to another, or null if it isn't straight.
const lineBetween = ([ax, ay], [bx, by]) => {
  const dx = Math.sign(bx - ax);
  const dy = Math.sign(by - ay);
  const length = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
  if (ax !== bx && ay !== by && Math.abs(bx - ax) !== Math.abs(by - ay)) return null;
  return Array.from({ length: length + 1 }, (_, i) => [ax + dx * i, ay + dy * i]);
};

const same = (a, b) => a.length === b.length && a.every(([x, y], i) => x === b[i][0] && y === b[i][1]);

export default function WordSearch() {
  const { t, lang } = useI18n();
  const [saved] = useState(() => loadSaved(storageKey));
  const [text, setText] = useState(saved.text ?? "");
  const [seed, setSeed] = useState(saved.seed ?? 1);
  const [diagonal, setDiagonal] = useState(Boolean(saved.diagonal));
  const [editing, setEditing] = useState(!saved.text);
  const [found, setFound] = useState(saved.found ?? []);
  const [showAll, setShowAll] = useState(false);
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(null);
  const dragging = useRef(false);
  useShare("tool:wordsearch", { text, seed, diagonal, editing, found, showAll }, { text: setText, seed: setSeed, diagonal: setDiagonal, editing: setEditing, found: setFound, showAll: setShowAll });

  const { wordLimit } = usePlan();
  const allWords = useMemo(() => parseLines(text).map(({ front }) => {
    const clean = cleanWord(front, lang);
    return { text: clean, letters: lettersOf(clean) };
  }).filter((word, i, all) => word.letters.length >= 2 && word.letters.length <= MAX_SIZE
    && all.findIndex((other) => other.text === word.text) === i), [text, lang]);
  const words = useMemo(() => (wordLimit ? allWords.slice(0, wordLimit) : allWords), [allWords, wordLimit]);
  const puzzle = useMemo(() => (words.length ? build(words, seed, lang, diagonal) : null), [words, seed, lang, diagonal]);

  useEffect(() => save(storageKey, { text, seed, diagonal, found }), [text, seed, diagonal, found]);

  if (editing || !puzzle) {
    return (
      <div className="tool-stack">
        <WordListEditor value={text} onChange={setText} count={words.length} ready={words.length >= 1}
          label={t("ws.label")} placeholder={t("ws.placeholder")} hint={t("ws.hint")}
          submitLabel={t("ws.make")} SubmitIcon={PiBinocularsBold}
          onSubmit={() => { setEditing(false); setFound([]); setShowAll(false); setSeed((s) => s + 1); }}>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" className="size-4 accent-brand-600" checked={diagonal} onChange={(event) => setDiagonal(event.target.checked)} />
            {t("ws.diagonal")}
          </label>
        </WordListEditor>
        <ProNote total={allWords.length} />
      </div>
    );
  }

  const { size, grid, placed, skipped } = puzzle;
  const done = placed.length > 0 && placed.every((word) => found.includes(word.text));
  const colorOf = new Map();
  placed.forEach((word, index) => {
    if (found.includes(word.text) || showAll) {
      word.cells.forEach(([x, y]) => colorOf.set(`${x},${y}`, colors[index % colors.length]));
    }
  });
  const selection = start && end ? lineBetween(start, end) ?? [start] : start ? [start] : [];
  const selected = new Set(selection.map(([x, y]) => `${x},${y}`));

  const check = (from, to) => {
    const line = lineBetween(from, to);
    if (!line || line.length < 2) return false;
    const hit = placed.find((word) => !found.includes(word.text) && (same(word.cells, line) || same(word.cells, [...line].reverse())));
    if (hit) setFound((list) => [...list, hit.text]);
    return true;
  };
  const cellAt = (event) => {
    const element = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-cell]");
    return element ? element.dataset.cell.split(",").map(Number) : null;
  };

  const onDown = (event) => {
    const cell = cellAt(event);
    if (!cell) return;
    event.preventDefault();
    // A second tap ends a word started with the first one.
    if (start && !(start[0] === cell[0] && start[1] === cell[1]) && check(start, cell)) {
      setStart(null);
      setEnd(null);
      return;
    }
    dragging.current = true;
    setStart(cell);
    setEnd(cell);
  };
  const onMove = (event) => {
    if (!dragging.current) return;
    const cell = cellAt(event);
    if (cell) setEnd(cell);
  };
  const onUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    if (start && end && !(start[0] === end[0] && start[1] === end[1])) {
      check(start, end);
      setStart(null);
      setEnd(null);
    } else {
      setEnd(null);
    }
  };

  return (
    <div className="tool-stack">
      {done && <p className="winner-banner">{t("ws.solved")}</p>}
      <div className="ws-layout">
        <div className="ws-grid" style={{ "--size": size }} role="grid" aria-label={t("tool.wordsearch")}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={onUp}>
          {grid.map((row, y) => row.map((letter, x) => {
            const id = `${x},${y}`;
            const hue = colorOf.get(id);
            return (
              <span key={id} data-cell={id} className="ws-cell" data-selected={selected.has(id)}
                style={hue === undefined ? undefined : { "--hue": hue }} data-found={hue !== undefined}>
                {letter}
              </span>
            );
          }))}
        </div>
        <div className="ws-side">
          <p className="ws-count">{t("ws.found", { n: placed.filter((word) => found.includes(word.text)).length, total: placed.length })}</p>
          <ul className="ws-words">
            {placed.map((word, index) => (
              <li key={word.text} data-found={found.includes(word.text)} style={{ "--hue": colors[index % colors.length] }}>{word.text}</li>
            ))}
          </ul>
          {skipped.length > 0 && <p className="tool-hint">{t("ws.skipped", { words: skipped.join(", ") })}</p>}
        </div>
      </div>
      <div className="tool-actions">
        <button type="button" className="secondary-button" onClick={() => { setSeed((s) => s + 1); setFound([]); setShowAll(false); }}>
          <PiArrowsClockwiseBold aria-hidden="true" />
          {t("ws.shuffle")}
        </button>
        <button type="button" className="secondary-button" aria-pressed={showAll} onClick={() => setShowAll((on) => !on)}>
          {showAll ? <PiEyeSlashBold aria-hidden="true" /> : <PiEyeBold aria-hidden="true" />}
          {showAll ? t("ws.hide") : t("ws.reveal")}
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("list.edit")} title={t("list.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
