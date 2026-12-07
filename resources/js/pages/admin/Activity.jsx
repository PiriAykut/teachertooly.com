/* eslint-disable react/prop-types */
import { useState } from "react";
import { Card, Columns } from "./charts";
import { buckets, fill } from "./range";

// Everything that was done, by hour, day or month: visits and tool uses, and new accounts,
// messages, answers, licences and paired devices, with the newest of those one by one.
const METRICS = ["visits", "uses", "signups", "messages", "replies", "licenses", "pairings"];
const FROM_LOGS = ["visits", "uses"];

export default function Activity({ data, from, to, w, locale, number }) {
  const [metric, setMetric] = useState("visits");
  const slots = buckets(data.unit, from, to, locale);
  const logged = fill(slots, data.series, FROM_LOGS);
  const done = fill(slots, data.activity.series, METRICS.slice(2));
  const rows = slots.map((slot, i) => ({ ...logged[i], ...done[i] }));
  const total = (name) => (name === "uses" || name === "visits" ? data.totals[name] : data.activity.totals[name]);
  const when = (iso) => new Date(iso).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" });
  const busy = rows.filter((row) => METRICS.some((name) => row[name] > 0));

  return (
    <>
      <section className="an-card" data-wide="">
        <header><h2>{w(`actions_${data.unit}`)}</h2></header>
        <div className="adm-filter mb-3 flex-wrap" role="group" aria-label={w("actions")}>
          {METRICS.map((name) => (
            <button key={name} type="button" aria-pressed={metric === name} onClick={() => setMetric(name)}>
              {w(name)}<span>{number(total(name))}</span>
            </button>
          ))}
        </div>
        <Columns rows={rows.map((row) => ({ ...row, visitors: row[metric] }))} w={w} number={number} single name={w(metric)} />
      </section>
      <Card title={w("actionTable")} w={w} wide>
        {busy.length ? (
          <div className="an-scroll" style={{ maxHeight: "22rem" }}>
            <table className="adm-table">
              <thead><tr><th>{w("time")}</th>{METRICS.map((name) => <th key={name}>{w(name)}</th>)}</tr></thead>
              <tbody>
                {busy.map((row) => <tr key={row.key}><td>{row.label}</td>{METRICS.map((name) => <td key={name}>{number(row[name])}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
        ) : <p className="an-empty">{w("empty")}</p>}
      </Card>
      <Card title={w("feed")} w={w} wide>
        {data.activity.feed.length ? (
          <div className="an-scroll" style={{ maxHeight: "22rem" }}>
            <table className="adm-table">
              <thead><tr><th>{w("time")}</th><th>{w("event")}</th><th>{w("person")}</th><th>{w("detail")}</th></tr></thead>
              <tbody>
                {data.activity.feed.map((item, i) => (
                  <tr key={i}>
                    <td>{when(item.at)}</td>
                    <td>{w(`did_${item.type}`)}</td>
                    <td dir="ltr">{item.who ?? "–"}</td>
                    <td dir="auto">{item.what ?? "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="an-empty">{w("empty")}</p>}
      </Card>
    </>
  );
}
