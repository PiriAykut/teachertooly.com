/* eslint-disable react/prop-types */
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import Modal from "../../components/Modal";
import { useI18n } from "../../i18n";
import Activity from "./Activity";
import { api } from "./api";
import Loader from "./Loader";
import { Bars } from "./charts";
import { RangePicker, useRange } from "./range";
import words from "./words";

// One account: who it is, and what it did in the chosen time.
export default function UserDetail({ id, onClose }) {
  const { lang, locale } = useI18n();
  const w = useCallback((key) => (words[lang] ?? words.en)[key] ?? key, [lang]);
  const range = useRange("last30");
  const { from, to } = range;
  const [detail, setDetail] = useState(null);
  const [data, setData] = useState(null);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    api("/admin/user_detail", { id }).then(setDetail).catch(() => toast.error(w("failed")));
  }, [id, w]);
  useEffect(() => {
    let stale = false;
    Promise.all([api("/admin/dashboard", { user: id, from, to }), api("/admin/logs", { user: id, from, to })])
      .then(([next, list]) => {
        if (stale) return;
        setData({ ...next, from, to });
        setLogs(list.logs);
      })
      .catch(() => toast.error(w("failed")));
    return () => { stale = true; };
  }, [id, from, to, w]);

  const number = (value) => new Intl.NumberFormat(locale).format(value ?? 0);
  const when = (iso) => new Date(iso).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" });
  const user = detail?.user;
  const region = (code) => (code ? new Intl.DisplayNames([locale], { type: "region" }).of(code) : null);
  const facts = user && [
    ["toolName", user.name], ["email", user.email], ["plan", user.plan === "pro" ? "Pro" : w("freePlan")],
    ["joined", user.created_at && when(user.created_at)], ["lastSeen", user.last_seen ? when(user.last_seen) : w("never")],
    ["openSessions", number(user.devices)], ["place", [user.city, region(user.country_code)].filter(Boolean).join(", ")],
    ["ip", user.last_ip], ["languages", user.locale], ["timezone", user.timezone],
  ];

  return (
    <Modal title={user?.name || user?.email || w("userDetail")} onClose={onClose} wide>
      {!user && <Loader />}
      {user && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr_auto_1fr]">
          {facts.map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="font-semibold text-slate-500">{w(key)}</dt>
              <dd className="min-w-0 break-all">{value || "–"}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="an mt-4">
        <div className="an-filters"><RangePicker range={range} w={w} /></div>
        {!data && <Loader />}
        {data && (
          <div className="an-grid">
            <Activity data={data} from={data.from} to={data.to} w={w} locale={locale} number={number} />
            <section className="an-card" data-wide="">
              <header><h2>{w("top")}</h2></header>
              <Bars rows={data.tools.slice(0, 10).map((row) => ({ key: row.tool_code, label: row.name, guest: 0, member: Number(row.member) }))} w={w} number={number} />
            </section>
            <section className="an-card" data-wide="">
              <header><h2>{w("recent")}</h2></header>
              {logs.length ? (
                <div className="an-scroll" style={{ maxHeight: "18rem" }}>
                  <table className="adm-table">
                    <thead><tr><th>{w("time")}</th><th>{w("tool")}</th><th>{w("event")}</th><th>{w("device")}</th><th>{w("ip")}</th></tr></thead>
                    <tbody>
                      {logs.map((row) => (
                        <tr key={row.id}>
                          <td>{when(`${row.create_date.replace(" ", "T")}Z`)}</td>
                          <td>{row.tool_code}</td>
                          <td>{w(row.event)}</td>
                          <td>{[row.os, row.browser].filter(Boolean).join(" · ")}</td>
                          <td dir="ltr">{row.ip}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="an-empty">{w("empty")}</p>}
            </section>
          </div>
        )}
      </div>
      {detail?.messages.length > 0 && (
        <section className="mt-4">
          <h3 className="font-bold text-slate-900">{w("theirMessages")}</h3>
          <ul className="text-sm">
            {detail.messages.map((item) => <li key={item.id}>{when(item.created_at)} · <span dir="auto">{item.subject}</span> · {w(`status_${item.status}`)}</li>)}
          </ul>
        </section>
      )}
      {detail?.licenses.length > 0 && (
        <section className="mt-4">
          <h3 className="font-bold text-slate-900">{w("theirLicenses")}</h3>
          <ul className="text-sm">
            {detail.licenses.map((item) => (
              <li key={item.id}>{item.start && when(item.start)} – {item.end ? when(item.end) : w("noEnd")} · {item.source} · {w(item.active ? "active" : "ended")}{item.note && ` · ${item.note}`}</li>
            ))}
          </ul>
        </section>
      )}
    </Modal>
  );
}
