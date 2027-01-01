/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiBusDuotone, PiCakeDuotone, PiCalendarDotsDuotone, PiCalendarPlusBold, PiExamDuotone, PiFlagDuotone, PiIslandDuotone, PiMaskHappyDuotone, PiPencilSimpleBold, PiSoccerBallDuotone, PiStarDuotone } from "react-icons/pi";
import { serverNow } from "../../pair";
import { playEffect } from "../../utils/sounds";
import { Rows, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { addDays, clock, dateOf, dayKey, daysBetween, isDay, isWeekend, newId, schoolDays, text } from "./logic";
import { useFolds, useMoment, useSeconds } from "./parts";

const words = {
  edit: ["Etkinlikleri Düzenle", "Edit Events"], name: ["Etkinlik Adı", "Event Name"], date: ["Gün", "Day"], time: ["Saat (İsteğe Bağlı)", "Time (Optional)"], kind: ["Simge", "Picture"], add: ["Etkinlik Ekle", "Add Event"],
  exam: ["Sınav", "Exam"], trip: ["Gezi", "Trip"], holiday: ["Tatil", "Holiday"], birthday: ["Doğum Günü", "Birthday"], show: ["Gösteri", "Show"], sport: ["Spor", "Sport"], national: ["Bayram", "Celebration"], other: ["Diğer", "Other"],
  days: ["Gün Kaldı", "Days To Go"], day: ["Gün Kaldı", "Day To Go"], schoolDays: ["Okul Günü Kaldı", "School Days To Go"], schoolDay: ["Okul Günü Kaldı", "School Day To Go"], today: ["Bugün", "Today"], now: ["Başladı", "It Has Begun"], left: ["Kaldı", "To Go"], past: ["{n} Gün Önceydi", "{n} Days Ago"], past1: ["Dündü", "It Was Yesterday"],
  school: ["Yalnız Okul Günleri", "School Days Only"], schoolHint: ["Hafta sonları sayılmaz; resmî tatiller düşülmez.", "Weekends are left out; public holidays are not taken off."], event: ["Etkinlik", "Event"], next: ["Sonraki Etkinlik", "Next Event"], none: ["Henüz etkinlik yok. Aşağıdan bir etkinlik ekleyin.", "No events yet. Add one below."],
  weeks: ["{w} hafta {d} gün", "{w} weeks {d} days"], weeksOnly: ["{w} hafta", "{w} weeks"], calendar: ["Takvim Aracından Al", "Take From Calendar"], calendarNone: ["Takvim aracında gelecek bir not yok.", "The Calendar tool has no coming notes."], strip: ["Bugünden etkinliğe kadar günler", "The days from today to the event"],
};
const icons = { exam: PiExamDuotone, trip: PiBusDuotone, holiday: PiIslandDuotone, birthday: PiCakeDuotone, show: PiMaskHappyDuotone, sport: PiSoccerBallDuotone, national: PiFlagDuotone, other: PiStarDuotone };
const tones = { exam: "#1d4ed8", trip: "#15803d", holiday: "#0e7490", birthday: "#be185d", show: "#7c3aed", sport: "#b45309", national: "#b91c1c", other: "#4338ca" };
const kinds = Object.keys(icons);
const MOST = 12;
const isTime = (value) => value === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const event = (name, date, kind, time = "") => ({ id: newId(), name, date, time, kind });
const good = (one) => typeof one.id === "string" && one.id && typeof one.name === "string" && one.name.length <= 80 && isDay(one.date) && isTime(one.time) && kinds.includes(one.kind);
// The moment it begins, on this device's own clock: a school and its board are in one place.
const startOf = (one) => {
  const date = dateOf(one.date);
  const [h, m] = one.time ? one.time.split(":").map(Number) : [0, 0];
  date.setHours(h, m, 0, 0);
  return date.getTime();
};

export const def = {
  id: "eventcountdown",
  words,
  initial: (lang) => {
    const today = dayKey(new Date());
    const list = lang === "tr" ? [["Müze Gezisi", 12, "trip"], ["Matematik Sınavı", 5, "exam"], ["Yıl Sonu Gösterisi", 40, "show"]] : [["Museum Trip", 12, "trip"], ["Maths Test", 5, "exam"], ["School Play", 40, "show"]];
    const events = list.map(([name, days, kind]) => event(name, addDays(today, days), kind));
    return { events, pick: events[0].id, school: false };
  },
  check: (s) => (Array.isArray(s.events) && s.events.length <= MOST && s.events.every(good) && typeof s.school === "boolean" && (s.events.length ? s.events.some((one) => one.id === s.pick) : s.pick === null) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "pick": return value !== s.pick && s.events.some((one) => one.id === value) ? { ...s, pick: value } : s;
      case "next": {
        const at = s.events.findIndex((one) => one.id === s.pick);
        return s.events.length > 1 ? { ...s, pick: s.events[(at + 1) % s.events.length].id } : s;
      }
      case "school": return { ...s, school: Boolean(value) };
      case "events": {
        if (!Array.isArray(value)) return s;
        const events = value.slice(0, MOST).map((one) => ({ ...one, name: text(one.name, 80) }));
        if (!events.every(good)) return s;
        // A new event is what the teacher wants to see.
        const added = events.length > s.events.length ? events[events.length - 1].id : null;
        return { ...s, events, pick: added ?? (events.some((one) => one.id === s.pick) ? s.pick : events[0]?.id ?? null) };
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    s.events.length > 0 && { id: "pick", type: "choice", label: w("event"), value: s.pick, options: s.events.map((one) => ({ id: one.id, label: one.name || w(one.kind) })) },
    { id: "next", type: "button", label: w("next"), disabled: s.events.length < 2 },
    { id: "school", type: "toggle", label: w("school"), value: s.school },
  ],
};

// What the calendar tool keeps: { "2027-03-04": "note" }.
const fromCalendar = (today) => {
  try {
    return Object.entries(JSON.parse(localStorage.getItem("ftt-calendar") || "{}")).filter(([key, note]) => isDay(key) && key >= today && typeof note === "string" && note.trim()).sort().slice(0, MOST);
  } catch {
    return [];
  }
};

// One square a day, at most six weeks of them.
function Strip({ from, to, color, label }) {
  const days = daysBetween(from, to);
  if (days < 1 || days > 42) return null;
  return (
    <div className="cb-strip" role="img" aria-label={label} style={{ "--c": color }}>
      {Array.from({ length: days + 1 }, (_, n) => addDays(from, n)).map((key, n) => <i key={key} data-weekend={isWeekend(key) || undefined} data-last={n === days || undefined}>{Number(key.slice(8))}</i>)}
    </div>
  );
}

export default function Eventcountdown() {
  const tool = useTool(def);
  const { state: s, act, w, locale, watching } = tool;
  const now = serverNow();
  const today = dayKey(new Date(now));
  const one = s.events.find((item) => item.id === s.pick) ?? null;
  const start = one ? startOf(one) : null;
  const gap = one ? start - now : 0;
  const days = one ? daysBetween(today, one.date) : 0;
  // The last day is counted in hours when the event has a time.
  const close = one && one.time && gap > 0 && gap < 86400000;
  useSeconds(Boolean(one), close ? 250 : 30000);
  useMoment(close ? start : null, () => playEffect("fanfare"));
  const number = new Intl.NumberFormat(locale);
  const date = (key) => new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(dateOf(key));
  const count = s.school ? schoolDays(today, one?.date ?? today) : days;
  const big = !one ? null : close ? [clock(gap / 1000), w("left")]
    : days === 0 ? [w("today"), one.time ? (gap <= 0 ? w("now") : one.time) : ""]
      : days < 0 ? [null, days === -1 ? w("past1") : w("past", { n: number.format(-days) })]
        : [number.format(count), w(s.school ? (count === 1 ? "schoolDay" : "schoolDays") : count === 1 ? "day" : "days")];
  const Icon = one ? icons[one.kind] : PiCalendarDotsDuotone;
  const short = (item) => {
    const n = daysBetween(today, item.date);
    return n < 0 ? "–" : n === 0 ? w("today") : number.format(s.school ? schoolDays(today, item.date) : n);
  };
  const noted = fromCalendar(today);
  const folds = useFolds([{ id: "edit", label: w("edit"), Icon: PiPencilSimpleBold, body: () => (
    <div className="kit-card cb-fold">
      <Rows items={s.events} max={MOST} addLabel={w("add")} make={() => event("", addDays(today, 7), "other")} onChange={(events) => act("events", events)}
        render={(item, put) => (
          <>
            <input className="tool-input" value={item.name} maxLength={80} placeholder={w("name")} aria-label={w("name")} onChange={(e) => put({ ...item, name: e.target.value })} />
            <div className="kit-row cb-tight">
              <input className="tool-input cb-short" type="date" value={item.date} aria-label={w("date")} onChange={(e) => isDay(e.target.value) && put({ ...item, date: e.target.value })} />
              <input className="tool-input cb-short" type="time" value={item.time} aria-label={w("time")} title={w("time")} onChange={(e) => put({ ...item, time: e.target.value.slice(0, 5) })} />
              <select className="tool-input cb-short" value={item.kind} aria-label={w("kind")} onChange={(e) => put({ ...item, kind: e.target.value })}>{kinds.map((id) => <option key={id} value={id}>{w(id)}</option>)}</select>
            </div>
          </>
        )} />
      <div className="kit-row cb-tight">
        <button type="button" className="chip" disabled={!noted.length || s.events.length >= MOST} onClick={() => act("events", [...s.events, ...noted.filter(([key, note]) => !s.events.some((item) => item.date === key && item.name === text(note.trim(), 80))).map(([key, note]) => event(text(note.trim(), 80), key, "other"))])}><PiCalendarPlusBold aria-hidden="true" />{w("calendar")}</button>
        {!noted.length && <span className="tool-hint">{w("calendarNone")}</span>}
      </div>
    </div>
  ) }]);
  return (
    <Stage tool={tool} title={one?.name} controls={["pick"]} extra={folds.buttons} aside={folds.body}>
      {!one && <p className="kit-empty">{w("none")}</p>}
      {one && (
        <section className="cb-event" style={{ "--c": tones[one.kind] }}>
          <Icon className="cb-event-icon" aria-hidden="true" />
          <h3>{one.name || w(one.kind)}</h3>
          {big[0] && <b role="timer" data-long={big[0].length > 4 || undefined}>{big[0]}</b>}
          {big[1] && <span>{big[1]}</span>}
          <p>{date(one.date)}{one.time && ` · ${one.time}`}{days >= 7 && !s.school && ` · ${w(days % 7 ? "weeks" : "weeksOnly", { w: number.format(Math.floor(days / 7)), d: days % 7 })}`}</p>
          <Strip from={today} to={one.date} color={tones[one.kind]} label={w("strip")} />
        </section>
      )}
      {s.events.length > 1 && (
        <ul className="cb-events">
          {[...s.events].sort((a, b) => a.date.localeCompare(b.date)).map((item) => {
            const Small = icons[item.kind];
            return <li key={item.id}><button type="button" aria-pressed={item.id === s.pick} disabled={watching} style={{ "--c": tones[item.kind] }} onClick={() => act("pick", item.id)}><Small aria-hidden="true" /><span>{item.name || w(item.kind)}</span><b>{short(item)}</b></button></li>;
          })}
        </ul>
      )}
      {s.school && <p className="tool-hint">{w("schoolHint")}</p>}
    </Stage>
  );
}
