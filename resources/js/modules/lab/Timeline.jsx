/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./visual.css";
import { useEffect, useRef, useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiCalendarPlusBold, PiLinkBold, PiPencilSimpleBold, PiTrashBold } from "react-icons/pi";
import { AskButton, Controls, Stage, TextField, Toggle } from "../kit/ui";
import useTool from "../kit/useTool";
import { dateValue, parseDate, sortEvents, ticks, writeDate, writeSpan } from "./visual/dates";
import { COLORS, PicField, Pick, soft } from "./visual/parts";
import { isId, isInt, isList, isPic, isText, makeId, uniqueIds } from "./visual/sound";
import { timelines } from "./visual/timelines";

const words = {
  look: ["Dizilim", "Layout"], even: ["Eşit Aralıklı", "Evenly Spaced"], scaled: ["Ölçekli", "To Scale"], down: ["Dikey", "Vertical"],
  filter: ["Dönem", "Period"], all: ["Hepsi", "All"], dates: ["Tarihleri Göster", "Show Dates"],
  stepwise: ["Adım Adım Göster", "Show Step By Step"], next: ["Sonraki Olay", "Next Event"], prev: ["Önceki Olay", "Previous Event"],
  example: ["Hazır Çizelge", "Ready Timeline"], choose: ["Seçin", "Choose"], first: ["Kurtuluştan Cumhuriyete", "Into Space"], ages: ["Tarih Çağları", "Ages Of History"], inventions: ["Buluşlar", "Inventions"],
  title: ["Başlık", "Title"], edit: ["Düzenle", "Edit"], add: ["Olay Ekle", "Add Event"], remove: ["Olayı Sil", "Delete Event"], removeAsk: ["Bu olay silinsin mi?", "Delete this event?"],
  name: ["Olay", "Event"], from: ["Tarih", "Date"], to: ["Bitiş (İsteğe Bağlı)", "End (Optional)"], text: ["Açıklama", "Description"], link: ["Kaynak Bağlantısı", "Source Link"], source: ["Kaynak", "Source"], group: ["Dönem / Konu", "Period / Topic"], groups: ["Dönem Ve Konular (Virgülle Ayırın)", "Periods And Topics (Separate With Commas)"],
  badDate: ["Tarihi “1923”, “29.10.1923” ya da “MÖ 490” gibi yazın.", "Write the date like “1969”, “20.7.1969” or “490 BC”."], badEnd: ["Bitiş tarihi başlangıçtan önce olamaz.", "The end cannot be before the start."], badLink: ["Bağlantı https:// ile başlamalıdır.", "A link starts with https://"],
  newEvent: ["Yeni Olay", "New Event"], empty: ["Bu dönemde gösterilecek olay yok.", "No events to show in this period."], today: ["Günümüz", "Today"], still: ["Sürüyor", "Still Going On"], hidden: ["?", "?"], line: ["Zaman çizelgesi", "Timeline"], hint: ["Ayrıntısını büyük görmek için bir olaya dokunun.", "Tap an event to see it large."],
};
const LOOKS = ["even", "scaled", "down"];
const MOST = 40;
const whole = (date) => date && { y: date[0], m: date[1] ?? null, d: date[2] ?? null };
function make(id, lang) {
  const found = timelines[id][lang === "tr" ? "tr" : "en"];
  const groups = found.groups.map((name, n) => ({ id: `g${n}`, name, c: COLORS[[0, 1, 2][n]] }));
  return { title: found.title, groups, filter: "all", events: sortEvents(found.events.map((one, n) => ({ id: `e${n}`, title: one.title, g: `g${one.g}`, from: whole(one.from), to: whole(one.to), still: one.still, text: one.text, link: "", pic: null }))) };
}
const initial = (lang) => ({ ...make("first", lang), look: "even", dates: true, upto: null, on: null });
const isDate = (v) => v === null || (isInt(v.y, -20000, 20000) && v.y !== 0 && (v.m === null || isInt(v.m, 1, 12)) && (v.d === null || (isInt(v.d, 1, 31) && v.m !== null)));
const isLink = (v) => v === "" || (isText(v, 300) && /^https?:\/\/\S+$/i.test(v));
const filtered = (s) => s.events.filter((one) => s.filter === "all" || one.g === s.filter);
const seen = (s) => (s.upto === null ? filtered(s) : filtered(s).slice(0, s.upto));
const inOrder = (events) => (events.every((one) => one.from) ? sortEvents(events) : events);

