import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { PiArrowLeftBold, PiCheckBold, PiNotePencilBold } from "react-icons/pi";
import toast from "react-hot-toast";
import { useI18n } from "../i18n";
import { accountsEnabled, useAccount } from "../account";
import { joinStudent, parseNames, splitStudent, useRoster } from "../hooks/useClassList";

// A whole class at once, as the class list used to be written: one student to a line,
// "number name" or just the name. What is saved replaces the class's list, so a line taken
// out here takes that student out of the class. /class/bulk/<class>
export default function ClassBulkEdit() {
  const { t } = useI18n();
  const { user } = useAccount();
  const roster = useRoster();
  const navigate = useNavigate();
  const { classId } = useParams();
  const item = roster.classes.find((one) => one.id === classId);
  const [text, setText] = useState(() => (item ? parseNames(item.names).join("\n") : ""));
  const [problem, setProblem] = useState(null);

  if (!accountsEnabled || !user || !item) return <Navigate to="/class" replace />;
  const name = item.name || t("classes.default", { n: roster.classes.indexOf(item) + 1 });
  const back = `/class?class=${item.id}`;
  // Tabs from Excel's columns count as spaces.
  const lines = text.split(/\r?\n/).map((one) => one.replace(/\s+/g, " ").trim()).filter(Boolean).map((one) => joinStudent(splitStudent(one)));
  const unchanged = lines.join("\n") === parseNames(item.names).join("\n");

  const save = (event) => {
    event.preventDefault();
    // A school number given twice would be the same student twice.
    const seen = new Set();
    const twice = new Set();
    for (const one of lines) {
      const { no } = splitStudent(one);
      if (no && seen.has(no)) twice.add(no);
      if (no) seen.add(no);
    }
    if (twice.size) { setProblem([...twice].join(", ")); return; }
    roster.apply({ [item.id]: { names: lines.join("\n") } });
    toast.success(t("classes.saved"));
    navigate(back);
  };

  return (
    <div>
      <Helmet>
        <title>{`${t("classes.bulkEdit")} | TeacherTooly`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <Link to={back} className="auth-link st-back">
        <PiArrowLeftBold className="rtl-flip" aria-hidden="true" />
        {t("classes.title")}
      </Link>
      <header className="adm-head">
        <PiNotePencilBold aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h1>{t("classes.bulkEdit")}</h1>
          <p>{name}</p>
        </div>
      </header>
      <form className="pf-card st-form" onSubmit={save}>
        <label className="tool-stack">
          <span className="flex items-baseline justify-between gap-2">
            <span className="field-label">{t("classes.bulkText", { name })}</span>
            <span className="cl-count">{lines.length === 1 ? t("names.countOne") : t("names.count", { n: lines.length })}</span>
          </span>
          <textarea className="tool-input cl-names st-bulk-edit w-full" spellCheck={false} autoFocus value={text}
            onChange={(event) => { setText(event.target.value); setProblem(null); }} />
        </label>
        <p className="tool-hint">{t("classes.bulkHint")} {t("classes.bulkEditHint")}</p>
        {problem && <p className="tool-error" role="alert">{t("classes.numbersTwice", { list: problem })}</p>}
        <div className="cl-actions">
          <button className="primary-button" disabled={unchanged}><PiCheckBold aria-hidden="true" />{t("classes.save")}</button>
          <Link to={back} className="secondary-button">{t("settings.cancel")}</Link>
        </div>
      </form>
    </div>
  );
}
