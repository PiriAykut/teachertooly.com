// Live weather from Open-Meteo (free, no account or key). Only a place name or a
// rounded position (~1 km) is sent; nothing about the user.
const FORECAST = "https://api.open-meteo.com/v1/forecast";
const GEOCODE = "https://geocoding-api.open-meteo.com/v1/search";

const round = (value) => Math.round(value * 100) / 100;

// WMO weather codes → the board's weather choices.
export const weatherIdOf = (code, wind) => {
  if (code >= 95) return "stormy";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snowy";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rainy";
  if (wind >= 35 && code <= 3) return "windy";
  if (code === 0) return "sunny";
  if (code === 1 || code === 2) return "partly";
  return "cloudy";
};

export async function fetchWeather({ lat, lon }) {
  const url = `${FORECAST}?latitude=${round(lat)}&longitude=${round(lon)}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("weather");
  const data = await response.json();
  return {
    weather: weatherIdOf(data.current.weather_code, data.current.wind_speed_10m),
    temp: Math.round(data.current.temperature_2m),
    max: Math.round(data.daily.temperature_2m_max[0]),
    min: Math.round(data.daily.temperature_2m_min[0]),
    at: Date.now(),
  };
}

export async function searchPlaces(query, lang) {
  const response = await fetch(`${GEOCODE}?name=${encodeURIComponent(query.trim())}&count=5&language=${lang}&format=json`);
  if (!response.ok) throw new Error("geocode");
  const data = await response.json();
  return (data.results ?? []).map((place) => ({
    name: place.name,
    detail: [place.admin1, place.country].filter(Boolean).join(", "),
    lat: place.latitude,
    lon: place.longitude,
  }));
}

export const currentPosition = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) return reject(new Error("unavailable"));
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => resolve({ lat: coords.latitude, lon: coords.longitude }),
    reject,
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 3600000 },
  );
});
