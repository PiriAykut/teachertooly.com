import { useEffect, useMemo, useState } from "react";
import {
  PiArrowClockwiseBold, PiHandGrabbingBold, PiPencilSimpleBold, PiPlayFill, PiPrinterBold, PiSpeakerHighBold, PiSpeakerSlashBold,
} from "react-icons/pi";
import { useI18n } from "../i18n";
import WordListEditor from "../components/space/WordListEditor";
import { loadSaved, parseLines, save, shuffled } from "../utils/words";
import { useShare } from "../pair";

// Tombala (bingo): the teacher draws numbers, or words from their own list, one at a time;
// the class marks them on their cards. Cards can be printed from here, or students write
// their own. Everything drawn so far stays on the board, so nobody needs to remember.

const storageKey = "ftt-bingo";
const ranges = [75, 90];

const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// A sheet of cards in a new window, ready to print. Numbers: 15 on a 3 × 5 card, sorted.
// Words: a 3 × 3, 4 × 4 or 5 × 5 card, as many cells as the list allows.
function printCards({ items, numbers, count, title }) {
  const sheet = window.open("", "_blank");
  if (!sheet) return;
  const side = numbers ? 5 : items.length >= 25 ? 5 : items.length >= 16 ? 4 : 3;
  const cells = numbers ? 15 : side * side;
  const cards = Array.from({ length: count }, () => {
    const picked = shuffled(items).slice(0, cells);
    return numbers ? picked.sort((a, b) => a - b) : picked;
  });
  sheet.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
    @page { margin: 12mm; }
    body { margin: 0; font-family: system-ui, sans-serif; color: #0f172a; }
    .sheet { display: grid; grid-template-columns: 1fr 1fr; gap: 8mm; }
    .card { break-inside: avoid; border: 2px solid #0f172a; border-radius: 4mm; padding: 4mm; }
    .card h2 { margin: 0 0 3mm; font-size: 13pt; display: flex; justify-content: space-between; }
    .card h2 span { font-weight: 400; color: #64748b; font-size: 10pt; }
    .grid { display: grid; grid-template-columns: repeat(${side}, 1fr); gap: 1.5mm; }
    .grid div { display: grid; place-items: center; min-height: ${numbers ? 13 : side === 5 ? 12 : 15}mm; border: 1px solid #94a3b8; border-radius: 2mm;
      font-size: ${numbers ? 18 : side === 5 ? 10 : 12}pt; font-weight: 700; text-align: center; padding: 1mm; overflow-wrap: anywhere; }
  </style></head><body><div class="sheet">${cards.map((card, index) => `
    <section class="card"><h2>${escapeHtml(title)} <span>#${index + 1}</span></h2>
    <div class="grid">${card.map((item) => `<div>${escapeHtml(String(item))}</div>`).join("")}</div></section>`).join("")}
  </div><script>window.onload = () => setTimeout(() => window.print(), 200);</script></body></html>`);
  sheet.document.close();
}

export default function Bingo() {
  const { t, locale } = useI18n();
  const [saved] = useState(() => loadSaved(storageKey));
  const [mode, setMode] = useState(saved.mode ?? "numbers");
  const [max, setMax] = useState(saved.max ?? 90);
  const [text, setText] = useState(saved.text ?? "");
  const [drawn, setDrawn] = useState(saved.drawn ?? []);
  const [playing, setPlaying] = useState(saved.playing ?? false);
  const [speak, setSpeak] = useState(saved.speak ?? false);
  const [cards, setCards] = useState(saved.cards ?? 30);
  const [rolling, setRolling] = useState(false);
  useShare("tool:bingo", { mode, max, text, drawn, playing, cards }, { mode: setMode, max: setMax, text: setText, drawn: setDrawn, playing: setPlaying, cards: setCards });

  const words = useMemo(() => [...new Set(parseLines(text).map(({ front }) => front))], [text]);
  const items = useMemo(() => (mode === "numbers" ? Array.from({ length: max }, (_, i) => i + 1) : words), [mode, max, words]);
  const left = items.filter((item) => !drawn.includes(item));
  const last = drawn[drawn.length - 1];

  useEffect(() => save(storageKey, { mode, max, text, drawn, playing, speak, cards }), [mode, max, text, drawn, playing, speak, cards]);

  const say = (item) => {
    if (!speak || typeof speechSynthesis === "undefined") return;
    speechSynthesis.cancel();
    const line = new SpeechSynthesisUtterance(String(item));
    line.lang = locale;
    speechSynthesis.speak(line);
  };
  const draw = () => {
    if (!left.length || rolling) return;
    const item = left[Math.floor(Math.random() * left.length)];
    // A short roll before the ball shows, like the bag being shaken.
    setRolling(true);
    setTimeout(() => {
      setDrawn((list) => [...list, item]);
      setRolling(false);
      say(item);
    }, 450);
  };
  const print = () => printCards({ items, numbers: mode === "numbers", count: Math.min(Math.max(Number(cards) || 1, 1), 60), title: t("tool.bingo") });
  const canPrint = mode === "numbers" || words.length >= 9;

  if (!playing) {
    return (
      <div className="tool-stack">
        <div className="adm-seg" role="group" aria-label={t("bg.kind")}>
          <button type="button" aria-pressed={mode === "numbers"} onClick={() => setMode("numbers")}>{t("bg.numbers")}</button>
          <button type="button" aria-pressed={mode === "words"} onClick={() => setMode("words")}>{t("bg.words")}</button>
        </div>
        {mode === "numbers" ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="field-label">{t("bg.range")}</span>
              {ranges.map((n) => (
                <button key={n} type="button" className="chip" aria-pressed={max === n} onClick={() => setMax(n)}>1–{n}</button>
              ))}
            </div>
            <button type="button" className="primary-button" onClick={() => { setDrawn([]); setPlaying(true); }}>
              <PiPlayFill aria-hidden="true" />
              {t("bg.start")}
            </button>
          </>
        ) : (
          <WordListEditor value={text} onChange={setText} count={words.length} ready={words.length >= 2}
            label={t("bg.label")} placeholder={t("bg.placeholder")} hint={t("bg.hint")}
            submitLabel={t("bg.start")} SubmitIcon={PiPlayFill} onSubmit={() => { setDrawn([]); setPlaying(true); }} />
        )}
      </div>
    );
  }

  return (
    <div className="tool-stack">
      <div className="bg-top">
        <button type="button" className="bg-ball" data-rolling={rolling} data-word={mode === "words"} disabled={!left.length}
          aria-label={t("bg.draw")} onClick={draw}>
          <span key={last ?? "none"}>{rolling ? "…" : last ?? "?"}</span>
        </button>
        <div className="bg-info">
          <p className="bg-count" role="status">
            {left.length ? t("bg.drawn", { n: drawn.length, total: items.length }) : t("bg.done")}
          </p>
          <button type="button" className="primary-button bg-draw" disabled={!left.length || rolling} onClick={draw}>
            <PiHandGrabbingBold aria-hidden="true" />
            {t("bg.draw")}
          </button>
          {drawn.length > 1 && (
            <p className="bg-recent" aria-label={t("bg.recent")}>
              {drawn.slice(-6, -1).reverse().map((item) => <span key={item}>{item}</span>)}
            </p>
          )}
        </div>
      </div>

      <ul className="bg-board" data-words={mode === "words"} aria-label={t("bg.board")}>
        {items.map((item) => (
          <li key={item} data-drawn={drawn.includes(item)} data-last={item === last}>{item}</li>
        ))}
      </ul>

      <div className="tool-actions">
        <button type="button" className="secondary-button" onClick={() => setDrawn([])}>
          <PiArrowClockwiseBold aria-hidden="true" />
          {t("bg.newGame")}
        </button>
        <button type="button" className="secondary-button" aria-pressed={speak} onClick={() => setSpeak((on) => !on)}>
          {speak ? <PiSpeakerHighBold aria-hidden="true" /> : <PiSpeakerSlashBold aria-hidden="true" />}
          {t("bg.speak")}
        </button>
        <span className="bg-print">
          <input type="number" className="tool-input" min={1} max={60} value={cards} aria-label={t("bg.cards")}
            onChange={(event) => setCards(event.target.value)} />
          <button type="button" className="secondary-button" disabled={!canPrint} title={canPrint ? undefined : t("bg.needNine")} onClick={print}>
            <PiPrinterBold aria-hidden="true" />
            {t("bg.print")}
          </button>
        </span>
        <button type="button" className="secondary-button px-3" aria-label={t("list.edit")} title={t("list.edit")} onClick={() => setPlaying(false)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
