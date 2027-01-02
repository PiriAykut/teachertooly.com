/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./science.css";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { PiArrowRightBold, PiCheckCircleFill, PiEyeBold, PiPauseBold, PiPlayBold, PiXCircleFill } from "react-icons/pi";
import { Controls, stillness, Stage, useFrame } from "../kit/ui";
import { offered } from "../kit/commands";
import { quizOver } from "./science.logic";

// The parts the science tools are drawn with.

export const useNumber = (tool) => useMemo(() => {
  const made = {};
  return (value, digits = 1) => {
    made[digits] ??= new Intl.NumberFormat(tool.locale, { maximumFractionDigits: digits });
    // Never "-0".
    return made[digits].format(Number(value.toFixed(digits)) || 0);
  };
}, [tool.locale]);

// Draws again on every frame while something moves; with reduced motion only once a second.
export function useRedraw(running) {
  const [, draw] = useReducer((n) => n + 1, 0);
  const still = stillness();
  useFrame(running && !still, draw);
  useEffect(() => {
    if (!running || !still) return undefined;
    const timer = setInterval(draw, 1000);
    return () => clearInterval(timer);
  }, [running, still]);
}

// [ref for the element around a drawing, is it narrow?]: for drawings that leave their margin out.
export function useNarrow(limit = 480) {
  const box = useRef(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < limit));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [limit]);
  return [box, narrow];
}

