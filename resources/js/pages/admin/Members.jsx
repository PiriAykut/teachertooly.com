import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { api } from "./api";
import Loader from "./Loader";
import { useI18n } from "../../i18n";
import { dayOf } from "../../utils/day";
import { Bars, Card, Columns } from "./charts";
import { buckets } from "./range";

// New accounts by day, month or year, where they were made (web, Android, iOS or the panel),
// and the countries and cities they came from.
const words = {
  tr: {
    day: "Günlük", month: "Aylık", year: "Yıllık", web: "Web", android: "Mobil - Android", ios: "Mobil - iOS", admin: "Yönetim paneli", unknown: "Bilinmiyor", total: "Toplam",
    members: "Yeni hesaplar", platforms: "Kayıt platformu", countries: "Ülkeler", cities: "Şehirler", period: "Dönem", empty: "Bu aralıkta kayıt yok.", failed: "İşlem yapılamadı. Yeniden deneyin.",
    table: "Tablo", chart: "Grafik", guest: "Girişsiz", member: "Girişli", visitors: "Yeni hesap",
    note: "Günlük: son 30 gün · Aylık: son 12 ay · Yıllık: son 5 yıl. Konum, kayıt anındaki IP'den bulunur; eski hesaplarda platform bilinmez.",
  },
  en: {
    day: "Daily", month: "Monthly", year: "Yearly", web: "Web", android: "Mobile - Android", ios: "Mobile - iOS", admin: "Admin panel", unknown: "Unknown", total: "Total",
    members: "New accounts", platforms: "Sign-up platform", countries: "Countries", cities: "Cities", period: "Period", empty: "Nothing in this range.", failed: "That didn't work. Try again.",
    table: "Table", chart: "Chart", guest: "Guests", member: "Members", visitors: "New accounts",
    note: "Daily: last 30 days · Monthly: last 12 months · Yearly: last 5 years. The place comes from the IP at sign-up; older accounts have no platform.",
  },
};

// The span each unit draws, in the admin's own days.
const spanOf = (unit) => {
  const now = new Date();
  if (unit === "day") {
    const from = new Date(now);
    from.setDate(from.getDate() - 29);
    return { from: dayOf(from), to: dayOf(now) };
  }
  if (unit === "month") return { from: dayOf(new Date(now.getFullYear(), now.getMonth() - 11, 1)), to: dayOf(now) };
  return { from: dayOf(new Date(now.getFullYear() - 4, 0, 1)), to: dayOf(now) };
};
const slots = (unit, from, to, locale) => (unit === "year"
  ? Array.from({ length: Number(to.slice(0, 4)) - Number(from.slice(0, 4)) + 1 }, (_, i) => ({ key: String(Number(from.slice(0, 4)) + i), label: String(Number(from.slice(0, 4)) + i) }))
  : buckets(unit, from, to, locale));

export default function Members() {
  const { lang, locale } = useI18n();
  const w = useCallback((key, values = {}) => Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, value), (words[lang] ?? words.en)[key] ?? key), [lang]);
  const [unit, setUnit] = useState("day");
  const [data, setData] = useState(null);
  const number = (value) => new Intl.NumberFormat(locale).format(value);
  const region = (code) => (code ? new Intl.DisplayNames([locale], { type: "region" }).of(code) : w("unknown"));

  useEffect(() => {
    setData(null);
    api("/admin/members", { unit, ...spanOf(unit) }).then(setData).catch(() => toast.error(w("failed")));
  }, [unit, w]);

  const { from, to } = spanOf(unit);
  const found = new Map((data?.series ?? []).map((row) => [row.bucket, row]));
  const rows = data ? slots(unit, from, to, locale).map((slot) => ({ ...slot, ...found.get(slot.key), total: found.get(slot.key)?.total ?? 0 })) : [];
  const kinds = [...(data?.platforms ?? []), "unknown"];
  const count = (row, kind) => number(row[kind] ?? 0);

  return (
    <div className="an">
      <div className="an-filters">
        <div className="adm-filter" role="group" aria-label={w("period")}>
          {["day", "month", "year"].map((id) => <button key={id} type="button" aria-pressed={unit === id} onClick={() => setUnit(id)}>{w(id)}</button>)}
        </div>
      </div>
      <p className="an-hint">{w("note")}</p>
      <dl className="an-stats">
        {kinds.map((kind) => <div key={kind} className="adm-stat"><dt>{w(kind)}</dt><dd>{data ? number(data.totals[kind] ?? 0) : "–"}</dd></div>)}
      </dl>
      {!data && <Loader />}
      {data && (
        <div className="an-grid">
          <Card title={`${w("members")} · ${w(unit)}`} w={w} wide
            table={{ head: [w("period"), ...kinds.map((kind) => w(kind)), w("total")], rows: rows.map((row) => [row.label, ...kinds.map((kind) => count(row, kind)), number(row.total)]) }}>
            <Columns rows={rows.map((row) => ({ ...row, visitors: row.total }))} w={w} number={number} single name={w("visitors")} />
          </Card>
          <Card title={w("countries")} w={w}>
            <Bars w={w} number={number} rows={data.countries.map((row) => ({ key: row.country_code, label: region(row.country_code), guest: Number(row.total), member: 0 }))} />
          </Card>
          <Card title={w("cities")} w={w}>
            <Bars w={w} number={number} rows={data.cities.map((row) => ({ key: `${row.city}-${row.country_code}`, label: `${row.city} · ${region(row.country_code)}`, guest: Number(row.total), member: 0 }))} />
          </Card>
        </div>
      )}
    </div>
  );
}
