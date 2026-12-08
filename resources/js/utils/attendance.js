import { accountSource as daySource, removeDay, saveDay, useDayHistory, useDaySource } from "./classDays";
import { downloadXlsx, studentTitles, xlsxBytes } from "./classFile";

// Attendance shared by the board tool and the profile page: dates, totals, the Excel files,
// and a signed-in teacher's finished days (/api/attendance/*). A "days" object is
// { "2026-12-07": { "<student line>": "p" | "a" | "l" } }.

export const marks = ["p", "a", "l"];
export const markKey = { p: "at.present", a: "at.absent", l: "at.late" };

export const dayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const fromKey = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const dotted = (key) => key.split("-").reverse().join(".");

// The days' students in the class list's order; anyone since removed comes after.
export const namesOf = (days, list) => [...new Set([...list, ...Object.values(days).flatMap((day) => Object.keys(day))])];

const rateOf = ({ p, a, l }) => (p + a + l ? (p + l) / (p + a + l) : null);
const tally = (values) => values.reduce((sum, mark) => (mark ? { ...sum, [mark]: sum[mark] + 1 } : sum), { p: 0, a: 0, l: 0 });

export function summary(days, names) {
  const dates = Object.keys(days).sort();
  const byDay = dates.map((date) => {
    const totals = tally(names.map((name) => days[date][name]));
    return { date, ...totals, rate: rateOf(totals) };
  });
  const students = names.map((name) => {
    const totals = tally(dates.map((date) => days[date][name]));
    return { name, ...totals, rate: rateOf(totals) };
  });
  const all = byDay.reduce((sum, day) => ({ p: sum.p + day.p, a: sum.a + day.a, l: sum.l + day.l }), { p: 0, a: 0, l: 0 });
  return { dates, byDay, students, ...all, rate: rateOf(all) };
}

export const percent = (rate, locale) => (rate === null ? "—" : new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(rate));

// One row per student, one column per day (dd.mm.yyyy); several days also get totals.
export async function downloadAttendance({ days, names, className, label, lang, locale, t }) {
  const { dates, students } = summary(days, names);
  const [numberTitle, nameTitle] = studentTitles(lang);
  const totals = dates.length > 1;
  const rows = [[numberTitle, nameTitle, ...dates.map(dotted), ...(totals ? [t("at.present"), t("at.absent"), t("at.late"), t("at.rate")] : [])]];
  for (const student of students) {
    const [, number = "", name = student.name] = student.name.match(/^(\d+)\s+(.+)$/) ?? [];
    rows.push([number, name, ...dates.map((date) => (days[date][student.name] ? t(markKey[days[date][student.name]]) : "")),
      ...(totals ? [student.p, student.a, student.l, percent(student.rate, locale)] : [])]);
  }
  const widths = [14, 32, ...dates.map(() => 12), ...(totals ? [8, 8, 8, 12] : [])];
  const file = [t("tool.attendance"), className, label].filter(Boolean).join(" - ").replace(/[\\/:*?"<>|]+/g, "-");
  downloadXlsx(`${file}.xlsx`, await xlsxBytes(rows, widths, 2));
}

// The finished days kept with a teacher's account (see classDays.js).
export const accountSource = (id) => daySource(id, "attendance");
export const useAttendanceSource = () => useDaySource("attendance");
export const useAttendanceHistory = useDayHistory;
export const saveToAccount = saveDay;
export const removeFromAccount = removeDay;
