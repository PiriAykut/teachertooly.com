import { useEffect, useMemo, useState } from "react";
import { PiCheckBold, PiMinusBold, PiPencilSimpleBold, PiPlusBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { loadSaved, save } from "../utils/words";
import { useShare } from "../pair";

// Ders Programı: the class's week as a grid of lessons. Today's column is lit, and the
// lesson going on now is marked, with how long is left or what comes next.
// Days are counted from Monday (0) because school weeks are written that way.

const storageKey = "ftt-timetable";

const toMinutes = (time) => {
  const [h, m] = String(time).split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};
const toTime = (minutes) => {
  const value = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
};
const defaultPeriods = () => Array.from({ length: 6 }, (_, i) => ({ start: toTime(510 + i * 50), end: toTime(550 + i * 50) }));
// The same subject always gets the same colour.
const hueOf = (text) => {
  let sum = 0;
  for (const char of text.trim().toLocaleLowerCase()) sum = (sum * 31 + char.codePointAt(0)) % 997;
  return (sum * 37) % 360;
};
const nowParts = () => {
  const date = new Date();
  return { day: (date.getDay() + 6) % 7, minutes: date.getHours() * 60 + date.getMinutes() };
};

export default function Timetable() {
  const { locale, t } = useI18n();
  const [saved] = useState(() => loadSaved(storageKey));
  const [days, setDays] = useState(saved.days === 6 ? 6 : 5);
  const [periods, setPeriods] = useState(Array.isArray(saved.periods) && saved.periods.length ? saved.periods : defaultPeriods);
  const [cells, setCells] = useState(saved.cells && typeof saved.cells === "object" ? saved.cells : {});
  const [editing, setEditing] = useState(() => !Object.values(saved.cells ?? {}).some((value) => String(value).trim()));
  const [now, setNow] = useState(nowParts);
  useShare("tool:timetable", { days, periods, cells, editing }, { days: setDays, periods: setPeriods, cells: setCells, editing: setEditing });

  useEffect(() => save(storageKey, { days, periods, cells }), [days, periods, cells]);
  useEffect(() => {
    const id = setInterval(() => setNow(nowParts()), 20000);
    return () => clearInterval(id);
  }, []);

  const dayNames = useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { weekday: "short" });
    // 1 January 2024 was a Monday.
    return Array.from({ length: 7 }, (_, i) => format.format(new Date(2024, 0, 1 + i)));
  }, [locale]);
  const subjects = useMemo(() => [...new Set(Object.values(cells).map((value) => String(value).trim()).filter(Boolean))].sort(), [cells]);

  const cell = (d, p) => String(cells[`${d}-${p}`] ?? "");
  const setCell = (d, p, value) => setCells((list) => ({ ...list, [`${d}-${p}`]: value }));
  const setTime = (p, field, value) => setPeriods((list) => list.map((item, i) => (i === p ? { ...item, [field]: value } : item)));
  const addPeriod = () => setPeriods((list) => {
    const last = list[list.length - 1];
    const start = last ? toMinutes(last.start) ?? 510 : 510;
    const end = last ? toMinutes(last.end) ?? start + 40 : 550;
    const length = Math.max(10, end - start);
    return [...list, { start: toTime(end + 10), end: toTime(end + 10 + length) }];
  });
  const removePeriod = () => {
    const p = periods.length - 1;
    setPeriods((list) => list.slice(0, -1));
    setCells((list) => Object.fromEntries(Object.entries(list).filter(([key]) => !key.endsWith(`-${p}`))));
  };

  // Where the day is right now: in a lesson, in a break, before the first or after the last.
  const today = now.day < days ? now.day : null;
  const lessons = today === null ? [] : periods.map((period, p) => ({ p, start: toMinutes(period.start), end: toMinutes(period.end), subject: cell(today, p).trim() }))
    .filter((item) => item.subject && item.start !== null && item.end !== null);
  const current = lessons.find((item) => now.minutes >= item.start && now.minutes < item.end);
  const next = lessons.find((item) => item.start > now.minutes);
  let status;
  if (!lessons.length) status = { text: t("tt.noLessons") };
  else if (current) status = { tone: "now", text: t("tt.now", { subject: current.subject }), extra: t("tt.left", { n: current.end - now.minutes }) };
  else if (next && lessons[0] === next) status = { text: t("tt.first", { subject: next.subject, time: periods[next.p].start }) };
  else if (next) status = { tone: "break", text: t("tt.break"), extra: t("tt.next", { subject: next.subject, n: next.start - now.minutes }) };
  else status = { text: t("tt.over") };

  return (
    <div className="tool-stack">
      {!editing && (
        <p className="tt-status" data-tone={status.tone} role="status">
          <b>{status.text}</b>
          {status.extra && <span>{status.extra}</span>}
        </p>
      )}

      <div className="tt-scroll">
        <table className="tt-table" data-editing={editing}>
          <thead>
            <tr>
              <th aria-hidden="true" />
              {dayNames.slice(0, days).map((name, d) => <th key={d} scope="col" data-today={d === today}>{name}</th>)}
            </tr>
          </thead>
          <tbody>
            {periods.map((period, p) => (
              <tr key={p}>
                <th scope="row" className="tt-period">
                  <b>{t("tt.period", { n: p + 1 })}</b>
                  {editing ? (
                    <span className="tt-times">
                      <input type="time" className="tt-time" value={period.start} aria-label={`${t("tt.period", { n: p + 1 })} ${t("tt.start")}`}
                        onChange={(event) => setTime(p, "start", event.target.value)} />
                      <input type="time" className="tt-time" value={period.end} aria-label={`${t("tt.period", { n: p + 1 })} ${t("tt.end")}`}
                        onChange={(event) => setTime(p, "end", event.target.value)} />
                    </span>
                  ) : (
                    <small>{period.start}–{period.end}</small>
                  )}
                </th>
                {Array.from({ length: days }, (_, d) => {
                  const value = cell(d, p);
                  const isNow = current && d === today && current.p === p;
                  return (
                    <td key={d} data-today={d === today} data-now={isNow || undefined}
                      style={value.trim() ? { "--hue": hueOf(value) } : undefined} data-filled={Boolean(value.trim())}>
                      {editing ? (
                        <input className="tt-input" value={value} list="tt-subjects" placeholder="—" aria-label={`${dayNames[d]}, ${t("tt.period", { n: p + 1 })}`}
                          onChange={(event) => setCell(d, p, event.target.value)} />
                      ) : (
                        <span className="tt-lesson">{value}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <datalist id="tt-subjects">{subjects.map((name) => <option key={name} value={name} />)}</datalist>
      </div>

      {editing && <p className="tool-hint">{t("tt.hint")}</p>}

      <div className="tool-actions">
        {editing ? (
          <>
            <button type="button" className="primary-button" onClick={() => setEditing(false)}>
              <PiCheckBold aria-hidden="true" />
              {t("tt.done")}
            </button>
            <button type="button" className="secondary-button" disabled={periods.length >= 12} onClick={addPeriod}>
              <PiPlusBold aria-hidden="true" />
              {t("tt.addPeriod")}
            </button>
            <button type="button" className="secondary-button" disabled={periods.length <= 1} onClick={removePeriod}>
              <PiMinusBold aria-hidden="true" />
              {t("tt.removePeriod")}
            </button>
            <span className="adm-seg" role="group" aria-label={t("tt.days")}>
              {[5, 6].map((n) => (
                <button key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n)}>
                  {dayNames[0]}–{dayNames[n - 1]}
                </button>
              ))}
            </span>
          </>
        ) : (
          <button type="button" className="secondary-button" onClick={() => setEditing(true)}>
            <PiPencilSimpleBold aria-hidden="true" />
            {t("tt.edit")}
          </button>
        )}
      </div>
    </div>
  );
}
