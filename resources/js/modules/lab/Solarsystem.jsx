/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./space3d.css";
import { lazy, Suspense, useMemo, useRef } from "react";
import { serverNow } from "../../pair";
import Scene from "../kit/Scene";
import useTool from "../kit/useTool";
import { elapsed, flag, goodClock, oneOf, paused, range, settings, started } from "./science.logic";
import MoonDisc from "./moonDisc";
import { Facts, Lab, runButton, runWords, useNumber, useRedraw } from "./scienceParts";
import { citiesAt, dayLength, eclipseOf, litPart, MONTH, phaseAngle, phaseOf, planets, seasonOf, sunLatitude, TILT } from "./space.logic";

const Flat = lazy(() => import("./SolarsystemFlat"));

const words = {
  ...runWords,
  view: ["Konu", "Topic"], orbits: ["Yörüngeler", "Orbits"], sizes: ["Boyutlar", "Sizes"], close: ["Yakından", "Close Up"], real: ["Gerçek Uzaklık Oranları", "True Distances"], lean: ["Eksen Eğikliği", "Tilt Of The Axis"], daynight: ["Gece Ve Gündüz", "Day And Night"], seasons: ["Mevsimler", "Seasons"], eclipse: ["Ay Ve Tutulma", "Moon And Eclipses"],
  planet: ["Gezegen", "Planet"], sun: ["Güneş", "Sun"], mercury: ["Merkür", "Mercury"], venus: ["Venüs", "Venus"], earth: ["Dünya", "Earth"], mars: ["Mars", "Mars"], jupiter: ["Jüpiter", "Jupiter"], saturn: ["Satürn", "Saturn"], uranus: ["Uranüs", "Uranus"], neptune: ["Neptün", "Neptune"], moon: ["Ay", "Moon"],
  rate: ["1 Saniyede Geçen Süre", "Time Passing In 1 Second"], "1": ["1 Gün", "1 Day"], "10": ["10 Gün", "10 Days"], "30": ["30 Gün", "30 Days"], "365": ["1 Yıl", "1 Year"],
  passed: ["Geçen Süre", "Time Passed"], years: ["{y} yıl {d} gün", "{y} y {d} d"],
  km: ["Çap", "Diameter"], far: ["Güneş’e Uzaklık", "Distance From The Sun"], million: ["{n} milyon km", "{n} million km"], year: ["Güneş Çevresinde Dolanma", "One Orbit"], spin: ["Kendi Çevresinde Dönme", "One Turn On Its Axis"], moons: ["Bilinen Uydu (2025)", "Known Moons (2025)"], temp: ["Ortalama Sıcaklık", "Mean Temperature"], g: ["Yer Çekimi", "Gravity"],
  days: ["{n} gün", "{n} days"], inYears: ["{n} yıl", "{n} years"], hours: ["{n} saat", "{n} hours"], backwards: ["ters yönde", "backwards"], earths: ["Dünya’nın {n} katı", "{n} × Earth"],
  orbitNote: ["Dolanma süreleri gerçek orandadır; uzaklıklar, boyutlar ve başlangıç yerleri şematiktir, yörüngeler daire kabul edilmiştir.", "The times of the orbits are in true proportion. Distances, sizes and starting places are not to scale, and orbits are drawn as circles."],
  schematic: ["Uzaklık ve boyutlar ölçekli değildir", "Distances and sizes are not to scale"],
  sizeNote: ["Gezegenlerin ve Güneş’in boyutları birbirine göre ölçeklidir; aralarındaki uzaklıklar değildir.", "The sizes of the planets and the Sun are to scale with each other; the distances are not."], sizeScale: ["Boyutlar ölçekli, uzaklıklar değil", "Sizes to scale, distances not"],
  hour: ["Güneş Saati", "Solar Time"], dayText: ["Dünya kendi çevresinde 24 saatte bir döner; Güneş’e bakan yarısında gündüz, öteki yarısında gece yaşanır.", "The Earth turns once in 24 hours. The half that faces the Sun has day, the other half night."],
  sunlight: ["Güneş Işığı", "Sunlight"], day: ["Gündüz", "Day"], night: ["Gece", "Night"],
  dayNote: ["Şema ilkbahar ve sonbahar ekinoksları içindir; kıyı çizgileri kabacadır. Güneş saati resmî saatten farklı olabilir.", "Drawn for an equinox, with rough coastlines. Solar time may differ from the official time."],
  ankara: ["Ankara", "Ankara"], london: ["Londra", "London"], newyork: ["New York", "New York"], tokyo: ["Tokyo", "Tokyo"],
  date: ["Yılın Günü", "Day Of The Year"], today: ["Tarih", "Date"], latitude: ["Enlem (Kuzey +)", "Latitude (North +)"], spring: ["İlkbahar", "Spring"], summer: ["Yaz", "Summer"], autumn: ["Sonbahar", "Autumn"], winter: ["Kış", "Winter"],
  north: ["Kuzey Yarım Küre", "Northern Hemisphere"], south: ["Güney Yarım Küre", "Southern Hemisphere"], length: ["Gündüz Süresi", "Length Of The Day"], noonSun: ["Güneşin Dik Geldiği Enlem", "Sun Overhead At Latitude"],
  seasonText: ["Mevsimlerin nedeni Güneş’e uzaklık değil, Dünya’nın 23,4° eğik duran ve yıl boyunca aynı yöne bakan eksenidir.", "Seasons are not caused by the distance to the Sun, but by the Earth’s axis: it is tilted by 23.4° and points the same way all year."],
  seasonNote: ["Yörünge daireye çok yakındır; yandan bakınca basık görünür. Gündüz süresinde Güneş bir nokta sayılmış, havanın ışığı bükmesi katılmamıştır.", "The orbit is nearly a circle; from the side it looks flat. For the length of the day the Sun counts as a point and the bending of light in air is left out."],
  age: ["Yeni Aydan Sonraki Gün", "Days After New Moon"], aligned: ["Ay Yörünge Düzleminde", "Moon In The Plane Of The Orbit"], newMoon: ["Yeni Ay", "New Moon"], waxingCrescent: ["Hilal", "Waxing Crescent"], firstQuarter: ["İlk Dördün", "First Quarter"], waxingGibbous: ["Şişkin Ay (Büyüyen)", "Waxing Gibbous"], fullMoon: ["Dolunay", "Full Moon"], waningGibbous: ["Şişkin Ay (Küçülen)", "Waning Gibbous"], lastQuarter: ["Son Dördün", "Last Quarter"], waningCrescent: ["Hilal (Küçülen)", "Waning Crescent"],
  solar: ["Güneş Tutulması", "Solar Eclipse"], solarText: ["Ay, Güneş ile Dünya arasına girdi; gölgesi Dünya’nın küçük bir bölümüne düşüyor.", "The Moon is between Sun and Earth; its shadow falls on a small part of the Earth."], lunar: ["Ay Tutulması", "Lunar Eclipse"], lunarText: ["Dünya, Güneş ile Ay arasında; Ay, Dünya’nın gölgesinde kızıl görünür.", "The Earth is between Sun and Moon; in its shadow the Moon looks red."],
  missText: ["Ay’ın yörüngesi yaklaşık 5° eğiktir. Gölge çoğu ay ıskalar; bu yüzden her ay tutulma olmaz.", "The Moon’s orbit is tilted by about 5°. In most months the shadow misses, so there is no eclipse every month."], phaseText: ["Ay’ın hep yarısı aydınlıktır; biz bu yarının değişen bir bölümünü görürüz.", "Half of the Moon is always lit; we see a changing part of that half."],
  seen: ["Dünya’dan Görünüş", "Seen From Earth"], lit: ["Aydınlık Görünen Bölüm", "Part Seen Lit"], eclipseNote: ["Boyutlar ve uzaklıklar ölçekli değildir. Evreler kuzey yarım küreden görüldüğü gibidir. Güneş’e asla korumasız bakmayın.", "Sizes and distances are not to scale. Phases are drawn as seen from the northern hemisphere. Never look at the Sun without protection."],
  above: ["Kuzey Kutbu’nun üstünden bakış", "Seen from above the North Pole"],
  realScale: ["Uzaklıklar gerçek oranda, gezegenler büyütülmüş", "Distances to scale, planets enlarged"],
  closeNote: ["Yüzeyler fotoğraf değil, gerçek renk ve biçimlerine benzetilmiş çizimlerdir; dönme hızları gerçek oranda değildir. Eksen eğiklikleri gerçektir: Venüs baş aşağı durur, bu yüzden ters yönde döner; Uranüs yan yatmıştır.", "The surfaces are drawings made to look like the real ones, not photographs, and the speeds of turning are not in proportion. The tilts are real: Venus is upside down, so it turns backwards; Uranus lies on its side."],
  hint: ["Bir gezegene dokununca bilgileri görünür. Çevirmek için sürükleyin, yaklaşmak için tekerleği ya da düğmeleri kullanın.", "Tap a planet to read about it. Drag to turn the view; use the wheel or the buttons to come closer."], dragMoon: ["Ay’ı yörüngesinde, boş yeri ise bakışı çevirmek için sürükleyin.", "Drag the Moon around its orbit, or the empty space to look from elsewhere."], dragEarth: ["Dünya’yı yörüngesinde, boş yeri ise bakışı çevirmek için sürükleyin.", "Drag the Earth around its orbit, or the empty space to look from elsewhere."], dragTurn: ["Kırmızı iğneyi sürükleyerek Dünya’yı döndürün; boş yeri sürükleyerek bakışı çevirin.", "Drag the red pin to turn the Earth; drag the empty space to look from elsewhere."],
};

