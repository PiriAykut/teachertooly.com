/* eslint-disable react/prop-types */
// Who used which tool: one row for every signed-in user of the range, the busiest first, and
// one column for every tool. The range is the page's own; its usual choices are here as buttons.
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { PiDownloadSimpleBold } from "react-icons/pi";
import { api } from "./api";
import { LoaderRow } from "./Loader";
import { RangeButtons } from "./range";

export default function UserTools({ w, filters, range, number, locale, stamp, download }) {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const { from, to, country, tool } = filters;
  useEffect(() => setPage(1), [from, to, country, tool]);
  useEffect(() => {
    let stale = false;
    api("/admin/user_tools", { from, to, country, tool, page })
      .then((next) => !stale && setData(next))
      .catch(() => !stale && toast.error(w("failed")));
    return () => { stale = true; };
  }, [from, to, country, tool, page, stamp, w]);

  // Totals add up to hours, unlike a single opening of a tool.
  const spent = (seconds) => {
    if (seconds < 60) return `${seconds} ${w("sec")}`;
    const minutes = Math.round(seconds / 60);
    return minutes < 60 ? `${minutes} ${w("min")}` : `${number(Math.floor(minutes / 60))} ${w("hour")}${minutes % 60 ? ` ${minutes % 60} ${w("min")}` : ""}`;
  };
  const day = (value) => new Date(`${value}T12:00:00`).toLocaleDateString(locale, { dateStyle: "medium" });
  const exportAll = async () => {
    try {
      const all = await api("/admin/user_tools", { from, to, country, tool, export: true });
      download(`user-tools-${from}-${to}.csv`, [
        [w("userName"), w("email"), `${w("totalTime")} (${w("min")})`, w("totalUses"), ...all.tools.map((item) => item.name)],
        ...all.users.map((row) => [row.name, row.email, Math.round(row.seconds / 60), row.uses, ...all.tools.map((item) => row.tools[item.code]?.uses ?? 0)]),
      ]);
    } catch {
      toast.error(w("failed"));
    }
  };

  return (
    <section className="an-card" data-wide="">
      <header>
        <h2>{w("userTools")}</h2>
        <RangeButtons range={range} w={w} />
        <button type="button" className="secondary-button adm-add" disabled={!data?.users.length} onClick={exportAll}><PiDownloadSimpleBold aria-hidden="true" />{w("exportCsv")}</button>
      </header>
      <p className="an-hint">{from === to ? day(from) : `${day(from)} – ${day(to)}`} · {w("userToolsHint")}</p>
      <div className="an-scroll">
        <table className="adm-table an-matrix">
          <thead>
            <tr>
              <th>{w("person")}</th>
              <th>{w("totalTime")}</th>
              <th>{w("totalUses")}</th>
              {data?.tools.map((item) => <th key={item.code} title={`${number(item.uses)} · ${spent(item.seconds)}`}>{item.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {!data && <LoaderRow cols={3} />}
            {data && !data.users.length && <tr><td colSpan={3} className="adm-empty">{w("empty")}</td></tr>}
            {data?.users.map((row) => (
              <tr key={row.id}>
                <td title={row.email}>
                  {row.name && <span className="adm-name block">{row.name}</span>}
                  <span className={row.name ? "an-hint block" : "block"} dir="ltr">{row.email}</span>
                </td>
                <td>{spent(row.seconds)}</td>
                <td><b>{number(row.uses)}</b></td>
                {data.tools.map((item) => {
                  const cell = row.tools[item.code];
                  return <td key={item.code} data-none={cell?.uses ? undefined : ""} title={cell ? `${item.name}: ${spent(cell.seconds)}` : undefined}>{number(cell?.uses ?? 0)}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && (
        <div className="adm-foot">
          <span>{w("foundUsers", { n: number(data.found) })}</span>
          {data.pages > 1 && (
            <span className="adm-pages">
              <button type="button" className="secondary-button" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>{w("prev")}</button>
              {w("page", { page: data.page, pages: data.pages })}
              <button type="button" className="secondary-button" disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)}>{w("next")}</button>
            </span>
          )}
        </div>
      )}
    </section>
  );
}
