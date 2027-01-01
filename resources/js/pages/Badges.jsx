import PropTypes from "prop-types";
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toPng } from "html-to-image";
import {
  PiArrowCounterClockwiseBold, PiArrowLeftBold, PiCaretLeftBold, PiCaretRightBold, PiDownloadSimpleBold,
  PiIdentificationCardDuotone, PiMedalDuotone, PiPencilSimpleBold, PiPlusBold, PiSlidersHorizontalBold,
  PiTrashBold, PiUserCircleDuotone, PiUsersThreeDuotone,
} from "react-icons/pi";
import { useI18n } from "../i18n";
import ClassListBar from "../components/ClassListBar";
import ConfirmDialog from "../components/ConfirmDialog";
import useClassList, { parseNames, useRoster } from "../hooks/useClassList";
import { dayKey } from "../utils/attendance";
import { emojiSrc } from "../utils/emoji";
import { removeDay, saveDay, useDayHistory, useDaySource } from "../utils/classDays";
import { loadSaved, save } from "../utils/words";
import { useRemoteTool } from "../modules/kit/bus";
import { useWords } from "../modules/kit/useTool";
import { usePair, useShare } from "../pair";

// Rozetler: the teacher gives a pupil a badge for something they did (helping, homework,
// reading…). Every pupil has a badge card, a collection that fills up as badges come in:
// the ones earned in colour with how many times, the ones still to earn greyed out. A card can
// be shown big on the board, flipped through pupil by pupil, and saved as a picture.
//
// As with the Aquarium, every one of a teacher's classes has its own badges and choosing a
// class here makes it the board's class. Without an account there is one class, "board".
//
// `awards` is { "<class id>": { "2026-12-08": { "<student line>": { "<badge id>": 2 } } } }.
// Each class's days are also kept with the teacher's account (/api/badges/*). The badges a
// teacher made (`custom`) and the ones they put away (`hidden`) are settings, synced as such.

const storageKey = "ftt-badges";
// What only the phone's remote says.
const words = {
  pupil: ["Öğrenci", "Pupil"], none: ["Önce sınıf listesini yazın", "First write the class list"], list: ["Sınıf Listesi", "Class List"], show: ["Kartı Tahtada Göster", "Show The Card On The Board"],
};
// The classes whose days from before the account kept them have been sent up.
const sentKey = "ftt-badges-sent";

// The site's own badges, one per behaviour. `hue` colours the medal.
const builtIn = [
  { id: "join", emoji: "✋", hue: 200 },
  { id: "help", emoji: "🫶", hue: 330 },
  { id: "homework", emoji: "📝", hue: 220 },
  { id: "reading", emoji: "📚", hue: 25 },
  { id: "kind", emoji: "❤️", hue: 350 },
  { id: "tidy", emoji: "✨", hue: 45 },
  { id: "ontime", emoji: "⏰", hue: 0 },
  { id: "creative", emoji: "🎨", hue: 280 },
  { id: "solver", emoji: "🧩", hue: 140 },
  { id: "effort", emoji: "💪", hue: 30 },
  { id: "team", emoji: "🙌", hue: 170 },
  { id: "quiet", emoji: "🤫", hue: 250 },
];
// The pictures a teacher's own badge can have: all of them are in /public/emoji.
const pictures = ["🌟", "⭐", "🏆", "🥇", "💯", "🔥", "💡", "🎯", "🎉", "🥳", "🤩", "😎", "🤓", "🤔", "😇", "🤗", "👏", "👍", "👌",
  "🙏", "👀", "📖", "✏️", "📏", "📐", "🧮", "🔬", "💻", "🎵", "🎒", "🏫", "🚌", "🌍", "🌈", "☀️", "🌻", "🌸", "🍀", "🍎", "🦋",
  "🦁", "🐻", "🐼", "🐶", "🐱", "🐸", "💙", "💚", "💛", "✅"];
