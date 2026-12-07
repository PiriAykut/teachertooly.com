import PropTypes from "prop-types";
import { useState } from "react";
import toast from "react-hot-toast";
import { PiDownloadSimpleBold, PiFileXlsDuotone } from "react-icons/pi";
import { useI18n } from "../i18n";
import { dotted, downloadAttendance, fromKey, percent, summary } from "../utils/attendance";

// One class's finished days: totals, day by day, student by student, and the Excel files
// (everything, one month, or a single day). Used by the board tool and the profile page.
export default function AttendanceReport({ days, names, className }) {
  const { t, lang, locale } = useI18n();
  const [month, setMonth] = useState("");
  const months = [...new Set(Object.keys(days).map((date) => date.slice(0, 7)))].sort().reverse();
  const chosen = months.includes(month) ? month : "";
  const shown = Object.fromEntries(Object.entries(days).filter(([date]) => date.startsWith(chosen)));
  const report = summary(shown, names);
  const monthName = (key) => new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(fromKey(`${key}-01`));
  const download = (these, label) => downloadAttendance({ days: these, names, className, label, lang, locale, t })
    .catch(() => toast.error(t("acct.error")));

  if (!months.length) return <p className="at-empty">{t("at.noRecords")}</p>;

  return (
    <div className="at-past">
      <div className="at-filter">
        <select className="language-select" aria-label={t("at.period")} value={chosen} onChange={(event) => setMonth(event.target.value)}>
          <option value="">{t("at.allTime")}</option>
          {months.map((key) => <option key={key} value={key}>{monthName(key)}</option>)}
        </select>
        <button type="button" className="primary-button" onClick={() => download(shown, chosen ? monthName(chosen) : t("at.allTime"))}>
          <PiFileXlsDuotone aria-hidden="true" />
          {t("at.excelAll")}
        </button>
      </div>

      <ul className="at-counts">
        <li>{t("at.days", { n: report.dates.length })}</li>
        <li>{t("at.average")} <b>{percent(report.rate, locale)}</b></li>
        <li data-mark="a">{t("at.absent")} <b>{report.a}</b></li>
        <li data-mark="l">{t("at.late")} <b>{report.l}</b></li>
      </ul>

      <h3 className="at-title">{t("at.byDay")}</h3>
      <ul className="at-days">
        {[...report.byDay].reverse().map((day) => (
          <li key={day.date}>
            <b dir="ltr">{dotted(day.date)}</b>
            <span className="at-bar" aria-hidden="true"><i style={{ width: `${(day.rate ?? 0) * 100}%` }} /></span>
            <span className="at-rate">{percent(day.rate, locale)}</span>
            <small>{t("at.present")} {day.p} · {t("at.absent")} {day.a} · {t("at.late")} {day.l}</small>
            <button type="button" className="at-get" aria-label={`${t("at.excel")} ${dotted(day.date)}`} title={t("at.excel")}
              onClick={() => download({ [day.date]: days[day.date] }, dotted(day.date))}>
              <PiDownloadSimpleBold aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      <h3 className="at-title">{t("at.byStudent")}</h3>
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
            {report.students.map((row) => (
              <tr key={row.name}>
                <th scope="row">{row.name}</th>
                <td>{row.p}</td>
                <td data-high={row.a >= 3 || undefined}>{row.a}</td>
                <td>{row.l}</td>
                <td>{percent(row.rate, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

AttendanceReport.propTypes = { days: PropTypes.object.isRequired, names: PropTypes.arrayOf(PropTypes.string).isRequired, className: PropTypes.string.isRequired };
