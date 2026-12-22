/* eslint-disable react/prop-types */
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import {
  PiArrowClockwiseBold, PiArrowUUpLeftDuotone, PiBroadcastDuotone, PiBrowsersDuotone, PiDownloadSimpleBold, PiFootprintsDuotone, PiGlobeHemisphereEastDuotone, PiPencilSimpleBold, PiPlusBold,
  PiTimerDuotone, PiTrashDuotone, PiUserCircleCheckDuotone, PiUserCircleDashedDuotone, PiUsersDuotone, PiWrenchDuotone,
} from "react-icons/pi";

// The overview's numbers, each with its picture.
const STATS = [
  ["online", PiBroadcastDuotone], ["visitors", PiUsersDuotone], ["visits", PiFootprintsDuotone], ["uses", PiWrenchDuotone], ["sessions", PiBrowsersDuotone],
  ["guests", PiUserCircleDashedDuotone], ["members", PiUserCircleCheckDuotone], ["returning", PiArrowUUpLeftDuotone], ["avg", PiTimerDuotone],
];
import ConfirmDialog from "../../components/ConfirmDialog";
import Modal from "../../components/Modal";
import { api } from "./api";
import { useI18n } from "../../i18n";
import words from "./words";
import Activity from "./Activity";
import UserTools from "./UserTools";
import { RangePicker, buckets, fill, useRange } from "./range";
import Loader, { LoaderRow } from "./Loader";
import WorldMap from "./WorldMap";
import IconSelect from "./IconSelect";
import { Bars, Card, Columns, Heatmap } from "./charts";

// The API's times are UTC without a zone mark.
const utc = (text) => new Date(`${text.replace(" ", "T")}Z`);

