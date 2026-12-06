import { useState } from "react";
import {
  PiArrowCounterClockwiseBold,
  PiEyeBold,
  PiEyeSlashBold,
  PiMinusBold,
  PiPencilSimpleBold,
  PiPlusBold,
  PiTrashBold,
  PiTrophyBold,
} from "react-icons/pi";
import { useI18n } from "../i18n";
import { useMirror } from "../pair";

const colors = ["rgb(var(--brand-600))", "#e8590c", "#2563eb", "#c026d3", "#ca8a04", "#dc2626"];
const MAX_OPTIONS = 6;

// Ready-made option sets for the questions teachers ask most.
const presets = [
  { id: "yesno", options: () => ["poll.yes", "poll.no"] },
  { id: "abcd", options: () => ["A", "B", "C", "D"], literal: true },
  { id: "agree", options: () => ["poll.agree", "poll.unsure", "poll.disagree"] },
  { id: "mood", options: () => ["😀", "😐", "😞"], literal: true },
];

export default function Poll() {
  const { t } = useI18n();
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(() => [t("poll.yes"), t("poll.no")]);
  const [votes, setVotes] = useState(null);
  const [hidden, setHidden] = useState(false);
  const [lastVote, setLastVote] = useState(null);

  useMirror("tool:poll", { question, options, votes, hidden }, (shared) => {
    setQuestion(shared.question);
    setOptions(shared.options);
    setVotes(shared.votes);
    setHidden(shared.hidden);
    setLastVote(null);
  });

  const filled = options.map((option) => option.trim()).filter(Boolean);

  if (!votes) {
    return (
      <form className="tool-stack" onSubmit={(event) => {
        event.preventDefault();
        if (filled.length < 2) return;
        setOptions(filled);
        setVotes(filled.map(() => 0));
        setLastVote(null);
      }}>
        <label className="tool-stack">
          <span className="field-label">{t("poll.question")}</span>
          <input className="tool-input" value={question} maxLength={140} autoFocus
            placeholder={t("poll.questionPlaceholder")} onChange={(event) => setQuestion(event.target.value)} />
        </label>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("poll.presets")}>
          {presets.map(({ id, options: make, literal }) => (
            <button key={id} type="button" className="chip"
              onClick={() => setOptions(make().map((key) => (literal ? key : t(key))))}>
              {t(`poll.preset.${id}`)}
            </button>
          ))}
        </div>

        <fieldset className="tool-stack gap-2">
          <legend className="field-label mb-2">{t("poll.options")}</legend>
          {options.map((option, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: colors[index] }} aria-hidden="true" />
              <input className="tool-input min-w-0 flex-1" value={option} maxLength={40}
                aria-label={t("poll.optionN", { n: index + 1 })}
                onChange={(event) => setOptions((list) => list.map((item, i) => (i === index ? event.target.value : item)))} />
              <button type="button" className="icon-button" aria-label={t("poll.removeOption", { n: index + 1 })}
                disabled={options.length <= 2} onClick={() => setOptions((list) => list.filter((_, i) => i !== index))}>
                <PiTrashBold aria-hidden="true" />
              </button>
            </div>
          ))}
          {options.length < MAX_OPTIONS && (
            <button type="button" className="secondary-button" onClick={() => setOptions((list) => [...list, ""])}>
              <PiPlusBold aria-hidden="true" />
              {t("poll.addOption")}
            </button>
          )}
        </fieldset>

        <button className="primary-button" disabled={filled.length < 2}>{t("poll.start")}</button>
      </form>
    );
  }

  const total = votes.reduce((sum, count) => sum + count, 0);
  const top = Math.max(...votes);
  const winners = top > 0 ? votes.flatMap((count, index) => (count === top ? [index] : [])) : [];

  const vote = (index, change) => {
    setVotes((list) => list.map((count, i) => (i === index ? Math.max(0, count + change) : count)));
    if (change > 0) setLastVote(index);
  };

  return (
    <div className="tool-stack">
      {question.trim() && <h3 className="poll-question">{question}</h3>}

      <ul className="tool-stack gap-2" aria-label={t("poll.results")}>
        {options.map((option, index) => {
          const share = total ? votes[index] / total : 0;
          const winner = !hidden && winners.includes(index) && winners.length === 1 && total > 1;
          return (
            <li key={index} className="poll-row" data-winner={winner}>
              <button type="button" className="poll-vote" style={{ "--option": colors[index] }}
                aria-label={t("poll.voteFor", { name: option })} onClick={() => vote(index, 1)}>
                <span className="poll-bar" style={{ width: hidden ? "0%" : `${share * 100}%` }} aria-hidden="true" />
                <span className="poll-label">
                  {winner && <PiTrophyBold className="shrink-0 text-amber-500" aria-hidden="true" />}
                  <span className="truncate">{option}</span>
                </span>
                <span className="poll-count" aria-live="polite">
                  {hidden ? "?" : votes[index]}
                  {!hidden && total > 0 && <span className="poll-percent">{Math.round(share * 100)}%</span>}
                </span>
              </button>
              <button type="button" className="icon-button" aria-label={t("poll.unvote", { name: option })}
                disabled={!votes[index]} onClick={() => vote(index, -1)}>
                <PiMinusBold aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      <p className="text-center text-sm font-medium text-slate-600" role="status">
        {t("poll.total", { n: total })}
        {hidden && lastVote !== null && ` · ${t("poll.counted")}`}
      </p>

      <div className="tool-actions">
        <button type="button" className="primary-button" onClick={() => setHidden((value) => !value)}>
          {hidden ? <PiEyeBold aria-hidden="true" /> : <PiEyeSlashBold aria-hidden="true" />}
          {hidden ? t("poll.reveal") : t("poll.hide")}
        </button>
        <button type="button" className="secondary-button px-3" disabled={!total}
          aria-label={t("poll.reset")} title={t("poll.reset")}
          onClick={() => { setVotes(votes.map(() => 0)); setLastVote(null); }}>
          <PiArrowCounterClockwiseBold aria-hidden="true" />
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("poll.edit")} title={t("poll.edit")}
          onClick={() => setVotes(null)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
