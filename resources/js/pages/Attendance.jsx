import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { PiArrowLeftBold, PiCaretLeftBold, PiCaretRightBold, PiChartBarBold, PiCheckBold, PiCheckCircleFill, PiEraserBold, PiFileXlsDuotone, PiFlagCheckeredBold, PiPencilSimpleBold, PiUserCircleDuotone } from "react-icons/pi";
import { useI18n } from "../i18n";
import { useAccount } from "../account";
import ClassListBar from "../components/ClassListBar";
import ConfirmDialog from "../components/ConfirmDialog";
import AttendanceReport from "../components/AttendanceReport";
import useClassList, { parseNames, useRoster } from "../hooks/useClassList";
import { dayKey, dotted, downloadAttendance, fromKey, markKey, marks, namesOf, percent, removeFromAccount, saveToAccount, summary, useAttendanceHistory, useAttendanceSource } from "../utils/attendance";
import { loadSaved, save } from "../utils/words";
import { usePair, useShare } from "../pair";

// Yoklama: each pupil is marked present, absent or late; Finish closes the day (whoever is
// left unmarked was there). Days are kept per class on the device and with a teacher's
// account, where the profile page reports on them too: the account signed in here, or the
// one that connected this board.

const storageKey = "ftt-attendance";

export default function Attendance() {
  const { locale, lang, t } = useI18n();
  const { user } = useAccount();
  const { room } = usePair();
  const source = useAttendanceSource();
  const [list, setList] = useClassList();
  useShare("tool:list", { list }, { list: setList });
  const roster = useRoster();
  const names = useMemo(() => [...new Set(parseNames(list))], [list]);
  const [editing, setEditing] = useState(() => !names.length);
  const [report, setReport] = useState(false);
  const [records, setRecords] = useState(() => loadSaved(storageKey).records ?? {});
  // "classId|date" → "open" (being changed here) or "done" (finished)
  const [states, setStates] = useState(() => loadSaved(storageKey).states ?? {});
  const [date, setDate] = useState(() => dayKey(new Date()));
  const [clearing, setClearing] = useState(false);
  // The class being taken, shared with paired devices: a board without a sign-in learns it
  // from the teacher's device.
  const [klass, setKlass] = useState(() => loadSaved(storageKey).klass);
  useShare("tool:attendance", { editing, report, records, states, date, klass }, { editing: setEditing, report: setReport, records: setRecords, states: setStates, date: setDate, klass: (next) => takeClass(next) });

  useEffect(() => save(storageKey, { records, states, klass }), [records, states, klass]);

  // A signed-in teacher's own active class, unless someone else's connected this board.
  const mine = roster.active && !room?.manager ? roster.active : null;
  const mineName = mine ? mine.name || t("classes.default", { n: roster.classes.indexOf(mine) + 1 }) : "";
  useEffect(() => {
    if (mine) setKlass({ id: mine.id, name: mineName });
  }, [mine?.id, mineName]); // eslint-disable-line react-hooks/exhaustive-deps
  // The class chosen on a paired device: a teacher signed in here follows it.
  const takeClass = (next) => {
    setKlass(next);
    if (mine && next && next.id !== mine.id && roster.classes.some((item) => item.id === next.id)) roster.use(next.id);
  };

  const known = mine ? { id: mine.id, name: mineName } : room ? klass : null;
  // Asked again when another device says this day was finished.
  const history = useAttendanceHistory(source, known?.id ?? "", states[`${known?.id ?? "board"}|${date}`] === "done" ? date : "");
  const current = known ?? history.klass;
  const classId = current?.id ?? "board";
  const className = current?.name ?? "";
  // This class's days: what is on the device, and what the account has unless the day is
  // being changed here.
  const days = useMemo(() => {
    const all = { ...(records[classId] ?? {}) };
    for (const [key, item] of history.days) {
      if (item.class_id === classId && states[key] !== "open") all[item.date] = Object.fromEntries(item.marks.map((entry) => [entry.name, entry.mark]));
    }
    return all;
  }, [records, states, history, classId]);
  const day = days[date] ?? {};
  const id = `${classId}|${date}`;
  const marked = names.filter((name) => day[name]).length;
  const inAccount = history.days.has(id);
  const done = marked > 0 && states[id] !== "open" && (history.linked ? inAccount : states[id] === "done");
  // Reports count finished days, not one still being marked.
  const finished = Object.fromEntries(Object.entries(days).filter(([key]) => states[`${classId}|${key}`] !== "open"));

  const setDay = (next, state = "open") => {
    setRecords((all) => {
      const mine = { ...(all[classId] ?? {}) };
      if (Object.keys(next).length) mine[date] = next;
      else delete mine[date];
      return { ...all, [classId]: mine };
    });
    setStates((all) => ({ ...all, [id]: state }));
  };
  const choose = (name, mark) => {
    const next = { ...day };
    if (next[name] === mark) delete next[name];
    else next[name] = mark;
    setDay(next);
  };
  const allPresent = () => setDay(Object.fromEntries(names.map((name) => [name, day[name] ?? "p"])));
  const savedWords = (kept) => {
    if (!kept) return t("at.savedDevice");
    return history.account ? t("at.savedTo", { account: history.account }) : t("at.savedAccount");
  };
  const finish = () => {
    const full = Object.fromEntries(names.map((name) => [name, day[name] ?? "p"]));
    setDay(full, "done");
    if (history.linked) saveToAccount(source, { class_id: classId, class_name: className.slice(0, 60), date, marks: names.map((name) => ({ name: name.slice(0, 120), mark: full[name] })) });
    toast.success(savedWords(history.linked));
  };
  const clear = () => {
    if (inAccount) removeFromAccount(source, classId, date);
    setDay({});
    setClearing(false);
  };
  const keep = useCallback(() => setClearing(false), []);
  const shift = (by) => {
    const next = fromKey(date);
    next.setDate(next.getDate() + by);
    setDate(dayKey(next));
  };

  if (editing || !names.length) {
    return (
      <form className="tool-stack" onSubmit={(event) => { event.preventDefault(); if (names.length) setEditing(false); }}>
        <label className="tool-stack">
          <span className="flex items-baseline justify-between gap-2">
            <span className="field-label">{t("names.label")}</span>
            <span className="text-sm tabular-nums text-slate-500">{names.length === 1 ? t("names.countOne") : t("names.count", { n: names.length })}</span>
          </span>
          <textarea className="tool-input w-full resize-y leading-relaxed" rows={7} placeholder={t("names.placeholder")}
            value={list} onChange={(event) => setList(event.target.value)} />
        </label>
        <ClassListBar />
        <button className="primary-button" disabled={!names.length}>
          <PiCheckBold aria-hidden="true" />
          {t("at.start")}
        </button>
      </form>
    );
  }

  if (report) {
    return (
      <div className="tool-stack">
        {className && <p className="tool-hint"><b>{className}</b></p>}
        <AttendanceReport days={finished} names={namesOf(finished, names)} className={className} />
        <div className="tool-actions">
          <button type="button" className="secondary-button" onClick={() => setReport(false)}>
            <PiArrowLeftBold className="rtl-flip" aria-hidden="true" />
            {t("at.back")}
          </button>
        </div>
      </div>
    );
  }

  const count = (mark) => names.filter((name) => day[name] === mark).length;
  const past = summary(finished, names);
  const absentees = past.students.filter((student) => student.a).sort((a, b) => b.a - a.a).slice(0, 3);
  const isToday = date === dayKey(new Date());
  const downloadDay = () => downloadAttendance({ days: { [date]: day }, names: namesOf({ [date]: day }, names), className, label: dotted(date), lang, locale, t })
    .catch(() => toast.error(t("acct.error")));

  return (
    <div className="tool-stack">
      <div className="at-head">
        <button type="button" className="secondary-button px-3" aria-label={t("at.prev")} onClick={() => shift(-1)}>
          <PiCaretLeftBold className="rtl-flip" aria-hidden="true" />
        </button>
        <p className="at-date">
          <b>{new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(fromKey(date))}</b>
          {/* A teacher with several classes changes class here; each keeps its own days. */}
          {mine && roster.classes.length > 1 ? (
            <select className="language-select roster-select" aria-label={t("classes.choose")} value={mine.id}
              onChange={(event) => roster.use(event.target.value)}>
              {roster.classes.map((item, index) => <option key={item.id} value={item.id}>{item.name || t("classes.default", { n: index + 1 })}</option>)}
            </select>
          ) : className && <span>{className}</span>}
        </p>
        <button type="button" className="secondary-button px-3" aria-label={t("at.next")} onClick={() => shift(1)}>
          <PiCaretRightBold className="rtl-flip" aria-hidden="true" />
        </button>
        {!isToday && (
          <button type="button" className="secondary-button" onClick={() => setDate(dayKey(new Date()))}>{t("at.today")}</button>
        )}
      </div>

      {past.dates.length > 0 && (
        <button type="button" className="at-glance" onClick={() => setReport(true)}>
          <PiChartBarBold aria-hidden="true" />
          <span>
            {t("at.days", { n: past.dates.length })} · {t("at.average")} <b>{percent(past.rate, locale)}</b>
            {absentees.length > 0 && <small>{t("at.mostAbsent")}: {absentees.map((student) => `${student.name} (${student.a})`).join(", ")}</small>}
          </span>
        </button>
      )}

      <ul className="at-counts" aria-live="polite">
        <li data-mark="p">{t("at.present")} <b>{count("p")}</b></li>
        <li data-mark="a">{t("at.absent")} <b>{count("a")}</b></li>
        <li data-mark="l">{t("at.late")} <b>{count("l")}</b></li>
        <li>{t("at.unmarked")} <b>{names.length - marked}</b></li>
      </ul>

      <ul className="at-grid">
        {names.map((name) => (
          <li key={name} className="at-card" data-mark={day[name]}>
            <b title={name}>{name}</b>
            <span className="at-choose" role="group" aria-label={name}>
              {marks.map((mark) => (
                <button key={mark} type="button" data-choice={mark} aria-pressed={day[name] === mark} onClick={() => choose(name, mark)}>
                  {t(markKey[mark])}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>

      {done ? (
        <p className="at-saved" role="status">
          <PiCheckCircleFill aria-hidden="true" />
          {history.waiting.has(id) ? t("at.waiting") : savedWords(history.linked)}
        </p>
      ) : (
        <>
          <button type="button" className="primary-button at-finish" onClick={finish}>
            <PiFlagCheckeredBold aria-hidden="true" />
            {t("at.finish")}
          </button>
          <p className="tool-hint">{t("at.finishHint")}</p>
        </>
      )}
      {!user && !history.linked && roster.enabled && (
        <Link to="/login" className="roster-bar roster-link">
          <PiUserCircleDuotone aria-hidden="true" />
          {t("at.signIn")}
        </Link>
      )}

      <div className="tool-actions">
        <button type="button" className="secondary-button" disabled={marked === names.length} onClick={allPresent}>
          <PiCheckBold aria-hidden="true" />
          {t("at.allPresent")}
        </button>
        <button type="button" className="secondary-button" disabled={!marked} onClick={downloadDay}>
          <PiFileXlsDuotone aria-hidden="true" />
          {t("at.excel")}
        </button>
        <button type="button" className="secondary-button" onClick={() => setReport(true)}>
          <PiChartBarBold aria-hidden="true" />
          {t("at.report")}
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("at.clear")} title={t("at.clear")} disabled={!marked}
          onClick={() => (inAccount ? setClearing(true) : setDay({}))}>
          <PiEraserBold aria-hidden="true" />
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("list.edit")} title={t("list.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
      {clearing && createPortal(
        <ConfirmDialog open title={t("at.clear")} message={t("at.clearSaved")} confirmLabel={t("at.clear")} cancelLabel={t("settings.cancel")} onCancel={keep} onConfirm={clear} />,
        document.fullscreenElement ?? document.body,
      )}
    </div>
  );
}
