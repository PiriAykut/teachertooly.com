import { useState, useEffect, useMemo } from "react";
import { PiAlarmBold, PiBellRingingBold, PiPlusBold, PiSpeakerHighBold, PiTrashBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { alarmSounds, nextAlarm, useAlarms } from "../utils/alarms";
import { playEffect } from "../utils/sounds";
import { useShare } from "../pair";

const dialNumbers = Array.from({ length: 12 }, (_, index) => {
  const hour = index + 1;
  const angle = (hour * Math.PI) / 6;
  return {
    hour,
    left: `${50 + 38 * Math.sin(angle)}%`,
    top: `${50 - 38 * Math.cos(angle)}%`,
  };
});

export default function ClassClock() {
  const { locale, t } = useI18n();
  const { withSeconds, shortTime, longDate } = useMemo(() => ({
    withSeconds: new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }),
    shortTime: new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    longDate: new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }),
  }), [locale]);
  const [time, setTime] = useState(() => new Date());
  const [style, setStyle] = useState("analog");
  useShare("tool:clock", { style }, { style: setStyle });
  const { alarms, add, update, remove } = useAlarms();
  const [showAlarms, setShowAlarms] = useState(false);
  const [draft, setDraft] = useState({ time: "", label: "" });

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const seconds = time.getSeconds();
  const minutes = time.getMinutes() + seconds / 60;
  const hours = (time.getHours() % 12) + minutes / 60;
  const analog = style === "analog";
  const digits = withSeconds.format(time);
  const upcoming = nextAlarm(alarms, time);

  return (
    <div className="tool-stack" data-alarms={showAlarms || undefined}>
      {analog ? (
        <div className="class-clock-face" aria-hidden="true">
          {dialNumbers.map(({ hour, left, top }) => (
            <span key={hour} className="class-clock-number" style={{ left, top }}>{hour}</span>
          ))}
          <span className="class-clock-hand class-clock-hour" style={{ rotate: `${hours * 30}deg` }} />
          <span className="class-clock-hand class-clock-minute" style={{ rotate: `${minutes * 6}deg` }} />
          <span className="class-clock-hand class-clock-second" style={{ rotate: `${seconds * 6}deg` }} />
          <span className="class-clock-pin" />
        </div>
      ) : (
        <time className="tool-readout block" style={{ "--chars": digits.length }} dateTime={time.toISOString()}>
          {digits}
        </time>
      )}
      <p className="clock-caption">
        {analog && <><time dateTime={time.toISOString()} className="font-semibold tabular-nums text-slate-900">{shortTime.format(time)}</time>{" · "}</>}
        {longDate.format(time)}
      </p>
      {upcoming && (
        <p className="clock-next">
          <PiAlarmBold aria-hidden="true" />
          {t(upcoming.day ? "clock.nextLater" : "clock.next", { time: upcoming.time })}
          {upcoming.label && <span> · {upcoming.label}</span>}
        </p>
      )}
      <fieldset className="segmented">
        <legend className="sr-only">{t("clock.style")}</legend>
        {["analog", "digital"].map((id) => (
          <label key={id}>
            <input
              type="radio"
              name="class-clock-style"
              className="peer sr-only"
              checked={style === id}
              onChange={() => setStyle(id)}
            />
            <span className="segmented-option">{t(`clock.${id}`)}</span>
          </label>
        ))}
      </fieldset>

      <button type="button" className="secondary-button" aria-expanded={showAlarms} onClick={() => setShowAlarms((open) => !open)}>
        <PiBellRingingBold aria-hidden="true" />
        {t("clock.alarms")}{alarms.length ? ` (${alarms.length})` : ""}
      </button>

      {showAlarms && (
        <section className="alarm-box" aria-label={t("clock.alarms")}>
          <form className="alarm-add" onSubmit={(event) => {
            event.preventDefault();
            if (!draft.time) return;
            add({ time: draft.time, label: draft.label.trim() });
            setDraft({ time: "", label: "" });
          }}>
            <input type="time" className="tool-input alarm-time-input" required value={draft.time} aria-label={t("clock.alarmTime")}
              onChange={(event) => setDraft((value) => ({ ...value, time: event.target.value }))} />
            <input type="text" className="tool-input" maxLength={40} value={draft.label} placeholder={t("clock.alarmLabel")} aria-label={t("clock.alarmLabel")}
              onChange={(event) => setDraft((value) => ({ ...value, label: event.target.value }))} />
            <button className="primary-button" disabled={!draft.time}>
              <PiPlusBold aria-hidden="true" />
              {t("clock.addAlarm")}
            </button>
          </form>

          {alarms.length ? (
            <ul className="alarm-list">
              {alarms.map((alarm) => (
                <li key={alarm.id} className="alarm-row" data-on={alarm.on}>
                  <label className="alarm-switch" title={t("clock.alarmOn")}>
                    <input type="checkbox" checked={alarm.on} aria-label={`${alarm.time} ${t("clock.alarmOn")}`}
                      onChange={(event) => update(alarm.id, { on: event.target.checked })} />
                    <span aria-hidden="true" />
                  </label>
                  <b className="alarm-clock">{alarm.time}</b>
                  <span className="alarm-label">{alarm.label}</span>
                  <select className="alarm-select" value={alarm.days} aria-label={t("clock.alarmDays")}
                    onChange={(event) => update(alarm.id, { days: event.target.value })}>
                    <option value="all">{t("clock.everyDay")}</option>
                    <option value="school">{t("clock.schoolDays")}</option>
                  </select>
                  <select className="alarm-select" value={alarm.sound} aria-label={t("clock.sound")}
                    onChange={(event) => { update(alarm.id, { sound: event.target.value }); playEffect(event.target.value); }}>
                    {alarmSounds.map((id) => <option key={id} value={id}>{t(`clock.sound.${id}`)}</option>)}
                  </select>
                  <button type="button" className="icon-button" aria-label={t("clock.listen")} title={t("clock.listen")} onClick={() => playEffect(alarm.sound)}>
                    <PiSpeakerHighBold aria-hidden="true" />
                  </button>
                  <button type="button" className="icon-button" aria-label={t("clock.removeAlarm")} title={t("clock.removeAlarm")} onClick={() => remove(alarm.id)}>
                    <PiTrashBold aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="tool-hint text-center">{t("clock.noAlarms")}</p>}
        </section>
      )}
    </div>
  );
}