const mostCustom = 24;

// A pupil's title grows with every badge.
const ranks = [0, 1, 5, 12, 25, 50];
const rankOf = (count) => ranks.filter((need) => count >= need).length - 1;

const hashOf = (text) => {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
};
// The same pupil always gets the same card colour.
const hueOf = (name) => [205, 160, 265, 335, 25, 190, 290, 120][hashOf(name) % 8];
// "12 Ada Yılmaz" is "Ada Yılmaz" on the card.
const shortName = (name) => name.replace(/^\d+\s+/, "");
const initialsOf = (name) => shortName(name).split(/\s+/).filter(Boolean).slice(0, 2).map((part) => [...part][0]).join("").toLocaleUpperCase();

const awardsOf = (day) => Object.entries(day).flatMap(([name, badges]) => Object.entries(badges)
  .map(([badge, count]) => ({ name: name.slice(0, 120), badge, count })));
const dayOf = (awards) => {
  const day = {};
  for (const { name, badge, count } of awards) (day[name] ??= {})[badge] = count;
  return day;
};

function Medal({ badge, size = "md" }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="bd-medal" data-size={size} style={{ "--hue": badge.hue }} aria-hidden="true">
      {broken ? <span className="bd-medal-text">{badge.emoji}</span>
        : <img src={emojiSrc(badge.emoji)} alt="" draggable="false" onError={() => setBroken(true)} />}
    </span>
  );
}

Medal.propTypes = {
  badge: PropTypes.shape({ emoji: PropTypes.string.isRequired, hue: PropTypes.number.isRequired }).isRequired,
  size: PropTypes.string,
};

// The big card: who it is, their title and every badge, earned or still to earn.
const BadgeCard = forwardRef(function BadgeCard({ name, className, counts, today, badges, nameOf }, ref) {
  const { t } = useI18n();
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const kinds = badges.filter((badge) => counts[badge.id] > 0).length;
  const rank = rankOf(total);
  return (
    <article ref={ref} className="bd-card" style={{ "--hue": hueOf(name) }}>
      <header className="bd-card-head">
        <span className="bd-card-avatar" aria-hidden="true">{initialsOf(name)}</span>
        <span className="bd-card-who">
          {className && <small>{className}</small>}
          <b title={name}>{shortName(name)}</b>
          <span className="bd-card-rank" data-rank={rank}>{t(`bd.rank.${rank}`)}</span>
        </span>
        <span className="bd-card-total">
          <b>{total}</b>
          <small>{t("bd.total")}</small>
        </span>
      </header>
      <div className="bd-card-progress" style={{ "--fill": `${badges.length ? (kinds / badges.length) * 100 : 0}%` }}>
        <span>{t("bd.collected", { n: kinds, m: badges.length })}</span>
        <i aria-hidden="true" />
      </div>
      <ul className="bd-card-grid">
        {badges.map((badge, index) => {
          const count = counts[badge.id] ?? 0;
          return (
            <li key={badge.id} className="bd-slot" data-earned={count > 0 || undefined} style={{ "--i": index }}>
              <Medal badge={badge} size="lg" />
              <span className="bd-slot-name">{nameOf(badge)}</span>
              {count > 0 && <b className="bd-slot-count">×{count}</b>}
              {today[badge.id] > 0 && <span className="bd-slot-new">{t("bd.new")}</span>}
            </li>
          );
        })}
      </ul>
      <footer className="bd-card-foot"><PiMedalDuotone aria-hidden="true" />{t("tool.badges")}</footer>
    </article>
  );
});

BadgeCard.propTypes = {
  name: PropTypes.string.isRequired,
  className: PropTypes.string,
  counts: PropTypes.objectOf(PropTypes.number).isRequired,
  today: PropTypes.objectOf(PropTypes.number).isRequired,
  badges: PropTypes.arrayOf(PropTypes.object).isRequired,
  nameOf: PropTypes.func.isRequired,
};

