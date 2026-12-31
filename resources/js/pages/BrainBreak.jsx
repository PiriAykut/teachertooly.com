import { useEffect, useRef, useState } from "react";
import { PiArrowsClockwiseBold, PiPlayFill, PiStopFill } from "react-icons/pi";
import { useI18n } from "../i18n";
import { emojiSrc } from "../utils/emoji";
import { nextMove } from "../utils/names";
import { playEffect } from "../utils/sounds";
import Countdown from "../components/space/Countdown";
import { useShare } from "../pair";

// Two ways to reset a class: breathe along with a circle that grows and shrinks, or get
// up and move with a short activity card and a countdown.

// Seconds for breathe in, hold, breathe out, hold. A zero step is skipped.
const patterns = {
  calm: [4, 0, 6, 0],
  box: [4, 4, 4, 4],
  sleepy: [4, 7, 8, 0],
};
const phases = ["in", "hold", "out", "hold"];

const moves = [
  ["star", "🌟"], ["frog", "🐸"], ["sky", "🙌"], ["butterfly", "🦋"], ["muscles", "💪"], ["clap", "👏"],
  ["lion", "🦁"], ["hug", "🐻"], ["freeze", "❄"], ["wave", "👋"], ["tiptoe", "🤫"], ["faces", "😆"], ["race", "🏆"],
];
const durations = [20, 30, 60];

function Breathe() {
  const { t } = useI18n();
  const [pattern, setPattern] = useState("calm");
  const [step, setStep] = useState(null);
  const [left, setLeft] = useState(0);
  const [count, setCount] = useState(0);
  const timer = useRef(null);
  useShare("tool:breathe", { pattern, running: step !== null }, {
    pattern: setPattern,
    running: (on) => setStep((now) => (on ? now ?? 0 : null)),
  });

  // Moves to the next step that has any seconds in it.
  const advance = (from, steps) => {
    let next = from;
    do next = (next + 1) % 4; while (!steps[next]);
    return next;
  };

  useEffect(() => {
    if (step === null) return undefined;
    const steps = patterns[pattern];
    const ends = Date.now() + steps[step] * 1000;
    setLeft(steps[step]);
    timer.current = setInterval(() => {
      const remaining = Math.ceil((ends - Date.now()) / 1000);
      if (remaining <= 0) {
        clearInterval(timer.current);
        const next = advance(step, steps);
        if (next === 0) setCount((n) => n + 1);
        setStep(next);
      } else {
        setLeft(remaining);
      }
    }, 100);
    return () => clearInterval(timer.current);
  }, [step, pattern]);

  const steps = patterns[pattern];
  const phase = step === null ? null : phases[step];
  // Big after breathing in (and holding it), small after breathing out.
  const big = step === 0 || step === 1;

  return (
    <div className="tool-stack">
      <div className="br-stage">
        <div className="br-circle" data-big={big} data-running={step !== null}
          style={{ transitionDuration: `${step === null ? 0.6 : steps[step]}s` }} />
        <div className="br-label" role="status">
          {phase ? (
            <>
              <span className="br-phase">{t(`br.${phase}`)}</span>
              <span className="br-left">{left}</span>
            </>
          ) : <span className="br-ready">{t("br.ready")}</span>}
        </div>
      </div>
      {step !== null && count > 0 && <p className="text-center text-sm font-semibold text-slate-500">{t("br.count", { n: count })}</p>}
      <fieldset className="segmented">
        <legend className="sr-only">{t("br.pattern")}</legend>
        {Object.keys(patterns).map((id) => (
          <label key={id}>
            <input type="radio" name="breath-pattern" className="peer sr-only" checked={pattern === id}
              onChange={() => { setPattern(id); setStep(step === null ? null : 0); setCount(0); }} />
            <span className="segmented-option">
              {t(`br.${id}`)} <span className="font-normal text-slate-500">{patterns[id].filter(Boolean).join("·")}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="tool-actions">
        <button type="button" className="primary-button" onClick={() => {
          setCount(0);
          setStep(step === null ? 0 : null);
        }}>
          {step === null ? <PiPlayFill aria-hidden="true" /> : <PiStopFill aria-hidden="true" />}
          {step === null ? t("common.start") : t("common.stop")}
        </button>
      </div>
    </div>
  );
}

function Move() {
  const { t } = useI18n();
  const [index, setIndex] = useState(() => Math.floor(Math.random() * moves.length));
  const [seconds, setSeconds] = useState(30);
  const [ends, setEnds] = useState(null);
  const [left, setLeft] = useState(null);
  // The moves already shown: none comes back before all the others have had their turn.
  const [seen, setSeen] = useState([]);
  useShare("tool:move", { index, seconds, ends, left: ends ? null : left, seen }, { index: setIndex, seconds: setSeconds, ends: setEnds, left: setLeft, seen: setSeen });

  useEffect(() => {
    if (!ends) return undefined;
    const tick = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
      setLeft(remaining);
      if (!remaining) {
        clearInterval(tick);
        setEnds(null);
        playEffect("correct");
      }
    }, 200);
    return () => clearInterval(tick);
  }, [ends]);

  const another = () => {
    setEnds(null);
    setLeft(null);
    const next = nextMove(index, seen, moves.length);
    setIndex(next.index);
    setSeen(next.seen);
  };
  const [id, emoji] = moves[index];
  const done = left === 0;

  return (
    <div className="tool-stack">
      <div className="br-card" data-done={done}>
        <img className="br-emoji" src={emojiSrc(emoji)} alt="" draggable="false" />
        <p className="br-move">{t(`br.move.${id}`)}</p>
        {ends && left
          ? <Countdown key={ends} at={ends - seconds * 1000} ends={ends} now={Date.now()} />
          : <p className="br-timer" role="timer">{done ? t("br.done") : `${left ?? seconds}`}</p>}
      </div>
      <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label={t("br.seconds")}>
        {durations.map((n) => (
          <button key={n} type="button" className="chip" aria-pressed={seconds === n} disabled={Boolean(ends)}
            onClick={() => { setSeconds(n); setLeft(null); }}>
            {t("br.secondsShort", { n })}
          </button>
        ))}
      </div>
      <div className="tool-actions">
        <button type="button" className="primary-button" onClick={() => {
          if (ends) {
            setEnds(null);
            setLeft(null);
          } else {
            setLeft(seconds);
            setEnds(Date.now() + seconds * 1000);
          }
        }}>
          {ends ? <PiStopFill aria-hidden="true" /> : <PiPlayFill aria-hidden="true" />}
          {ends ? t("common.stop") : t("common.start")}
        </button>
        <button type="button" className="secondary-button" onClick={another}>
          <PiArrowsClockwiseBold aria-hidden="true" />
          {t("br.another")}
        </button>
      </div>
    </div>
  );
}

export default function BrainBreak() {
  const { t } = useI18n();
  const [mode, setMode] = useState("breathe");
  useShare("tool:break", { mode }, { mode: setMode });
  return (
    <div className="tool-stack">
      <fieldset className="segmented">
        <legend className="sr-only">{t("tool.brainbreak")}</legend>
        {["breathe", "move"].map((id) => (
          <label key={id}>
            <input type="radio" name="break-mode" className="peer sr-only" checked={mode === id} onChange={() => setMode(id)} />
            <span className="segmented-option">{t(`br.${id}`)}</span>
          </label>
        ))}
      </fieldset>
      {mode === "breathe" ? <Breathe /> : <Move />}
    </div>
  );
}
