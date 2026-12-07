/* eslint-disable react/prop-types */
import { useState } from "react";

// Small charts drawn with plain elements. Two series everywhere: guests and signed-in,
// always in the same two colours, always with a legend and a table to read instead.

export function Card({ title, legend, table, w, children, wide }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className="an-card" data-wide={wide ? "" : undefined}>
      <header>
        <h2>{title}</h2>
        {legend && (
          <span className="an-legend">
            <span><i data-series="guest" />{w("guest")}</span>
            <span><i data-series="member" />{w("member")}</span>
          </span>
        )}
        {table && <button type="button" className="an-toggle" onClick={() => setAsTable((on) => !on)}>{w(asTable ? "chart" : "table")}</button>}
      </header>
      {asTable ? (
        <div className="an-scroll">
          <table className="adm-table">
            <thead><tr>{table.head.map((cell) => <th key={cell}>{cell}</th>)}</tr></thead>
            <tbody>{table.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : children}
    </section>
  );
}

// Ranked horizontal bars: rows of { key, label, guest, member, note? }.
export function Bars({ rows, w, number }) {
  const max = Math.max(1, ...rows.map((row) => row.guest + row.member));
  if (!rows.length) return <p className="an-empty">{w("empty")}</p>;
  return (
    <ul className="an-bars">
      {rows.map((row) => (
        <li key={row.key} title={`${row.label}: ${w("guest")} ${number(row.guest)}, ${w("member")} ${number(row.member)}`}>
          <span className="an-label">{row.label}</span>
          <span className="an-track">
            {["guest", "member"].map((series) => row[series] > 0 && <i key={series} data-series={series} style={{ width: `${(row[series] / max) * 100}%` }} />)}
          </span>
          <span className="an-value">{number(row.guest + row.member)}{row.note && <small>{row.note}</small>}</span>
        </li>
      ))}
    </ul>
  );
}

// One column per hour, day or month: stacked guests and signed-in, or a single series when `single`.
export function Columns({ rows, w, number, single, name }) {
  const [over, setOver] = useState(null);
  const max = Math.max(1, ...rows.map((row) => (single ? row.visitors : row.guest + row.member)));
  const shown = over === null ? null : rows[over];
  return (
    <div>
      <p className="an-readout" aria-live="polite">
        {shown ? `${shown.label} · ${single ? `${name ?? w("visitors")} ${number(shown.visitors)}` : `${w("guest")} ${number(shown.guest)} · ${w("member")} ${number(shown.member)}`}` : `max ${number(max)}`}
      </p>
      <div className="an-columns" dir="ltr" onPointerLeave={() => setOver(null)}>
        {rows.map((row, i) => (
          <span key={row.key} className="an-column" data-over={over === i ? "" : undefined} onPointerEnter={() => setOver(i)} onPointerDown={() => setOver(i)}>
            {single
              ? row.visitors > 0 && <i data-series="all" style={{ height: `${(row.visitors / max) * 100}%` }} />
              : ["member", "guest"].map((series) => row[series] > 0 && <i key={series} data-series={series} style={{ height: `${(row[series] / max) * 100}%` }} />)}
          </span>
        ))}
      </div>
      <div className="an-axis" dir="ltr"><span>{rows[0]?.label}</span><span>{rows.at(-1)?.label}</span></div>
    </div>
  );
}

// 7 × 24 cells, one hue from light to dark. `cells` is { "weekday-hour": uses }.
export function Heatmap({ cells, dayNames, w, number }) {
  const max = Math.max(1, ...Object.values(cells));
  return (
    <div className="an-heat" dir="ltr">
      {[1, 2, 3, 4, 5, 6, 0].map((day) => (
        <div key={day} className="an-heat-row">
          <span>{dayNames[day]}</span>
          {Array.from({ length: 24 }, (_, hour) => {
            const value = cells[`${day}-${hour}`] ?? 0;
            return <i key={hour} title={`${dayNames[day]} ${hour}:00 · ${w("uses")} ${number(value)}`} style={value ? { background: `rgb(42 120 214 / ${0.18 + 0.82 * (value / max)})` } : undefined} />;
          })}
        </div>
      ))}
      <div className="an-heat-row an-heat-hours">
        <span />
        {Array.from({ length: 24 }, (_, hour) => <b key={hour}>{hour % 3 === 0 ? hour : ""}</b>)}
      </div>
    </div>
  );
}
