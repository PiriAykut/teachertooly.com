import { useEffect, useMemo, useState } from "react";
import { PiArrowLeftBold, PiCheckBold, PiEyeBold, PiPencilSimpleBold, PiPlayFill, PiTrophyDuotone, PiUsersBold, PiXBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { usePlan } from "../account";
import { ProNote } from "../components/Account";
import { loadSaved, save } from "../utils/words";
import { playEffect } from "../utils/sounds";
import { useShare } from "../pair";

// Kategori Yarışması: a board of categories with 100-500 point cards. A team picks a card,
// the question opens large, the teacher shows the answer and gives (or takes) the points.
// Written as plain text: "# Category" starts a column, then "question : answer" lines.

const storageKey = "ftt-categoryquiz";
const POINTS = [100, 200, 300, 400, 500];
const teamHues = [217, 345, 150, 35];

const parse = (text) => {
  const categories = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#")) {
      categories.push({ name: line.replace(/^#+\s*/, ""), questions: [] });
      continue;
    }
    if (!categories.length) categories.push({ name: "", questions: [] });
    // The answer is after the last colon, so a question may hold colons of its own.
    const at = line.lastIndexOf(":");
    const question = at > 0 ? line.slice(0, at).trim() : line;
    const answer = at > 0 ? line.slice(at + 1).trim() : "";
    categories[categories.length - 1].questions.push({ question, answer });
  }
  return categories.filter((category) => category.questions.length).slice(0, 6)
    .map((category) => ({ ...category, questions: category.questions.slice(0, POINTS.length) }));
};

export default function CategoryQuiz() {
  const { t } = useI18n();
  const [saved] = useState(() => loadSaved(storageKey));
  const [text, setText] = useState(saved.text ?? "");
  const [editing, setEditing] = useState(!saved.text || !saved.playing);
  const [teamCount, setTeamCount] = useState(saved.teamCount ?? 2);
  const [scores, setScores] = useState(saved.scores ?? [0, 0, 0, 0]);
  const [used, setUsed] = useState(saved.used ?? []);
  const [open, setOpen] = useState(null); // { c, q }
  const [shown, setShown] = useState(false);
  useShare("tool:quiz", { text, editing, teamCount, scores, used, open, shown }, { text: setText, editing: setEditing, teamCount: setTeamCount, scores: setScores, used: setUsed, open: setOpen, shown: setShown });

  const { wordLimit } = usePlan();
  const allCategories = useMemo(() => parse(text), [text]);
  const total = allCategories.reduce((sum, category) => sum + category.questions.length, 0);
  // The free plan's limit counts questions, taken a row at a time so every column stays fair.
  const categories = useMemo(() => {
    if (!wordLimit) return allCategories;
    let left = wordLimit;
    const rows = Math.max(1, Math.floor(wordLimit / Math.max(1, allCategories.length)));
    return allCategories.map((category) => {
      const take = Math.min(category.questions.length, rows, left);
      left -= take;
      return { ...category, questions: category.questions.slice(0, take) };
    }).filter((category) => category.questions.length);
  }, [allCategories, wordLimit]);
  const count = categories.reduce((sum, category) => sum + category.questions.length, 0);

  useEffect(() => save(storageKey, { text, teamCount, scores, used, playing: !editing }), [text, teamCount, scores, used, editing]);

  const begin = () => {
    setScores([0, 0, 0, 0]);
    setUsed([]);
    setOpen(null);
    setEditing(false);
  };

  if (editing || !categories.length) {
    return (
      <form className="tool-stack" onSubmit={(event) => { event.preventDefault(); if (count) begin(); }}>
        <label className="tool-stack">
          <span className="flex items-baseline justify-between gap-2">
            <span className="field-label">{t("cq.label")}</span>
            <span className="text-sm text-slate-500">{t("cq.count", { c: categories.length, n: count })}</span>
          </span>
          <textarea className="tool-input word-list-input cq-input" value={text} placeholder={t("cq.placeholder")} spellCheck={false}
            onChange={(event) => setText(event.target.value)} />
        </label>
        <p className="tool-hint">{t("cq.hint")}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="field-label inline-flex items-center gap-1.5"><PiUsersBold aria-hidden="true" />{t("ww.teams")}</span>
          {[2, 3, 4].map((n) => (
            <button key={n} type="button" className="chip" aria-pressed={teamCount === n} onClick={() => setTeamCount(n)}>{n}</button>
          ))}
        </div>
        <ProNote total={total} />
        <button className="primary-button" disabled={!count}>
          <PiPlayFill aria-hidden="true" />
          {t("cq.start")}
        </button>
      </form>
    );
  }

  const key = (c, q) => `${c}-${q}`;
  const rows = Math.max(...categories.map((category) => category.questions.length));
  const finished = used.length >= count;
  const best = Math.max(...scores.slice(0, teamCount));
  const winners = scores.slice(0, teamCount).map((score, i) => (score === best ? i : -1)).filter((i) => i >= 0);
  const team = (n) => t("ww.team", { n: n + 1 });
  const card = open && categories[open.c]?.questions[open.q];
  const value = open ? POINTS[open.q] : 0;

  const close = () => {
    setUsed((list) => (list.includes(key(open.c, open.q)) ? list : [...list, key(open.c, open.q)]));
    setOpen(null);
    setShown(false);
  };
  const give = (who, sign) => {
    setScores((list) => list.map((score, i) => (i === who ? score + sign * value : score)));
    playEffect(sign > 0 ? "correct" : "wrong");
    if (sign > 0) close();
  };

  return (
    <div className="tool-stack">
      <ol className="ww-teams">
        {scores.slice(0, teamCount).map((score, i) => (
          <li key={i} className="ww-team" data-turn={finished && winners.includes(i) && best > 0} style={{ "--hue": teamHues[i] }}>
            <span>{team(i)}</span>
            <b>{score}</b>
          </li>
        ))}
      </ol>

      {card ? (
        <div className="cq-card">
          <p className="cq-card-head">
            <span>{categories[open.c].name || t("cq.category")}</span>
            <b>{value}</b>
          </p>
          <p className="cq-question">{card.question}</p>
          {shown ? (
            <p className="cq-answer">{card.answer || "—"}</p>
          ) : (
            <button type="button" className="secondary-button cq-reveal" onClick={() => setShown(true)}>
              <PiEyeBold aria-hidden="true" />
              {t("cq.showAnswer")}
            </button>
          )}
          <div className="cq-award">
            {scores.slice(0, teamCount).map((_, i) => (
              <span key={i} className="cq-award-team" style={{ "--hue": teamHues[i] }}>
                <b>{team(i)}</b>
                <button type="button" className="cq-plus" aria-label={t("cq.right", { team: team(i), n: value })} onClick={() => give(i, 1)}>
                  <PiCheckBold aria-hidden="true" />+{value}
                </button>
                <button type="button" className="cq-minus" aria-label={t("cq.wrong", { team: team(i), n: value })} onClick={() => give(i, -1)}>
                  <PiXBold aria-hidden="true" />−{value}
                </button>
              </span>
            ))}
          </div>
          <button type="button" className="secondary-button self-center" onClick={close}>
            <PiArrowLeftBold className="rtl-flip" aria-hidden="true" />
            {t("cq.nobody")}
          </button>
        </div>
      ) : (
        <>
          <div className="cq-board" style={{ gridTemplateColumns: `repeat(${categories.length}, minmax(0, 1fr))` }}>
            {categories.map((category, c) => <p key={`h${c}`} className="cq-head">{category.name || t("cq.category")}</p>)}
            {Array.from({ length: rows }, (_, q) => categories.map((category, c) => (
              category.questions[q] ? (
                <button key={key(c, q)} type="button" className="cq-cell" disabled={used.includes(key(c, q))}
                  onClick={() => { setOpen({ c, q }); setShown(false); }}>
                  {used.includes(key(c, q)) ? "" : POINTS[q]}
                </button>
              ) : <span key={key(c, q)} />
            )))}
          </div>
          {finished && (
            <p className="cq-winner" role="status">
              <PiTrophyDuotone aria-hidden="true" />
              {best > 0 ? t("cq.winner", { team: winners.map(team).join(" & ") }) : t("cq.over")}
            </p>
          )}
        </>
      )}

      <div className="tool-actions">
        <button type="button" className="secondary-button" onClick={begin}>{t("cq.restart")}</button>
        <button type="button" className="secondary-button px-3" aria-label={t("list.edit")} title={t("list.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
