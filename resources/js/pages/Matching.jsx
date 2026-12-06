import { useEffect, useMemo, useRef, useState } from "react";
import { PiArrowsClockwiseBold, PiPencilSimpleBold, PiPlayFill } from "react-icons/pi";
import { useI18n } from "../i18n";
import { usePlan } from "../account";
import { ProNote } from "../components/Account";
import WordListEditor from "../components/space/WordListEditor";
import { loadSaved, parseLines, save, shuffled } from "../utils/words";
import { cached } from "../pair";
import { useShare } from "../pair";

// Matching pairs from "left: right" lines. Both columns are shuffled; tap one on each
// side. A right pair locks in its own colour, a wrong one shakes. Up to eight pairs a
// round, so a long list gives a fresh mix each time.

const storageKey = "ftt-matching";
const PER_ROUND = 8;
const colors = [205, 140, 30, 330, 265, 0, 175, 55];

const deal = (count) => {
  const picked = shuffled([...Array(count).keys()]).slice(0, PER_ROUND);
  return { picked, left: shuffled(picked), right: shuffled(picked) };
};

export default function Matching() {
  const { t } = useI18n();
  const [saved] = useState(() => loadSaved(storageKey));
  const [text, setText] = useState(saved.text ?? "");
  const [editing, setEditing] = useState(!saved.text);
  const [round, setRound] = useState(null);
  const [matched, setMatched] = useState([]);
  const [tries, setTries] = useState(0);
  const [pick, setPick] = useState(null);
  const [wrong, setWrong] = useState(null);
  const timer = useRef(null);
  useShare("tool:matching", { text, editing, round, matched, tries, pick, wrong }, { text: setText, editing: setEditing, round: setRound, matched: setMatched, tries: setTries, pick: setPick, wrong: setWrong });

  const { wordLimit } = usePlan();
  const allPairs = useMemo(() => parseLines(text).filter((pair) => pair.back), [text]);
  const pairs = useMemo(() => (wordLimit ? allPairs.slice(0, wordLimit) : allPairs), [allPairs, wordLimit]);
  useEffect(() => save(storageKey, { text }), [text]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const start = () => {
    setRound(deal(pairs.length));
    setMatched([]);
    setTries(0);
    setPick(null);
    setWrong(null);
    setEditing(false);
  };
  // A saved list opens straight into a game.
  useEffect(() => {
    // A paired device's deal is taken instead of making another.
    if (!editing && !round && pairs.length >= 2 && !cached("tool:matching")?.round) start();
  });

  if (editing || pairs.length < 2 || !round || round.picked.some((i) => !pairs[i])) {
    return (
      <div className="tool-stack">
        <WordListEditor value={text} onChange={setText} count={pairs.length} ready={pairs.length >= 2}
          label={t("mm.label")} placeholder={t("mm.placeholder")} hint={t("mm.hint")}
          submitLabel={t("mm.make")} SubmitIcon={PiPlayFill} onSubmit={start} />
        <ProNote total={allPairs.length} />
      </div>
    );
  }

  const choose = (side, id) => {
    if (matched.includes(id) || wrong) return;
    if (!pick || pick.side === side) {
      setPick(pick?.side === side && pick.id === id ? null : { side, id });
      return;
    }
    setTries((n) => n + 1);
    if (pick.id === id) {
      setMatched((list) => [...list, id]);
      setPick(null);
    } else {
      setWrong({ [pick.side]: pick.id, [side]: id });
      setPick(null);
      timer.current = setTimeout(() => setWrong(null), 650);
    }
  };
  const done = matched.length === round.picked.length;

  const column = (side, ids) => (
    <ul className="mm-column" aria-label={t(side === "left" ? "mm.leftSide" : "mm.rightSide")}>
      {ids.map((id) => {
        const pair = pairs[id];
        const at = matched.indexOf(id);
        return (
          <li key={id}>
            <button type="button" className="mm-item" disabled={at >= 0}
              data-state={at >= 0 ? "matched" : wrong?.[side] === id ? "wrong" : pick?.side === side && pick.id === id ? "picked" : undefined}
              style={at >= 0 ? { "--hue": colors[at % colors.length] } : undefined}
              onClick={() => choose(side, id)}>
              {side === "left" ? pair.front : pair.back}
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="tool-stack">
      {done && <p className="winner-banner">{t("mm.won", { n: tries })}</p>}
      <p className="text-center text-sm font-semibold text-slate-600" role="status">
        {t("mm.progress", { n: matched.length, total: round.picked.length })} · {t("mm.tries", { n: tries })}
      </p>
      <div className="mm-board">
        {column("left", round.left)}
        {column("right", round.right)}
      </div>
      <div className="tool-actions">
        <button type="button" className={done ? "primary-button" : "secondary-button"} onClick={start}>
          <PiArrowsClockwiseBold aria-hidden="true" />
          {t("mm.again")}
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("list.edit")} title={t("list.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
