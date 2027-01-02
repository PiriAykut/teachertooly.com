/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./earth.css";
import { memo, useEffect, useReducer } from "react";
import { PiClockClockwiseBold, PiMoonStarsFill, PiSunFill } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { on } from "./earth.logic";
import { elapsed, flag, goodClock, oneOf, settings, started, stopped, within } from "./science.logic";
import { Lab, runWords, runButton, Spot, T, useRedraw } from "./scienceParts";
import { userCountry, userZone } from "../../utils/country";
import { pick } from "../../words";
import { ahead, between, cities, cityFor, clockIn, countryOf, dayApart, ids, mainIds, momentAt, nightShape } from "./timezones.logic";
import { project, sunAt, sunHeight } from "./visual/earth";
import { countryName, PLACES } from "./visual/places.data";
import useEarth from "./visual/useEarth";

const words = {
  ...runWords, start: ["Dünya’yı Döndür", "Turn The Earth"],
  now: ["Şimdi", "Now"], hour: ["{name} Saati", "Time In {name}"], date: ["Tarih", "Date"], today: ["Bugün", "Today"], jun: ["21 Haziran", "21 June"], dec: ["21 Aralık", "21 December"], mar: ["21 Mart", "21 March"], home: ["Bizim Kentimiz", "Our City"], lines: ["15° Çizgileri", "15° Lines"], city: ["Kent Ekle Ya Da Çıkar", "Add Or Remove A City"],
  istanbul: ["İstanbul", "Istanbul"], london: ["Londra", "London"], berlin: ["Berlin", "Berlin"], moscow: ["Moskova", "Moscow"], baku: ["Bakü", "Baku"], dubai: ["Dubai", "Dubai"], delhi: ["Delhi", "Delhi"], beijing: ["Pekin", "Beijing"], tokyo: ["Tokyo", "Tokyo"], sydney: ["Sidney", "Sydney"], auckland: ["Auckland", "Auckland"], capetown: ["Cape Town", "Cape Town"], reykjavik: ["Reykjavik", "Reykjavik"], saopaulo: ["São Paulo", "São Paulo"], newyork: ["New York", "New York"], losangeles: ["Los Angeles", "Los Angeles"],
  same: ["Aynı Saat", "Same Time"], later: ["{n} saat ileri", "{n} h ahead"], earlier: ["{n} saat geri", "{n} h behind"], tomorrow: ["yarın", "tomorrow"], yesterday: ["dün", "yesterday"], ours: ["Bizim saatimiz", "Our time"],
  turnText: ["Dünya batıdan doğuya döner: doğudaki yerlerde güneş daha erken doğar, saat daha ileridir.", "The Earth turns from west to east: places in the east see the Sun earlier and their clocks are ahead."],
  map: ["Gece ve gündüzüyle dünya haritası", "World map with day and night"], failed: ["Harita yüklenemedi; saatler yine de doğrudur.", "The map could not be loaded; the times are still right."],
  note: ["Haritadaki kentlere dokunarak en çok altı kent seçin. Saatler her ülkenin resmî saatidir, yaz saati de hesaba katılır; Türkiye 2016’dan beri bütün yıl UTC+3’tür. Dünya saatte 15° döner (360° ÷ 24), ama ülkeler saatlerini sınırlarına göre belirler; Hindistan gibi yarım saatlik farklar da vardır. Gece gölgesi, güneşin ufkun altında olduğu yerleri gösterir; alacakaranlık çizilmemiştir.", "Tap cities on the map to choose up to six. The times are the official ones of each country with daylight saving; Türkiye has been on UTC+3 all year since 2016. The Earth turns 15° an hour (360° ÷ 24), but countries set their clocks by their borders; some, like India, differ by half an hour. The shadow shows where the Sun is below the horizon; twilight is not drawn."],
};
const MOST = 6;
const RATE = 5400; // an hour and a half in a second
const [OLD, NEW] = [0, 4e9]; // seconds: 1970 … 2096
const dates = { today: null, mar: [3, 21], jun: [6, 21], dec: [12, 21] };
const fields = settings({ home: oneOf(...ids), lines: flag });
// The moment shown, in milliseconds. `live`: it is now.
const momentOf = (s, now) => (s.live ? now : Math.min(NEW, Math.max(OLD, elapsed(s.clock, now, RATE))) * 1000);
const hold = (s, ms) => ({ ...s, live: false, clock: stopped(Math.min(NEW, Math.max(OLD, ms / 1000))) });
const langOf = (w) => w.site ?? w.lang;
const nameOf = (w, id) => (countryOf(id) ? pick(PLACES[countryOf(id)].capital, langOf(w)) : w(id));
// "Paris (Fransa)", found by either name.
const optionsOf = (w) => ids.map((id) => ({ id, label: countryOf(id) ? `${nameOf(w, id)} (${countryName(countryOf(id), langOf(w))})` : w(id) })).sort((a, b) => a.label.localeCompare(b.label, langOf(w)));
const START = ["losangeles", "newyork", "london", "delhi", "tokyo"];
export const def = {
  id: "timezones",
  words,
  initial: (lang) => ({ live: true, clock: stopped(0), home: cityFor(userZone(), userCountry(lang)), shown: START, lines: false }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && within(s.clock.at, OLD, NEW) && typeof s.live === "boolean" && Array.isArray(s.shown) && s.shown.length <= MOST && s.shown.every((id) => ids.includes(id)) && new Set(s.shown).size === s.shown.length ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const ms = momentOf(s, now);
    const zone = cities[s.home][0];
    const at = clockIn(zone, ms);
    switch (action) {
      case "start": return on(s) ? s : { ...s, live: false, clock: started(stopped(ms / 1000), now) };
      case "pause": return on(s) ? hold(s, ms) : s;
      case "now": return s.live ? s : { ...s, live: true, clock: stopped() };
      case "hour": return within(value, 0, 24) ? hold(s, momentAt(zone, ms, Math.min(Math.round(value), 23))) : s;
      // The Earth turned by hand: any moment, in seconds.
      case "turn": return within(value, OLD, NEW) ? hold(s, value * 1000) : s;
      case "date": {
        if (!Object.hasOwn(dates, value)) return s;
        const today = clockIn(zone, now);
        return hold(s, momentAt(zone, now, at.hour + at.minute / 60, dates[value] ?? [today.m, today.d]));
      }
      case "city": {
        if (!ids.includes(value)) return s;
        if (s.shown.includes(value)) return { ...s, shown: s.shown.filter((id) => id !== value) };
        return s.shown.length < MOST ? { ...s, shown: [...s.shown, value] } : s;
      }
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const now = serverNow();
    const [zone] = cities[s.home];
    const at = clockIn(zone, momentOf(s, now));
    const today = clockIn(zone, now);
    const list = optionsOf(w);
    return [
      runButton(w, on(s)), { id: "now", type: "button", label: w("now"), icon: PiClockClockwiseBold, disabled: s.live },
      { id: "date", type: "choice", label: w("date"), value: at.m === today.m && at.d === today.d ? "today" : Object.keys(dates).find((id) => dates[id]?.[0] === at.m && dates[id][1] === at.d) ?? "", options: Object.keys(dates).map((id) => ({ id, label: w(id) })) },
      { id: "hour", type: "step", label: w("hour", { name: nameOf(w, s.home) }), value: at.hour, min: 0, max: 23, step: 1 },
      { id: "home", type: "choice", label: w("home"), value: s.home, search: true, few: mainIds, options: list },
      { id: "city", type: "choice", label: w("city"), value: "", search: true, few: ["", ...mainIds], options: [{ id: "", label: "–" }, ...list] },
      ...fields.controls(s, w, ["lines"]),
    ];
  },
};

const Land = memo(function Land({ paths }) { return <g transform="scale(.8333)">{Object.keys(paths).map((id) => <path key={id} d={paths[id]} fill="#79bb7f" stroke="#eaf6ea" strokeWidth=".7" strokeLinejoin="round" />)}</g>; });
const K = 0.8333;
const put = ([lon, lat]) => { const [x, y] = project(lon, lat); return [x * K, y * K]; };
const two = (n) => String(n).padStart(2, "0");
// Where a name goes so that it does not cover its neighbour.
const sides = { london: "end", berlin: "start", istanbul: "end", baku: "start", losangeles: "end", moscow: "start", reykjavik: "end" };

export default function Timezones() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const { earth, failed } = useEarth();
  const [, draw] = useReducer((n) => n + 1, 0);
  useRedraw(on(s));
  useEffect(() => {
    if (!s.live) return undefined;
    const timer = setInterval(draw, 5000);
    return () => clearInterval(timer);
  }, [s.live]);
  const ms = momentOf(s, serverNow());
  const sun = sunAt(ms);
  const home = cities[s.home][0];
  const shape = nightShape(sun).map(put);
  const number = new Intl.NumberFormat(tool.locale, { maximumFractionDigits: 2 });
  const date = new Intl.DateTimeFormat(tool.locale, { day: "numeric", month: "long", year: "numeric", timeZone: home }).format(ms);
  const time = (id) => { const at = clockIn(cities[id][0], ms); return `${two(at.hour)}.${two(at.minute)}`.replace(".", tool.lang === "tr" ? "." : ":"); };
  const list = [s.home, ...s.shown.filter((id) => id !== s.home)].sort((a, b) => ahead(cities[a][0], ms) - ahead(cities[b][0], ms) || cities[a][1] - cities[b][1]);
  const [sx, sy] = put(sun);
  return (
    <Lab tool={tool} drag={{ x: { label: w("hour", { name: nameOf(w, s.home) }), value: ms / 1000, set: (at) => act("turn", at), min: OLD, max: NEW, span: -86400 } }} more={["home", "city", "lines"]} note={w("note")}>
      <p className="lab-sc-say"><b>{date}</b><span>{w("turnText")}</span></p>
      <Canvas width={800} height={342} label={w("map")}>
        <linearGradient id="ea-tz-sea" x2="0" y2="1"><stop offset="0" stopColor="#8fd0f4" /><stop offset="1" stopColor="#5db2e6" /></linearGradient>
        <radialGradient id="ea-tz-light"><stop offset="0" stopColor="#fff7c2" stopOpacity=".65" /><stop offset="1" stopColor="#fff7c2" stopOpacity="0" /></radialGradient>
        <rect width="800" height="400" fill="url(#ea-tz-sea)" />
        {earth && <Land paths={earth.paths} />}
        {failed && <T x="400" y="200">{w("failed")}</T>}
        {s.lines && Array.from({ length: 24 }, (_, n) => <path key={n} d={`M${Array.from({ length: 19 }, (_, m) => put([-172.5 + n * 15, -90 + m * 10]).map((v) => v.toFixed(1)).join(",")).join("L")}`} fill="none" stroke="#1e3a8a" strokeWidth="1" opacity=".4" />)}
        <circle cx={sx} cy={sy} r="120" fill="url(#ea-tz-light)" />
        <path d={`M${shape.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L")}Z`} fill="#0b1540" opacity=".62" />
        <g transform={`translate(${sx} ${sy})`}>{Array.from({ length: 10 }, (_, n) => <line key={n} y1="-15" y2="-22" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${n * 36})`} />)}<circle r="11" fill="#fde047" stroke="#f59e0b" strokeWidth="2" /></g>
        {[...new Set([...mainIds, ...s.shown, s.home])].map((id) => {
          const [x, y] = put(cities[id].slice(1));
          const ours = id === s.home;
          const shown = ours || s.shown.includes(id);
          const end = sides[id] === "end";
          return (
            <Spot key={id} label={`${nameOf(w, id)} ${time(id)}`} pressed={shown} onPress={tool.watching || ours ? null : () => act("city", id)}>
              <circle cx={x} cy={y} r={ours ? 8 : shown ? 6.5 : 4.5} fill={ours ? "#dc2626" : shown ? "rgb(var(--brand-600))" : "#fff"} stroke={shown ? "#fff" : "#334155"} strokeWidth="2" /><circle cx={x} cy={y} r="16" fill="transparent" />
              {shown && <g className="lab-sc-wide" transform={`translate(${end ? x - 12 : x + 12} ${y})`}><rect x={end ? -56 : 0} y="-13" width="56" height="25" rx="8" fill={ours ? "#dc2626" : "#fff"} opacity=".95" /><T x={end ? -28 : 28} y="5" color={ours ? "#fff" : "#0f172a"} style={{ fontSize: 15, fontWeight: 800 }}>{time(id)}</T></g>}
            </Spot>
          );
        })}
      </Canvas>
      <ul className="lab-ea-zones">
        {list.map((id) => {
          const gap = between(home, cities[id][0], ms) / 60;
          const apart = dayApart(home, cities[id][0], ms);
          const day = sunHeight(cities[id].slice(1), sun) > -0.8;
          const at = clockIn(cities[id][0], ms);
          const Icon = day ? PiSunFill : PiMoonStarsFill;
          return (
            <li key={id} data-day={day || undefined} data-home={id === s.home || undefined}>
              <svg viewBox="-22 -22 44 44" aria-hidden="true"><circle r="20" />{Array.from({ length: 12 }, (_, n) => <line key={n} y1="-17" y2={n % 3 ? -15.5 : -14} transform={`rotate(${n * 30})`} />)}<line className="h" y2="-9.5" transform={`rotate(${(at.hour % 12) * 30 + at.minute / 2})`} /><line className="m" y2="-14.5" transform={`rotate(${at.minute * 6})`} /></svg>
              <b>{nameOf(w, id)}</b><strong>{time(id)}<Icon aria-hidden="true" /></strong>
              <small>{id === s.home ? w("ours") : `${gap === 0 ? w("same") : w(gap > 0 ? "later" : "earlier", { n: number.format(Math.abs(gap)) })}${apart ? `, ${w(apart > 0 ? "tomorrow" : "yesterday")}` : ""}`}</small>
            </li>
          );
        })}
      </ul>
    </Lab>
  );
}
