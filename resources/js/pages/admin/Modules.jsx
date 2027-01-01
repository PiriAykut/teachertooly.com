import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { PiMagnifyingGlassBold } from "react-icons/pi";
import ConfirmDialog from "../../components/ConfirmDialog";
import { useI18n } from "../../i18n";
import { infoOf, moduleLook, MODULES, moduleOf, ownGroups, unfinished } from "../../modules/registry";
import { api } from "./api";
import Loader from "./Loader";

// Which modules and tools the site shows. A module that is off hides its tools and leaves their
// own switches as they are. Every change is noted with who made it.
const words = {
  tr: {
    title: "TeacherTooly Modülleri Ve Araçları", lead: "Kapatılan modül ya da araç menülerde, aramada, sayfalarda ve eşleşen cihazlarda görünmez; öğretmenlerin kayıtlı çalışmaları silinmez. Değişiklik açık sayfalara en geç bir dakika içinde ulaşır.",
    on: "Açık", off: "Kapalı", search: "Araç Ara", all: "Hepsi", onlyOff: "Yalnızca Kapalılar", unfinished: "Tamamlanmadı", hidden: "Modül kapalı olduğu için görünmüyor", count: "{on} / {all} araç açık",
    openAll: "Görünenleri Aç", closeAll: "Görünenleri Kapat", closeModule: "{name} kapatılsın mı?", closeModuleText: "{n} aracıyla birlikte bütün öğretmenlerden gizlenir. Kayıtlı çalışmalar durur; yeniden açınca geri gelir.",
    bulk: "{n} araç değişsin mi?", bulkOn: "Listede görünen {n} araç açılır.", bulkOff: "Listede görünen {n} araç bütün öğretmenlerden gizlenir.", yes: "Devam Et", no: "Vazgeç", none: "Aramaya uyan araç yok.",
    log: "Değişiklik Geçmişi", when: "Zaman", who: "Yönetici", what: "Modül Ya Da Araç", change: "Değişiklik", noLog: "Henüz değişiklik yapılmadı.", saved: "Kaydedildi", failed: "İşlem yapılamadı. Yeniden deneyin.", toolCell: "Araç", group: "Grup", state: "Durum", tableOf: "{name} araçları", module: "Modül",
  },
  en: {
    title: "TeacherTooly Modules And Tools", lead: "A module or tool that is off is gone from menus, search, pages and paired devices; teachers' saved work is not deleted. Open pages learn of a change within a minute.",
    on: "On", off: "Off", search: "Search Tools", all: "All", onlyOff: "Only Off", unfinished: "Unfinished", hidden: "Hidden because its module is off", count: "{on} of {all} tools on",
    openAll: "Switch Listed On", closeAll: "Switch Listed Off", closeModule: "Switch {name} off?", closeModuleText: "It is hidden from every teacher with its {n} tools. Saved work stays and is back when you switch it on again.",
    bulk: "Change {n} tools?", bulkOn: "The {n} listed tools are switched on.", bulkOff: "The {n} listed tools are hidden from every teacher.", yes: "Continue", no: "Cancel", none: "No tool matches.",
    log: "Change History", when: "Time", who: "Admin", what: "Module Or Tool", change: "Change", noLog: "Nothing has been changed yet.", saved: "Saved", failed: "That didn't work. Try again.", toolCell: "Tool", group: "Group", state: "State", tableOf: "Tools of {name}", module: "Module",
  },
};

