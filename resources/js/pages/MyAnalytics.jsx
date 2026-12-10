/* eslint-disable react/prop-types */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  PiArrowLeftBold, PiBooksDuotone, PiCalendarCheckDuotone, PiCaretLeftBold, PiCaretRightBold, PiChalkboardTeacherDuotone,
  PiChartBarDuotone, PiChartDonutDuotone, PiClockCountdownDuotone, PiClockCounterClockwiseDuotone, PiCopyBold, PiCursorClickDuotone,
  PiDesktopDuotone, PiDeviceMobileDuotone, PiDeviceTabletDuotone, PiDownloadSimpleBold, PiFileDocDuotone, PiFilePdfDuotone,
  PiFilePptDuotone, PiFileXlsDuotone, PiFilmStripDuotone, PiFireDuotone, PiFishDuotone, PiGlobeDuotone, PiImageDuotone, PiLinkDuotone,
  PiMedalDuotone, PiQrCodeDuotone, PiArrowSquareOutBold, PiSpotifyLogoDuotone, PiSquaresFourDuotone, PiStudentDuotone, PiTrashBold,
  PiTrendDownBold, PiTrendUpBold, PiWrenchDuotone, PiYoutubeLogoDuotone,
} from "react-icons/pi";
import ConfirmDialog from "../components/ConfirmDialog";
import { accountsEnabled, api, useAccount } from "../account";
import { sendHistory } from "../history";
import { useI18n } from "../i18n";
import { cachedFile } from "../utils/files";
import { dayOf } from "../utils/day";
import { buckets, fill } from "./admin/range";
import { classTools } from "./SmartBoard";
import analyticsWords from "./analyticsWords";
import "./analytics.css";

// The teacher's own analyses: use of the tools by day, month, year or any two dates, what
// happened in their classes, and the videos, pages and files they used.

const MODES = ["day", "month", "year", "custom"];
// The donut's slices, in this order; everything after them is "others".
const SLICES = ["#2a78d6", "#1baf7a", "#eda100", "#008300", "#4a3aa7"];
const OTHER = "#94a3b8";
// The tools of the toolbar that are not windows, with the words they go by.
const DOCK = {
  background: "dock.background", draw: "dock.draw", text: "dock.text", notes: "dock.notes", stickers: "dock.stickers", shapes: "dock.shapes",
  image: "dock.image", link: "dock.link", traffic: "dock.trafficLight", curtain: "dock.curtain", spotlight: "dock.spotlight",
  ruler: "dock.ruler", protractor: "dock.protractor",
};
const KIND_ICONS = {
  youtube: PiYoutubeLogoDuotone, spotify: PiSpotifyLogoDuotone, web: PiGlobeDuotone, link: PiLinkDuotone, qr: PiQrCodeDuotone,
  pdf: PiFilePdfDuotone, slides: PiFilePptDuotone, word: PiFileDocDuotone, excel: PiFileXlsDuotone, media: PiFilmStripDuotone, image: PiImageDuotone,
};
const DEVICE_ICONS = { desktop: PiDesktopDuotone, mobile: PiDeviceMobileDuotone, tablet: PiDeviceTabletDuotone };
const PAGE = 12;

const parse = (day) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// The two ends of what is looked at, as YYYY-MM-DD.
const spanOf = (mode, anchor, custom) => {
  if (mode === "day") return { from: dayOf(anchor), to: dayOf(anchor) };
  if (mode === "month") return { from: dayOf(new Date(anchor.getFullYear(), anchor.getMonth(), 1)), to: dayOf(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0)) };
  if (mode === "year") return { from: `${anchor.getFullYear()}-01-01`, to: `${anchor.getFullYear()}-12-31` };
  return custom.from <= custom.to ? custom : { from: custom.to, to: custom.from };
};

const moved = (mode, anchor, step) => {
  if (mode === "day") return new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + step);
  if (mode === "month") return new Date(anchor.getFullYear(), anchor.getMonth() + step, 1);
  return new Date(anchor.getFullYear() + step, 0, 1);
};