export function Slide({ label, value, min, max, step = 1, onChange, show, disabled }) {
  return (
    <label className="lab-sc-slide tool-control">
      <span>{label}</span><output>{show ? show(value) : value}</output>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} aria-label={label} style={{ "--fill": `${((value - min) / (max - min || 1)) * 100}%` }} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

// Controls as the tool lists them: choices and buttons in rows, amounts as sliders.
function Dials({ tool, ids }) {
  const number = useNumber(tool);
  const list = tool.controls.filter((item) => ids(item.id) && item.type !== "info");
  const amounts = list.filter((item) => item.type === "step");
  return (
    <>
      {list.length > amounts.length && <Controls tool={tool} only={list.filter((item) => item.type !== "step").map((item) => item.id)} />}
      {amounts.length > 0 && (
        <div className="lab-sc-slides">
          {amounts.map((item) => <Slide key={item.id} {...item} show={(value) => number(value, 3)} onChange={(value) => tool.act(item.id, value)} />)}
        </div>
      )}
    </>
  );
}

// The frame of a science tool: the drawing, its main controls, then `more` (ids of controls
// seldom needed) and in small letters `hint` and `note`, what the model leaves out.
// What a control shows may depend on the time (a run that has ended), so the list is asked for
// again at every drawing; useTool only makes a new one when the contents change.
export function Lab({ tool: given, children, more = [], without = [], top = null, hint, note, ...rest }) {
  const list = given.watching ? given.controls : given.def.controls(given.state, given.w).filter(Boolean);
  // The same list as before is the same tool: what is set by hand is then left as it is drawn.
  const told = JSON.stringify(offered(list));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tool = useMemo(() => ({ ...given, controls: list }), [given, told]);
  const [rare, out] = [more.join(" "), without.join(" ")];
  const aside = useMemo(() => {
    const [later, left] = [rare.split(" "), out.split(" ")];
    return (
      <div className="lab-sc-dials">
        {top}
        <Dials tool={tool} ids={(id) => !later.includes(id) && !left.includes(id)} />
        <Dials tool={tool} ids={(id) => later.includes(id)} />
        {(hint || note) && <div className="kit-about">{hint && <p className="tool-hint">{hint}</p>}{note && <p className="tool-hint">{note}</p>}</div>}
      </div>
    );
  }, [tool, rare, out, top, hint, note]);
  return <Stage tool={tool} className="lab-sc" controls={false} {...rest} aside={aside}>{children}</Stage>;
}
export const runButton = (w, running, main = true) => ({ id: running ? "pause" : "start", type: "button", label: w(running ? "pause" : "start"), icon: running ? PiPauseBold : PiPlayBold, main });
export const runWords = { start: ["Başlat", "Start"], pause: ["Duraklat", "Pause"] };

// Measured values, big enough to be read from the back.
export function Facts({ items, className = "" }) {
  return (
    <dl className={`lab-sc-facts ${className}`}>
      {items.filter(Boolean).map(({ label, value, color, key }) => <div key={key ?? label} style={color ? { "--dot": color } : undefined} data-dot={color ? "" : undefined}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}

export function Arrow({ x1, y1, x2, y2, color = "#334155", width = 4, head = 12, dashed = false, ...rest }) {
  const long = Math.hypot(x2 - x1, y2 - y1);
  if (long < 1) return null;
  const size = Math.min(head, long);
  const [ux, uy] = [(x2 - x1) / long, (y2 - y1) / long];
  const [bx, by] = [x2 - ux * size, y2 - uy * size];
  return (
    <g {...rest}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeDasharray={dashed ? "8 6" : undefined} strokeLinecap={dashed ? "butt" : "round"} />
      <path d={`M${x2} ${y2}L${bx - uy * size * 0.55} ${by + ux * size * 0.55}L${bx + uy * size * 0.55} ${by - ux * size * 0.55}Z`} fill={color} />
    </g>
  );
}

// Text in a drawing: its size follows how small the drawing is shown (science.css).
export function T({ size = "m", color, anchor = "middle", halo = false, soft = false, className = "", style, ...rest }) {
  return <text className={`lab-sc-t ${className}`} data-size={size} data-halo={halo || undefined} data-soft={soft ? "" : undefined} textAnchor={anchor} style={{ ...(color ? { fill: color } : {}), ...style }} {...rest} />;
}

// --- "Find it" -----------------------------------------------------------
export const quizWords = {
  quiz: ["Bul Bakalım", "Find It"], endQuiz: ["Testi Bitir", "End The Quiz"], next: ["Sonraki", "Next"], showIt: ["Yerini Göster", "Show Where"],
  find: ["Şunu bulun:", "Find this:"], quizDone: ["Test bitti!", "The quiz is over!"], score: ["İlk denemede doğru: {n} / {all}", "Right at the first try: {n} / {all}"],
  right: ["Doğru!", "Right!"], wrong: ["Bu, {name}. Tekrar deneyin.", "That is {name}. Try again."], again: ["Tekrar Oyna", "Play Again"], shownIt: ["İşte burada.", "Here it is."],
};
export const quizControls = (quiz, w) => (!quiz
  ? [{ id: "quiz", type: "button", label: w("quiz"), icon: PiEyeBold }]
  : [
    quizOver(quiz) ? { id: "quiz", type: "button", label: w("again"), main: true } : { id: "next", type: "button", label: w(quiz.done ? "next" : "showIt"), icon: quiz.done ? PiArrowRightBold : PiEyeBold, main: quiz.done },
    { id: "endQuiz", type: "button", label: w("endQuiz") },
  ]);
export function QuizBar({ quiz, w, name }) {
  const over = quizOver(quiz);
  const target = quiz.order[quiz.n];
  const last = quiz.missed[quiz.missed.length - 1];
  return (
    <div className="lab-sc-quiz" role="status" data-good={(!over && quiz.done) || undefined}>
      {over ? <><b>{w("quizDone")}</b><span>{w("score", { n: quiz.score, all: quiz.order.length })}</span></> : (
        <>
          <span>{w("find")}</span><b>{name(target)}</b><small>{quiz.n + 1} / {quiz.order.length}</small>
          {quiz.done && <em data-good><PiCheckCircleFill aria-hidden="true" />{w(quiz.shown ? "shownIt" : "right")}</em>}
          {!quiz.done && last && <em data-bad><PiXCircleFill aria-hidden="true" />{w("wrong", { name: name(last) })}</em>}
        </>
      )}
    </div>
  );
}
// Something on a drawing that can be pressed: with a finger, the mouse or the keyboard.
export function Spot({ label, onPress, pressed, children, ...rest }) {
  if (!onPress) return <g {...rest}>{children}</g>;
  return (
    <g role="button" tabIndex={0} aria-label={label} aria-pressed={pressed} className="lab-sc-spot" onClick={onPress}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onPress(); } }} {...rest}>
      {children}
    </g>
  );
}
