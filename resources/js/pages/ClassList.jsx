import { useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  PiArrowRightBold, PiCheckBold, PiLockSimpleDuotone, PiMagnifyingGlassBold, PiPencilSimpleBold, PiPlusBold,
  PiArrowDownBold, PiArrowUpBold, PiCaretDownBold, PiFileXlsDuotone, PiXBold, PiNotePencilBold, PiPresentationChartDuotone, PiTrashDuotone, PiUserPlusBold, PiUsersThreeDuotone,
} from "react-icons/pi";
import ConfirmDialog from "../components/ConfirmDialog";
import Modal from "../components/Modal";
import GoPro from "../components/GoPro";
import { useI18n } from "../i18n";
import { accountsEnabled, limitsEnabled, useAccount, usePlan } from "../account";
import { parseNames, splitStudent, useRoster } from "../hooks/useClassList";
import { downloadXlsx, studentTitles, xlsxBytes } from "../utils/classFile";

// Öğrencilerim: every student of the signed-in teacher, in one table (school number, name,
// class), narrowed by class or by a search. Adding and changing a student is a page of its
// own (StudentEdit). The class chosen here can be renamed, deleted or put on the board,
// whose tools (Name Picker, Group Maker, the seating plan) start from it. Kept on this device
// for this account, and synced with it; see useClassList.
export default function ClassList() {
  const { t, lang } = useI18n();
  const { user } = useAccount();
  const { isPro, limits } = usePlan();
  const roster = useRoster();
  const navigate = useNavigate();
  // The class shown is kept in the address (?class=…), so "back" from a student returns here.
  const [params, setParams] = useSearchParams();
  const shown = roster.classes.find((item) => item.id === params.get("class")) ?? null;
  const show = (id) => setParams(id ? { class: id } : {}, { replace: true });
  const [search, setSearch] = useState("");
  const [removing, setRemoving] = useState(null); // a student: { classId, index, label }
  const [removingClass, setRemovingClass] = useState(false);
  const [naming, setNaming] = useState(null);
  // The chosen class's own actions, kept in one menu so the bar stays calm.
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const away = (event) => { if (!menuRef.current?.contains(event.target)) setMenuOpen(false); };
    const key = (event) => { if (event.key === "Escape") setMenuOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [menuOpen]); // { id?, name }: the new-class or rename window

  const label = (item) => item.name || t("classes.default", { n: roster.classes.indexOf(item) + 1 });
  const students = useMemo(() => roster.classes.flatMap((item) => parseNames(item.names).map((line, index) => ({
    classId: item.id, className: item.name || t("classes.default", { n: roster.classes.indexOf(item) + 1 }), index, ...splitStudent(line),
  }))), [roster.classes, t]);
  const query = search.trim().toLocaleLowerCase(lang);
  // Column order: { by: "no" | "name" | "class", up }; none keeps each class's own order.
  const [order, setOrder] = useState(null);
  const compare = {
    no: (a, b) => Number(a.no) - Number(b.no),
    name: (a, b) => a.name.localeCompare(b.name, lang, { sensitivity: "base" }),
    class: (a, b) => a.className.localeCompare(b.className, lang, { numeric: true }) || a.index - b.index,
  };
  const rows = students.filter((row) => (!shown || row.classId === shown.id)
    && (!query || row.name.toLocaleLowerCase(lang).includes(query) || row.no.startsWith(query)));
  // Students without a school number stay at the end, whichever way the numbers run.
  if (order) rows.sort((a, b) => (order.by === "no" && (a.no === "") !== (b.no === "") ? (a.no === "" ? 1 : -1) : compare[order.by](a, b) * (order.up ? 1 : -1)));
  useEffect(() => setSearch(""), [shown?.id]);
  // Students ticked for the Excel file, by "class-row". Emptied whenever the lists change,
  // since a row's place may then belong to someone else.
  const [picked, setPicked] = useState(() => new Set());
  const keyOf = (row) => `${row.classId}-${row.index}`;
  useEffect(() => setPicked(new Set()), [roster.classes, shown?.id]);
  const allPicked = rows.length > 0 && rows.every((row) => picked.has(keyOf(row)));
  const somePicked = rows.some((row) => picked.has(keyOf(row)));
  const allBox = useRef(null);
  useEffect(() => { if (allBox.current) allBox.current.indeterminate = somePicked && !allPicked; });
  const pick = (row) => setPicked((now) => {
    const next = new Set(now);
    if (next.has(keyOf(row))) next.delete(keyOf(row));
    else next.add(keyOf(row));
    return next;
  });
  const pickAll = () => setPicked(allPicked ? new Set() : new Set(rows.map(keyOf)));
  // The ticked students, or with none ticked every student shown. The file has the same
  // titles as the class template, so it can be uploaded into a class again.
  const exportRows = async () => {
    const chosen = somePicked ? rows.filter((row) => picked.has(keyOf(row))) : rows;
    const [numberTitle, nameTitle] = studentTitles(lang);
    const table = [[numberTitle, nameTitle, t("classes.choose")], ...chosen.map((row) => [
      // A number stays a number in Excel, unless a leading zero would be lost.
      row.no && !row.no.startsWith("0") ? Number(row.no) : row.no, row.name, row.className,
    ])];
    const file = `${t("classes.title")}${shown ? ` ${label(shown)}` : ""}`.replace(/[^\p{L}\p{N} _-]+/gu, "").trim() || "students";
    downloadXlsx(`${file}.xlsx`, await xlsxBytes(table, [16, 36, 16]));
  };

  // A column title that sorts: first press up, second down, third back to the class's order.
  const heading = (by, text, className) => {
    const on = order?.by === by;
    const next = () => setOrder(!on ? { by, up: true } : order.up ? { by, up: false } : null);
    return (
      <th className={className} aria-sort={on ? (order.up ? "ascending" : "descending") : undefined}>
        <button type="button" className="st-sort" data-on={on || undefined} onClick={next} title={t("classes.sortBy", { name: text })}>
          {text}
          {on && (order.up ? <PiArrowUpBold aria-hidden="true" /> : <PiArrowDownBold aria-hidden="true" />)}
        </button>
      </th>
    );
  };

  if (!accountsEnabled) return <Navigate to="/board" replace />;
  if (!user) {
    // Signed out: show what classes are for, and the way to an account.
    return (
      <div>
        <Helmet>
          <title>{`${t("classes.title")} | TeacherTooly`}</title>
          <meta name="robots" content="noindex" />
        </Helmet>
        <header className="adm-head">
          <PiUsersThreeDuotone aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h1>{t("classes.title")}</h1>
            </div>
        </header>
        <section className="pf-card cl-guest">
          <div className="cl-guest-preview" aria-hidden="true">
            {["5-A", "6-B", "7-C"].map((sample, index) => (
              <span key={sample} className="cl-item" aria-current={index === 0 ? "true" : undefined}>
                <span className="cl-item-mark">{sample.charAt(0)}</span>
                <span className="min-w-0 flex-1">
                  <span className="cl-item-name">{sample}</span>
                  <span className="cl-item-count">{t("names.count", { n: [24, 22, 26][index] })}</span>
                </span>
              </span>
            ))}
          </div>
          <div className="cl-guest-text">
            <span className="cl-guest-lock" aria-hidden="true"><PiLockSimpleDuotone /></span>
            <h2>{t("classes.guestTitle")}</h2>
            <p>{t("classes.guestText")}</p>
            <ul className="pf-list">
              {[1, 2, 3].map((n) => <li key={n}><PiCheckBold aria-hidden="true" />{t(`classes.guestPoint${n}`)}</li>)}
            </ul>
            <div className="cl-guest-actions">
              <Link to="/register" className="primary-button">
                {t("auth.register")}
                <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
              </Link>
              <Link to="/login" className="secondary-button">{t("acct.signIn")}</Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const maxClasses = limitsEnabled && !isPro ? limits.class_lists ?? 1 : null;
  const full = maxClasses !== null && roster.classes.length >= maxClasses;
  const onBoard = shown && roster.active?.id === shown.id;
  const saveName = (event) => {
    event.preventDefault();
    const name = naming.name.trim();
    if (naming.id) roster.update(naming.id, { name });
    else show(roster.add(name || t("classes.default", { n: roster.classes.length + 1 })));
    setNaming(null);
  };
  const addLink = `/class/add${shown ? `?class=${shown.id}` : ""}`;

  return (
    <div>
      <Helmet>
        <title>{`${t("classes.title")} | TeacherTooly`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <header className="adm-head">
        <PiUsersThreeDuotone aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h1>{t("classes.title")}</h1>
        </div>
        <div className="st-head-actions">
          <button type="button" className="secondary-button adm-add" disabled={full} onClick={() => setNaming({ name: "" })}>
            <PiPlusBold aria-hidden="true" />{t("classes.add")}
          </button>
          <Link to={addLink} className="primary-button adm-add">
            <PiUserPlusBold aria-hidden="true" />
            {t("classes.addStudent")}
          </Link>
        </div>
      </header>

      {/* Which class: all of them, or one, with what can be done to that class. */}
      {roster.classes.length > 0 && <div className="st-bar">
        <label className="st-class">
          <span className="sr-only">{t("classes.choose")}</span>
          <select className="language-select" value={shown?.id ?? ""} onChange={(event) => show(event.target.value)}>
            <option value="">{t("classes.all")} ({students.length})</option>
            {roster.classes.map((item) => (
              <option key={item.id} value={item.id}>
                {label(item)} ({parseNames(item.names).length}){roster.active?.id === item.id ? ` · ${t("classes.inUse")}` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="st-search">
          <PiMagnifyingGlassBold aria-hidden="true" />
          <input type="text" inputMode="search" className="tool-input w-full" placeholder={t("classes.search")} aria-label={t("classes.search")}
            value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setSearch(""); }} />
          {search && (
            <button type="button" className="st-clear" aria-label={t("classes.clearSearch")} title={t("classes.clearSearch")} onClick={() => setSearch("")}>
              <PiXBold aria-hidden="true" />
            </button>
          )}
        </label>
        {shown && (
          <div className="st-menu" ref={menuRef}>
            <button type="button" className="secondary-button" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
              {t("classes.classMenu")}
              <PiCaretDownBold aria-hidden="true" />
            </button>
            {menuOpen && (
              <div className="st-menu-list" role="menu" onClick={() => setMenuOpen(false)}>
                <button type="button" role="menuitem" disabled={onBoard} onClick={() => roster.use(shown.id)}>
                  <PiPresentationChartDuotone aria-hidden="true" />{t(onBoard ? "classes.inUse" : "classes.use")}
                </button>
                <Link to={`/class/bulk/${shown.id}`} role="menuitem">
                  <PiNotePencilBold aria-hidden="true" />{t("classes.bulkEdit")}
                </Link>
                <button type="button" role="menuitem" onClick={() => setNaming({ id: shown.id, name: shown.name })}>
                  <PiPencilSimpleBold aria-hidden="true" />{t("classes.rename")}
                </button>
                <button type="button" role="menuitem" data-danger="" onClick={() => setRemovingClass(true)}>
                  <PiTrashDuotone aria-hidden="true" />{t("classes.delete")}
                </button>
              </div>
            )}
          </div>
        )}
      </div>}

      {full && (
        <div className="cl-limit">
          <p>{t("classes.limit", { n: maxClasses })}</p>
          <GoPro />
        </div>
      )}

      {students.length === 0 ? (
        <section className="pf-card cl-empty">
          <PiUserPlusBold aria-hidden="true" />
          <p>{t("classes.empty")}</p>
          <Link to={addLink} className="primary-button min-h-12 px-6">
            <PiUserPlusBold aria-hidden="true" />
            {t("classes.addStudent")}
          </Link>
        </section>
      ) : (
        <div className="st-table-wrap">
          <table className="st-table">
            <thead>
              <tr>
                <th className="st-pick">
                  <input ref={allBox} type="checkbox" checked={allPicked} disabled={!rows.length} onChange={pickAll}
                    aria-label={t("classes.selectAll")} title={t("classes.selectAll")} />
                </th>
                {heading("no", t("classes.number"), "st-no")}
                {heading("name", t("classes.fullName"))}
                {!shown && heading("class", t("classes.choose"), "st-in")}
                <th><span className="sr-only">{t("classes.editStudent")}</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={5} className="st-none">{t("classes.none")}</td></tr>}
              {rows.map((row) => {
                const edit = `/class/edit/${row.classId}/${row.index}`;
                return (
                  <tr key={keyOf(row)} data-picked={picked.has(keyOf(row)) || undefined}
                    onClick={(event) => { if (!event.target.closest("a, button, input, .st-pick")) navigate(edit); }}>
                    <td className="st-pick" onClick={() => pick(row)}>
                      <input type="checkbox" checked={picked.has(keyOf(row))} onChange={() => pick(row)} onClick={(event) => event.stopPropagation()}
                        aria-label={t("classes.select", { name: row.name })} />
                    </td>
                    <td className="st-no">{row.no || "–"}</td>
                    <td className="st-name">
                      <span className="st-person">
                        <span className="st-avatar" aria-hidden="true">{row.name.charAt(0).toLocaleUpperCase(lang)}</span>
                        <span className="min-w-0">
                          <span className="st-person-name">{row.name}</span>
                          {/* On a phone the number and class sit under the name. */}
                          <span className="st-sub">{[row.no && `${t("classes.number")} ${row.no}`, !shown && row.className].filter(Boolean).join(" · ")}</span>
                        </span>
                      </span>
                    </td>
                    {!shown && <td className="st-in">{row.className}</td>}
                    <td className="st-actions">
                      <Link to={edit} className="secondary-button st-icon" title={t("classes.editStudent")} aria-label={`${t("classes.editStudent")}: ${row.name}`}>
                        <PiPencilSimpleBold aria-hidden="true" />
                      </Link>
                      <button type="button" className="secondary-button st-icon cl-delete" title={t("classes.deleteStudent")} aria-label={`${t("classes.deleteStudent")}: ${row.name}`}
                        onClick={() => setRemoving({ classId: row.classId, index: row.index, label: row.name })}>
                        <PiTrashDuotone aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="st-foot">
            <span>
              {rows.length === 1 ? t("classes.studentCountOne") : t("classes.studentCount", { n: rows.length })}
              {somePicked && <b className="st-picked"> · {t("classes.selectedCount", { n: rows.filter((row) => picked.has(keyOf(row))).length })}</b>}
            </span>
            <span className="flex-1" />
            {somePicked && <button type="button" className="auth-link" onClick={() => setPicked(new Set())}>{t("classes.clearSelection")}</button>}
            <button type="button" className="secondary-button" disabled={!rows.length} onClick={() => exportRows().catch(() => {})}>
              <PiFileXlsDuotone aria-hidden="true" />
              {somePicked ? t("classes.exportSelected", { n: rows.filter((row) => picked.has(keyOf(row))).length }) : t("classes.export")}
            </button>
          </div>
        </div>
      )}

      {naming && (
        <Modal title={t(naming.id ? "classes.rename" : "classes.newClass")} onClose={() => setNaming(null)}>
          <form className="adm-form" onSubmit={saveName}>
            <label className="auth-field">
              <span className="field-label">{t("classes.name")}</span>
              <input className="tool-input w-full" type="text" maxLength={60} value={naming.name}
                placeholder={t("classes.default", { n: naming.id ? roster.classes.findIndex((item) => item.id === naming.id) + 1 : roster.classes.length + 1 })}
                onChange={(event) => setNaming({ ...naming, name: event.target.value })} />
            </label>
            <div className="adm-dialog-foot">
              <button type="button" className="secondary-button" onClick={() => setNaming(null)}>{t("settings.cancel")}</button>
              <button className="primary-button"><PiCheckBold aria-hidden="true" />{t("classes.save")}</button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog open={Boolean(removing)} title={t("classes.deleteStudent")}
        message={removing ? t("classes.deleteStudentConfirm", { name: removing.label }) : ""}
        confirmLabel={t("classes.deleteStudent")} cancelLabel={t("settings.cancel")}
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          const { classId, index } = removing;
          const item = roster.classes.find((one) => one.id === classId);
          setRemoving(null);
          if (item) roster.apply({ [classId]: { names: parseNames(item.names).filter((_, i) => i !== index).join("\n") } });
        }} />
      <ConfirmDialog open={removingClass} title={t("classes.delete")}
        message={shown ? t("classes.deleteConfirm", { name: label(shown) }) : ""}
        confirmLabel={t("classes.delete")} cancelLabel={t("settings.cancel")}
        onCancel={() => setRemovingClass(false)}
        onConfirm={() => { setRemovingClass(false); roster.remove(shown.id); show(null); }} />
    </div>
  );
}