function Card({ icon: Icon, title, note, action, children, wide, className = "" }) {
  return (
    <section className={`me-card ${className}`} data-wide={wide ? "" : undefined}>
      <header>
        <span className="me-card-icon" aria-hidden="true"><Icon /></span>
        <div className="min-w-0 flex-1">
          <h2>{title}</h2>
          {note && <p>{note}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

function Stat({ icon: Icon, tone, label, value, now, before, w, hint }) {
  const change = before > 0 ? Math.round(((now - before) / before) * 100) : null;
  return (
    <div className="me-stat" data-tone={tone}>
      <span className="me-stat-icon" aria-hidden="true"><Icon /></span>
      <dt>{label}</dt>
      <dd>{value}</dd>
      {hint ? <small>{hint}</small> : change !== null && (
        <small className="me-change" data-down={change < 0 ? "" : undefined} title={w("vsPrev")}>
          {change < 0 ? <PiTrendDownBold aria-hidden="true" /> : <PiTrendUpBold aria-hidden="true" />}
          <bdi>{change > 0 ? "+" : ""}{change}%</bdi> {w("vsPrev")}
        </small>
      )}
    </div>
  );
}

// One column per hour, day or month, its number standing on it.
function Columns({ rows, format, label }) {
  const [over, setOver] = useState(null);
  const max = Math.max(1, ...rows.map((row) => row.value));
  const shown = rows[over] ?? rows.reduce((best, row) => (row.value > best.value ? row : best), rows[0]);
  // Only every few names fit under the columns.
  const every = Math.max(1, Math.ceil(rows.length / 8));
  return (
    <div className="me-columns-wrap">
      <p className="me-readout" aria-live="polite"><b>{shown.label}</b> {format(shown.value)} {label}</p>
      <div className="me-scroll">
        <div className="me-columns" dir="ltr" data-many={rows.length > 16 ? "" : undefined} style={{ minWidth: `${rows.length * (rows.length > 40 ? 0.7 : 1.35)}rem` }} onPointerLeave={() => setOver(null)}>
          {rows.map((row, i) => (
            <button type="button" key={row.key} className="me-column" data-over={over === i ? "" : undefined}
              aria-label={`${row.label}: ${format(row.value)} ${label}`}
              onPointerEnter={() => setOver(i)} onFocus={() => setOver(i)} onClick={() => setOver(i)}>
              <span className="me-column-space">
                {row.value > 0 && (
                  <i style={{ height: `${Math.max(4, (row.value / max) * 100)}%` }}>
                    {rows.length <= 40 && <em>{format(row.value)}</em>}
                  </i>
                )}
              </span>
              <span className="me-column-name">{i % every === 0 ? row.short : ""}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// The share of each tool: five slices and the rest, with the numbers beside them.
function Donut({ slices, total, number, label }) {
  let start = 0;
  return (
    <div className="me-donut">
      <div className="me-donut-ring">
        <svg viewBox="0 0 42 42" role="img" aria-label={label}>
          <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#f1f5f9" strokeWidth="7" />
          {slices.map((slice) => {
            const share = (slice.value / total) * 100;
            const offset = 25 - start;
            start += share;
            // Dash and gap add up to the whole ring, or a shifted slice wraps in the wrong place.
            const arc = Math.max(0.1, share - (slices.length > 1 ? 0.7 : 0));
            return (
              <circle key={slice.key} cx="21" cy="21" r="15.9155" fill="none" stroke={slice.color} strokeWidth="7"
                strokeDasharray={`${arc} ${100 - arc}`} strokeDashoffset={offset}>
                <title>{`${slice.label}: ${number(slice.value)}`}</title>
              </circle>
            );
          })}
        </svg>
        <p><b>{number(total)}</b><span>{label}</span></p>
      </div>
      <ul>
        {slices.map((slice) => (
          <li key={slice.key}>
            <i style={{ background: slice.color }} aria-hidden="true" />
            <span>{slice.label}</span>
            <b>{number(slice.value)}</b>
            <small><bdi>{Math.round((slice.value / total) * 100)}%</bdi></small>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Weekdays against three-hour stretches of the day, the count written in each block.
function Week({ hours, dayNames, number, label }) {
  const cells = {};
  for (const row of hours) {
    const key = `${row.weekday}-${Math.floor(row.hour / 3)}`;
    cells[key] = (cells[key] ?? 0) + row.uses;
  }
  const max = Math.max(1, ...Object.values(cells));
  const stretch = (i) => `${String(i * 3).padStart(2, "0")}–${String(i * 3 + 3).padStart(2, "0")}`;
  return (
    <div className="me-scroll">
      <div className="me-week" dir="ltr">
        <span />
        {Array.from({ length: 8 }, (_, i) => <b key={i}>{stretch(i)}</b>)}
        {[1, 2, 3, 4, 5, 6, 0].map((day) => [
          <b key={`d${day}`} className="me-week-day">{dayNames[day]}</b>,
          ...Array.from({ length: 8 }, (_, i) => {
            const value = cells[`${day}-${i}`] ?? 0;
            const strength = value / max;
            return (
              <span key={`${day}-${i}`} className="me-week-cell" data-strong={strength > 0.45 ? "" : undefined}
                title={`${dayNames[day]} ${stretch(i)} · ${number(value)} ${label}`}
                style={value ? { background: `rgb(var(--brand-600) / ${0.14 + 0.86 * strength})` } : undefined}>
                {value ? number(value) : ""}
              </span>
            );
          }),
        ])}
      </div>
    </div>
  );
}

// A year of days, one small square each, a column per week starting on Monday.
function Year({ year, locale, number, w }) {
  const cells = useMemo(() => {
    const today = parse(year.today);
    const first = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 364);
    first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    const list = [];
    for (const at = first; at <= today; at.setDate(at.getDate() + 1)) {
      const key = dayOf(at);
      list.push({ key, uses: year.days[key] ?? 0, text: at.toLocaleDateString(locale, { dateStyle: "medium" }), month: at.getDate() <= 7 && at.getDay() === 1 ? at.toLocaleDateString(locale, { month: "short" }) : null });
    }
    return list;
  }, [year, locale]);
  const max = Math.max(1, ...cells.map((cell) => cell.uses));
  const level = (uses) => (uses ? Math.min(4, Math.ceil((uses / max) * 4)) : 0);
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  // Scrolled to today: the newest weeks are the ones looked for.
  const toEnd = useCallback((node) => { if (node) node.scrollLeft = node.scrollWidth; }, []);
  return (
    <>
      <div className="me-scroll" dir="ltr" ref={toEnd}>
        <div className="me-year">
          {weeks.map((week) => (
            <div key={week[0].key}>
              <b>{week.find((cell) => cell.month)?.month}</b>
              {week.map((cell) => <i key={cell.key} data-level={level(cell.uses)} title={`${cell.text} · ${number(cell.uses)} ${w("usesWord")}`} />)}
            </div>
          ))}
        </div>
      </div>
      <p className="me-scale">{w("less")}{[0, 1, 2, 3, 4].map((n) => <i key={n} data-level={n} />)}{w("more")}</p>
    </>
  );
}

function Classroom({ data, number, w }) {
  const { attendance, classes } = data;
  const marked = attendance.p + attendance.a + attendance.l;
  // Who came late did come.
  const rate = marked ? Math.round(((attendance.p + attendance.l) / marked) * 100) : 0;
  const tiles = [
    ["rooms", PiChalkboardTeacherDuotone, data.rooms],
    ["students", PiStudentDuotone, data.students],
    ["badges", PiMedalDuotone, data.badges],
    ["food", PiFishDuotone, data.food],
    ["plans", PiBooksDuotone, data.plans],
  ];
  return (
    <div className="me-class">
      <dl className="me-tiles">
        {tiles.map(([key, Icon, value]) => (
          <div key={key}>
            <Icon aria-hidden="true" />
            <dd>{number(value)}</dd>
            <dt>{w(key)}</dt>
          </div>
        ))}
      </dl>
      {marked ? (
        <div className="me-attendance">
          <div className="me-gauge" style={{ "--share": `${rate}%` }}>
            <p><b><bdi>{rate}%</bdi></b><span>{w("attended")}</span></p>
          </div>
          <div className="min-w-0 flex-1">
            <p className="me-sub">{w("rollCalls", { n: number(attendance.taken) })}</p>
            <dl className="me-marks">
              {[["p", "present"], ["l", "late"], ["a", "absent"]].map(([mark, key]) => (
                <div key={mark} data-mark={mark}><dd>{number(attendance[mark])}</dd><dt>{w(key)}</dt></div>
              ))}
            </dl>
            <ul className="me-classes">
              {classes.map((item, i) => {
                const all = item.p + item.a + item.l;
                return (
                  <li key={i}>
                    <span>{item.name || "–"}</span>
                    <span className="me-split" aria-hidden="true">
                      {["p", "l", "a"].map((mark) => item[mark] > 0 && <i key={mark} data-mark={mark} style={{ flexGrow: item[mark] }} />)}
                    </span>
                    <b><bdi>{all ? Math.round(((item.p + item.l) / all) * 100) : 0}%</bdi></b>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : <p className="me-empty">{w("noAttendance")}</p>}
    </div>
  );
}

// The copy kept on this device, handed back as a file. The server never had it.
async function download(item, w) {
  const bytes = await cachedFile(item.file);
  if (!bytes) {
    toast.error(w("notHere"));
    return;
  }
  const url = URL.createObjectURL(new Blob([bytes]));
  Object.assign(document.createElement("a"), { href: url, download: item.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function History({ from, to, w, locale, number }) {
  const { t } = useI18n();
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const [kind, setKind] = useState("");
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [here, setHere] = useState(() => new Set());
  const [removing, setRemoving] = useState(null); // an item, or "all"
  const [stamp, setStamp] = useState(0);

  useEffect(() => {
    let stale = false;
    setFailed(false);
    // What is still waiting on this device goes first, so it is in the list.
    sendHistory().catch(() => {}).then(() => api("/analytics/history", { from, to }))
      .then(async (data) => {
        const kept = new Set();
        await Promise.all(data.items.filter((item) => item.file).map(async (item) => {
          if (await cachedFile(item.file).catch(() => null)) kept.add(item.item);
        }));
        if (stale) return;
        setHere(kept);
        setItems(data.items);
      })
      .catch(() => !stale && setFailed(true));
    return () => { stale = true; };
  }, [from, to, stamp]);
  useEffect(() => setShown(PAGE), [from, to, kind, search]);

  const counts = {};
  for (const item of items ?? []) counts[item.kind] = (counts[item.kind] ?? 0) + 1;
  const active = counts[kind] ? kind : "";
  const wanted = search.trim().toLocaleLowerCase(locale);
  const list = (items ?? []).filter((item) => (!active || item.kind === active)
    && (!wanted || `${item.name} ${item.link ?? ""}`.toLocaleLowerCase(locale).includes(wanted)));

  const remove = () => {
    const body = removing === "all" ? { all: true } : { item: removing.item };
    setRemoving(null);
    api("/analytics/history_delete", body).then(() => setStamp((n) => n + 1)).catch(() => toast.error(w("failed")));
  };
  const copy = (link) => navigator.clipboard.writeText(link).then(() => toast.success(w("copied"))).catch(() => toast.error(w("failed")));

  return (
    <Card icon={PiClockCounterClockwiseDuotone} title={w("history")} note={w("historyNote")} wide
      action={items?.length > 0 && (
        <button type="button" className="secondary-button me-clear" onClick={() => setRemoving("all")}><PiTrashBold aria-hidden="true" />{w("clear")}</button>
      )}>
      {failed && <p className="me-empty" role="alert">{w("failed")} <button type="button" className="auth-link" onClick={() => setStamp((n) => n + 1)}>{w("retry")}</button></p>}
      {!failed && !items && <p className="me-empty" role="status">{w("loading")}</p>}
      {!failed && items && !items.length && <p className="me-empty">{w("noHistory")}</p>}
      {!failed && items?.length > 0 && (
        <>
          <div className="me-filters">
            <button type="button" className="chip" aria-pressed={!active} onClick={() => setKind("")}>{w("all")} <b>{number(items.length)}</b></button>
            {Object.entries(counts).map(([id, count]) => {
              const Icon = KIND_ICONS[id] ?? PiLinkDuotone;
              return (
                <button key={id} type="button" className="chip" aria-pressed={active === id} onClick={() => setKind(id)}>
                  <Icon aria-hidden="true" />{w(`kind_${id}`)} <b>{number(count)}</b>
                </button>
              );
            })}
            <input type="text" inputMode="search" className="tool-input me-search" placeholder={w("search")} aria-label={w("search")} value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <ul className="me-history">
            {list.slice(0, shown).map((item) => {
              const Icon = KIND_ICONS[item.kind] ?? PiLinkDuotone;
              // Only web addresses become links, whatever arrived.
              const link = /^https?:\/\//i.test(item.link ?? "") ? item.link : null;
              const video = item.kind === "youtube" && link?.match(/[?&]v=([\w-]{11})/)?.[1];
              return (
                <li key={item.item}>
                  <span className="me-thumb" data-kind={item.kind} aria-hidden="true">
                    {video ? <img src={`https://i.ytimg.com/vi/${video}/default.jpg`} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <Icon />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="me-history-name" dir="auto" title={item.name}>{item.name}</p>
                    {link
                      ? <a className="me-history-link" href={link} target="_blank" rel="noopener noreferrer" dir="ltr">{link.replace(/^https?:\/\/(www\.)?/i, "")}</a>
                      : <p className="me-history-link">{w(here.has(item.item) ? "onDevice" : "nameOnly")}</p>}
                    <p className="me-history-meta">{w(`kind_${item.kind}`)} · {new Date(item.last).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })}</p>
                  </div>
                  <span className="me-times" title={w("timesTitle")}>{number(item.times)}×</span>
                  <span className="me-actions">
                    {link && (
                      <>
                        <a className="icon-button" href={link} target="_blank" rel="noopener noreferrer" aria-label={w("openLink")} title={w("openLink")}><PiArrowSquareOutBold aria-hidden="true" /></a>
                        <button type="button" className="icon-button" aria-label={w("copy")} title={w("copy")} onClick={() => copy(link)}><PiCopyBold aria-hidden="true" /></button>
                      </>
                    )}
                    {here.has(item.item) && (
                      <button type="button" className="icon-button" aria-label={w("download")} title={w("download")} onClick={() => download(item, w)}><PiDownloadSimpleBold aria-hidden="true" /></button>
                    )}
                    <button type="button" className="icon-button me-remove" aria-label={w("remove")} title={w("remove")} onClick={() => setRemoving(item)}><PiTrashBold aria-hidden="true" /></button>
                  </span>
                </li>
              );
            })}
          </ul>
          {!list.length && <p className="me-empty">{w("noMatch")}</p>}
          {list.length > shown && <button type="button" className="secondary-button me-more" onClick={() => setShown((n) => n + PAGE * 2)}>{w("showMore", { n: number(list.length - shown) })}</button>}
        </>
      )}
      <ConfirmDialog open={Boolean(removing)} title={w(removing === "all" ? "clear" : "remove")}
        message={removing === "all" ? w("clearText") : w("removeText", { name: removing?.name ?? "" })}
        confirmLabel={w(removing === "all" ? "clear" : "remove")} cancelLabel={t("settings.cancel")}
        onCancel={() => setRemoving(null)} onConfirm={remove} />
    </Card>
  );
}

export default function MyAnalytics() {
  const { t, lang, locale } = useI18n();
  const { user } = useAccount();
  const w = useMemo(() => analyticsWords(lang), [lang]);
  const [mode, setMode] = useState("month");
  const [anchor, setAnchor] = useState(() => new Date());
  const [custom, setCustom] = useState(() => ({ from: dayOf(new Date(Date.now() - 6 * 86400000)), to: dayOf(new Date()) }));
  const { from, to } = spanOf(mode, anchor, custom);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [measure, setMeasure] = useState("uses");
  const [stamp, setStamp] = useState(0);
  const id = user?.id;

  useEffect(() => {
    if (!id) return undefined;
    let stale = false;
    setFailed(false);
    api("/analytics/summary", { from, to })
      .then((next) => !stale && setData({ ...next, from, to }))
      .catch(() => !stale && setFailed(true));
    return () => { stale = true; };
  }, [id, from, to, stamp]);

  if (!accountsEnabled) return <Navigate to="/board" replace />;
  if (!user) return <Navigate to="/login" replace />;

  const number = (value) => new Intl.NumberFormat(locale).format(value ?? 0);
  const duration = (seconds) => {
    const minutes = Math.round(seconds / 60);
    return minutes < 60 ? w("minutes", { n: number(minutes) }) : w("hours", { h: number(Math.floor(minutes / 60)), m: number(minutes % 60) });
  };
  const toolOf = (row) => {
    const own = classTools.find((tool) => tool.id === row.code);
    const Icon = own?.Icon ?? PiWrenchDuotone;
    const label = own ? t(`tool.${row.code}`) : DOCK[row.code] ? t(DOCK[row.code]) : row.name;
    return { ...row, label, Icon };
  };

  const today = dayOf(new Date());
  const title = mode === "day" ? parse(from).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : mode === "month" ? parse(from).toLocaleDateString(locale, { month: "long", year: "numeric" })
      : mode === "year" ? from.slice(0, 4)
        : `${parse(from).toLocaleDateString(locale, { dateStyle: "medium" })} – ${parse(to).toLocaleDateString(locale, { dateStyle: "medium" })}`;
  const choose = (next) => {
    // The two dates start from what was being looked at.
    if (next === "custom") setCustom({ from, to: to > today ? today : to });
    setAnchor(new Date());
    setMode(next);
  };

  const tools = (data?.tools ?? []).map(toolOf);
  const total = data?.totals.uses ?? 0;
  const rest = total - tools.slice(0, SLICES.length).reduce((sum, row) => sum + row.uses, 0);
  const slices = [
    ...tools.slice(0, SLICES.length).map((row, i) => ({ key: row.code, label: row.label, value: row.uses, color: SLICES[i] })),
    ...(rest > 0 ? [{ key: "_other", label: w("others"), value: rest, color: OTHER }] : []),
  ];
  const columns = () => {
    const slots = buckets(data.unit, data.from, data.to, locale);
    return fill(slots, data.series, ["uses", "seconds"]).map((row) => ({
      key: row.key,
      label: row.label,
      short: data.unit === "hour" ? row.key : data.unit === "day" ? String(Number(row.key.slice(8))) : parse(`${row.key}-01`).toLocaleDateString(locale, { month: "short" }),
      value: measure === "uses" ? row.uses : Math.round(row.seconds / 60),
    }));
  };
  const dayNames = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2023, 0, 1 + i)).toLocaleDateString(locale, { weekday: "short", timeZone: "UTC" }));
  const devices = data?.devices ?? [];
  const onDevices = Math.max(1, devices.reduce((sum, row) => sum + row.uses, 0));
  const most = tools[0]?.uses ?? 1;

  return (
    <div className="me">
      <Helmet>
        <title>{`${w("title")} | TeacherTooly`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <header className="me-head">
        <Link to="/profile" className="me-back"><PiArrowLeftBold className="rtl-flip" aria-hidden="true" />{t("profile.title")}</Link>
        <h1>{w("title")}</h1>
        <p>{w("lead")}</p>
      </header>

      <div className="me-period">
        <div className="me-modes" role="group" aria-label={w("period")}>
          {MODES.map((id_) => <button key={id_} type="button" aria-pressed={mode === id_} onClick={() => choose(id_)}>{w(id_)}</button>)}
        </div>
        {mode === "custom" ? (
          <div className="me-dates">
            {["from", "to"].map((key) => (
              <label key={key}>
                <span>{w(key)}</span>
                <input type="date" className="tool-input" max={today} value={custom[key]} onChange={(event) => event.target.value && setCustom({ ...custom, [key]: event.target.value })} />
              </label>
            ))}
          </div>
        ) : (
          <div className="me-step">
            <button type="button" className="icon-button" aria-label={w("previous")} title={w("previous")} onClick={() => setAnchor(moved(mode, anchor, -1))}><PiCaretLeftBold className="rtl-flip" aria-hidden="true" /></button>
            <b aria-live="polite">{title}</b>
            <button type="button" className="icon-button" aria-label={w("next")} title={w("next")} disabled={to >= today} onClick={() => setAnchor(moved(mode, anchor, 1))}><PiCaretRightBold className="rtl-flip" aria-hidden="true" /></button>
          </div>
        )}
      </div>

      {failed && <p className="me-card me-empty" role="alert">{w("failed")} <button type="button" className="auth-link" onClick={() => setStamp((n) => n + 1)}>{w("retry")}</button></p>}
      {!failed && !data && <p className="me-card me-empty" role="status">{w("loading")}</p>}

      {data && !failed && (
        <div className="me-body" aria-busy={data.from !== from || data.to !== to}>
          <dl className="me-stats">
            <Stat icon={PiCursorClickDuotone} tone="blue" label={w("uses")} value={number(total)} now={total} before={data.previous.uses} w={w} />
            <Stat icon={PiClockCountdownDuotone} tone="green" label={w("timeSpent")} value={duration(data.totals.seconds)} now={data.totals.seconds} before={data.previous.seconds} w={w} />
            <Stat icon={PiCalendarCheckDuotone} tone="amber" label={w("activeDays")} value={number(data.totals.days)} now={data.totals.days} before={data.previous.days} w={w} />
            <Stat icon={PiSquaresFourDuotone} tone="violet" label={w("toolsUsed")} value={number(data.totals.tools)} now={data.totals.tools} before={data.previous.tools} w={w} />
            <Stat icon={PiFireDuotone} tone="red" label={w("streak")} value={number(data.year.streak)} w={w} hint={w("longest", { n: number(data.year.longest) })} />
          </dl>

          <div className="me-grid">
            <Card icon={PiChartBarDuotone} title={w("overTime")} wide
              action={(
                <div className="me-modes me-modes-small" role="group">
                  {["uses", "minutesWord"].map((key) => {
                    const value = key === "uses" ? "uses" : "minutes";
                    return <button key={key} type="button" aria-pressed={measure === value} onClick={() => setMeasure(value)}>{w(key)}</button>;
                  })}
                </div>
              )}>
              {total || data.totals.seconds
                ? <Columns rows={columns()} format={number} label={w(measure === "uses" ? "usesWord" : "minutesWord")} />
                : <p className="me-empty">{w("noUse")}</p>}
            </Card>

            {tools.length > 0 && (
              <>
                <Card icon={PiChartDonutDuotone} title={w("share")}>
                  <Donut slices={slices} total={total} number={number} label={w("usesWord")} />
                </Card>
                <Card icon={PiCalendarCheckDuotone} title={w("when")} note={w("whenNote")}>
                  <Week hours={data.hours} dayNames={dayNames} number={number} label={w("usesWord")} />
                </Card>
                <Card icon={PiWrenchDuotone} title={w("yourTools")} wide>
                  <ul className="me-tools">
                    {tools.map((row, i) => (
                      <li key={row.code} data-tone={i % 5}>
                        <span className="me-tool-icon" aria-hidden="true"><row.Icon /></span>
                        <b className="me-tool-count">{number(row.uses)}</b>
                        <span className="me-tool-name" title={row.label}>{row.label}</span>
                        <small>{row.seconds ? duration(row.seconds) : " "}</small>
                        <span className="me-tool-bar" aria-hidden="true"><i style={{ width: `${(row.uses / most) * 100}%` }} /></span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </>
            )}

            <Card icon={PiFireDuotone} title={w("yearTitle")} wide>
              <Year year={data.year} locale={locale} number={number} w={w} />
            </Card>

            <Card icon={PiChalkboardTeacherDuotone} title={w("classroom")} wide>
              <Classroom data={data.classroom} number={number} w={w} />
            </Card>

            {devices.length > 0 && (
              <Card icon={PiDesktopDuotone} title={w("devices")} wide>
                <ul className="me-devices">
                  {devices.map((row) => {
                    const Icon = DEVICE_ICONS[row.device] ?? PiDesktopDuotone;
                    return (
                      <li key={row.device ?? "?"}>
                        <Icon aria-hidden="true" />
                        <b><bdi>{Math.round((row.uses / onDevices) * 100)}%</bdi></b>
                        <span>{w(DEVICE_ICONS[row.device] ? `device_${row.device}` : "device_other")}</span>
                        <small>{number(row.uses)} {w("usesWord")}</small>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            )}
          </div>
        </div>
      )}

      <div className="me-grid">
        <History from={from} to={to} w={w} locale={locale} number={number} />
      </div>
    </div>
  );
}
