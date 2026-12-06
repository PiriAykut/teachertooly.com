import { useEffect, useMemo, useState } from "react";
import { PiArrowLeftBold, PiCaretLeftBold, PiCaretRightBold, PiChartBarBold, PiCheckBold, PiDownloadSimpleBold, PiEraserBold, PiPencilSimpleBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import ClassListBar from "../components/ClassListBar";
import useClassList, { parseNames, useRoster } from "../hooks/useClassList";
import { loadSaved, save } from "../utils/words";
import { useShare } from "../pair";

// Yoklama: the class list as cards. A tap marks a pupil present, then absent, then late,
// then unmarked again. Each day is kept per class, and the report adds the days up.

const storageKey = "ftt-attendance";
const marks = ["p", "a", "l"];
const markKey = { p: "at.present", a: "at.absent", l: "at.late" };

const dayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const fromKey = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export default function Attendance() {
  const { locale, t } = useI18n();
  const [list, setList] = useClassList();
  useShare("tool:list", { list }, { list: setList });
  const roster = useRoster();
  const names = useMemo(() => [...new Set(parseNames(list))], [list]);
  const [editing, setEditing] = useState(() => !names.length);
  const [report, setReport] = useState(false);
  const [records, setRecords] = useState(() => loadSaved(storageKey).records ?? {});
  const [date, setDate] = useState(() => dayKey(new Date()));
  useShare("tool:attendance", { editing, report, records, date }, { editing: setEditing, report: setReport, records: setRecords, date: setDate });

  useEffect(() => save(storageKey, { records }), [records]);

  const classId = roster.active?.id ?? "board";
  const classRecords = records[classId] ?? {};
  const day = classRecords[date] ?? {};

  const setDay = (next) => setRecords((all) => {
    const mine = { ...(all[classId] ?? {}) };
    if (Object.keys(next).length) mine[date] = next;
    else delete mine[date];
    return { ...all, [classId]: mine };
  });
  const cycle = (name) => {
    const at = marks.indexOf(day[name]);
    const next = { ...day };
    if (at === marks.length - 1) delete next[name];
    else next[name] = marks[at + 1];
    setDay(next);
  };
  const allPresent = () => setDay(Object.fromEntries(names.map((name) => [name, day[name] ?? "p"])));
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

  const dates = Object.keys(classRecords).sort();
  const count = (mark) => names.filter((name) => day[name] === mark).length;
  const className = roster.active ? roster.active.name || t("classes.default", { n: roster.classes.indexOf(roster.active) + 1 }) : "";

  if (report) {
    const rows = names.map((name) => {
      const totals = { p: 0, a: 0, l: 0 };
      for (const key of dates) {
        const mark = classRecords[key][name];
        if (mark) totals[mark] += 1;
      }
      const marked = totals.p + totals.a + totals.l;
      return { name, ...totals, rate: marked ? Math.round(((totals.p + totals.l) / marked) * 100) : null };
    });
    const download = () => {
      const quote = (value) => `"${String(value).replaceAll('"', '""')}"`;
      const head = [t("at.student"), ...dates, t("at.present"), t("at.absent"), t("at.late")];
      const lines = rows.map((row) => [row.name, ...dates.map((key) => (classRecords[key][row.name] ? t(markKey[classRecords[key][row.name]]) : "")), row.p, row.a, row.l]);
      const csv = "﻿" + [head, ...lines].map((line) => line.map(quote).join(",")).join("\r\n");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      link.download = `${t("tool.attendance")}${className ? ` - ${className}` : ""}.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };
    return (
      <div className="tool-stack">
        <p className="tool-hint">{className && <b>{className} · </b>}{t("at.days", { n: dates.length })}</p>
        {dates.length ? (
          <div className="tt-scroll">
            <table className="at-report">
              <thead>
                <tr>
                  <th scope="col">{t("at.student")}</th>
                  <th scope="col" data-mark="p">{t("at.present")}</th>
                  <th scope="col" data-mark="a">{t("at.absent")}</th>
                  <th scope="col" data-mark="l">{t("at.late")}</th>
                  <th scope="col">{t("at.rate")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    <td>{row.p}</td>
                    <td data-high={row.a >= 3 || undefined}>{row.a}</td>
                    <td>{row.l}</td>
                    <td>{row.rate === null ? "—" : new Intl.NumberFormat(locale, { style: "percent" }).format(row.rate / 100)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="at-empty">{t("at.noRecords")}</p>}
        <div className="tool-actions">
          <button type="button" className="secondary-button" onClick={() => setReport(false)}>
            <PiArrowLeftBold className="rtl-flip" aria-hidden="true" />
            {t("at.back")}
          </button>
          <button type="button" className="primary-button" disabled={!dates.length} onClick={download}>
            <PiDownloadSimpleBold aria-hidden="true" />
            {t("at.download")}
          </button>
        </div>
      </div>
    );
  }

  const isToday = date === dayKey(new Date());
  return (
    <div className="tool-stack">
      <div className="at-head">
        <button type="button" className="secondary-button px-3" aria-label={t("at.prev")} onClick={() => shift(-1)}>
          <PiCaretLeftBold className="rtl-flip" aria-hidden="true" />
        </button>
        <p className="at-date">
          <b>{new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(fromKey(date))}</b>
          {className && <span>{className}</span>}
        </p>
        <button type="button" className="secondary-button px-3" aria-label={t("at.next")} onClick={() => shift(1)}>
          <PiCaretRightBold className="rtl-flip" aria-hidden="true" />
        </button>
        {!isToday && (
          <button type="button" className="secondary-button" onClick={() => setDate(dayKey(new Date()))}>{t("at.today")}</button>
        )}
      </div>

      <ul className="at-counts" aria-live="polite">
        <li data-mark="p">{t("at.present")} <b>{count("p")}</b></li>
        <li data-mark="a">{t("at.absent")} <b>{count("a")}</b></li>
        <li data-mark="l">{t("at.late")} <b>{count("l")}</b></li>
        <li>{t("at.unmarked")} <b>{names.length - count("p") - count("a") - count("l")}</b></li>
      </ul>

      <ul className="at-grid">
        {names.map((name) => (
          <li key={name}>
            <button type="button" className="at-card" data-mark={day[name]} onClick={() => cycle(name)}
              aria-label={`${name}: ${day[name] ? t(markKey[day[name]]) : t("at.unmarked")}`}>
              <b>{name}</b>
              <small>{day[name] ? t(markKey[day[name]]) : "—"}</small>
            </button>
          </li>
        ))}
      </ul>
      <p className="tool-hint">{t("at.tapHint")}</p>

      <div className="tool-actions">
        <button type="button" className="primary-button" onClick={allPresent}>
          <PiCheckBold aria-hidden="true" />
          {t("at.allPresent")}
        </button>
        <button type="button" className="secondary-button" disabled={!Object.keys(day).length} onClick={() => setDay({})}>
          <PiEraserBold aria-hidden="true" />
          {t("at.clear")}
        </button>
        <button type="button" className="secondary-button" onClick={() => setReport(true)}>
          <PiChartBarBold aria-hidden="true" />
          {t("at.report")}
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("list.edit")} title={t("list.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
