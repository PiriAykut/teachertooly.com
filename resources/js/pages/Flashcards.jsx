import { useEffect, useMemo, useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiArrowsCounterClockwiseBold, PiCardsBold, PiPencilSimpleBold, PiShuffleBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { usePlan } from "../account";
import { ProNote } from "../components/Account";
import WordListEditor from "../components/space/WordListEditor";
import { loadSaved, parseLines, save, shuffled } from "../utils/words";
import { useShare } from "../pair";

// Flashcards from "front: back" lines. Tap the card to turn it over; arrows go through
// the deck. "Back first" turns the whole deck round, to practise the other way.

const storageKey = "ftt-flashcards";

export default function Flashcards() {
  const { t } = useI18n();
  const [saved] = useState(() => loadSaved(storageKey));
  const [text, setText] = useState(saved.text ?? "");
  const [editing, setEditing] = useState(!saved.text);
  const [order, setOrder] = useState(saved.order ?? []);
  const [index, setIndex] = useState(saved.index ?? 0);
  const [backFirst, setBackFirst] = useState(Boolean(saved.backFirst));
  const [flipped, setFlipped] = useState(false);
  useShare("tool:flashcards", { text, editing, order, index, backFirst, flipped }, { text: setText, editing: setEditing, order: setOrder, index: setIndex, backFirst: setBackFirst, flipped: setFlipped });

  const { wordLimit } = usePlan();
  const allCards = useMemo(() => parseLines(text).filter((card) => card.back), [text]);
  const cards = useMemo(() => (wordLimit ? allCards.slice(0, wordLimit) : allCards), [allCards, wordLimit]);
  useEffect(() => save(storageKey, { text, order, index, backFirst }), [text, order, index, backFirst]);

  const card = cards[order[index] ?? -1];
  if (editing || !card) {
    return (
      <div className="tool-stack">
        <WordListEditor value={text} onChange={setText} count={cards.length} ready={cards.length >= 1}
          label={t("fc.label")} placeholder={t("fc.placeholder")} hint={t("fc.hint")}
          submitLabel={t("fc.make")} SubmitIcon={PiCardsBold}
          onSubmit={() => {
            setOrder(cards.map((_, i) => i));
            setIndex(0);
            setFlipped(false);
            setEditing(false);
          }} />
        <ProNote total={allCards.length} />
      </div>
    );
  }

  const go = (step) => {
    setFlipped(false);
    setIndex((i) => (i + step + order.length) % order.length);
  };
  const [first, second] = backFirst ? [card.back, card.front] : [card.front, card.back];

  return (
    <div className="tool-stack" onKeyDown={(event) => {
      if (event.key === "ArrowRight") go(document.dir === "rtl" ? -1 : 1);
      if (event.key === "ArrowLeft") go(document.dir === "rtl" ? 1 : -1);
    }}>
      <button type="button" className="fc-card" data-flipped={flipped} onClick={() => setFlipped((on) => !on)}
        aria-label={`${flipped ? second : first}. ${t("fc.flip")}`}>
        <span className="fc-face" data-side="front" aria-hidden={flipped}>
          <span className="fc-side-label">{backFirst ? t("fc.back") : t("fc.front")}</span>
          <span className="fc-text" style={{ "--chars": Math.max(4, first.length) }}>{first}</span>
        </span>
        <span className="fc-face" data-side="back" aria-hidden={!flipped}>
          <span className="fc-side-label">{backFirst ? t("fc.front") : t("fc.back")}</span>
          <span className="fc-text" style={{ "--chars": Math.max(4, second.length) }}>{second}</span>
        </span>
      </button>
      <div className="flex items-center justify-center gap-3">
        <button type="button" className="secondary-button px-3" aria-label={t("fc.prev")} title={t("fc.prev")} onClick={() => go(-1)}>
          <PiArrowLeftBold className="rtl-flip" aria-hidden="true" />
        </button>
        <span className="min-w-16 text-center text-lg font-semibold tabular-nums text-slate-700">
          {t("fc.progress", { n: index + 1, total: order.length })}
        </span>
        <button type="button" className="secondary-button px-3" aria-label={t("fc.next")} title={t("fc.next")} onClick={() => go(1)}>
          <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
        </button>
      </div>
      <div className="tool-actions">
        <button type="button" className="secondary-button" onClick={() => {
          setOrder(shuffled(cards.map((_, i) => i)));
          setIndex(0);
          setFlipped(false);
        }}>
          <PiShuffleBold aria-hidden="true" />
          {t("fc.shuffle")}
        </button>
        <button type="button" className="secondary-button" aria-pressed={backFirst} onClick={() => {
          setBackFirst((on) => !on);
          setFlipped(false);
        }}>
          <PiArrowsCounterClockwiseBold aria-hidden="true" />
          {t("fc.backFirst")}
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("list.edit")} title={t("list.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
