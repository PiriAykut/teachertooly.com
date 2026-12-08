import PropTypes from "prop-types";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  PiArrowCounterClockwiseBold, PiArrowLeftBold, PiBookOpenTextDuotone, PiBroomDuotone, PiCrownSimpleFill,
  PiFishDuotone, PiHandHeartDuotone, PiHandPalmDuotone, PiHeartDuotone, PiPencilSimpleBold, PiTrashBold, PiTrophyDuotone,
  PiUserCircleDuotone, PiUsersThreeDuotone,
} from "react-icons/pi";
import { useI18n } from "../i18n";
import ClassListBar from "../components/ClassListBar";
import ConfirmDialog from "../components/ConfirmDialog";
import useClassList, { parseNames, useRoster } from "../hooks/useClassList";
import { dayKey } from "../utils/attendance";
import { removeDay, saveDay, useDayHistory, useDaySource } from "../utils/classDays";
import { loadSaved, save } from "../utils/words";
import { usePair, useShare } from "../pair";

// Akvaryum: every pupil has a fish in the class tank. Good behaviour earns food: the teacher
// picks a pupil (or taps their fish) and then the behaviour, the fish eats and grows a little.
// Each day's food is counted on its own, which gives the day's leaderboard; a fish's size
// comes from all the food it ever had.
//
// Every one of a teacher's classes (My classes) has its own tank: choosing a class here makes
// it the board's class, as it does in the other tools. A board that a teacher connected learns
// the class from the teacher's device. Without an account there is one tank, "board".
//
// `feeds` is { "<class id>": { "2026-12-08": { "<student line>": 3 } } }. Like attendance,
// each class's days are also kept with the teacher's account (/api/aquarium/*): the one
// signed in here, or the one that connected this board.

const storageKey = "ftt-aquarium";
// The classes whose days from before the account kept them have been sent up.
const sentKey = "ftt-aquarium-sent";

const foodsOf = (day) => Object.entries(day).map(([name, food]) => ({ name: name.slice(0, 120), food }));

const behaviours = [
  { id: "join", Icon: PiHandPalmDuotone },
  { id: "help", Icon: PiHandHeartDuotone },
  { id: "homework", Icon: PiBookOpenTextDuotone },
  { id: "kind", Icon: PiHeartDuotone },
  { id: "tidy", Icon: PiBroomDuotone },
];

// Food needed to reach each level; a fish keeps growing a little with every bite until the last.
const levels = [0, 3, 8, 15, 25, 40];
const levelOf = (food) => levels.filter((need) => food >= need).length;
// The first bites show most: a new fish visibly grows from its very first food.
const sizeOf = (food) => 0.7 + Math.sqrt(Math.min(food, levels.at(-1)) / levels.at(-1)) * 0.9;

// [body, fins, belly]
const coats = [
  ["#ff8a3d", "#e85d04", "#ffd9b8"],
  ["#3b82f6", "#1d4ed8", "#bfdbfe"],
  ["#f43f5e", "#be123c", "#fecdd3"],
  ["#facc15", "#ca8a04", "#fef9c3"],
  ["#22c55e", "#15803d", "#bbf7d0"],
  ["#a855f7", "#7e22ce", "#e9d5ff"],
  ["#14b8a6", "#0f766e", "#99f6e4"],
  ["#ec4899", "#be185d", "#fbcfe8"],
];

// The same pupil always gets the same fish.
const hashOf = (text) => {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
};
const lookOf = (name, index) => {
  const hash = hashOf(name);
  return {
    coat: coats[hash % coats.length],
    kind: (hash >>> 4) % 3,
    // Spread down the tank by the golden ratio, so neighbours in the list don't swim together.
    lane: 6 + ((index * 0.618034) % 1) * 68,
    seconds: 16 + ((hash >>> 8) % 14),
    start: ((hash >>> 12) % 100) / 100,
  };
};
// "12 Ada Yılmaz" swims as "Ada Yılmaz".
const shortName = (name) => name.replace(/^\d+\s+/, "");