const ids = planets.map((planet) => planet.id);
const views = ["orbits", "sizes", "close", "daynight", "seasons", "eclipse"];
const fields = settings({ view: oneOf(...views), planet: oneOf(...ids), rate: oneOf(1, 10, 30, 365), hour: range(0, 24, 0.5), date: range(1, 365), latitude: range(-90, 90, 5), age: range(0, 29.5, 0.5), aligned: flag, real: flag });
const extras = { real: false, eye: null };
const goodEye = (eye) => eye === null || (Array.isArray(eye) && eye.length === 6 && eye.every((v) => Number.isFinite(v) && Math.abs(v) < 60));

export const def = {
  id: "solarsystem",
  words,
  quiet: ["eye"],
  initial: () => ({ ...extras, view: "orbits", planet: "earth", rate: 10, clock: started({ at: 0, since: null }, serverNow()), hour: 9, date: 172, latitude: 40, age: 5, aligned: true }),
  check(saved) {
    const s = { ...extras, ...saved };
    return fields.check(s) && goodEye(s.eye) && goodClock(s.clock) ? s : null;
  },
  reduce(s, action, value) {
    const now = serverNow();
    switch (action) {
      case "start": return s.clock.since === null ? { ...s, clock: started(s.clock, now) } : s;
      case "pause": return s.clock.since === null ? s : { ...s, clock: paused(s.clock, now, s.rate) };
      case "rate": {
        const next = fields.put(s, action, value);
        // The time that has passed so far went by at the old pace.
        return next === s || s.clock.since === null ? next : { ...next, clock: started(paused(s.clock, now, s.rate), now) };
      }
      case "eye": return goodEye(value) ? { ...s, eye: value } : s;
      case "view": case "real": { const next = fields.put(s, action, value); return next === s ? s : { ...next, eye: null }; }
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => fields.controls(s, w, ["view"]).concat(
    s.view === "orbits" ? [runButton(w, s.clock.since !== null), ...fields.controls(s, w, ["rate", "planet", "real"])]
      : fields.controls(s, w, { sizes: ["planet"], close: ["planet"], daynight: ["hour"], seasons: ["date", "latitude"], eclipse: ["age", "aligned"] }[s.view]),
  ),
};

const makes = {
  sky: async (stage, THREE) => (await import("./solarsystem3d")).default(stage, THREE),
  seasons: async (stage, THREE) => (await import("./seasons3d")).default(stage, THREE),
  eclipse: async (stage, THREE) => (await import("./moonphases3d")).default(stage, THREE),
};
const homes = {
  orbits: { at: [0, -1.5, 0], far: 27, turn: 0, tilt: 0.44, wide: 1.9 }, sizes: { at: [0.55, -0.1, 0], far: 12.6, turn: 0, tilt: 0.06, wide: 1.9 }, close: { at: [0, 0, 0], far: 9.4, turn: 0, tilt: 0.16, wide: 1.25 },
  daynight: { at: [-1.1, 0.1, 0], far: 9.8, turn: 0, tilt: 0.85, wide: 1.7 }, seasons: { at: [0, -0.2, 0], far: 10.4, turn: 0, tilt: 0.38, wide: 1.9 }, eclipse: { at: [0.1, 0.05, 0], far: 10.8, turn: 0, tilt: 0.5, wide: 1.9 },
};
const seasonIds = ["spring", "summer", "autumn", "winter"];
const around = (value, by) => ((value % by) + by) % by;

function PlanetFacts({ id, w, tool, show }) {
  const number = useNumber(tool);
  const planet = planets.find((one) => one.id === id);
  const spin = Math.abs(planet.spin);
  const turn = spin > 100 ? w("days", { n: number(spin / 24, 0) }) : w("hours", { n: number(spin) });
  return (
    <Facts items={Object.entries({
      km: `${number(planet.km, 0)} km`,
      far: w("million", { n: number(planet.far) }),
      year: planet.year < 700 ? w("days", { n: number(planet.year, 0) }) : w("inYears", { n: number(planet.year / 365.25) }),
      lean: `${number(planet.tilt)}°`,
      spin: planet.spin < 0 ? `${turn} (${w("backwards")})` : turn,
      moons: number(planet.moons),
      temp: `${number(planet.temp)} °C`,
      g: `${number(planet.g)} m/s²`,
    }).filter(([key]) => show.includes(key)).map(([key, value]) => ({ label: w(key), value }))} />
  );
}

export default function Solarsystem() {
  const tool = useTool(def);
  const { state: s, act, w, lang, locale } = tool;
  const number = useNumber(tool);
  const hand = useRef(null);
  const live = !tool.watching, running = s.view === "orbits" && s.clock.since !== null;
  useRedraw(running);
  const days = elapsed(s.clock, serverNow(), s.rate);
  const { cities, clock, timeAt } = citiesAt(s, lang);
  const found = eclipseOf(s.age, s.aligned), turn = phaseAngle(s.age), kind = found && `${found}Total`;
  const sky = !["seasons", "eclipse"].includes(s.view);
  const data = useMemo(() => {
    const common = { free: live, running, hand };
    if (s.view === "seasons") return { ...common, read: () => ({ day: s.date, tilt: TILT, latitude: s.latitude }), look: "orbit", dates: [80, 172, 266, 355].map((d) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(Date.UTC(2025, 0, d))), poles: lang === "tr" ? ["K", "G"] : ["N", "S"] };
    // Off the line the Moon is highest just where an eclipse could be.
    const heightOf = (deg) => (s.aligned ? 0 : 5.14 * Math.cos((deg * Math.PI) / 180));
    if (s.view === "eclipse") return { ...common, read: () => ({ phase: turn, height: heightOf(turn), heightOf, kind }), names: { moon: w("moon"), earth: w("earth") }, tilted: !s.aligned };
    return { ...common, view: s.view, read: () => elapsed(s.clock, serverNow(), s.rate), planet: s.planet, real: s.real, hour: s.hour, names: Object.fromEntries(["sun", ...ids].map((id) => [id, w(id)])), cities: cities.map(([id, lat, lon]) => ({ lat, lon, text: `${w(id)} ${clock(timeAt(lon))}` })) };
  }, [s, live, running, lang, locale]); // eslint-disable-line react-hooks/exhaustive-deps
  const drag = (name, point) => {
    const a = hand.current?.(point);
    if (!Number.isFinite(a)) return;
    if (name === "city") act("hour", around(Math.round(((a - 180) / 15 + 12) * 2) / 2, 24));
    else if (name === "earth") act("date", around(Math.round(((a - 90) / 360) * 365.25 + 80), 365) || 365);
    else act("age", Math.min(29.5, Math.round((around(a - 180, 360) / 360) * MONTH * 2) / 2));
  };
  const planet = planets.find((one) => one.id === s.planet);
  const near = Math.abs(Math.sin((turn * Math.PI) / 180)) < 0.13;
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(Date.UTC(2025, 0, s.date));
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const facts = {
    orbits: ["far", "year", "spin", "moons", "temp"], sizes: ["km", "g", "temp", "moons", "far"], close: ["lean", "spin", "km", "temp", "moons"],
    daynight: cities.map(([id, , longitude]) => { const hours = timeAt(longitude), day = hours >= 6 && hours < 18; return { label: w(id), value: `${clock(hours)} · ${w(day ? "day" : "night")}`, color: day ? "#f59e0b" : "#334155" }; }),
    seasons: [
      { label: w("north"), value: w(seasonIds[seasonOf(s.date)]) }, { label: w("south"), value: w(seasonIds[(seasonOf(s.date) + 2) % 4]) },
      { label: `${w("length")} (${number(s.latitude)}°)`, value: w("hours", { n: number(dayLength(s.latitude, s.date)) }), color: "#f59e0b" }, { label: w("noonSun"), value: `${number(sunLatitude(s.date))}°` },
    ],
    eclipse: [{ label: w("moon"), value: w(phaseOf(s.age)) }, { label: w("lit"), value: percent.format(litPart(s.age)) }],
  }[s.view];
  const say = {
    sizes: s.planet !== "earth" && { text: w("earths", { n: number(planet.km / planets[2].km, 2) }) }, daynight: { text: w("dayText") }, seasons: { head: date, text: w("seasonText") },
    eclipse: found ? { head: w(found), text: w(`${found}Text`) } : { text: w(near && !s.aligned ? "missText" : "phaseText") },
  }[s.view];
  const scale = { orbits: s.real ? "realScale" : "schematic", sizes: "sizeScale", eclipse: "schematic" }[s.view];
  return (
    <Lab tool={tool}
      hint={w({ daynight: "dragTurn", seasons: "dragEarth", eclipse: "dragMoon" }[s.view] ?? "hint")}
      note={w({ orbits: "orbitNote", sizes: "sizeNote", close: "closeNote", daynight: "dayNote", seasons: "seasonNote", eclipse: "eclipseNote" }[s.view])}>
      <div className="lab-sky">
        <Scene key={sky ? "sky" : s.view} make={makes[sky ? "sky" : s.view]} data={data} home={homes[s.view]} view={s.eye} onView={live ? (eye) => act("eye", eye) : undefined} onPick={live && ["orbits", "sizes"].includes(s.view) ? (id) => act("planet", id) : undefined} onDrag={live ? drag : undefined} tall={0.5} label={w(s.view)}
          flat={<Suspense fallback={null}><Flat s={s} act={act} w={w} tool={tool} /></Suspense>}>
          {s.view === "orbits" && <span className="lab-sky-note" data-side="end">{w("years", { y: number(Math.floor(days / 365.25), 0), d: number(Math.floor(days % 365.25), 0) })}</span>}
          {s.view === "close" && <span className="lab-sky-note" data-side="start">{w(s.planet)}</span>}
          {scale && <span className="lab-sky-note" data-soft="">{w(scale)}</span>}
          {s.view === "eclipse" && <div className="lab-sky-inset"><MoonDisc phase={turn} kind={kind} off={found === "solar" ? around(turn + 180, 360) - 180 : turn - 180} /><span>{w("seen")}</span></div>}
        </Scene>
      </div>
      {typeof facts[0] === "string" ? <PlanetFacts id={s.planet} w={w} tool={tool} show={facts} /> : <Facts items={facts} />}
      {say && <p className="lab-sc-say" role="status">{(say.head || s.view === "sizes") && <b>{say.head ?? w(s.planet)}</b>}<span>{say.text}</span></p>}
    </Lab>
  );
}