export const def = {
  id: "timeline",
  words,
  initial,
  secret: true,
  quiet: ["on"],
  // Dates that are hidden, and events still to come, stay with the teacher.
  view(s) {
    const shown = new Set(seen(s).map((one) => one.id));
    const events = s.upto === null ? s.events : s.events.filter((one) => shown.has(one.id));
    return { ...s, events: s.dates ? events : events.map((one) => ({ ...one, from: null, to: null, still: false })), on: events.some((one) => one.id === s.on) ? s.on : null };
  },
  check: (s) => (isText(s.title, 120) && LOOKS.includes(s.look) && typeof s.dates === "boolean" && isList(s.groups, 8, (one) => isId(one.id) && isText(one.name, 60) && COLORS.includes(one.c)) && s.groups.length > 0 && uniqueIds(s.groups) && (s.filter === "all" || s.groups.some((one) => one.id === s.filter))
    && isList(s.events, MOST, (one) => isId(one.id) && isText(one.title, 120) && isText(one.text, 600) && isLink(one.link) && isPic(one.pic) && isDate(one.from) && isDate(one.to) && typeof one.still === "boolean" && s.groups.some((group) => group.id === one.g)) && uniqueIds(s.events)
    && (s.upto === null || isInt(s.upto, 0, MOST)) && (s.on === null || s.events.some((one) => one.id === s.on)) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "look": return { ...s, look: value };
      case "filter": return value === "all" || s.groups.some((one) => one.id === value) ? { ...s, filter: value, on: null, upto: s.upto === null ? null : 1 } : s;
      case "dates": return { ...s, dates: value };
      case "stepwise": return { ...s, upto: value ? 1 : null, on: value ? filtered(s)[0]?.id ?? null : null };
      case "next": case "prev": {
        const list = filtered(s);
        if (!list.length) return s;
        const at = list.findIndex((one) => one.id === s.on);
        const to = Math.min(list.length - 1, Math.max(0, at < 0 ? (action === "next" ? 0 : list.length - 1) : at + (action === "next" ? 1 : -1)));
        return { ...s, on: list[to].id, upto: s.upto === null ? null : action === "next" ? Math.max(s.upto, to + 1) : to + 1 };
      }
      case "on": return value === null || s.events.some((one) => one.id === value) ? { ...s, on: value } : s;
      case "load": return timelines[value?.id] ? { ...s, ...make(value.id, value.lang), on: null, upto: null } : s;
      case "title": return isText(value, 120) ? { ...s, title: value } : s;
      case "groups": {
        // Names in their order: the events of a name keep to it, those of a dropped one go to the first.
        if (!isText(value, 500)) return s;
        const names = value.split(",").map((one) => one.trim().slice(0, 60)).filter(Boolean).slice(0, 8);
        if (!names.length) return s;
        const groups = names.map((name, n) => ({ id: s.groups[n]?.id ?? `g${makeId()}`, name, c: COLORS[n % COLORS.length] }));
        return { ...s, groups, filter: groups.some((one) => one.id === s.filter) ? s.filter : "all", events: s.events.map((one) => (groups.some((group) => group.id === one.g) ? one : { ...one, g: groups[0].id })) };
      }
      case "add": {
        if (s.events.length >= MOST) return s;
        const last = s.events[s.events.length - 1];
        const one = { id: makeId(), title: "", g: s.filter === "all" ? s.groups[0].id : s.filter, from: last?.from ? { y: last.from.y + 1 || 1, m: null, d: null } : { y: 2000, m: null, d: null }, to: null, still: false, text: "", link: "", pic: null };
        return { ...s, events: inOrder([...s.events, one]), on: one.id, upto: null };
      }
      case "event": {
        const old = s.events.find((one) => one.id === value?.id);
        if (!old) return s;
        const next = { ...old, ...value };
        if (next.still) next.to = null;
        if (next.to && next.from && dateValue(next.to) < dateValue(next.from)) next.to = null;
        const events = inOrder(s.events.map((one) => (one === old ? next : one)));
        return def.check({ ...s, events }) ?? s;
      }
      case "remove": return s.on ? { ...s, events: s.events.filter((one) => one.id !== s.on), on: null } : s;
      default: return s;
    }
  },
  controls: (s, w) => {
    const list = filtered(s);
    const at = list.findIndex((one) => one.id === s.on);
    return [
      { id: "prev", type: "button", label: w("prev"), icon: PiArrowLeftBold, disabled: !list.length || at === 0 },
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true, disabled: !list.length || at === list.length - 1 },
      { id: "look", type: "choice", label: w("look"), value: s.look, options: LOOKS.map((id) => ({ id, label: w(id) })) },
      { id: "filter", type: "choice", label: w("filter"), value: s.filter, options: [{ id: "all", label: w("all") }, ...s.groups.map((one) => ({ id: one.id, label: one.name || "–" }))] },
      { id: "dates", type: "toggle", label: w("dates"), value: s.dates },
      { id: "stepwise", type: "toggle", label: w("stepwise"), value: s.upto !== null },
    ];
  },
};