export default function Modules() {
  const { lang, locale, t } = useI18n();
  const w = (key, vars = {}) => (words[lang] ?? words.en)[key].replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "");
  const [data, setData] = useState(null);
  const [query, setQuery] = useState("");
  const [onlyOff, setOnlyOff] = useState(false);
  const [module, setModule] = useState("all");
  const [ask, setAsk] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/admin/modules").then(setData).catch(() => toast.error((words[lang] ?? words.en).failed));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Board items have their names with the toolbar's.
  const nameOf = useMemo(() => (id) => {
    for (const key of [id === "traffic" ? "dock.trafficLight" : `tool.${id}`, `dock.${id}`]) {
      const text = t(key);
      if (text !== key) return text;
    }
    return id;
  }, [t]);
  const change = async (targets, enabled) => {
    setBusy(true);
    try {
      setData(await api("/admin/modules_switch", { targets, enabled }));
      toast.success(w("saved"));
    } catch {
      toast.error(w("failed"));
    }
    setBusy(false);
  };
  if (!data) return <Loader />;

  const off = new Set(data.off);
  const needle = query.trim().toLocaleLowerCase(locale);
  const groupName = (id) => { const own = t(`toolgroup.${id}`); return own === `toolgroup.${id}` ? t(`about.section.${id}`) : own; };
  const list = MODULES.filter((id) => module === "all" || id === module).map((id) => ({
    id, rows: ownGroups(id).flatMap((group) => group.ids.map((tool) => ({ tool, group: group.id }))).filter(({ tool }) => (!onlyOff || off.has(tool)) && (!needle || `${nameOf(tool)} ${tool}`.toLocaleLowerCase(locale).includes(needle))),
  }));
  const listed = list.flatMap(({ rows }) => rows.map(({ tool }) => tool));
  const bulk = (enabled) => {
    const targets = listed.filter((tool) => off.has(tool) === enabled);
    if (targets.length) setAsk({ title: w("bulk", { n: targets.length }), text: w(enabled ? "bulkOn" : "bulkOff", { n: targets.length }), run: () => change(targets.map((tool) => `tool:${tool}`), enabled) });
  };
  const size = (id) => ownGroups(id).reduce((sum, group) => sum + group.ids.length, 0);
  const openOf = (id) => ownGroups(id).reduce((sum, group) => sum + group.ids.filter((tool) => !off.has(tool)).length, 0);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" });
  const targetName = (target) => {
    const [kind, id] = target.split(":");
    return kind === "module" ? t(`module.${id}`) : nameOf(id);
  };
  return (
    <section className="mt-4">
      <h2 className="mb-1 text-lg font-semibold text-slate-950">{w("title")}</h2>
      <p className="mb-4 max-w-3xl text-sm text-slate-500">{w("lead")}</p>
      <div className="adm-modules">
        {MODULES.map((id) => (
          <div key={id} className="surface rounded-2xl p-4" style={{ borderInlineStart: `5px solid ${moduleLook[id].color}` }}>
            <b className="block text-slate-950">{t(`module.${id}`)}</b>
            <p className="text-sm text-slate-500">{w("count", { on: openOf(id), all: size(id) })}</p>
            <button type="button" role="switch" className="adm-switch mt-2" aria-checked={data.modules[id]} aria-label={t(`module.${id}`)} disabled={busy}
              onClick={() => (data.modules[id] ? setAsk({ title: w("closeModule", { name: t(`module.${id}`) }), text: w("closeModuleText", { n: size(id) }), run: () => change([`module:${id}`], false) }) : change([`module:${id}`], true))}>
              <i aria-hidden="true" />{w(data.modules[id] ? "on" : "off")}
            </button>
          </div>
        ))}
      </div>
      <div className="adm-modules-bar">
        <label className="relative flex-1"><span className="sr-only">{w("search")}</span><PiMagnifyingGlassBold className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input type="search" className="tool-input w-full ps-10" placeholder={w("search")} value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <div className="adm-seg" role="group" aria-label={w("module")}>{["all", ...MODULES].map((id) => <button key={id} type="button" aria-pressed={module === id} onClick={() => setModule(id)}>{id === "all" ? w("all") : t(`module.short.${id}`)}</button>)}</div>
        <div className="adm-chips"><button type="button" aria-pressed={onlyOff} onClick={() => setOnlyOff(!onlyOff)}>{w("onlyOff")}</button></div>
        <button type="button" className="secondary-button" disabled={busy || !listed.some((tool) => off.has(tool))} onClick={() => bulk(true)}>{w("openAll")}</button>
        <button type="button" className="secondary-button" disabled={busy || !listed.some((tool) => !off.has(tool))} onClick={() => bulk(false)}>{w("closeAll")}</button>
      </div>
      {!listed.length && <p className="py-6 text-center text-slate-500">{w("none")}</p>}
      {list.map(({ id, rows }) => rows.length > 0 && (
        <div key={id} className="mt-5">
          <h3 className="mb-2 font-semibold" style={{ color: moduleLook[id].color }}>{t(`module.${id}`)}</h3>
          <div className="adm-table-wrap">
            <table className="adm-table" aria-label={w("tableOf", { name: t(`module.${id}`) })}>
              <thead><tr><th>{w("toolCell")}</th><th>{w("group")}</th><th>{w("state")}</th></tr></thead>
              <tbody>
                {rows.map(({ tool, group }) => {
                  const Icon = infoOf(tool)?.Icon;
                  return (
                    <tr key={tool}>
                      <td><span className="inline-flex items-center gap-2 font-semibold">{Icon && <Icon size={22} aria-hidden="true" />}{nameOf(tool)}{unfinished.has(tool) && <small className="text-amber-700">{w("unfinished")}</small>}</span></td>
                      <td>{groupName(group)}</td>
                      <td>
                        <button type="button" role="switch" className="adm-switch" aria-checked={!off.has(tool)} aria-label={nameOf(tool)} disabled={busy} onClick={() => change([`tool:${tool}`], off.has(tool))}><i aria-hidden="true" />{w(off.has(tool) ? "off" : "on")}</button>
                        {!data.modules[moduleOf(tool)] && <small className="ms-2 text-slate-500">{w("hidden")}</small>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      <h3 className="mb-2 mt-8 font-semibold text-slate-950">{w("log")}</h3>
      {!data.log.length ? <p className="text-slate-500">{w("noLog")}</p> : (
        <div className="adm-table-wrap">
          <table className="adm-table" aria-label={w("log")}>
            <thead><tr><th>{w("when")}</th><th>{w("who")}</th><th>{w("what")}</th><th>{w("change")}</th></tr></thead>
            <tbody>{data.log.map((row) => <tr key={row.id}><td>{date.format(new Date(row.date))}</td><td dir="ltr">{row.email}</td><td>{targetName(row.target)}</td><td>{w(row.old ? "on" : "off")} → <b>{w(row.new ? "on" : "off")}</b></td></tr>)}</tbody>
          </table>
        </div>
      )}
      <ConfirmDialog open={Boolean(ask)} title={ask?.title ?? ""} message={ask?.text ?? ""} confirmLabel={w("yes")} cancelLabel={w("no")} onCancel={() => setAsk(null)} onConfirm={() => { const { run } = ask; setAsk(null); run(); }} />
    </section>
  );
}
