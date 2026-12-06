import { useEffect, useMemo, useState } from "react";
import { PiCaretLeftBold, PiCaretRightBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { useShare } from "../pair";

const storageKey = "ftt-calendar";

// National days with a fixed date, shown in Turkish. (Religious holidays move every
// year, so they're left to the teacher's own notes.)
const nationalDays = {
  "01-01": "Yılbaşı",
  "04-23": "Ulusal Egemenlik ve Çocuk Bayramı",
  "05-01": "Emek ve Dayanışma Günü",
  "05-19": "Atatürk'ü Anma, Gençlik ve Spor Bayramı",
  "07-15": "Demokrasi ve Millî Birlik Günü",
  "08-30": "Zafer Bayramı",
  "10-29": "Cumhuriyet Bayramı",
  "11-10": "Atatürk'ü Anma Günü",
  "11-24": "Öğretmenler Günü",
};

const pad = (n) => String(n).padStart(2, "0");
const keyOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const loadNotes = () => {
  try {
    return JSON.parse(localStorage.getItem(storageKey) || "{}");
  } catch {
    return {};
  }
};

export default function CalendarTool() {
  const { lang, locale, t } = useI18n();
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(() => keyOf(today));
  const [notes, setNotes] = useState(loadNotes);
  useShare("tool:calendar", { selected, notes, month: [month.getFullYear(), month.getMonth()] }, { selected: setSelected, notes: setNotes, month: ([year, at]) => setMonth(new Date(year, at, 1)) });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(notes));
    } catch {
      // Not remembered, but still shown.
    }
  }, [notes]);

  // Turkish weeks start on Monday, English (US) ones on Sunday.
  // Weeks start on Sunday in English, (Brazilian) Portuguese, Hindi, Bengali, Indonesian,
  // Urdu and Japanese calendars, on Saturday in most Arabic-speaking countries, on Monday
  // in the rest.
  const weekStart = ["en", "pt", "hi", "bn", "id", "ur", "ja"].includes(lang) ? 0 : lang === "ar" ? 6 : 1;
  const weekdays = useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { weekday: "short" });
    return Array.from({ length: 7 }, (_, i) => format.format(new Date(2024, 0, 7 + ((i + weekStart) % 7))));
  }, [locale, weekStart]);

  const title = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(month);
  const lead = (month.getDay() - weekStart + 7) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  const todayKey = keyOf(today);

  const [y, m, d] = selected.split("-").map(Number);
  const selectedDate = new Date(y, m - 1, d);
  const holiday = lang === "tr" ? nationalDays[selected.slice(5)] : null;

  return (
    <div className="tool-stack">
      <div className="flex items-center gap-2">
        <button type="button" className="icon-button" aria-label={t("calendar.previous")}
          onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}>
          <PiCaretLeftBold className="rtl-flip" aria-hidden="true" />
        </button>
        <h3 className="calendar-title flex-1">{title}</h3>
        <button type="button" className="icon-button" aria-label={t("calendar.next")}
          onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}>
          <PiCaretRightBold className="rtl-flip" aria-hidden="true" />
        </button>
      </div>

      <div className="calendar-grid" role="grid" aria-label={title}>
        {weekdays.map((name) => <span key={name} className="calendar-weekday" role="columnheader">{name}</span>)}
        {cells.map((date, index) => {
          if (!date) return <span key={`blank-${index}`} />;
          const key = keyOf(date);
          const special = lang === "tr" && nationalDays[key.slice(5)];
          return (
            <button key={key} type="button" className="calendar-day" role="gridcell"
              aria-pressed={selected === key} data-today={key === todayKey} data-special={Boolean(special)}
              aria-label={new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(date)}
              onClick={() => setSelected(key)}>
              {date.getDate()}
              {notes[key] && <span className="calendar-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-slate-900">
          {new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(selectedDate)}
        </p>
        {(month.getMonth() !== today.getMonth() || month.getFullYear() !== today.getFullYear() || selected !== todayKey) && (
          <button type="button" className="chip" onClick={() => {
            setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
            setSelected(todayKey);
          }}>{t("calendar.today")}</button>
        )}
      </div>
      {holiday && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{holiday}</p>}
      <label className="tool-stack">
        <span className="field-label">{t("calendar.note")}</span>
        <input className="tool-input" maxLength={80} placeholder={t("calendar.notePlaceholder")} value={notes[selected] ?? ""}
          onChange={(event) => {
            const value = event.target.value;
            setNotes((current) => {
              const next = { ...current };
              if (value.trim()) next[selected] = value;
              else delete next[selected];
              return next;
            });
          }} />
      </label>
    </div>
  );
}