const spanOf = (one, shown, w, lang, locale) => (!one.from || !shown ? w("hidden") : one.still ? `${writeDate(one.from, lang, locale)} – ${w("today")}` : one.to ? writeSpan(one.from, one.to, lang, locale) : writeDate(one.from, lang, locale));
// Where an event ends on the axis; the same as its start when it is a moment.
const endOf = (one) => (one.still ? new Date().getFullYear() : dateValue(one.to ?? one.from));
const lasts = (one) => Boolean(one.to || one.still);

function DateField({ label, value, optional, lang, locale, onDate, error, w }) {
  const [text, setText] = useState(value ? writeDate(value, lang, locale) : "");
  const [bad, setBad] = useState(false);
  return (
    <div className="lab-date">
      <TextField label={label} value={text} max={40} aria-invalid={bad} onChange={(next) => {
        setText(next);
        const date = next.trim() ? parseDate(next) : null;
        const wrong = next.trim() ? !date : !optional;
        setBad(wrong);
        if (!wrong) onDate(date);
      }} />
      {(bad || error) && <p className="lab-soft" role="alert">{error && !bad ? error : w("badDate")}</p>}
    </div>
  );
}
function LinkField({ value, onLink, w }) {
  const [text, setText] = useState(value);
  const bad = !isLink(text.trim());
  return <div><TextField label={w("link")} value={text} max={300} type="url" placeholder="https://" onChange={(next) => { setText(next); if (isLink(next.trim())) onLink(next.trim()); }} />{bad && <p className="lab-soft" role="alert">{w("badLink")}</p>}</div>;
}

