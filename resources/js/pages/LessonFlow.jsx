import { useEffect, useMemo, useRef, useState } from "react";
import { PiArrowCounterClockwiseBold, PiArrowLeftBold, PiArrowRightBold, PiCheckBold, PiPauseFill, PiPencilSimpleBold, PiPlayFill } from "react-icons/pi";
import { useI18n } from "../i18n";
import { loadSaved, save } from "../utils/words";
import { playEffect } from "../utils/sounds";
import { useShare } from "../pair";

// Ders Akışı: the lesson's steps in order, so the class always sees where the lesson is.
// Done steps are crossed out; a step written with minutes ("Reading | 10") gets its own
// countdown, which rings when time is up.

const storageKey = "ftt-lessonflow";

const parse = (text) => text.split("\n").map((line) => {
  const [title, minutes] = line.split("|");
  const n = Number.parseFloat(String(minutes ?? "").replace(",", "."));
  return { title: title.trim(), seconds: Number.isFinite(n) && n > 0 ? Math.round(Math.min(n, 240) * 60) : 0 };
}).filter((step) => step.title);

const clock = (seconds) => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export default function LessonFlow() {
  const { t } = useI18n();
  const [saved] = useState(() => loadSaved(storageKey));
  const [text, setText] = useState(saved.text ?? "");
  const [editing, setEditing] = useState(!saved.text || !saved.playing);
  const [current, setCurrent] = useState(saved.current ?? 0);
  // While running, the step ends at `endsAt`; when paused, `left` seconds remain.
  const [endsAt, setEndsAt] = useState(saved.endsAt ?? null);
  const [left, setLeft] = useState(saved.left ?? null);
  const [, setTick] = useState(0);
  const rang = useRef(false);
  useShare("tool:lessonflow", { text, editing, current, endsAt, left }, { text: setText, editing: setEditing, current: setCurrent, endsAt: setEndsAt, left: setLeft });

  const steps = useMemo(() => parse(text), [text]);
  const step = steps[Math.min(current, steps.length - 1)];
  const finished = current >= steps.length;

  useEffect(() => save(storageKey, { text, current, endsAt, left, playing: !editing }), [text, current, endsAt, left, editing]);

  const remaining = endsAt ? (endsAt - Date.now()) / 1000 : left ?? step?.seconds ?? 0;
  useEffect(() => {
    if (!endsAt) return undefined;
    const id = setInterval(() => {
      setTick((n) => n + 1);
      if (Date.now() >= endsAt && !rang.current) {
        rang.current = true;
        playEffect("bell");
      }
    }, 250);
    return () => clearInterval(id);
  }, [endsAt]);

  const goTo = (index) => {
    setCurrent(Math.max(0, Math.min(index, steps.length)));
    setEndsAt(null);
    setLeft(null);
    rang.current = false;
    if (index >= steps.length) playEffect("fanfare");
  };
  const start = () => {
    rang.current = false;
    setEndsAt(Date.now() + Math.max(0, remaining) * 1000);
    setLeft(null);
  };
  const pause = () => {
    setLeft(Math.max(0, remaining));
    setEndsAt(null);
  };

  if (editing || !steps.length) {
    return (
      <form className="tool-stack" onSubmit={(event) => { event.preventDefault(); if (steps.length) { setEditing(false); goTo(0); } }}>
        <label className="tool-stack">
          <span className="flex items-baseline justify-between gap-2">
            <span className="field-label">{t("lf.label")}</span>
            <span className="text-sm text-slate-500">{steps.length}</span>
          </span>
          <textarea className="tool-input word-list-input" value={text} placeholder={t("lf.placeholder")} spellCheck={false}
            onChange={(event) => setText(event.target.value)} />
        </label>
        <p className="tool-hint">{t("lf.hint")}</p>
        <button className="primary-button" disabled={!steps.length}>
          <PiPlayFill aria-hidden="true" />
          {t("lf.start")}
        </button>
      </form>
    );
  }

  const timed = !finished && step.seconds > 0;
  const over = timed && remaining <= 0;

  return (
    <div className="tool-stack">
      <ol className="lf-list">
        {steps.map((item, i) => (
          <li key={i} className="lf-step" data-state={i < current ? "done" : i === current ? "now" : "next"}>
            <span className="lf-mark" aria-hidden="true">{i < current ? <PiCheckBold /> : i + 1}</span>
            <span className="lf-title">{item.title}</span>
            {i === current && timed ? (
              <span className="lf-clock" data-over={over || undefined} data-running={Boolean(endsAt) || undefined}>{clock(remaining)}</span>
            ) : item.seconds > 0 ? (
              <small className="lf-minutes">{t("lf.minutes", { n: Math.max(1, Math.round(item.seconds / 60)) })}</small>
            ) : null}
          </li>
        ))}
      </ol>
      {finished && <p className="lf-done" role="status">{t("lf.done")}</p>}

      <div className="tool-actions">
        {finished ? (
          <button type="button" className="primary-button" onClick={() => goTo(0)}>
            <PiArrowCounterClockwiseBold aria-hidden="true" />
            {t("lf.restart")}
          </button>
        ) : (
          <>
            <button type="button" className="primary-button" onClick={() => goTo(current + 1)}>
              <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
              {current + 1 >= steps.length ? t("lf.finish") : t("lf.next")}
            </button>
            {timed && (endsAt ? (
              <button type="button" className="secondary-button" onClick={pause}>
                <PiPauseFill aria-hidden="true" />
                {t("lf.pause")}
              </button>
            ) : (
              <button type="button" className="secondary-button" disabled={over} onClick={start}>
                <PiPlayFill aria-hidden="true" />
                {t("lf.timer")}
              </button>
            ))}
          </>
        )}
        <button type="button" className="secondary-button" disabled={current === 0} onClick={() => goTo(current - 1)}>
          <PiArrowLeftBold className="rtl-flip" aria-hidden="true" />
          {t("lf.back")}
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("list.edit")} title={t("list.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
