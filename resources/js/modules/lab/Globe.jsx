/* eslint-disable react-refresh/only-export-components */
import "./visual.css";
import "./space3d.css";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { PiGlobeHemisphereWestBold, PiMapTrifoldBold, PiPauseBold, PiPlayBold } from "react-icons/pi";
import Scene from "../kit/Scene";
import { LINES } from "./globeLines";
import { Controls, stillness, Stage, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { serverNow } from "../../pair";
import { countryAt, dayLength, project, sunAt, sunHeight, wrap } from "./visual/earth";
import { Palette, Pick } from "./visual/parts";
import { CONTINENTS, countryName, OCEANS, PLACES } from "./visual/places.data";
import useEarth from "./visual/useEarth";
import { clamp, isNum, round } from "./visual/sound";
import { userCountry } from "../../utils/country";
import { pick } from "../../words";

const GlobeFlat = lazy(() => import("./GlobeFlat"));

const words = {
  shape: ["Görünüm", "View"], globe: ["Küre", "Globe"], flat: ["Düz Harita", "Flat Map"],
  place: ["Git", "Go To"], choose: ["Seçin", "Choose"], zoom: ["Yakınlık", "Zoom"],
  look: ["Yüzey", "Surface"], real: ["Uydudan", "From Space"], continents: ["Kıta Renkleri", "Continent Colours"], clouds: ["Bulutlar", "Clouds"],
  shade: ["Gece Ve Gündüz", "Day And Night"], names: ["Kıta Ve Okyanuslar", "Continents And Oceans"], borders: ["Ülke Sınırları", "Country Borders"], grid: ["Enlem Ve Boylam", "Latitude And Longitude"], circles: ["Ekvator, Dönenceler, Kutup Daireleri", "Equator, Tropics, Polar Circles"],
  date: ["Tarih", "Date"], now: ["Şimdi", "Now"], march: ["21 Mart", "21 March"], june: ["21 Haziran", "21 June"], september: ["23 Eylül", "23 September"], december: ["21 Aralık", "21 December"], hour: ["Saat (UTC)", "Hour (UTC)"],
  run: ["Dünya'yı Döndür", "Rotate The Earth"], stop: ["Durdur", "Stop"],
  equator: ["Ekvator", "Equator"], cancer: ["Yengeç Dönencesi", "Tropic of Cancer"], capricorn: ["Oğlak Dönencesi", "Tropic of Capricorn"], arcticCircle: ["Kuzey Kutup Dairesi", "Arctic Circle"], antarcticCircle: ["Güney Kutup Dairesi", "Antarctic Circle"], greenwich: ["Başlangıç Meridyeni", "Prime Meridian"],
  drawing: ["Yerküre. Ok tuşlarıyla çevirin, Enter ile ortadaki yeri seçin.", "The Earth. Turn it with the arrow keys, choose the middle with Enter."],
  loading: ["Yerküre yükleniyor…", "Loading the globe…"], failed: ["Harita yüklenemedi. İnternet bağlantınızı denetleyip aracı yeniden açın.", "The map could not be loaded. Check your connection and open the tool again."],
  spot: ["Seçilen Yer", "Chosen Place"], sea: ["Deniz Ya Da Küçük Ada", "Sea Or Small Island"], position: ["Koordinat", "Coordinates"], light: ["Şu Anda", "At This Moment"], day: ["Gündüz", "Day"], dusk: ["Alacakaranlık", "Twilight"], night: ["Gece", "Night"], long: ["Gündüz Süresi", "Length Of Day"], hm: ["{h} sa {m} dk", "{h} h {m} min"], sun: ["Güneş Tepede", "Sun Overhead"],
  hint: ["Sürükleyerek çevirin ya da gezdirin, fare tekerleğiyle ya da iki parmakla yakınlaştırın, bir yere dokunarak bilgisini görün.", "Drag to turn or move it, zoom with the mouse wheel or two fingers; tap a place to read about it."], about: ["Antarktika'nın kıyısı yaklaşık çizilmiştir. Uydudan görünüm fotoğraf değildir: kıyılar gerçek haritadan, çöl, orman ve buz renkleri bölgelere göre çizilmiştir.", "The coast of Antarctica is drawn roughly. The view from space is not a photograph: coasts come from a real map, and the colours of desert, forest and ice are drawn by region."],
};
const LAYERS = ["shade", "names", "borders", "grid", "circles", "clouds"];
const extras = { look: "continents", clouds: false };
const DATES = { march: [2, 21], june: [5, 21], september: [8, 23], december: [11, 21] };
const SPEED = 15; // degrees the Earth turns in a second while it is played: a day in 24 seconds
const goals = { EU: [15, 50], AS: [90, 35], AF: [18, 3], NA: [-98, 42], SA: [-60, -18], OC: [140, -25], AN: [30, -80], pacific: [-160, 0], atlantic: [-32, 12], indian: [77, -15], arctic: [0, 82], TR: [35, 39] };
// A continent or an ocean, or a country ("c:SA": the two have some codes in common) by its capital.
const goalOf = (id) => {
  if (Object.hasOwn(goals, id)) return goals[id];
  const country = typeof id === "string" && id.startsWith("c:") && Object.hasOwn(PLACES, id.slice(2)) ? PLACES[id.slice(2)] : null;
  return country && [country.lon, country.lat];
};
const countries = new Map();
const countriesIn = (lang) => {
  if (!countries.has(lang)) countries.set(lang, Object.keys(PLACES).map((id) => ({ id: `c:${id}`, label: countryName(id, lang), find: PLACES[id].capital ? pick(PLACES[id].capital, lang) : "" })).sort((a, b) => a.label.localeCompare(b.label, lang)));
  return countries.get(lang);
};
// It opens with the country this device is in.
const initial = () => ({ shape: "globe", lon: Math.round(PLACES[userCountry()]?.lon ?? 32), lat: 22, zoom: 1, shade: true, names: true, borders: true, grid: false, circles: true, clouds: false, look: "real", date: "march", hour: 10, run: null, turned: 0, spot: null });

// The moment that is shown, and how far the Earth has been played on from it (degrees).
const played = (s, now) => s.turned + (s.run === null ? 0 : ((now - s.run) / 1000) * SPEED);
export function moment(s, now) {
  const base = s.date === "now" ? now : Date.UTC(new Date(now).getUTCFullYear(), ...DATES[s.date], s.hour);
  return base + (played(s, now) / 360) * 86400000;
}
const middle = (s, now) => wrap(s.lon - played(s, now));

export const def = {
  id: "globe",
  words,
  initial,
  quiet: ["turn", "zoom"],
  check(saved) {
    const s = { ...extras, ...saved };
    return ["real", "continents"].includes(s.look) && (["globe", "flat"].includes(s.shape) && isNum(s.lon, -180, 180) && isNum(s.lat, -90, 90) && isNum(s.zoom, 1, 4) && LAYERS.every((id) => typeof s[id] === "boolean") && (s.date === "now" || Object.hasOwn(DATES, s.date)) && isNum(s.hour, 0, 23)
    && (s.run === null || isNum(s.run, 0, 1e14)) && isNum(s.turned, 0, 1e7) && (s.spot === null || (isNum(s.spot[0], -180, 180) && isNum(s.spot[1], -90, 90)))) ? s : null;
  },
  reduce(s, action, value) {
    // Anything that sets the view or the time starts from where the Earth stands now.
    const held = () => ({ ...s, lon: round(middle(s, serverNow()), 2), run: null, turned: 0 });
    switch (action) {
      case "shape": return { ...s, shape: value };
      case "look": return ["real", "continents"].includes(value) ? { ...s, look: value } : s;
      case "turn": return isNum(value?.lon) && isNum(value?.lat) ? { ...s, lon: round(wrap(value.lon + (s.run === null ? s.turned : 0)), 2), lat: round(clamp(value.lat, -90, 90), 2) } : s;
      case "zoom": return isNum(value) ? { ...s, zoom: round(clamp(value, 1, 4), 2) } : s;
      case "place": { const to = goalOf(value); return to ? { ...held(), lon: to[0], lat: to[1] } : s; }
      case "shade": case "names": case "borders": case "grid": case "circles": case "clouds": return { ...s, [action]: value };
      case "date": return value === "now" || DATES[value] ? { ...held(), date: value } : s;
      case "hour": return isNum(value) ? { ...held(), date: s.date === "now" ? "march" : s.date, hour: clamp(Math.round(value), 0, 23) } : s;
      case "run": return s.run === null ? { ...s, run: serverNow() } : { ...s, run: null, turned: round(played(s, serverNow()), 2) };
      case "spot": return value === null ? { ...s, spot: null } : Array.isArray(value) && isNum(value[0]) && isNum(value[1]) ? { ...s, spot: [round(wrap(value[0]), 2), round(clamp(value[1], -90, 90), 2)] } : s;
      default: return s;
    }
  },
  controls: (s, w) => {
    const lang = w.site ?? w.lang;
    return [
      { id: "shape", type: "choice", label: w("shape"), value: s.shape, options: ["globe", "flat"].map((id) => ({ id, label: w(id) })) },
      { id: "look", type: "choice", label: w("look"), value: s.look, options: ["real", "continents"].map((id) => ({ id, label: w(id) })) },
      { id: "run", type: "button", label: w(s.run === null ? "run" : "stop"), icon: s.run === null ? PiPlayBold : PiPauseBold, main: true },
      { id: "place", type: "choice", label: w("place"), value: "none", search: true, few: ["none", ...Object.keys(goals)], options: [{ id: "none", label: w("choose") }, ...Object.keys(goals).filter((id) => id !== "TR").map((id) => ({ id, label: CONTINENTS[id] || OCEANS[id] ? pick(CONTINENTS[id] ?? OCEANS[id], lang) : countryName(id, lang) })), ...countriesIn(lang)] },
      { id: "date", type: "choice", label: w("date"), value: s.date, options: ["now", ...Object.keys(DATES)].map((id) => ({ id, label: w(id) })) },
      { id: "hour", type: "step", label: w("hour"), value: s.hour, min: 0, max: 23 },
      // The flat map is enlarged as every other picture is.
      s.shape === "globe" && { id: "zoom", type: "step", label: w("zoom"), value: s.zoom, min: 1, max: 4, step: 0.5 },
      ...LAYERS.map((id) => ({ id, type: "toggle", label: w(id), value: s[id] })),
    ];
  },
};

const FAR = 4.7;
const rad = Math.PI / 180;
const home = { at: [0, 0, 0], far: FAR, turn: 122 * rad, tilt: 22 * rad, wide: 1 };
const make = async (stage, THREE) => (await import("./globe3d")).default(stage, THREE);
make.warm = () => import("./globe3d");
// The zoom counts how much larger the ground under the eye is.
const nearOf = (zoom) => (1 + (FAR - 1) / zoom) / FAR;
const zoomOf = (near) => clamp((FAR - 1) / Math.max(0.01, near * FAR - 1), 1, 4);

const Shapes = { globe: PiGlobeHemisphereWestBold, flat: PiMapTrifoldBold };
export default function Globe() {
  const tool = useTool(def);
  const { state: s, act, w, lang, locale } = tool;
  const { earth, failed } = useEarth();
  const [, redraw] = useState(0);
  const running = s.run !== null;
  const now = serverNow();
  // Without movement a played Earth still goes on, in steps of a second.
  useFrame(running && !stillness(), () => redraw((n) => n + 1));
  useEffect(() => {
    if (running ? !stillness() : s.date !== "now") return undefined;
    const timer = setInterval(() => redraw((n) => n + 1), running ? 1000 : 60000);
    return () => clearInterval(timer);
  }, [running, s.date]);
  const time = moment(s, now);
  const lon = middle(s, now);
  const sun = sunAt(time);
  // The real time moves the Sun on by itself.
  const minute = s.date === "now" ? Math.floor(now / 60000) : 0;

  const live = !tool.watching, tap = useRef(null);
  tap.current = (at) => act("spot", at);
  const data = useMemo(() => {
    const at = moment(s, serverNow());
    return {
      ...Object.fromEntries(["look", "spot", ...LAYERS].map((id) => [id, s[id]])), running, sun: sunAt(at), read: () => played(s, serverNow()), tap: live ? (place) => tap.current(place) : null,
      lands: [[CONTINENTS, false], [OCEANS, true]].flatMap(([list, sea]) => Object.values(list).map((one) => ({ text: pick(one, lang), at: one.at, sea }))), lines: LINES.map(([id, lat, color]) => ({ lat, color, text: w(id) })),
    };
  }, [s, running, live, lang, minute]); // eslint-disable-line react-hooks/exhaustive-deps
  const view = useMemo(() => [wrap(s.lon + 90) * rad, clamp(s.lat, -88, 88) * rad, nearOf(s.zoom), 0, 0, 0], [s.lon, s.lat, s.zoom]);
  const look = (next) => {
    if (next === null) { act("turn", { lon: 32 - (running ? 0 : s.turned), lat: 22 }); act("zoom", 1); return; }
    act("turn", { lon: wrap(next[0] / rad - 90 - (running ? 0 : s.turned)), lat: next[1] / rad });
    act("zoom", zoomOf(next[2]));
  };
  const onKeyDown = (event) => {
    const way = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[event.key];
    if (way) { event.preventDefault(); act("turn", { lon: wrap(s.lon + way[0] - (running ? 0 : s.turned)), lat: s.lat + way[1] }); } else if (event.key === "Enter" && event.target === event.currentTarget) act("spot", [lon, s.lat]);
  };
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const sides = lang === "tr" ? ["K", "G", "D", "B"] : ["N", "S", "E", "W"];
  const write = ([a, b]) => `${number.format(Math.abs(b))}° ${sides[b >= 0 ? 0 : 1]}, ${number.format(Math.abs(a))}° ${sides[a >= 0 ? 2 : 3]}`;
  const clock = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(new Date(time));
  const height = s.spot && sunHeight(s.spot, sun);
  const hours = s.spot && dayLength(s.spot[1], sun[1]);
  const minutes = s.spot && Math.round(hours * 60);
  const country = s.spot && earth ? countryAt(earth.shapes, project(...s.spot), 2) : null;
  const drawn = earth && <Suspense fallback={null}><GlobeFlat s={s} act={act} w={w} lang={lang} earth={earth} lon={lon} sun={sun} running={running} watching={tool.watching} onHome={() => look(null)} /></Suspense>;
  return (
    <Stage tool={tool} look={s.shape === "flat"} controls={["shape", "look", "run", "place", "date", "hour", "zoom", ...LAYERS]}>
      {!tool.watching && <Palette label={w("shape")} value={s.shape} onChange={(id) => act("shape", id)} options={["globe", "flat"].map((id) => ({ id, label: w(id), Icon: Shapes[id] }))} />}
      <div className="lab-map">
        {s.shape === "globe"
          ? <div className="lab-sky lab-globe-3d" tabIndex={live ? 0 : undefined} role="group" aria-label={w("drawing")} onKeyDown={live ? onKeyDown : undefined}><Scene roam={false} make={make} data={data} home={home} view={view} onView={live ? look : undefined} tall={0.66} label={w("drawing")} flat={drawn} /></div>
          : drawn}
        {!earth && (s.shape === "flat" || failed) && <p className="lab-wait lab-over" role="status">{w(failed ? "failed" : "loading")}</p>}
      </div>
      <p className="lab-soft lab-middle"><span>{clock} UTC</span><span>{w("sun")}: {write(sun)}</span></p>
      {s.spot && (
        <dl className="lab-facts" aria-live={running ? "off" : "polite"}>
          <div><dt>{w("spot")}</dt><dd className="lab-small">{country ? countryName(country, lang, locale) : s.spot[1] < -70 ? pick(CONTINENTS.AN, lang) : w("sea")}</dd></div>
          <div><dt>{w("position")}</dt><dd className="lab-small">{write(s.spot)}</dd></div>
          <div><dt>{w("light")}</dt><dd className="lab-small">{w(height > -0.833 ? "day" : height > -18 ? "dusk" : "night")}</dd></div>
          <div><dt>{w("long")}</dt><dd className="lab-small">{w("hm", { h: Math.floor(minutes / 60), m: minutes % 60 })}</dd></div>
        </dl>
      )}
      {!tool.watching && (
        <>
          <div className="lab-row"><Controls tool={tool} only={["run"]} /><Pick tool={tool} id="place" /><Pick tool={tool} id="date" /><Controls tool={tool} only={["hour"]} /></div>
          <Controls tool={tool} only={["look", ...LAYERS]} />
          <p className="tool-hint">{w("hint")} {w("about")}</p>
        </>
      )}
    </Stage>
  );
}