export default function Timeline() {
  const tool = useTool(def);
  const { state: s, act, w, lang, locale } = tool;
  const [editing, setEditing] = useState(false);
  const row = useRef(null);
  const list = seen(s);
  const on = s.events.find((one) => one.id === s.on);
  const group = (one) => s.groups.find((item) => item.id === one.g);
  const color = (one) => group(one).c;
  const look = s.look === "scaled" && !(s.dates && list.every((one) => one.from)) ? "even" : s.look;
  useEffect(() => {
    // The chosen event comes into view, without moving the page.
    const box = row.current;
    const card = box?.querySelector('[aria-pressed="true"]');
    if (!card) return;
    const [a, b] = [box.getBoundingClientRect(), card.getBoundingClientRect()];
    if (b.left < a.left || b.right > a.right) box.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
    if (b.top < a.top || b.bottom > a.bottom) box.scrollTop += b.top - a.top - 20;
  }, [s.on]);
  const card = (one) => (
    <button key={one.id} type="button" className="lab-event" aria-pressed={s.on === one.id} disabled={tool.watching} style={{ "--tone": color(one), "--tint": soft(color(one), 0.1) }} onClick={() => act("on", s.on === one.id ? null : one.id)}>
      {one.pic && <img src={one.pic} alt="" />}
      <small>{spanOf(one, s.dates, w, lang, locale)}</small>
      <b>{one.title || w("newEvent")}</b>
    </button>
  );
  const values = list.filter((one) => one.from).flatMap((one) => [dateValue(one.from), endOf(one)]);
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const room = Math.max(0.5, (high - low) * 0.04);
  const [from, to] = [low - room, high + room];
  const wide = Math.max(1, list.length) * 100;
  const x = (v) => ((v - from) / (to - from)) * wide;
  const marks = look === "scaled" && values.length ? ticks(from, to, Math.min(9, 3 + list.length)) : [];
  const patch = (change) => act("event", { id: on.id, ...change });
  return (
    <Stage tool={tool} keep={editing} controls={["prev", "next", "look", "filter", "dates", "stepwise"]}
      extra={<button type="button" className="chip" aria-pressed={editing} onClick={() => setEditing(!editing)}><PiPencilSimpleBold aria-hidden="true" />{w("edit")}</button>}
      aside={editing && (
        <div className="lab-editor">
          <div className="lab-row"><Pick tool={{ act: (_, id) => act("load", { id, lang }), controls: [{ id: "example", label: w("example"), value: "none", options: [{ id: "none", label: w("choose") }, ...Object.keys(timelines).map((id) => ({ id, label: w(id) }))] }] }} id="example" /><button type="button" className="chip" disabled={s.events.length >= MOST} onClick={() => act("add")}><PiCalendarPlusBold aria-hidden="true" />{w("add")}</button></div>
          <TextField label={w("title")} value={s.title} max={120} onChange={(text) => act("title", text)} />
          <GroupField key={s.groups.map((one) => one.id).join()} value={s.groups.map((one) => one.name).join(", ")} label={w("groups")} onDone={(text) => act("groups", text)} />
          {on ? (
            <fieldset key={on.id} className="lab-form">
              <TextField label={w("name")} value={on.title} max={120} onChange={(title) => patch({ title })} />
              <DateField label={w("from")} value={on.from} lang={lang} locale={locale} w={w} onDate={(date) => patch({ from: date })} />
              {!on.still && <DateField label={w("to")} value={on.to} optional lang={lang} locale={locale} w={w} onDate={(date) => patch({ to: date })} />}
              <div><Toggle label={w("still")} value={on.still} onChange={(still) => patch({ still })} /></div>
              <label className="lab-pick"><span className="kit-label">{w("group")}</span><select className="tool-input" value={on.g} onChange={(event) => patch({ g: event.target.value })}>{s.groups.map((one) => <option key={one.id} value={one.id}>{one.name}</option>)}</select></label>
              <TextField label={w("text")} value={on.text} max={600} area rows={2} onChange={(text) => patch({ text })} />
              <LinkField value={on.link} w={w} onLink={(link) => patch({ link })} />
              <div className="lab-row"><PicField value={on.pic} side={480} onChange={(pic) => patch({ pic })} /><AskButton label={w("remove")} ask={w("removeAsk")} onYes={() => act("remove")}><PiTrashBold aria-hidden="true" /> {w("remove")}</AskButton></div>
            </fieldset>
          ) : <p className="tool-hint">{w("hint")}</p>}
        </div>
      )}>
      <p className="lab-title">{s.title}</p>
      {s.groups.length > 1 && <p className="lab-legend">{s.groups.map((one) => <span key={one.id}><i style={{ background: one.c }} />{one.name}</span>)}</p>}
      {!list.length ? <p className="kit-empty">{w("empty")}</p> : (
        <div ref={row} className="lab-line" data-look={look} role="group" aria-label={w("line")} style={{ "--count": list.length }}>
          {look === "even" && <div className="lab-even">{list.map((one, n) => <div key={one.id} className="lab-spot" data-low={n % 2 || undefined} style={{ gridColumn: `${n + 1} / span 2`, "--tone": color(one) }}>{card(one)}<i data-long={lasts(one) ? "" : undefined} /></div>)}<hr /></div>}
          {look === "down" && <div className="lab-down">{list.map((one) => <div key={one.id} style={{ "--tone": color(one) }}><i data-long={lasts(one) ? "" : undefined} />{card(one)}</div>)}</div>}
          {look === "scaled" && (
            <div className="lab-scaled">
              <div className="lab-cards">{list.map(card)}</div>
              <svg viewBox={`0 0 ${wide} 110`} preserveAspectRatio="none" aria-hidden="true">
                {list.map((one, n) => { const at = x(dateValue(one.from)); const end = x(endOf(one)); return <path key={one.id} d={`M${n * 100 + 50},0C${n * 100 + 50},34 ${(at + end) / 2},24 ${(at + end) / 2},62`} fill="none" stroke={color(one)} strokeWidth={s.on === one.id ? 4 : 2} vectorEffect="non-scaling-stroke" />; })}
                <line x1="0" x2={wide} y1="70" y2="70" stroke="#94a3b8" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                {marks.map(({ v }) => <line key={v} x1={x(v)} x2={x(v)} y1="64" y2="78" stroke="#64748b" strokeWidth="2" vectorEffect="non-scaling-stroke" />)}
                {list.filter(lasts).map((one) => <line key={one.id} x1={x(dateValue(one.from))} x2={Math.max(x(dateValue(one.from)) + 1, x(endOf(one)) - 1.2)} y1="66" y2="66" stroke={color(one)} strokeOpacity="0.8" strokeWidth="9" vectorEffect="non-scaling-stroke" />)}
              </svg>
              {list.filter((one) => !lasts(one)).map((one) => <i key={one.id} style={{ insetInlineStart: undefined, left: `${(x(dateValue(one.from)) / wide) * 100}%`, background: color(one) }} />)}
              {marks.map(({ v, y }) => <small key={v} style={{ left: `${(x(v) / wide) * 100}%` }}>{writeDate({ y, m: null, d: null }, lang, locale)}</small>)}
            </div>
          )}
        </div>
      )}
      {on && list.includes(on) && (
        <div className="lab-detail" style={{ "--tone": color(on) }} aria-live="polite">
          {on.pic && <img src={on.pic} alt={on.title} />}
          <div><p className="lab-soft">{spanOf(on, s.dates, w, lang, locale)} · {group(on).name}</p><p className="lab-name">{on.title}</p>{on.text && <p>{on.text}</p>}{on.link && <a href={on.link} target="_blank" rel="noopener noreferrer"><PiLinkBold aria-hidden="true" />{w("source")}</a>}</div>
        </div>
      )}
      {!tool.watching && <div className="lab-row"><Controls tool={tool} only={["prev", "next", "look"]} /><Pick tool={tool} id="filter" /><Controls tool={tool} only={["dates", "stepwise"]} /></div>}
    </Stage>
  );
}
function GroupField({ value, label, onDone }) {
  const [text, setText] = useState(value);
  return <TextField label={label} value={text} max={500} onChange={setText} onBlur={() => { if (text !== value) onDone(text); }} />;
}