function Fish({ coat, kind }) {
  const [body, fin, belly] = coat;
  return (
    <svg viewBox="0 0 64 40" aria-hidden="true">
      <path d="M2 6c8 4 12 9 14 14-2 5-6 10-14 14 3-7 3-21 0-28z" fill={fin} />
      {kind === 1 && <path d="M24 9c6-8 16-9 22-5-4 2-8 5-10 8z" fill={fin} />}
      {kind === 2 && <path d="M22 10c4-7 10-9 18-8-2 3-4 6-5 9z" fill={fin} />}
      <ellipse cx="36" cy="20" rx={kind === 1 ? 23 : 24} ry={kind === 1 ? 14 : kind === 2 ? 10 : 12} fill={body} />
      <path d={kind === 1 ? "M16 24c8 9 30 9 40 0-6 12-32 12-40 0z" : "M16 23c8 7 30 7 40 0-6 10-32 10-40 0z"} fill={belly} opacity=".85" />
      {kind === 0 && <path d="M30 9c-3 7-3 15 0 22M39 8.5c-3 7-3 16 0 23" stroke={fin} strokeWidth="2.6" strokeLinecap="round" fill="none" opacity=".7" />}
      <path d="M30 22c5 2 8 6 7 10-5-1-8-5-7-10z" fill={fin} />
      <circle cx="50" cy="16" r="4.2" fill="#fff" />
      <circle cx="51.2" cy="16" r="2.2" fill="#0f172a" />
      <path d="M56 24c1.6 1 3 1 4-.2" stroke="#0f172a" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity=".6" />
    </svg>
  );
}

Fish.propTypes = { coat: PropTypes.arrayOf(PropTypes.string).isRequired, kind: PropTypes.number.isRequired };

