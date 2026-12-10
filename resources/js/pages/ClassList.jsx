import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  PiArrowRightBold, PiCheckBold, PiLockSimpleDuotone, PiMagnifyingGlassBold, PiPencilSimpleBold, PiPlusBold,
  PiNotePencilBold, PiPresentationChartDuotone, PiTrashDuotone, PiUserPlusBold, PiUsersThreeDuotone,
} from "react-icons/pi";
import ConfirmDialog from "../components/ConfirmDialog";
import Modal from "../components/Modal";
import GoPro from "../components/GoPro";
import { useI18n } from "../i18n";
import { accountsEnabled, limitsEnabled, useAccount, usePlan } from "../account";
import { parseNames, splitStudent, useRoster } from "../hooks/useClassList";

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
  const [naming, setNaming] = useState(null); // { id?, name }: the new-class or rename window

  const label = (item) => item.name || t("classes.default", { n: roster.classes.indexOf(item) + 1 });
  const students = useMemo(() => roster.classes.flatMap((item) => parseNames(item.names).map((line, index) => ({
    classId: item.id, className: item.name || t("classes.default", { n: roster.classes.indexOf(item) + 1 }), index, ...splitStudent(line),
  }))), [roster.classes, t]);
  const query = search.trim().toLocaleLowerCase(lang);
  const rows = students.filter((row) => (!shown || row.classId === shown.id)
    && (!query || row.name.toLocaleLowerCase(lang).includes(query) || row.no.startsWith(query)));
  useEffect(() => setSearch(""), [shown?.id]);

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
      <div className="st-bar">
        <label className="st-class">
          <span className="sr-only">{t("classes.choose")}</span>
          <select className="language-select" value={shown?.id ?? ""} onChange={(event) => show(event.target.value)}>
            <option value="">{t("classes.all")} ({students.length})</option>
            {roster.classes.map((item) => (
              <option key={item.id} value={item.id}>{label(item)} ({parseNames(item.names).length})</option>
            ))}
          </select>
        </label>
        <label className="st-search">
          <PiMagnifyingGlassBold aria-hidden="true" />
          <input type="text" inputMode="search" className="tool-input w-full" placeholder={t("classes.search")} aria-label={t("classes.search")}
            value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        {shown && (
          <div className="st-class-actions">
            {onBoard ? (
              <span className="cl-on-board"><PiPresentationChartDuotone aria-hidden="true" />{t("classes.inUse")}</span>
            ) : (
              <button type="button" className="secondary-button" onClick={() => roster.use(shown.id)}>
                <PiPresentationChartDuotone aria-hidden="true" />{t("classes.use")}
              </button>
            )}
            <Link to={`/class/bulk/${shown.id}`} className="secondary-button">
              <PiNotePencilBold aria-hidden="true" />{t("classes.bulkEdit")}
            </Link>
            <button type="button" className="secondary-button st-icon" title={t("classes.rename")} aria-label={t("classes.rename")}
              onClick={() => setNaming({ id: shown.id, name: shown.name })}>
              <PiPencilSimpleBold aria-hidden="true" />
            </button>
            <button type="button" className="secondary-button st-icon cl-delete" title={t("classes.delete")} aria-label={t("classes.delete")}
              onClick={() => setRemovingClass(true)}>
              <PiTrashDuotone aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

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
                <th className="st-no">{t("classes.number")}</th>
                <th>{t("classes.fullName")}</th>
                {!shown && <th>{t("classes.choose")}</th>}
                <th><span className="sr-only">{t("classes.editStudent")}</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={4} className="st-none">{t("classes.none")}</td></tr>}
              {rows.map((row) => {
                const edit = `/class/edit/${row.classId}/${row.index}`;
                return (
                  <tr key={`${row.classId}-${row.index}`} onClick={(event) => { if (!event.target.closest("a, button")) navigate(edit); }}>
                    <td className="st-no">{row.no || "–"}</td>
                    <td className="st-name">{row.name}</td>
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
          <p className="st-foot">{rows.length === 1 ? t("names.countOne") : t("names.count", { n: rows.length })}</p>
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
