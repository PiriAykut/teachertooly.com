import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PiArrowLeftBold, PiCheckBold, PiDownloadSimpleBold, PiFileXlsDuotone, PiTrashDuotone, PiUserGearBold, PiUserPlusBold } from "react-icons/pi";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/ConfirmDialog";
import GoPro from "../components/GoPro";
import { useI18n } from "../i18n";
import { accountsEnabled, limitsEnabled, useAccount, usePlan } from "../account";
import { joinStudent, parseNames, splitStudent, useRoster } from "../hooks/useClassList";
import { classTemplate, downloadXlsx, readClassFile } from "../utils/classFile";

// One student, on a page of its own: its class, school number and name. /class/add makes a
// new one (and stays, ready for the next); /class/edit/<class>/<row> changes one. The
// "add" page can also take a whole class from an Excel file. Back goes to Öğrencilerim
// (ClassList), showing the class the student is in.
export default function StudentEdit() {
  const { t, lang } = useI18n();
  const { user } = useAccount();
  const { isPro, limits } = usePlan();
  const roster = useRoster();
  const navigate = useNavigate();
  const { classId: editClass, index: editIndex } = useParams();
  const [params] = useSearchParams();
  const editing = editClass !== undefined;
  const original = editing ? roster.classes.find((item) => item.id === editClass) : null;
  const line = original ? parseNames(original.names)[Number(editIndex)] : undefined;
  const start = line === undefined ? { no: "", name: "" } : splitStudent(line);

  const firstClass = editing ? editClass : (roster.classes.find((item) => item.id === params.get("class")) ?? roster.active ?? roster.classes[0])?.id ?? "";
  const [classId, setClassId] = useState(firstClass);
  const [no, setNo] = useState(start.no);
  const [name, setName] = useState(start.name);
  // With no class yet, the first one is made with the first student; it gets this name.
  const [newClass, setNewClass] = useState("");
  const [problem, setProblem] = useState(null);
  const [removing, setRemoving] = useState(false);
  // Many students at once, one to a line, as the class list used to be written.
  const [bulk, setBulk] = useState("");
  const nameRef = useRef(null);
  const picker = useRef(null);
  useEffect(() => { if (!classId && roster.classes[0]) setClassId(roster.classes[0].id); }, [classId, roster.classes]);

  if (!accountsEnabled || !user) return <Navigate to="/class" replace />;
  // A row that is not there any more (deleted elsewhere, synced from another device).
  if (editing && line === undefined) return <Navigate to="/class" replace />;

  const label = (item) => item.name || t("classes.default", { n: roster.classes.indexOf(item) + 1 });
  const target = roster.classes.find((item) => item.id === classId) ?? null;
  const back = `/class${(target ?? original) ? `?class=${(target ?? original).id}` : ""}`;
  const maxClasses = limitsEnabled && !isPro ? limits.class_lists ?? 1 : null;

  const submit = (event) => {
    event.preventDefault();
    const student = { no, name: name.trim() };
    if (!student.name) { setProblem("classes.nameNeeded"); nameRef.current?.focus(); return; }
    if (!target) {
      // The very first class, made together with its first student.
      const id = roster.add(newClass.trim() || t("classes.default", { n: 1 }), joinStudent(student));
      toast.success(t("classes.added", { name: student.name }));
      navigate(`/class?class=${id}`);
      return;
    }
    const lines = parseNames(target.names);
    const taken = student.no && lines.some((other, i) => splitStudent(other).no === student.no && !(editing && target.id === editClass && i === Number(editIndex)));
    if (taken) { setProblem("classes.numberTaken"); return; }
    setProblem(null);
    if (!editing) {
      roster.apply({ [target.id]: { names: [...lines, joinStudent(student)].join("\n") } });
      toast.success(t("classes.added", { name: student.name }));
      // Ready for the next student of the same class.
      setNo("");
      setName("");
      nameRef.current?.focus();
      return;
    }
    if (target.id === editClass) {
      lines[Number(editIndex)] = joinStudent(student);
      roster.apply({ [target.id]: { names: lines.join("\n") } });
    } else {
      // Moved to another class: out of the old one, onto the end of the new one, in one step.
      roster.apply({
        [editClass]: { names: parseNames(original.names).filter((_, i) => i !== Number(editIndex)).join("\n") },
        [target.id]: { names: [...lines, joinStudent(student)].join("\n") },
      });
    }
    toast.success(t("classes.saved"));
    navigate(back);
  };

  // A whole class from a file: its students go onto the end of the chosen class at once.
  const importFile = async (event) => {
    const file = event.target.files[0];
    event.target.value = ""; // the same file can be picked again
    if (!file || !target) return;
    try {
      const found = await readClassFile(file);
      if (!found.length) { toast.error(t("classes.importNone")); return; }
      const lines = parseNames(target.names);
      const have = new Set(lines);
      const fresh = found.filter((one) => !have.has(one));
      roster.apply({ [target.id]: { names: [...lines, ...fresh].join("\n") } });
      toast.success(t("classes.importedNow", { n: fresh.length, name: label(target) }), { duration: 6000 });
    } catch (error) {
      toast.error(t(error.message === "old" ? "classes.importOld" : "classes.importBad"), { duration: 8000 });
    }
  };
  // Every line a student ("number name" or just the name); tabs from Excel's columns count as
  // spaces. Lines already in the class, and numbers it already has, are left out.
  const bulkLines = bulk.split(/\r?\n/).map((one) => one.replace(/\s+/g, " ").trim()).filter(Boolean);
  const addBulk = () => {
    if (!bulkLines.length) return;
    if (!target) {
      const id = roster.add(newClass.trim() || t("classes.default", { n: 1 }), bulkLines.map((one) => joinStudent(splitStudent(one))).join("\n"));
      toast.success(t("classes.importedNow", { n: bulkLines.length, name: newClass.trim() || t("classes.default", { n: 1 }) }));
      navigate(`/class?class=${id}`);
      return;
    }
    const lines = parseNames(target.names);
    const names = new Set(lines.map((one) => one.toLocaleLowerCase(lang)));
    const numbers = new Set(lines.map((one) => splitStudent(one).no).filter(Boolean));
    const fresh = [];
    for (const one of bulkLines) {
      const student = splitStudent(one);
      const text = joinStudent(student);
      if (names.has(text.toLocaleLowerCase(lang)) || (student.no && numbers.has(student.no))) continue;
      names.add(text.toLocaleLowerCase(lang));
      if (student.no) numbers.add(student.no);
      fresh.push(text);
    }
    if (fresh.length) roster.apply({ [target.id]: { names: [...lines, ...fresh].join("\n") } });
    toast.success(t("classes.importedNow", { n: fresh.length, name: label(target) }), { duration: 6000 });
    if (fresh.length < bulkLines.length) toast(t("classes.skipped", { n: bulkLines.length - fresh.length }), { duration: 8000 });
    setBulk("");
  };
  // The example under the box: the page language's sample names, with school numbers.
  const bulkExample = t("names.placeholder").split("\n").map((one, i) => `${112 + i * 3} ${one}`).join("\n");
  const downloadTemplate = async () => {
    const { name: fileName, bytes } = await classTemplate(lang);
    downloadXlsx(fileName, bytes);
  };
  const title = t(editing ? "classes.editStudent" : "classes.addStudent");

  return (
    <div>
      <Helmet>
        <title>{`${title} | TeacherTooly`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <Link to={back} className="auth-link st-back">
        <PiArrowLeftBold className="rtl-flip" aria-hidden="true" />
        {t("classes.title")}
      </Link>
      <header className="adm-head">
        {editing ? <PiUserGearBold aria-hidden="true" /> : <PiUserPlusBold aria-hidden="true" />}
        <div className="min-w-0 flex-1">
          <h1>{title}</h1>
          {editing && <p>{start.no ? `${start.no} · ${start.name}` : start.name}</p>}
        </div>
      </header>

      {/* On a wide screen: one student on the left, many at once on the right. */}
      <div className={editing ? undefined : "st-columns"}>
      <form className="pf-card st-form" onSubmit={submit} noValidate>
        {roster.classes.length ? (
          <label className="auth-field">
            <span className="field-label">{t("classes.choose")}</span>
            <select className="language-select w-full" value={classId} onChange={(event) => setClassId(event.target.value)}>
              {roster.classes.map((item) => <option key={item.id} value={item.id}>{label(item)}</option>)}
            </select>
          </label>
        ) : (
          <label className="auth-field">
            <span className="field-label">{t("classes.name")}</span>
            <input className="tool-input w-full" type="text" maxLength={60} value={newClass} placeholder={t("classes.default", { n: 1 })}
              onChange={(event) => setNewClass(event.target.value)} />
          </label>
        )}
        <div className="st-fields">
          <label className="auth-field st-field-no">
            <span className="field-label">{t("classes.number")}</span>
            <input className="tool-input w-full" type="text" inputMode="numeric" maxLength={12} autoComplete="off" value={no}
              aria-invalid={problem === "classes.numberTaken" || undefined}
              onChange={(event) => { setNo(event.target.value.replace(/\D/g, "")); if (problem === "classes.numberTaken") setProblem(null); }} />
          </label>
          <label className="auth-field st-field-name">
            <span className="field-label">{t("classes.fullName")}</span>
            <input ref={nameRef} className="tool-input w-full" type="text" maxLength={100} autoComplete="off" spellCheck={false} autoFocus={!editing}
              value={name} aria-invalid={problem === "classes.nameNeeded" || undefined}
              onChange={(event) => { setName(event.target.value); if (problem === "classes.nameNeeded") setProblem(null); }} />
          </label>
        </div>
        {problem && <p className="tool-error" role="alert">{t(problem, { class: target ? label(target) : "" })}</p>}
        <div className="cl-actions">
          <button className="primary-button">
            {editing ? <PiCheckBold aria-hidden="true" /> : <PiUserPlusBold aria-hidden="true" />}
            {editing ? t("classes.save") : t("classes.addStudent")}
          </button>
          <Link to={back} className="secondary-button">{t(editing ? "settings.cancel" : "classes.done")}</Link>
          <span className="flex-1" />
          {editing && (
            <button type="button" className="secondary-button cl-delete" title={t("classes.deleteStudent")} aria-label={t("classes.deleteStudent")} onClick={() => setRemoving(true)}>
              <PiTrashDuotone aria-hidden="true" />
            </button>
          )}
        </div>
      </form>

      {!editing && (
        <section className="pf-card st-bulk">
          <h2>{t("classes.bulk")}</h2>
          <label className="tool-stack">
            <span className="flex items-baseline justify-between gap-2">
              <span className="field-label">{t("classes.bulkText", { name: target ? label(target) : newClass.trim() || t("classes.default", { n: 1 }) })}</span>
              {bulkLines.length > 0 && <span className="cl-count">{bulkLines.length === 1 ? t("names.countOne") : t("names.count", { n: bulkLines.length })}</span>}
            </span>
            <textarea className="tool-input cl-names w-full" placeholder={bulkExample} spellCheck={false}
              value={bulk} onChange={(event) => setBulk(event.target.value)} />
          </label>
          <p className="tool-hint">{t("classes.bulkHint")}</p>
          <div className="cl-actions">
            <button type="button" className="primary-button" disabled={!bulkLines.length} onClick={addBulk}>
              <PiUserPlusBold aria-hidden="true" />
              {t("classes.addAll")}
            </button>
          </div>
          <p className="tool-hint mt-2">{t("classes.importHint")}</p>
          <div className={target ? "cl-import" : "hidden"}>
            <input ref={picker} type="file" hidden accept=".xlsx,.xls,.csv" onChange={importFile} />
            <button type="button" className="secondary-button" onClick={() => picker.current.click()}>
              <PiFileXlsDuotone aria-hidden="true" />
              {t("classes.import")}
            </button>
            <button type="button" className="auth-link cl-template" onClick={() => downloadTemplate().catch(() => toast.error(t("acct.error")))}>
              <PiDownloadSimpleBold aria-hidden="true" />
              {t("classes.template")}
            </button>
          </div>
        </section>
      )}
      </div>
      {!editing && maxClasses !== null && roster.classes.length >= maxClasses && (
        <div className="cl-limit mt-4">
          <p>{t("classes.limit", { n: maxClasses })}</p>
          <GoPro />
        </div>
      )}

      <ConfirmDialog open={removing} title={t("classes.deleteStudent")}
        message={t("classes.deleteStudentConfirm", { name: start.name })}
        confirmLabel={t("classes.deleteStudent")} cancelLabel={t("settings.cancel")}
        onCancel={() => setRemoving(false)}
        onConfirm={() => {
          setRemoving(false);
          roster.apply({ [editClass]: { names: parseNames(original.names).filter((_, i) => i !== Number(editIndex)).join("\n") } });
          navigate(back);
        }} />
    </div>
  );
}