export default function Aquarium() {
  const { t } = useI18n();
  const [list, setList] = useClassList();
  useShare("tool:list", { list }, { list: setList });
  const roster = useRoster();
  const { room } = usePair();
  const names = useMemo(() => [...new Set(parseNames(list))], [list]);
  const [editing, setEditing] = useState(() => !names.length);
  const [view, setView] = useState("tank"); // "tank" | "board"
  const [range, setRange] = useState("today"); // the leaderboard's: "today" | "all"
  const [feeds, setFeeds] = useState(() => loadSaved(storageKey).feeds ?? {});
  // The class whose tank this is, shared with paired devices: a board without a sign-in
  // learns it from the teacher's device.
  const [klass, setKlass] = useState(() => loadSaved(storageKey).klass ?? null);
  const [picked, setPicked] = useState(null);
  // The last bite, for the animation and for Undo: { name, date, classId, n }.
  const [bite, setBite] = useState(null);
  const [resetting, setResetting] = useState(false);
  const count = useRef(0);
  useShare("tool:aquarium", { editing, view, range, feeds, picked, klass },
    { editing: setEditing, view: setView, range: setRange, feeds: setFeeds, picked: setPicked, klass: (next) => takeClass(next) });

  useEffect(() => save(storageKey, { feeds, klass }), [feeds, klass]);

  // A signed-in teacher's own active class, unless someone else's connected this board.
  const mine = roster.active && !room?.manager ? roster.active : null;
  const mineName = mine ? mine.name || t("classes.default", { n: roster.classes.indexOf(mine) + 1 }) : "";
  useEffect(() => {
    if (mine) setKlass({ id: mine.id, name: mineName });
  }, [mine?.id, mineName]); // eslint-disable-line react-hooks/exhaustive-deps
  // Fish fed before there was a class (no sign-in yet) move into the teacher's first class.
  useEffect(() => {
    if (!mine || !feeds.board || feeds[mine.id]) return;
    setFeeds(({ board, ...rest }) => ({ ...rest, [mine.id]: board }));
  }, [mine?.id, feeds]); // eslint-disable-line react-hooks/exhaustive-deps

  // The class chosen on a paired device: a teacher signed in here follows it.
  const takeClass = (next) => {
    setKlass(next);
    if (mine && next && next.id !== mine.id && roster.classes.some((item) => item.id === next.id)) roster.use(next.id);
  };

  const source = useDaySource("aquarium");
  const known = mine ? { id: mine.id, name: mineName } : room ? klass : null;
  const history = useDayHistory(source, known?.id ?? "");
  const current = known ?? history.klass;
  const classId = current?.id ?? "board";
  const className = current?.name ?? "";
  const today = dayKey(new Date());
  const days = useMemo(() => feeds[classId] ?? {}, [feeds, classId]);
  const todays = days[today] ?? {};
  const totals = useMemo(() => {
    const sum = {};
    for (const day of Object.values(days)) for (const [name, n] of Object.entries(day)) sum[name] = (sum[name] ?? 0) + n;
    return sum;
  }, [days]);
  const selected = names.includes(picked) ? picked : null;

  // Keeps one day of this class with the account.
  const keepDay = (date, day) => {
    if (history.linked) saveDay(source, { class_id: classId, class_name: className.slice(0, 60), date, foods: foodsOf(day) });
  };
  // Each time the account is read, its days of this class come into the tank. Days that were
  // only on this device are sent up, once.
  const [openedAt] = useState(() => Date.now());
  useEffect(() => {
    if (!source || !history.linked || history.at < openedAt) return;
    const theirs = {};
    for (const item of history.days.values()) {
      if (item.class_id === classId) theirs[item.date] = Object.fromEntries(item.foods.map((entry) => [entry.name, entry.food]));
    }
    const sent = loadSaved(sentKey);
    const mark = `${source.key}|${classId}`;
    if (!sent[mark]) {
      for (const [date, day] of Object.entries(days)) if (!theirs[date]) keepDay(date, day);
      save(sentKey, { ...sent, [mark]: true });
    }
    if (Object.keys(theirs).length) setFeeds((all) => ({ ...all, [classId]: { ...(all[classId] ?? {}), ...theirs } }));
  }, [history.at, classId]); // eslint-disable-line react-hooks/exhaustive-deps

  const add = (name, date, by) => {
    const day = { ...(days[date] ?? {}) };
    const next = (day[name] ?? 0) + by;
    if (next > 0) day[name] = next;
    else delete day[name];
    setFeeds((all) => {
      const mine = { ...(all[classId] ?? {}) };
      if (Object.keys(day).length) mine[date] = day;
      else delete mine[date];
      return { ...all, [classId]: mine };
    });
    keepDay(date, day);
  };
  const feed = (name) => {
    add(name, today, 1);
    count.current += 1;
    setBite({ name, date: today, classId, n: count.current });
  };
  const undo = () => {
    if (!bite || bite.classId !== classId) return;
    add(bite.name, bite.date, -1);
    setBite(null);
  };
  const reset = () => {
    setFeeds((all) => {
      const next = { ...all };
      delete next[classId];
      return next;
    });
    if (history.linked) removeDay(source, classId);
    setBite(null);
    setResetting(false);
  };
  const keep = useCallback(() => setResetting(false), []);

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
          <PiFishDuotone aria-hidden="true" />
          {t("aq.start")}
        </button>
      </form>
    );
  }

  const ranked = (source) => names.map((name) => ({ name, food: source[name] ?? 0 })).filter((row) => row.food > 0).sort((a, b) => b.food - a.food);
  const todayRank = ranked(todays);
  const leader = todayRank[0]?.name ?? null;

  if (view === "board") {
    const rows = range === "today" ? todayRank : ranked(totals);
    const most = rows[0]?.food ?? 1;
    return (
      <div className="tool-stack">
        {className && <p className="aq-head"><PiUsersThreeDuotone aria-hidden="true" /><b>{className}</b></p>}
        <fieldset className="segmented">
          <legend className="sr-only">{t("aq.board")}</legend>
          {["today", "all"].map((id) => (
            <label key={id} className="flex-1">
              <input type="radio" name="aquarium-range" className="peer sr-only" checked={range === id} onChange={() => setRange(id)} />
              <span className="segmented-option text-center">{t(`aq.${id}`)}</span>
            </label>
          ))}
        </fieldset>
        {rows.length ? (
          <ol className="aq-ranks">
            {rows.map((row, index) => {
              // Equal food shares a place.
              const place = rows.findIndex((other) => other.food === row.food) + 1;
              return (
                <li key={row.name} className="aq-rank" data-place={place <= 3 ? place : undefined} style={{ "--fill": `${(row.food / most) * 100}%`, "--i": index }}>
                  <b className="aq-rank-place">{place}</b>
                  <span className="aq-rank-fish"><Fish coat={lookOf(row.name, 0).coat} kind={lookOf(row.name, 0).kind} /></span>
                  <span className="aq-rank-name">
                    <b title={row.name}>{shortName(row.name)}</b>
                    <small>{t("aq.level", { n: levelOf(totals[row.name] ?? 0) })}</small>
                  </span>
                  <b className="aq-rank-food">{t("aq.food", { n: row.food })}</b>
                </li>
              );
            })}
          </ol>
        ) : <p className="tool-hint">{t("aq.none")}</p>}
        <div className="tool-actions">
          <button type="button" className="secondary-button" onClick={() => setView("tank")}>
            <PiArrowLeftBold className="rtl-flip" aria-hidden="true" />
            {t("tool.aquarium")}
          </button>
        </div>
      </div>
    );
  }

  const fedToday = Object.values(todays).reduce((sum, n) => sum + n, 0);

  return (
    <div className="tool-stack">
      {(className || fedToday > 0) && (
        <div className="aq-head">
          {className && <PiUsersThreeDuotone aria-hidden="true" />}
          {/* A teacher with several classes changes tank here; it becomes the board's class. */}
          {mine && roster.classes.length > 1 ? (
            <select className="language-select roster-select" aria-label={t("classes.choose")} value={mine.id}
              onChange={(event) => { setPicked(null); setBite(null); roster.use(event.target.value); }}>
              {roster.classes.map((item, index) => <option key={item.id} value={item.id}>{item.name || t("classes.default", { n: index + 1 })}</option>)}
            </select>
          ) : className && <b>{className}</b>}
          <span>{t("aq.today")}: {t("aq.food", { n: fedToday })}</span>
        </div>
      )}
      <div className="aq-tank" data-crowded={names.length > 18 || undefined}>
        <span className="aq-rays" aria-hidden="true" />
        <span className="aq-bubbles" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
        <span className="aq-plants" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        {names.map((name, index) => {
          const look = lookOf(name, index);
          const food = totals[name] ?? 0;
          return (
            <button key={name} type="button" className="aq-fish" aria-pressed={selected === name}
              aria-label={`${name}: ${t("aq.level", { n: levelOf(food) })}, ${t("aq.food", { n: food })}`}
              data-fed={bite?.name === name && bite.classId === classId ? bite.n : undefined}
              style={{ "--lane": `${look.lane}%`, "--seconds": `${look.seconds}s`, "--start": look.start, "--size": sizeOf(food) }}
              onClick={() => setPicked(selected === name ? null : name)}>
              <span className="aq-fish-swim">
                {leader === name && <PiCrownSimpleFill className="aq-crown" aria-hidden="true" />}
                <span className="aq-fish-body"><Fish coat={look.coat} kind={look.kind} /></span>
                <span className="aq-fish-name">{shortName(name)}</span>
                {bite?.name === name && bite.classId === classId && <span key={bite.n} className="aq-bite" aria-hidden="true">+1</span>}
              </span>
            </button>
          );
        })}
        <span className="aq-sand" aria-hidden="true" />
      </div>

      {/* The behaviours feed the chosen fish; with nobody chosen they say what to do. */}
      <div className="aq-feed" data-ready={Boolean(selected)}>
        <p className="aq-feed-who" aria-live="polite">
          {selected
            ? <><b>{shortName(selected)}</b><span>{t("aq.level", { n: levelOf(totals[selected] ?? 0) })} · {t("aq.food", { n: todays[selected] ?? 0 })}</span></>
            : <span>{t("aq.pick")}</span>}
        </p>
        <div className="aq-behaviours" role="group" aria-label={t("aq.give")}>
          {behaviours.map(({ id, Icon }) => (
            <button key={id} type="button" className="aq-behaviour" disabled={!selected} onClick={() => feed(selected)}>
              <Icon aria-hidden="true" />
              <span>{t(`aq.b.${id}`)}</span>
            </button>
          ))}
        </div>
      </div>

      <ul className="aq-pupils">
        {names.map((name, index) => (
          <li key={name}>
            <button type="button" className="aq-pupil" aria-pressed={selected === name} onClick={() => setPicked(selected === name ? null : name)}>
              <i style={{ background: lookOf(name, index).coat[0] }} aria-hidden="true" />
              <span title={name}>{shortName(name)}</span>
              {todays[name] > 0 && <b>{todays[name]}</b>}
              {leader === name && <PiCrownSimpleFill className="aq-pupil-crown" aria-label={t("aq.leader")} />}
            </button>
          </li>
        ))}
      </ul>

      {!roster.signedIn && !room && roster.enabled && (
        <Link to="/login" className="roster-bar roster-link">
          <PiUserCircleDuotone aria-hidden="true" />
          {t("aq.signIn")}
        </Link>
      )}

      <div className="tool-actions">
        <button type="button" className="primary-button" onClick={() => setView("board")}>
          <PiTrophyDuotone aria-hidden="true" />
          {t("aq.board")}
        </button>
        <button type="button" className="secondary-button" disabled={!bite || bite.classId !== classId} onClick={undo}>
          <PiArrowCounterClockwiseBold aria-hidden="true" />
          {t("aq.undo")}
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("aq.reset")} title={t("aq.reset")} disabled={!Object.keys(days).length} onClick={() => setResetting(true)}>
          <PiTrashBold aria-hidden="true" />
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("list.edit")} title={t("list.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
      {resetting && createPortal(
        <ConfirmDialog open title={t("aq.reset")} message={t("aq.resetText")} confirmLabel={t("aq.reset")} cancelLabel={t("settings.cancel")} onCancel={keep} onConfirm={reset} />,
        document.fullscreenElement ?? document.body,
      )}
    </div>
  );
}
