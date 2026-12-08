import { useMemo, useState } from "react";
import { PiSpinnerGapBold, PiUserCheckDuotone } from "react-icons/pi";
import { useI18n } from "../i18n";
import { useAccount } from "../account";
import { parseNames, useRoster } from "../hooks/useClassList";
import { accountSource, namesOf, useAttendanceHistory } from "../utils/attendance";
import AttendanceReport from "./AttendanceReport";
import { planWords } from "../pages/planWords";

// On the profile page: the finished attendances kept with the account, class by class.
export default function AttendanceReports() {
  const { t, lang } = useI18n();
  const { user } = useAccount();
  // The profile is the signed-in teacher's own, whatever this device is paired with.
  const id = user?.id;
  const history = useAttendanceHistory(useMemo(() => (id ? accountSource(id) : null), [id]));
  const roster = useRoster();
  const [picked, setPicked] = useState("");

  const classes = new Map();
  for (const day of history.days.values()) {
    const item = classes.get(day.class_id) ?? { id: day.class_id, name: "", days: {}, last: "" };
    item.days[day.date] = Object.fromEntries(day.marks.map((entry) => [entry.name, entry.mark]));
    if (day.date >= item.last) Object.assign(item, { last: day.date, name: day.class_name });
    classes.set(day.class_id, item);
  }
  // The class's name as it is now, when it still exists; the latest report comes first.
  const list = [...classes.values()].sort((a, b) => b.last.localeCompare(a.last)).map((item, i) => {
    const mine = roster.classes.find((entry) => entry.id === item.id);
    return { ...item, name: mine?.name || item.name || t("classes.default", { n: i + 1 }), names: namesOf(item.days, mine ? parseNames(mine.names) : []) };
  });
  const current = list.find((item) => item.id === picked) ?? list[0];

  return (
    <section className="pf-card pf-attendance" aria-labelledby="pf-attendance" aria-busy={history.loading}>
      <h2 id="pf-attendance" className="pf-card-title"><PiUserCheckDuotone aria-hidden="true" />{t("at.reports")}</h2>
      {current ? (
        <>
          {list.length > 1 && (
            <select className="language-select" aria-label={t("classes.choose")} value={current.id} onChange={(event) => setPicked(event.target.value)}>
              {list.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          )}
          <AttendanceReport key={current.id} days={current.days} names={current.names} className={current.name} />
        </>
      ) : history.loading ? (
        <p className="pf-muted flex items-center justify-center gap-2 py-6" role="status">
          <PiSpinnerGapBold className="animate-spin text-2xl" aria-hidden="true" />{planWords(lang)("loading")}
        </p>
      ) : <p className="at-empty">{t("at.noRecords")}</p>}
    </section>
  );
}
