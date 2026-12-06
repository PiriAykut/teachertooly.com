import { useMemo, useRef, useState } from "react";
import { PiBackspaceBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { useShare } from "../pair";

// A calculator with big keys. It keeps the whole sum on screen ("12 + 3 × 4") so the
// class can follow it, and works out × and ÷ before + and −, like a phone calculator.
// The sum is read by a small parser, never handed to eval().

const ops = { "+": "+", "-": "−", "*": "×", "/": "÷" };

// Works out a list of tokens: numbers (as text), "+ - * /", "(" and ")".
// Returns a number, or null when the sum is unfinished or not allowed (÷ 0).
const evaluate = (tokens) => {
  let at = 0;
  const peek = () => tokens[at];
  const factor = () => {
    const token = tokens[at++];
    if (token === "-") {
      const value = factor();
      return value === null ? null : -value;
    }
    if (token === "(") {
      const value = sum();
      if (tokens[at] === ")") at += 1;
      return value;
    }
    if (token === undefined || token in ops || token === ")") return null;
    const value = Number(token);
    return Number.isFinite(value) ? value : null;
  };
  const product = () => {
    let value = factor();
    while (value !== null && (peek() === "*" || peek() === "/")) {
      const op = tokens[at++];
      const right = factor();
      if (right === null || (op === "/" && right === 0)) return null;
      value = op === "*" ? value * right : value / right;
    }
    return value;
  };
  const sum = () => {
    let value = product();
    while (value !== null && (peek() === "+" || peek() === "-")) {
      const op = tokens[at++];
      const right = product();
      if (right === null) return null;
      value = op === "+" ? value + right : value - right;
    }
    return value;
  };
  const value = sum();
  // 0.1 + 0.2 shows 0.3, not 0.30000000000000004.
  return value === null || at < tokens.length ? null : Number(value.toPrecision(12));
};

const isNumber = (token) => token !== undefined && /^[\d.]+$/.test(token);

export default function Calculator() {
  const { t, locale } = useI18n();
  const [tokens, setTokens] = useState([]);
  // After "=", the answer is shown; a digit starts a new sum, an operator carries on from it.
  const [answer, setAnswer] = useState(null);
  const [error, setError] = useState(false);
  const ref = useRef(null);
  useShare("tool:calculator", { tokens, answer, error }, { tokens: setTokens, answer: setAnswer, error: setError });

  const decimal = useMemo(() => new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === "decimal")?.value ?? ".", [locale]);
  const format = (value) => new Intl.NumberFormat(locale, { maximumFractionDigits: 10, useGrouping: Math.abs(value) >= 10000 }).format(value);
  const show = (token) => (token in ops ? ops[token] : isNumber(token) ? token.replace(".", decimal) : token);

  const open = tokens.filter((token) => token === "(").length - tokens.filter((token) => token === ")").length;
  const last = tokens.at(-1);
  const preview = answer === null && tokens.length > 1 ? evaluate([...tokens, ...Array(Math.max(0, open)).fill(")")]) : null;

  const press = (key) => {
    setError(false);
    if (key === "clear") {
      setTokens([]);
      setAnswer(null);
      return;
    }
    if (key === "back") {
      if (answer !== null) {
        setAnswer(null);
        return;
      }
      setTokens((list) => {
        const end = list.at(-1);
        if (isNumber(end) && end.length > 1) return [...list.slice(0, -1), end.slice(0, -1)];
        return list.slice(0, -1);
      });
      return;
    }
    if (key === "=") {
      if (!tokens.length) return;
      const result = evaluate([...tokens, ...Array(Math.max(0, open)).fill(")")]);
      if (result === null) {
        setError(true);
        return;
      }
      setAnswer(result);
      return;
    }
    // Carry on from an answer: an operator uses it, anything else starts afresh.
    let list = tokens;
    if (answer !== null) {
      list = key in ops ? [String(answer)] : [];
      setAnswer(null);
    }
    const end = list.at(-1);
    let next = list;
    if (/\d/.test(key)) {
      if (isNumber(end)) next = [...list.slice(0, -1), end === "0" ? key : end + key];
      else if (end === ")") next = [...list, "*", key];
      else next = [...list, key];
    } else if (key === ".") {
      if (isNumber(end)) next = end.includes(".") ? list : [...list.slice(0, -1), `${end}.`];
      else next = [...list, end === ")" ? "*" : null, "0."].filter(Boolean);
    } else if (key in ops) {
      // A minus may start a number; any other operator needs something before it.
      if (key === "-" && (end === undefined || end === "(" || (end in ops && end !== "-"))) next = [...list, "-"];
      else if (end in ops) next = list.length > 1 && !(list.at(-2) in ops) && list.at(-2) !== "(" ? [...list.slice(0, -1), key] : list;
      else if (end === undefined || end === "(") next = list;
      else next = [...list, key];
    } else if (key === "(") {
      next = isNumber(end) || end === ")" ? [...list, "*", "("] : [...list, "("];
    } else if (key === ")") {
      const depth = list.filter((token) => token === "(").length - list.filter((token) => token === ")").length;
      next = depth > 0 && (isNumber(end) || end === ")") ? [...list, ")"] : list;
    }
    setTokens(next);
  };

  const keys = [
    ["clear", "AC", "calc-key-clear"], ["(", "("], [")", ")"], ["/", "÷", "calc-key-op"],
    ["7"], ["8"], ["9"], ["*", "×", "calc-key-op"],
    ["4"], ["5"], ["6"], ["-", "−", "calc-key-op"],
    ["1"], ["2"], ["3"], ["+", "+", "calc-key-op"],
    ["0"], [".", decimal], ["back", <PiBackspaceBold key="back" className="rtl-flip" aria-hidden="true" />], ["=", "=", "calc-key-equals"],
  ];

  const expression = tokens.map(show).join(" ");
  const shown = error ? t("calc.error") : answer !== null ? format(answer) : isNumber(last) ? show(last) : preview !== null ? format(preview) : "0";

  return (
    <div
      ref={ref}
      className="tool-stack outline-none"
      tabIndex={-1}
      onPointerDown={() => ref.current.focus({ preventScroll: true })}
      onKeyDown={(event) => {
        if (event.target.closest("input, textarea")) return;
        const map = { Enter: "=", "=": "=", Backspace: "back", Delete: "clear", Escape: "clear", ",": ".", x: "*", X: "*", ":": "/" };
        const key = map[event.key] ?? event.key;
        if (/^[\d.+\-*/()=]$/.test(key) || key === "back" || key === "clear") {
          event.preventDefault();
          event.stopPropagation();
          press(key);
        }
      }}
    >
      <div className="calc-screen" dir="ltr">
        {/* A long sum is cut at its start, so the newest part stays in view. */}
        <div className="calc-expression" aria-hidden="true"><span dir="ltr">{answer !== null ? `${expression} =` : expression || "\u00a0"}</span></div>
        <output className="calc-result" data-state={error ? "error" : undefined} style={{ "--chars": Math.max(5, shown.length) }} aria-live="polite">{shown}</output>
      </div>
      <div className="calc-grid" dir="ltr">
        {keys.map(([key, label = key, kind]) => (
          <button key={key} type="button" className={`calc-key ${kind ?? ""}`}
            aria-label={key === "clear" ? t("calc.clear") : key === "back" ? t("calc.back") : undefined}
            title={key === "clear" ? t("calc.clear") : key === "back" ? t("calc.back") : undefined}
            onClick={() => press(key)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
