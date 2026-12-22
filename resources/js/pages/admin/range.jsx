/* eslint-disable react/prop-types */
// The panel's time ranges: today, this week, this year, any two dates. The days are those of
// the admin's own clock; the API counts them the same way (X-Timezone).
import { useState } from "react";
import { dayOf } from "../../utils/day";
import { PiCalendarDotsDuotone } from "react-icons/pi";
import SearchSelect from "../../components/SearchSelect";
import IconSelect from "./IconSelect";

const PRESETS = ["today", "yesterday", "week", "month", "year", "last7", "last30", "last90", "custom"];

// Counted by the calendar, so a summer time change does not skip or repeat a day.
const daysAgo = (n) => {
  const date = new Date();
  date.setDate(date.getDate() - n);
  return dayOf(date);
};

const spanOf = (preset) => {
  const now = new Date();
  const today = dayOf(now);
  if (preset === "today") return { from: today, to: today };
  if (preset === "yesterday") return { from: daysAgo(1), to: daysAgo(1) };
  // The week starts on Monday.
  if (preset === "week") return { from: daysAgo((now.getDay() + 6) % 7), to: today };
  if (preset === "month") return { from: dayOf(new Date(now.getFullYear(), now.getMonth(), 1)), to: today };
  if (preset === "year") return { from: dayOf(new Date(now.getFullYear(), 0, 1)), to: today };
  return { from: daysAgo(Number(preset.slice(4)) - 1), to: today };
};

export function useRange(initial = "last30") {
  const [preset, setPreset] = useState(initial);
  const [custom, setCustom] = useState(() => spanOf("last7"));
  let span = preset === "custom" ? custom : spanOf(preset);
  if (span.from > span.to) span = { from: span.to, to: span.from };
  return { preset, setPreset, custom, setCustom, from: span.from, to: span.to };
}

// The first and last day, when any two dates may be chosen.
function CustomDates({ range, w }) {
  if (range.preset !== "custom") return null;
  return ["from", "to"].map((key) => (
    <label key={key} className="flex items-center gap-1 text-sm font-semibold text-slate-600">
      {w(key)}
      <input type="date" className="tool-input" max={dayOf(new Date())} value={range.custom[key]}
        onChange={(event) => event.target.value && range.setCustom({ ...range.custom, [key]: event.target.value })} />
    </label>
  ));
}

// The everyday ranges as buttons, for a card that is read by day, week or month.
export function RangeButtons({ range, w }) {
  return (
    <div className="an-range">
      <div className="adm-filter" role="group" aria-label={w("range")}>
        {["today", "week", "month", "custom"].map((id) => (
          <button key={id} type="button" aria-pressed={range.preset === id} onClick={() => range.setPreset(id)}>{w(`pick_${id}`)}</button>
        ))}
      </div>
      <CustomDates range={range} w={w} />
    </div>
  );
}

// `icons`: the choice sits behind a calendar icon (the panel's heading) instead of in a box.
export function RangePicker({ range, w, icons = false }) {
  return (
    <>
      {icons
        ? <IconSelect icon={PiCalendarDotsDuotone} label={w("range")} value={range.preset} usual="last30" onChange={range.setPreset} options={PRESETS.map((id) => [id, w(id)])} />
        : <SearchSelect aria-label={w("range")} value={range.preset} onChange={range.setPreset} options={PRESETS.map((id) => [id, w(id)])} />}
      <CustomDates range={range} w={w} />
    </>
  );
}

// Every hour, day or month of the range, so the empty ones are drawn too.
export function buckets(unit, from, to, locale) {
  if (unit === "hour") return Array.from({ length: 24 }, (_, hour) => ({ key: String(hour), label: `${String(hour).padStart(2, "0")}:00` }));
  const list = [];
  const end = new Date(`${to}T00:00:00Z`);
  const at = new Date(`${from}T00:00:00Z`);
  if (unit === "month") at.setUTCDate(1);
  const format = unit === "month" ? { month: "short", year: "numeric" } : { month: "short", day: "numeric" };
  while (at <= end && list.length < 400) {
    list.push({ key: at.toISOString().slice(0, unit === "month" ? 7 : 10), label: at.toLocaleDateString(locale, { ...format, timeZone: "UTC" }) });
    if (unit === "month") at.setUTCMonth(at.getUTCMonth() + 1);
    else at.setUTCDate(at.getUTCDate() + 1);
  }
  return list;
}

// The API's rows laid over the buckets, missing numbers as zero.
export function fill(slots, rows, names) {
  const found = new Map((rows ?? []).map((row) => [String(row.bucket), row]));
  return slots.map((slot) => ({ ...slot, ...Object.fromEntries(names.map((name) => [name, Number(found.get(slot.key)?.[name] ?? 0)])) }));
}
