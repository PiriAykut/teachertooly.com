// Cities, the time in them at a moment (Intl knows each zone and its daylight saving), and night.
import { wrap } from "./visual/earth.js";

import { zoneOf } from "../../utils/country.js";
import { PLACES } from "./visual/places.data.js";

// Well-known cities, always on the map; the other countries have their capitals ("c-FR").
const known = {
  istanbul: ["Europe/Istanbul", 29, 41], london: ["Europe/London", -0.1, 51.5], berlin: ["Europe/Berlin", 13.4, 52.5], moscow: ["Europe/Moscow", 37.6, 55.8], baku: ["Asia/Baku", 49.9, 40.4], dubai: ["Asia/Dubai", 55.3, 25.2],
  delhi: ["Asia/Kolkata", 77.2, 28.6], beijing: ["Asia/Shanghai", 116.4, 39.9], tokyo: ["Asia/Tokyo", 139.7, 35.7], sydney: ["Australia/Sydney", 151.2, -33.9], auckland: ["Pacific/Auckland", 174.8, -36.8], capetown: ["Africa/Johannesburg", 18.4, -33.9],
  reykjavik: ["Atlantic/Reykjavik", -21.9, 64.1], saopaulo: ["America/Sao_Paulo", -46.6, -23.5], newyork: ["America/New_York", -74, 40.7], losangeles: ["America/Los_Angeles", -118.2, 34.1],
};
// The countries whose clock one of these shows.
const standIn = { TR: "istanbul", GB: "london", DE: "berlin", RU: "moscow", AZ: "baku", AE: "dubai", IN: "delhi", CN: "beijing", JP: "tokyo", AU: "sydney", NZ: "auckland", ZA: "capetown", IS: "reykjavik", BR: "saopaulo", US: "newyork" };
export const mainIds = Object.keys(known);
export const countryOf = (id) => (id.startsWith("c-") ? id.slice(2) : null);
export const cities = { ...known, ...Object.fromEntries(Object.entries(PLACES).filter(([id, { capital, territory }]) => capital && !territory && !standIn[id] && zoneOf(id)).map(([id, { lon, lat }]) => [`c-${id}`, [zoneOf(id), lon, lat]])) };
export const ids = Object.keys(cities);
// The city for a device: in its own time zone, or else in its country.
export const cityFor = (zone, country) => mainIds.find((id) => known[id][0] === zone) ?? standIn[country] ?? (cities[`c-${country}`] ? `c-${country}` : "istanbul");
const made = {};
// What a clock and a calendar in the zone show: { y, m, d, hour, minute }.
export function clockIn(zone, ms) {
  made[zone] ??= new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
  const part = Object.fromEntries(made[zone].formatToParts(ms).map(({ type, value }) => [type, Number(value)]));
  return { y: part.year, m: part.month, d: part.day, hour: part.hour, minute: part.minute };
}
const flat = ({ y, m, d, hour, minute }) => Date.UTC(y, m - 1, d, hour, minute) / 60000;
// Minutes ahead of UTC.
export const ahead = (zone, ms) => flat(clockIn(zone, ms)) - Math.floor(ms / 60000);
export const between = (from, to, ms) => ahead(to, ms) - ahead(from, ms);
// -1 yesterday, 0 the same day, 1 tomorrow.
export function dayApart(from, to, ms) {
  const [a, b] = [clockIn(from, ms), clockIn(to, ms)];
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000);
}
// The moment when a clock in the zone shows `hour` (may have a fraction) on the day of `ms`, or on another day.
export function momentAt(zone, ms, hour, date = null) {
  const now = clockIn(zone, ms);
  const wanted = Date.UTC(now.y, (date?.[0] ?? now.m) - 1, date?.[1] ?? now.d) + Math.round(hour * 60) * 60000;
  const guess = wanted - ahead(zone, wanted) * 60000;
  return wanted - ahead(zone, guess) * 60000;
}
// The edge of night as a closed shape of [longitude, latitude].
export function nightShape([sunLon, sunLat]) {
  const lean = Math.abs(sunLat) < 0.3 ? (sunLat < 0 ? -0.3 : 0.3) : sunLat;
  const edge = [];
  for (let lon = -180; lon <= 180; lon += 3) edge.push([lon, (Math.atan(-Math.cos((wrap(lon - sunLon) * Math.PI) / 180) / Math.tan((lean * Math.PI) / 180)) * 180) / Math.PI]);
  const pole = lean > 0 ? -90 : 90;
  const side = (lon, from) => Array.from({ length: 24 }, (_, n) => [lon, from + ((pole - from) * (n + 1)) / 24]);
  return [...edge, ...side(180, edge[edge.length - 1][1]), ...side(-180, edge[0][1]).reverse()];
}