export default function Badges() {
  const { t } = useI18n();
  const [list, setList] = useClassList();
  useShare("tool:list", { list }, { list: setList });
  const roster = useRoster();
  const { room } = usePair();
  const names = useMemo(() => [...new Set(parseNames(list))], [list]);
  const saved = useMemo(() => loadSaved(storageKey), []);
  const [editing, setEditing] = useState(() => !names.length);
  const [view, setView] = useState("wall"); // "wall" | "card" | "manage"
  const [awards, setAwards] = useState(() => saved.awards ?? {});
  const [custom, setCustom] = useState(() => saved.custom ?? []);
  const [hidden, setHidden] = useState(() => saved.hidden ?? []);
  const [klass, setKlass] = useState(() => saved.klass ?? null);
  const [picked, setPicked] = useState(null);
  // The last badge given, for the animation and for Undo: { name, badge, date, classId, n }.
  const [given, setGiven] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [saving, setSaving] = useState(false);
  const count = useRef(0);
  const card = useRef(null);
  useShare("tool:badges", { editing, view, awards, custom, hidden, picked, klass },
    { editing: setEditing, view: setView, awards: setAwards, custom: setCustom, hidden: setHidden, picked: setPicked, klass: (next) => takeClass(next) });

  useEffect(() => save(storageKey, { awards, custom, hidden, klass }), [awards, custom, hidden, klass]);

  // A signed-in teacher's own active class, unless someone else's connected this board.
  const mine = roster.active && !room?.manager ? roster.active : null;
  const mineName = mine ? mine.name || t("classes.default", { n: roster.classes.indexOf(mine) + 1 }) : "";
  useEffect(() => {
    if (mine) setKlass({ id: mine.id, name: mineName });
  }, [mine?.id, mineName]); // eslint-disable-line react-hooks/exhaustive-deps
  // Badges given before there was a class (no sign-in yet) move into the teacher's first class.
  useEffect(() => {
    if (!mine || !awards.board || awards[mine.id]) return;
    setAwards(({ board, ...rest }) => ({ ...rest, [mine.id]: board }));
  }, [mine?.id, awards]); // eslint-disable-line react-hooks/exhaustive-deps

  // The class chosen on a paired device: a teacher signed in here follows it.
  const takeClass = (next) => {
    setKlass(next);
    if (mine && next && next.id !== mine.id && roster.classes.some((item) => item.id === next.id)) roster.use(next.id);
  };

  const source = useDaySource("badges");
  const known = mine ? { id: mine.id, name: mineName } : room ? klass : null;
  const history = useDayHistory(source, known?.id ?? "");
  const current = known ?? history.klass;
  const classId = current?.id ?? "board";
  const className = current?.name ?? "";
  const today = dayKey(new Date());
  const days = useMemo(() => awards[classId] ?? {}, [awards, classId]);
  const todays = days[today] ?? {};
  // { "<pupil>": { "<badge>": count } } over every day.
  const totals = useMemo(() => {
    const sum = {};
    for (const day of Object.values(days)) {
      for (const [name, badges] of Object.entries(day)) {
        const into = (sum[name] ??= {});
        for (const [badge, n] of Object.entries(badges)) into[badge] = (into[badge] ?? 0) + n;
      }
    }
    return sum;
  }, [days]);
  const totalOf = (name) => Object.values(totals[name] ?? {}).reduce((sum, n) => sum + n, 0);
  const selected = names.includes(picked) ? picked : null;

  const all = useMemo(() => [...builtIn, ...custom.map((item) => ({ ...item, hue: item.hue ?? hashOf(item.id) % 360 }))], [custom]);
  const byId = useMemo(() => new Map(all.map((badge) => [badge.id, badge])), [all]);
  const giving = all.filter((badge) => !hidden.includes(badge.id));
  const nameOf = useCallback((badge) => badge.name ?? t(`bd.b.${badge.id}`), [t]);
  // Ever given in any class: such a badge can only be put away, not deleted.
  const used = useMemo(() => {
    const found = new Set();
    for (const perClass of Object.values(awards)) {
      for (const day of Object.values(perClass)) for (const badges of Object.values(day)) Object.keys(badges).forEach((id) => found.add(id));
    }
    return found;
  }, [awards]);

  // Keeps one day of this class with the account.
  const keepDay = (date, day) => {
    if (history.linked) saveDay(source, { class_id: classId, class_name: className.slice(0, 60), date, awards: awardsOf(day) });
  };
  // Each time the account is read, its days of this class come in. Days that were only on
  // this device are sent up, once.
  const [openedAt] = useState(() => Date.now());
  useEffect(() => {
    if (!source || !history.linked || history.at < openedAt) return;
    const theirs = {};
    for (const item of history.days.values()) {
      if (item.class_id === classId) theirs[item.date] = dayOf(item.awards);
    }
    const sent = loadSaved(sentKey);
    const mark = `${source.key}|${classId}`;
    if (!sent[mark]) {
      for (const [date, day] of Object.entries(days)) if (!theirs[date]) keepDay(date, day);
      save(sentKey, { ...sent, [mark]: true });
    }
    if (Object.keys(theirs).length) setAwards((every) => ({ ...every, [classId]: { ...(every[classId] ?? {}), ...theirs } }));
  }, [history.at, classId]); // eslint-disable-line react-hooks/exhaustive-deps

  const add = (name, badge, date, by) => {
    const day = Object.fromEntries(Object.entries(days[date] ?? {}).map(([who, badges]) => [who, { ...badges }]));
    const theirs = day[name] ?? {};
    const next = (theirs[badge] ?? 0) + by;
    if (next > 0) theirs[badge] = Math.min(next, 999);
    else delete theirs[badge];
    if (Object.keys(theirs).length) day[name] = theirs;
    else delete day[name];
    setAwards((every) => {
      const ours = { ...(every[classId] ?? {}) };
      if (Object.keys(day).length) ours[date] = day;
      else delete ours[date];
      return { ...every, [classId]: ours };
    });
    keepDay(date, day);
  };
  const give = (name, badge) => {
    add(name, badge, today, 1);
    count.current += 1;
    setGiven({ name, badge, date: today, classId, n: count.current });
  };
  const undo = () => {
    if (!given || given.classId !== classId) return;
    add(given.name, given.badge, given.date, -1);
    setGiven(null);
  };
  const reset = () => {
    setAwards((every) => {
      const next = { ...every };
      delete next[classId];
      return next;
    });
    if (history.linked) removeDay(source, classId);
    setGiven(null);
    setResetting(false);
  };
  const keep = useCallback(() => setResetting(false), []);

  const download = async () => {
    if (!card.current || !selected) return;
    setSaving(true);
    try {
      const options = { pixelRatio: 2, cacheBust: true, backgroundColor: "#ffffff" };
      let url;
      try {
        url = await toPng(card.current, options);
      } catch {
        // A font that cannot be read in: the card is drawn with the fonts the browser has.
        url = await toPng(card.current, { ...options, skipFonts: true });
      }
      const link = document.createElement("a");
      link.href = url;
      link.download = `${shortName(selected).replace(/[\\/:*?"<>|]+/g, "").trim() || "card"} - ${t("bd.card")}.png`;
      link.click();
    } catch {
      // Nothing to save; the card is still on the board.
    } finally {
      setSaving(false);
    }
  };

  const w = useWords(words);
  const step = (by) => setPicked(names[(names.indexOf(selected) + by + names.length) % names.length]);
  const takeUp = (id) => { setPicked(null); setGiven(null); roster.use(id); };
  const shownDay = Object.values(todays).reduce((sum, badges) => sum + Object.values(badges).reduce((a, n) => a + n, 0), 0);
  const counted = (n) => (n === 1 ? t("bd.countOne") : t("bd.count", { n }));
  // A paired phone asks and the board gives, so that each badge is also kept with the account.
  useRemoteTool("badges", (action, value) => {
    if (action === "class") takeUp(value);
    if (action === "start") setEditing(false);
    if (action === "pupil") setPicked(value);
    if (action === "give" && selected) { give(selected, value); if (view === "manage") setView("wall"); }
    if (action === "card") setView(value ? "card" : "wall");
    if (action === "prev") step(-1);
    if (action === "next") step(1);
    if (action === "undo") undo();
    if (action === "reset") reset();
  }, () => (!names.length ? [{ id: "none", type: "info", label: w("list"), value: w("none") }] : [
    mine && roster.classes.length > 1 && { id: "class", type: "choice", label: t("classes.choose"), value: mine.id, options: roster.classes.map((one, n) => ({ id: one.id, label: one.name || t("classes.default", { n: n + 1 }) })) },
    editing && { id: "start", type: "button", main: true, label: t("bd.start") },
    ...(editing ? [] : [
      { id: "today", type: "info", label: t("bd.today"), value: counted(shownDay) },
      { id: "pupil", type: "choice", label: w("pupil"), value: selected, options: names.map((id) => ({ id, label: shortName(id) })) },
      ...(selected ? [
        { id: "who", type: "info", label: shortName(selected), value: `${t(`bd.rank.${rankOf(totalOf(selected))}`)} · ${counted(totalOf(selected))}` },
        // Nothing stays chosen here: each press gives one more.
        { id: "give", type: "choice", label: t("bd.give"), value: null, options: giving.map((badge) => ({ id: badge.id, label: nameOf(badge) })) },
        { id: "card", type: "toggle", label: w("show"), value: view === "card" },
        names.length > 1 && { id: "prev", type: "button", label: t("bd.prev") },
        names.length > 1 && { id: "next", type: "button", label: t("bd.next") },
      ] : []),
      given?.classId === classId && { id: "undo", type: "button", label: t("bd.undo") },
      Object.keys(days).length > 0 && { id: "reset", type: "button", label: t("bd.reset"), confirm: t("bd.resetText") },
    ]),
  ].filter(Boolean)));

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
          <PiMedalDuotone aria-hidden="true" />
          {t("bd.start")}
        </button>
      </form>
    );
  }

  const back = (
    <button type="button" className="secondary-button" onClick={() => setView("wall")}>
      <PiArrowLeftBold className="rtl-flip" aria-hidden="true" />
      {t("tool.badges")}
    </button>
  );

  if (view === "manage") return <Manage all={all} hidden={hidden} used={used} custom={custom} nameOf={nameOf} back={back}
    onToggle={(id) => setHidden((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]))}
    onAdd={(badge) => setCustom((items) => [...items, badge].slice(0, mostCustom))}
    onRemove={(id) => { setCustom((items) => items.filter((item) => item.id !== id)); setHidden((ids) => ids.filter((other) => other !== id)); }} />;

  if (view === "card" && selected) {
    const counts = totals[selected] ?? {};
    // The badges still given, and any other this pupil already has.
    const shown = all.filter((badge) => !hidden.includes(badge.id) || counts[badge.id] > 0);
    return (
      <div className="tool-stack">
        <BadgeCard ref={card} name={selected} className={className} counts={counts} today={todays[selected] ?? {}} badges={shown} nameOf={nameOf} />
        <div className="tool-actions">
          {back}
          <button type="button" className="secondary-button px-3" aria-label={t("bd.prev")} title={t("bd.prev")} disabled={names.length < 2} onClick={() => step(-1)}>
            <PiCaretLeftBold className="rtl-flip" aria-hidden="true" />
          </button>
          <button type="button" className="secondary-button px-3" aria-label={t("bd.next")} title={t("bd.next")} disabled={names.length < 2} onClick={() => step(1)}>
            <PiCaretRightBold className="rtl-flip" aria-hidden="true" />
          </button>
          <button type="button" className="primary-button" disabled={saving} onClick={download}>
            <PiDownloadSimpleBold aria-hidden="true" />
            {t("bd.download")}
          </button>
        </div>
      </div>
    );
  }

  const givenToday = shownDay;
  const fresh = given && given.classId === classId ? given : null;

  return (
    <div className="tool-stack">
      {(className || givenToday > 0) && (
        <div className="bd-head">
          {className && <PiUsersThreeDuotone aria-hidden="true" />}
          {/* A teacher with several classes changes class here; it becomes the board's class. */}
          {mine && roster.classes.length > 1 ? (
            <select className="language-select roster-select" aria-label={t("classes.choose")} value={mine.id}
              onChange={(event) => takeUp(event.target.value)}>
              {roster.classes.map((item, index) => <option key={item.id} value={item.id}>{item.name || t("classes.default", { n: index + 1 })}</option>)}
            </select>
          ) : className && <b>{className}</b>}
          <span>{t("bd.today")}: {givenToday === 1 ? t("bd.countOne") : t("bd.count", { n: givenToday })}</span>
        </div>
      )}

      <ul className="bd-wall" data-crowded={names.length > 18 || undefined}>
        {names.map((name) => {
          const theirs = totals[name] ?? {};
          const total = totalOf(name);
          const top = Object.entries(theirs).filter(([id]) => byId.has(id)).sort((a, b) => b[1] - a[1]).slice(0, 4);
          return (
            <li key={name}>
              <button type="button" className="bd-mini" aria-pressed={selected === name} style={{ "--hue": hueOf(name) }}
                aria-label={`${name}: ${total === 1 ? t("bd.countOne") : t("bd.count", { n: total })}`}
                onClick={() => setPicked(selected === name ? null : name)}>
                <span className="bd-mini-avatar" aria-hidden="true">{initialsOf(name)}</span>
                <span className="bd-mini-name" title={name}>{shortName(name)}</span>
                <span className="bd-mini-row" aria-hidden="true">
                  {top.map(([id]) => <Medal key={id} badge={byId.get(id)} size="sm" />)}
                  {total > 0 && <b>{total}</b>}
                </span>
                {fresh?.name === name && byId.has(fresh.badge) && (
                  <span key={fresh.n} className="bd-pop" aria-hidden="true"><Medal badge={byId.get(fresh.badge)} /></span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* The badges go to the chosen pupil; with nobody chosen they say what to do. */}
      <div className="bd-give" data-ready={Boolean(selected)}>
        <div className="bd-give-who" aria-live="polite">
          {selected ? (
            <>
              <b>{shortName(selected)}</b>
              <span>{t(`bd.rank.${rankOf(totalOf(selected))}`)} · {totalOf(selected) === 1 ? t("bd.countOne") : t("bd.count", { n: totalOf(selected) })}</span>
              <button type="button" className="bd-open" onClick={() => setView("card")}>
                <PiIdentificationCardDuotone aria-hidden="true" />
                {t("bd.openCard")}
              </button>
            </>
          ) : <span>{t("bd.pick")}</span>}
        </div>
        <div className="bd-badges" role="group" aria-label={t("bd.give")}>
          {giving.map((badge) => (
            <button key={badge.id} type="button" className="bd-badge" style={{ "--hue": badge.hue }} disabled={!selected} onClick={() => give(selected, badge.id)}>
              <Medal badge={badge} />
              <span>{nameOf(badge)}</span>
            </button>
          ))}
        </div>
      </div>

      {!roster.signedIn && !room && roster.enabled && (
        <Link to="/login" className="roster-bar roster-link">
          <PiUserCircleDuotone aria-hidden="true" />
          {t("bd.signIn")}
        </Link>
      )}

      <div className="tool-actions">
        <button type="button" className="primary-button" disabled={!selected} onClick={() => setView("card")}>
          <PiIdentificationCardDuotone aria-hidden="true" />
          {t("bd.card")}
        </button>
        <button type="button" className="secondary-button" disabled={!fresh} onClick={undo}>
          <PiArrowCounterClockwiseBold aria-hidden="true" />
          {t("bd.undo")}
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("bd.manage")} title={t("bd.manage")} onClick={() => setView("manage")}>
          <PiSlidersHorizontalBold aria-hidden="true" />
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("bd.reset")} title={t("bd.reset")} disabled={!Object.keys(days).length} onClick={() => setResetting(true)}>
          <PiTrashBold aria-hidden="true" />
        </button>
        <button type="button" className="secondary-button px-3" aria-label={t("list.edit")} title={t("list.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
      {resetting && <ConfirmDialog open title={t("bd.reset")} message={t("bd.resetText")} confirmLabel={t("bd.reset")} cancelLabel={t("settings.cancel")} onCancel={keep} onConfirm={reset} />}
    </div>
  );
}

// Which badges are given, and the teacher's own.
function Manage({ all, hidden, used, custom, nameOf, back, onToggle, onAdd, onRemove }) {
  const { t } = useI18n();
  const [emoji, setEmoji] = useState(pictures[0]);
  const [name, setName] = useState("");
  const full = custom.length >= mostCustom;
  const create = (event) => {
    event.preventDefault();
    const text = name.trim().slice(0, 30);
    if (!text || full) return;
    const id = `c-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    onAdd({ id, emoji, name: text, hue: hashOf(id) % 360 });
    setName("");
  };
  return (
    <div className="tool-stack">
      <section className="tool-stack">
        <h3 className="field-label">{t("bd.shown")}</h3>
        <ul className="bd-manage">
          {all.map((badge) => (
            <li key={badge.id}>
              <label className="bd-manage-item">
                <input type="checkbox" checked={!hidden.includes(badge.id)} onChange={() => onToggle(badge.id)} />
                <Medal badge={badge} size="sm" />
                <span>{nameOf(badge)}</span>
              </label>
              {badge.name !== undefined && !used.has(badge.id) && (
                <button type="button" className="bd-manage-remove" aria-label={`${t("bd.remove")}: ${badge.name}`} title={t("bd.remove")} onClick={() => onRemove(badge.id)}>
                  <PiTrashBold aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
      <form className="bd-add" onSubmit={create}>
        <h3 className="field-label">{t("bd.add")}</h3>
        <fieldset className="bd-pictures">
          <legend className="sr-only">{t("bd.picture")}</legend>
          {pictures.map((item) => (
            <label key={item}>
              <input type="radio" name="badge-picture" className="peer sr-only" checked={emoji === item} onChange={() => setEmoji(item)} />
              <img src={emojiSrc(item)} alt={item} draggable="false" />
            </label>
          ))}
        </fieldset>
        <div className="bd-add-row">
          <input className="tool-input flex-1" maxLength={30} placeholder={t("bd.name")} aria-label={t("bd.name")} value={name} onChange={(event) => setName(event.target.value)} />
          <button className="primary-button" disabled={!name.trim() || full}>
            <PiPlusBold aria-hidden="true" />
            {t("bd.add")}
          </button>
        </div>
      </form>
      <div className="tool-actions">{back}</div>
    </div>
  );
}

Manage.propTypes = {
  all: PropTypes.arrayOf(PropTypes.object).isRequired,
  hidden: PropTypes.arrayOf(PropTypes.string).isRequired,
  used: PropTypes.instanceOf(Set).isRequired,
  custom: PropTypes.arrayOf(PropTypes.object).isRequired,
  nameOf: PropTypes.func.isRequired,
  back: PropTypes.node.isRequired,
  onToggle: PropTypes.func.isRequired,
  onAdd: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
};
