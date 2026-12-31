import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { PiArrowCounterClockwiseBold, PiDiceFiveBold, PiCoinBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { useShare } from "../pair";

// Pip positions on a 3×3 grid (1 = top-left … 9 = bottom-right) for each face.
const pips = {
  1: [5],
  2: [3, 7],
  3: [3, 5, 7],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
};

const roll = () => 1 + Math.floor(Math.random() * 6);
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function Die({ value, rolling }) {
  return (
    <div className="die" data-rolling={rolling} role="img" aria-label={String(value)}>
      {Array.from({ length: 9 }, (_, index) => (
        <span key={index} className={pips[value].includes(index + 1) ? "die-pip" : ""} />
      ))}
    </div>
  );
}

Die.propTypes = {
  value: PropTypes.number.isRequired,
  rolling: PropTypes.bool.isRequired,
};

function Dice() {
  const { t } = useI18n();
  const [count, setCount] = useState(2);
  const [values, setValues] = useState([4, 2, 6]);
  const [rolling, setRolling] = useState(false);
  // The last rolls, newest first, each with the dice that were in it.
  const [history, setHistory] = useState([]);
  useShare("tool:dice", { count, values, history }, { count: setCount, values: setValues, history: setHistory });
  const timer = useRef(null);

  useEffect(() => () => clearInterval(timer.current), []);

  const start = () => {
    const finish = () => {
      clearInterval(timer.current);
      const rolled = [roll(), roll(), roll()];
      setValues(rolled);
      setHistory((list) => [rolled.slice(0, count), ...list].slice(0, 10));
      setRolling(false);
    };
    if (reducedMotion()) return finish();
    setRolling(true);
    let ticks = 0;
    // Faces tumble for about half a second before settling.
    timer.current = setInterval(() => {
      setValues([roll(), roll(), roll()]);
      if (++ticks >= 8) finish();
    }, 70);
  };

  const shown = values.slice(0, count);
  const total = shown.reduce((sum, value) => sum + value, 0);

  return (
    <div className="tool-stack">
      <div className="dice-row" style={{ "--dice": count }}>
        {shown.map((value, index) => <Die key={index} value={value} rolling={rolling} />)}
      </div>
      <p className="tool-status text-slate-700" role="status" aria-live="polite">
        {rolling ? "…" : count > 1 ? t("dice.total", { n: total }) : t("dice.result", { n: total })}
      </p>
      <div className="flex justify-center gap-1.5" role="group" aria-label={t("dice.count")}>
        {[1, 2, 3].map((n) => (
          <button key={n} type="button" className="chip min-w-16" aria-pressed={count === n} disabled={rolling}
            onClick={() => setCount(n)}>
            {t("dice.nDice", { n })}
          </button>
        ))}
      </div>
      <button className="primary-button" onClick={start} disabled={rolling}>
        <PiDiceFiveBold aria-hidden="true" />
        {t("dice.roll")}
      </button>
      {history.length > 0 && (
        <section className="picked-list">
          <div className="flex items-center justify-between gap-2">
            <h3>{t("dice.history")}</h3>
            <button type="button" className="secondary-button" disabled={rolling} onClick={() => setHistory([])}>
              <PiArrowCounterClockwiseBold aria-hidden="true" />
              {t("common.reset")}
            </button>
          </div>
          <ol>
            {history.map((dice, index) => (
              <li key={history.length - index}>{dice.length > 1 ? <>{dice.join(" + ")} = <b>{dice.reduce((sum, value) => sum + value, 0)}</b></> : <b>{dice[0]}</b>}</li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

function Coin() {
  const { t } = useI18n();
  const [side, setSide] = useState(null);
  const [flipping, setFlipping] = useState(false);
  const [tally, setTally] = useState({ heads: 0, tails: 0 });
  useShare("tool:coin", { side, tally }, { side: setSide, tally: setTally });
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const flip = () => {
    const result = Math.random() < 0.5 ? "heads" : "tails";
    const land = () => {
      setSide(result);
      setFlipping(false);
      setTally((counts) => ({ ...counts, [result]: counts[result] + 1 }));
    };
    if (reducedMotion()) return land();
    setFlipping(true);
    timer.current = setTimeout(land, 700);
  };

  return (
    <div className="tool-stack">
      <div className="coin" data-side={side ?? "none"} data-flipping={flipping} aria-hidden="true">
        {!flipping && side ? t(`coin.${side}`) : "?"}
      </div>
      <p className="tool-status text-slate-900" role="status" aria-live="polite">
        {flipping ? "…" : side ? t(`coin.${side}`) : t("coin.prompt")}
      </p>
      <div className="flex items-center justify-center gap-3 text-sm font-medium tabular-nums text-slate-600">
        <span>{t("coin.heads")}: {tally.heads}</span>
        <span aria-hidden="true">·</span>
        <span>{t("coin.tails")}: {tally.tails}</span>
        {(tally.heads > 0 || tally.tails > 0) && (
          <button type="button" className="icon-button min-w-9 h-9 text-base" aria-label={t("coin.resetTally")} title={t("coin.resetTally")}
            onClick={() => { setTally({ heads: 0, tails: 0 }); setSide(null); }}>
            <PiArrowCounterClockwiseBold aria-hidden="true" />
          </button>
        )}
      </div>
      <button className="primary-button" onClick={flip} disabled={flipping}>
        <PiCoinBold aria-hidden="true" />
        {t("coin.flip")}
      </button>
    </div>
  );
}

export default function DiceCoin() {
  const { t } = useI18n();
  const [mode, setMode] = useState("dice");
  useShare("tool:dicecoin", { mode }, { mode: setMode });

  return (
    <div className="tool-stack">
      <fieldset className="segmented">
        <legend className="sr-only">{t("tool.dicecoin")}</legend>
        {["dice", "coin"].map((id) => (
          <label key={id}>
            <input type="radio" name="dice-coin-mode" className="peer sr-only" checked={mode === id} onChange={() => setMode(id)} />
            <span className="segmented-option">{t(`dicecoin.${id}`)}</span>
          </label>
        ))}
      </fieldset>
      {mode === "dice" ? <Dice /> : <Coin />}
    </div>
  );
}