// Spreadsheet programs run cells that start like a formula, so those are quoted off.
const downloadCsv = (name, rows) => {
  const cell = (value) => {
    const text = String(value ?? "");
    return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
  };
  const url = URL.createObjectURL(new Blob([`﻿${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`], { type: "text/csv" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  URL.revokeObjectURL(url);
};

function ToolDialog({ w, tool, onClose, onSaved }) {
  const [form, setForm] = useState({ code: "", name: "", category: "", description: "", ...tool });
  const field = (key, label, extra = {}) => (
    <label className="block">
      <span className="field-label">{label}</span>
      <input className="tool-input w-full" value={form[key] ?? ""} onChange={(event) => setForm({ ...form, [key]: event.target.value })} {...extra} />
    </label>
  );
  const submit = async (event) => {
    event.preventDefault();
    try {
      await api("/admin/tool_save", { id: form.id, code: form.code.trim(), name: form.name.trim(), category: form.category?.trim() || null, description: form.description?.trim() || null });
      toast.success(w("saved"));
      onSaved();
      onClose();
    } catch (error) {
      toast.error(w(error.error === "code_taken" ? "codeTaken" : "failed"));
    }
  };
  const title = w(tool.id ? "editTool" : "addTool");
  return (
    <Modal title={title} onClose={onClose}>
      <form className="adm-form" onSubmit={submit}>
        {field("code", w("code"), { required: true, maxLength: 64, pattern: "[a-z0-9][a-z0-9._\\-]*", disabled: Boolean(tool.id), dir: "ltr" })}
        <small className="an-hint">{w("codeHint")}</small>
        {field("name", w("toolName"), { required: true, maxLength: 120 })}
        {field("category", w("category"), { maxLength: 60 })}
        {field("description", w("description"), { maxLength: 500 })}
        <div className="adm-dialog-foot">
          <button type="button" className="secondary-button" onClick={onClose}>{w("cancel")}</button>
          <button type="submit" className="primary-button">{w("save")}</button>
        </div>
      </form>
    </Modal>
  );
}

function Definitions({ w, number, when, stamp, onChanged }) {
  const [tools, setTools] = useState(null);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const load = useCallback(() => {
    api("/admin/tools").then((data) => setTools(data.tools)).catch(() => toast.error(w("failed")));
  }, [w]);
  useEffect(load, [load, stamp]);
  const changed = () => { load(); onChanged(); };
  return (
    <section className="an-card" data-wide="">
      <header>
        <h2>{w("definitions")}</h2>
        <button type="button" className="primary-button adm-add" onClick={() => setEditing({})}><PiPlusBold aria-hidden="true" />{w("addTool")}</button>
      </header>
      <div className="an-scroll">
        <table className="adm-table">
          <thead><tr>{["code", "toolName", "category", "source", "uses", "lastUsed"].map((key) => <th key={key}>{w(key)}</th>)}<th aria-label="…" /></tr></thead>
          <tbody>
            {!tools && <LoaderRow cols={7} />}
            {tools?.map((tool) => (
              <tr key={tool.id}>
                <td dir="ltr"><code>{tool.code}</code></td>
                <td title={tool.description ?? undefined}>{tool.name}</td>
                <td>{tool.category ?? "–"}</td>
                <td><span className="adm-tag" data-you={tool.auto_created ? "" : undefined}>{w(tool.auto_created ? "auto" : "defined")}</span></td>
                <td>{number(tool.uses)}</td>
                <td>{tool.last_used ? when(tool.last_used) : "–"}</td>
                <td className="adm-actions">
                  <button type="button" className="secondary-button adm-icon" title={w("editTool")} aria-label={`${w("editTool")}: ${tool.code}`} onClick={() => setEditing(tool)}><PiPencilSimpleBold aria-hidden="true" /></button>
                  <button type="button" className="secondary-button adm-icon adm-danger" title={w("remove")} aria-label={`${w("remove")}: ${tool.code}`} onClick={() => setRemoving(tool)}><PiTrashDuotone aria-hidden="true" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <ToolDialog w={w} tool={editing} onClose={() => setEditing(null)} onSaved={changed} />}
      <ConfirmDialog open={Boolean(removing)} title={w("remove")} message={w("removeText", { code: removing?.code ?? "" })}
        confirmLabel={w("remove")} cancelLabel={w("cancel")} onCancel={() => setRemoving(null)}
        onConfirm={() => {
          const { id } = removing;
          setRemoving(null);
          api("/admin/tool_delete", { id }).then(changed).catch(() => toast.error(w("failed")));
        }} />
    </section>
  );
}

function Logs({ w, filters, number, when, region, duration, stamp }) {
  const [data, setData] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [filters, search]);
  useEffect(() => {
    const timer = setTimeout(() => {
      api("/admin/logs", { ...filters, search: search.trim(), page }).then(setData).catch(() => toast.error(w("failed")));
    }, 250);
    return () => clearTimeout(timer);
  }, [filters, search, page, stamp, w]);
  const exportAll = async () => {
    try {
      const { logs } = await api("/admin/logs", { ...filters, search: search.trim(), export: true });
      const keys = ["create_date", "tool_code", "event", "duration", "email", "visitor_id", "ip", "country_code", "city", "device", "browser", "os", "langcode"];
      // Times in the file are on the reader's clock, as in the table.
      downloadCsv("ftt-logs.csv", [keys, ...logs.map((row) => keys.map((key) => (key === "create_date" ? utc(row[key]).toLocaleString("sv-SE") : row[key])))]);
    } catch {
      toast.error(w("failed"));
    }
  };
  return (
    <section className="an-card" data-wide="">
      <header>
        <input type="text" inputMode="search" className="tool-input an-search" placeholder={w("search")} aria-label={w("search")} value={search} onChange={(event) => setSearch(event.target.value)} />
        <button type="button" className="secondary-button adm-add" onClick={exportAll}><PiDownloadSimpleBold aria-hidden="true" />{w("export")}</button>
      </header>
      <div className="an-scroll">
        <table className="adm-table an-logs">
          <thead><tr>{["time", "tool", "event", "duration", "who", "ip", "place", "device"].map((key) => <th key={key}>{w(key)}</th>)}</tr></thead>
          <tbody>
            {!data && <LoaderRow cols={8} />}
            {data && !data.logs.length && <tr><td colSpan={8} className="adm-empty">{w("empty")}</td></tr>}
            {data?.logs.map((row) => (
              <tr key={row.id}>
                <td>{when(row.create_date)}</td>
                <td dir="ltr">{row.tool_code}</td>
                <td><span className="an-event" data-event={row.event}>{w(row.event)}</span></td>
                <td>{row.duration === null ? "–" : duration(row.duration)}</td>
                <td title={row.email ? `${row.email} · ${row.visitor_id}` : row.visitor_id} dir="ltr">{row.email ?? <span className="an-hint">{row.visitor_id.slice(0, 8)}</span>}</td>
                <td title={row.ip} dir="ltr">{row.ip}</td>
                <td title={[row.city, region(row.country_code)].filter(Boolean).join(", ")}>{[row.city, region(row.country_code)].filter(Boolean).join(", ")}</td>
                <td title={[row.device, row.browser, row.os].join(" · ")}>{[row.device, row.browser, row.os].join(" · ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && (
        <div className="adm-foot">
          <span>{w("found", { n: number(data.found) })}</span>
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

export default function Analytics({ tab }) {
  // Its own words: the accounts page uses some of the same names for other things.
  const { lang, locale } = useI18n();
  const w = useCallback((key, values = {}) => Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, value), (words[lang] ?? words.en)[key] ?? key), [lang]);
  const range = useRange("last30");
  const { from, to } = range;
  const [audience, setAudience] = useState("all");
  const [country, setCountry] = useState("");
  const [tool, setTool] = useState("");
  const [stamp, setStamp] = useState(0);
  const [data, setData] = useState(null);
  const [split, setSplit] = useState(null);
  // What the two pickers offer: seen in the unfiltered range.
  const [options, setOptions] = useState({ countries: [], tools: [] });
  const [filters, setFilters] = useState(null);
  // The header's corner (Admin.jsx) is on the page only after the first draw.
  const [corner, setCorner] = useState(null);
  useEffect(() => setCorner(document.getElementById("adm-head-actions")), []);

  useEffect(() => {
    setFilters({ from, to, audience, country: country || null, tool: tool || null });
  }, [from, to, audience, country, tool]);

  useEffect(() => {
    if (!filters || tab === "logs") return undefined;
    let stale = false;
    const ask = (patch) => api("/admin/dashboard", { ...filters, ...patch });
    Promise.all([ask(), ask({ audience: "all", country: null, tool: null })])
      .then(([next, all]) => {
        if (stale) return;
        setData({ ...next, from: filters.from, to: filters.to });
        setOptions({ countries: all.countries.map((row) => row.country_code).filter(Boolean), tools: all.tools.map((row) => [row.tool_code, row.name]) });
      })
      .catch(() => toast.error(w("failed")));
    if (tab === "audience") {
      Promise.all([ask({ audience: "guest" }), ask({ audience: "user" })])
        .then(([guest, member]) => !stale && setSplit({ guest: guest.totals, member: member.totals }))
        .catch(() => {});
    }
    return () => { stale = true; };
  }, [filters, stamp, tab, w]);
  // The overview is a live screen: it refreshes by itself.
  useEffect(() => {
    if (tab !== "overview") return undefined;
    const timer = setInterval(() => setStamp((n) => n + 1), 30000);
    return () => clearInterval(timer);
  }, [tab]);

  const number = (value) => new Intl.NumberFormat(locale).format(value ?? 0);
  const names = new Intl.DisplayNames([locale], { type: "region" });
  const region = (code) => (code ? names.of(code) : w("unknown"));
  const when = (text) => utc(text).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" });
  const duration = (seconds) => (seconds < 60 ? `${seconds} ${w("sec")}` : `${Math.round(seconds / 60)} ${w("min")}`);
  const rowsOf = (list, label) => (list ?? []).map((row, i) => ({ key: i, label: label(row), guest: Number(row.guest), member: Number(row.member) }));
  const tableOf = (rows, first) => ({ head: [first, w("guest"), w("member")], rows: rows.map((row) => [row.label, number(row.guest), number(row.member)]) });

  const bars = (title, list, label, extra = {}) => {
    const rows = rowsOf(list, label);
    return (
      <Card title={title} w={w} legend table={tableOf(rows, title)} {...extra}>
        <Bars rows={rows} w={w} number={number} />
      </Card>
    );
  };

  // One column per hour, day or month, as the API counted this range.
  const over = () => fill(buckets(data.unit, data.from, data.to, locale), data.series, ["guest", "member", "visitors"]);
  // The server already counts days and hours on the reader's clock.
  const heat = () => {
    const cells = {};
    for (const row of data.hours) {
      const at = Number(row.weekday) * 24 + Number(row.hour);
      const key = `${Math.floor(at / 24)}-${at % 24}`;
      cells[key] = (cells[key] ?? 0) + Number(row.uses);
    }
    return cells;
  };
  const dayNames = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2023, 0, 1 + i)).toLocaleDateString(locale, { weekday: "short", timeZone: "UTC" }));
  const toolBars = (limit) => (data.tools ?? []).slice(0, limit).map((row) => ({
    key: row.tool_code, label: row.name, guest: Number(row.guest), member: Number(row.member),
    note: data.durations[row.tool_code] ? duration(Math.round(data.durations[row.tool_code])) : null,
  }));

  const totals = data?.totals;
  const compareKeys = ["uses", "visits", "visitors", "sessions", "returning", "avg_duration"];

  return (
    <div className="an">
      {/* The filters and Refresh sit in the page's heading, beside its title. */}
      {corner && createPortal(
        <div className="an-filters">
          <RangePicker range={range} w={w} icons />
          <IconSelect icon={PiUsersDuotone} label={w("audience")} value={audience} usual="all" onChange={setAudience} options={[["all", w("everyone")], ["guest", w("guest")], ["user", w("member")]]} />
          <IconSelect icon={PiGlobeHemisphereEastDuotone} label={w("countries")} value={country} usual="" onChange={setCountry} options={[["", w("allCountries")], ...options.countries.map((code) => [code, region(code)])]} />
          <IconSelect icon={PiWrenchDuotone} label={w("tools")} value={tool} usual="" onChange={setTool} options={[["", w("allTools")], ...options.tools]} />
          <button type="button" className="secondary-button adm-icon" title={w("refresh")} aria-label={w("refresh")} onClick={() => setStamp((n) => n + 1)}><PiArrowClockwiseBold aria-hidden="true" /></button>
        </div>,
        corner,
      )}

      {tab === "logs" && filters && <Logs w={w} filters={filters} number={number} when={when} region={region} duration={duration} stamp={stamp} />}

      {tab !== "logs" && !data && <Loader />}

      {tab === "overview" && data && (
        <>
          {/* The map on the left, the numbers beside it; one under the other on narrow screens. */}
          <div className="an-top">
          <Card title={w("map")} w={w} table={tableOf(rowsOf(data.countries, (row) => region(row.country_code)), w("countries"))}>
            <WorldMap rows={data.countries} w={w} number={number} region={region} />
          </Card>
          <dl className="an-stats an-stats-big">
            {STATS.map(([key, Icon]) => (
              <div key={key} className="adm-stat" data-live={key === "online" ? "" : undefined}>
                <Icon className="an-stat-icon" aria-hidden="true" />
                <dt>{w(key)}</dt>
                <dd>{key === "avg" ? duration(totals.avg_duration) : number(totals[key])}</dd>
              </div>
            ))}
          </dl>
          </div>
          <div className="an-grid">
            <Card title={w(`usage_${data.unit}`)} w={w} legend wide table={tableOf(over(), w("time"))}><Columns rows={over()} w={w} number={number} /></Card>
            <Card title={w(`visitors_${data.unit}`)} w={w} wide table={{ head: [w("time"), w("visitors")], rows: over().map((row) => [row.label, number(row.visitors)]) }}><Columns rows={over()} w={w} number={number} single /></Card>
            <Activity data={data} from={data.from} to={data.to} w={w} locale={locale} number={number} />
            <Card title={w("heat")} w={w} wide><Heatmap cells={heat()} dayNames={dayNames} w={w} number={number} /></Card>
            <Card title={w("top")} w={w} legend table={tableOf(toolBars(8), w("tool"))}><Bars rows={toolBars(8)} w={w} number={number} /></Card>
            {bars(w("countries"), data.countries.slice(0, 8), (row) => region(row.country_code))}
          </div>
        </>
      )}

      {tab === "tools" && data && (
        <div className="an-grid">
          <Card title={w("top")} w={w} legend wide table={tableOf(toolBars(40), w("tool"))}><Bars rows={toolBars(40)} w={w} number={number} /></Card>
          <Definitions w={w} number={number} when={when} stamp={stamp} onChanged={() => setStamp((n) => n + 1)} />
        </div>
      )}

      {tab === "geography" && data && (
        <>
          <p className="an-hint">{w("geoNote")}</p>
          <div className="an-grid">
            <Card title={w("map")} w={w} wide table={tableOf(rowsOf(data.countries, (row) => region(row.country_code)), w("countries"))}>
              <WorldMap rows={data.countries} w={w} number={number} region={region} />
            </Card>
            {bars(w("countries"), data.countries, (row) => region(row.country_code))}
            {bars(w("cities"), data.cities, (row) => `${row.city ?? w("unknown")} · ${region(row.country_code)}`)}
          </div>
        </>
      )}

      {tab === "audience" && data && (
        <div className="an-grid">
          {filters && <UserTools w={w} filters={filters} range={range} number={number} locale={locale} stamp={stamp} download={downloadCsv} />}
          {split && (
            <section className="an-card" data-wide="">
              <header><h2>{w("compare")}</h2></header>
              <div className="an-scroll">
                <table className="adm-table">
                  <thead><tr><th>{w("measure")}</th><th>{w("guest")}</th><th>{w("member")}</th></tr></thead>
                  <tbody>
                    {compareKeys.map((key) => (
                      <tr key={key}>
                        <td>{w(key === "avg_duration" ? "avg" : key)}</td>
                        {["guest", "member"].map((series) => <td key={series}>{key === "avg_duration" ? duration(split[series][key]) : number(split[series][key])}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {bars(w("devices"), data.devices, (row) => row.device ?? w("unknown"))}
          {bars(w("browsers"), data.browsers, (row) => row.browser ?? w("unknown"))}
          {bars(w("systems"), data.systems, (row) => row.os ?? w("unknown"))}
          {bars(w("languages"), data.languages, (row) => row.langcode ?? w("unknown"))}
          {bars(w("referrers"), data.referrers, (row) => row.referrer ?? w("direct"))}
        </div>
      )}
    </div>
  );
}
