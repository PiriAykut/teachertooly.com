import { useCallback, useEffect, useMemo, useState } from "react";
import {
  PiCloudBold,
  PiCloudLightningBold,
  PiCloudRainBold,
  PiCloudSunBold,
  PiSnowflakeBold,
  PiSunBold,
  PiWindBold,
  PiMapPinBold,
  PiMagnifyingGlassBold,
  PiArrowsClockwiseBold,
} from "react-icons/pi";
import { useI18n } from "../i18n";
import { currentPosition, fetchWeather, searchPlaces } from "../utils/weather";
import { useShare } from "../pair";

const weathers = [
  { id: "sunny", Icon: PiSunBold, color: "#f59e0b" },
  { id: "partly", Icon: PiCloudSunBold, color: "#f59e0b" },
  { id: "cloudy", Icon: PiCloudBold, color: "#64748b" },
  { id: "rainy", Icon: PiCloudRainBold, color: "#2563eb" },
  { id: "stormy", Icon: PiCloudLightningBold, color: "#7c3aed" },
  { id: "snowy", Icon: PiSnowflakeBold, color: "#0ea5e9" },
  { id: "windy", Icon: PiWindBold, color: "#0f766e" },
];

const storageKey = "ftt-day";
const placeKey = "ftt-weather-place";
const REFRESH_MS = 30 * 60 * 1000;

const loadPlace = () => {
  try {
    return JSON.parse(localStorage.getItem(placeKey) || "null");
  } catch {
    return null;
  }
};
const today = () => new Date().toDateString();

// The weather and note belong to one day: a new day starts with a clean board.
const loadDay = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved?.date === today()) return saved;
  } catch {
    // Unreadable or blocked storage: start fresh.
  }
  return { date: today(), weather: null, note: "", manual: false };
};

export default function DayBoard() {
  const { lang, locale, t } = useI18n();
  const [now, setNow] = useState(() => new Date());
  const [day, setDay] = useState(loadDay);
  // Automatic weather: a remembered place, refreshed every half hour, unless the
  // teacher picked the weather by hand today.
  const [place, setPlace] = useState(loadPlace);
  const [live, setLive] = useState(null);
  const [weatherState, setWeatherState] = useState("idle");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  useShare("tool:day", { day, place }, { day: setDay, place: setPlace });

  const refresh = useCallback(async (target = place) => {
    if (!target) return;
    setWeatherState("loading");
    try {
      const data = await fetchWeather(target);
      setLive(data);
      setWeatherState("idle");
      setDay((d) => (d.manual ? d : { ...d, weather: data.weather }));
    } catch {
      setWeatherState("error");
    }
  }, [place]);

  useEffect(() => {
    if (!place) return;
    refresh(place);
    const interval = setInterval(() => refresh(place), REFRESH_MS);
    return () => clearInterval(interval);
  }, [place, refresh]);

  const choosePlace = (next) => {
    setPlace(next);
    setResults(null);
    setQuery("");
    setDay((d) => ({ ...d, manual: false }));
    try {
      localStorage.setItem(placeKey, JSON.stringify(next));
    } catch {
      // Used for this visit only.
    }
  };

  const useMyLocation = async () => {
    setWeatherState("locating");
    try {
      const position = await currentPosition();
      choosePlace({ ...position, name: t("day.myLocation") });
    } catch {
      setWeatherState("noLocation");
    }
  };

  const search = async (event) => {
    event.preventDefault();
    if (!query.trim()) return;
    setWeatherState("searching");
    try {
      setResults(await searchPlaces(query, lang));
      setWeatherState("idle");
    } catch {
      setWeatherState("error");
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
      setDay((current) => (current.date === today() ? current : { date: today(), weather: null, note: "", manual: false }));
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(day));
    } catch {
      // Not remembered, but still shown.
    }
  }, [day]);

  const { weekday, date } = useMemo(() => ({
    weekday: new Intl.DateTimeFormat(locale, { weekday: "long" }).format(now),
    date: new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(now),
  }), [locale, now]);

  const current = weathers.find((item) => item.id === day.weather);

  return (
    <div className="tool-stack">
      <div className="day-card">
        <p className="day-weekday">{weekday}</p>
        <p className="day-date">{date}</p>
        {current && (
          <p className="day-weather">
            <current.Icon aria-hidden="true" style={{ color: current.color }} />
            {t(`day.weather.${current.id}`)}
            {live && !day.manual && <span className="tabular-nums">{live.temp}°</span>}
          </p>
        )}
        {live && !day.manual && (
          <p className="day-temps">
            {place?.name} · {t("day.highLow", { max: live.max, min: live.min })}
          </p>
        )}
        {day.note.trim() && <p className="day-note">{day.note}</p>}
      </div>

      <div className="tool-control tool-stack rounded-2xl border border-slate-200 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="field-label">{t("day.autoWeather")}</span>
          {place && (
            <button type="button" className="icon-button" aria-label={t("day.refresh")} title={t("day.refresh")}
              disabled={weatherState === "loading"} onClick={() => { setDay((d) => ({ ...d, manual: false })); refresh(); }}>
              <PiArrowsClockwiseBold aria-hidden="true" />
            </button>
          )}
        </div>
        {place && (
          <p className="text-sm text-slate-600">
            {weatherState === "loading" ? t("day.loading") : day.manual ? t("day.manualNote") : t("day.autoOn", { place: place.name })}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="secondary-button flex-1" disabled={weatherState === "locating"} onClick={useMyLocation}>
            <PiMapPinBold aria-hidden="true" />
            {weatherState === "locating" ? t("day.locating") : t("day.useLocation")}
          </button>
        </div>
        <form className="flex gap-2" onSubmit={search}>
          <input className="tool-input min-w-0 flex-1" value={query} placeholder={t("day.cityPlaceholder")}
            aria-label={t("day.citySearch")} onChange={(event) => setQuery(event.target.value)} />
          <button className="secondary-button px-3" aria-label={t("day.citySearch")} disabled={!query.trim() || weatherState === "searching"}>
            <PiMagnifyingGlassBold aria-hidden="true" />
          </button>
        </form>
        {results && (
          results.length ? (
            <ul className="flex flex-col gap-1">
              {results.map((result) => (
                <li key={`${result.lat},${result.lon}`}>
                  <button type="button" className="place-option" onClick={() => choosePlace(result)}>
                    <span className="font-semibold">{result.name}</span>
                    <span className="text-sm text-slate-500">{result.detail}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">{t("day.noPlace")}</p>
        )}
        {weatherState === "noLocation" && <p className="tool-error">{t("day.locationDenied")}</p>}
        {weatherState === "error" && <p className="tool-error">{t("day.weatherError")}</p>}
        <p className="text-xs text-slate-400">{t("day.source")}</p>
      </div>

      <fieldset className="tool-control">
        <legend className="field-label mb-2">{t("day.weatherQuestion")}</legend>
        <div className="grid grid-cols-4 gap-1.5">
          {weathers.map(({ id, Icon, color }) => (
            <button key={id} type="button" className="weather-option" aria-pressed={day.weather === id}
              onClick={() => setDay((d) => ({ ...d, manual: true, weather: d.weather === id ? null : id }))}>
              <Icon aria-hidden="true" style={{ color }} />
              <span>{t(`day.weather.${id}`)}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <label className="tool-stack">
        <span className="field-label">{t("day.noteLabel")}</span>
        <input className="tool-input" value={day.note} maxLength={120} placeholder={t("day.notePlaceholder")}
          onChange={(event) => setDay((d) => ({ ...d, note: event.target.value }))} />
      </label>
    </div>
  );
}
