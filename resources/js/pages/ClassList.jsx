import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate } from "react-router-dom";
import {
  PiArrowRightBold, PiChalkboardTeacherDuotone, PiFileXlsDuotone, PiCheckBold, PiCheckCircleFill, PiDownloadSimpleBold, PiLockSimpleDuotone, PiPlusBold, PiPresentationChartDuotone, PiTrashDuotone, PiUsersThreeDuotone,
} from "react-icons/pi";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/ConfirmDialog";
import GoPro from "../components/GoPro";
import { useI18n } from "../i18n";
import { accountsEnabled, limitsEnabled, useAccount, usePlan } from "../account";
import { parseNames, useRoster } from "../hooks/useClassList";
import { classTemplate, readClassFile } from "../utils/classFile";

// The signed-in teacher's classes: on one side the classes, on the other the chosen
// class's name and students. The class marked "on the board" is the one the tools
// (Name Picker, Group Maker, the seating plan) start from. Kept on this device for this
// account; see useClassList.
export default function ClassList() {
  const { t, lang } = useI18n();
  const { user } = useAccount();
  const { isPro, limits } = usePlan();
  const roster = useRoster();
  const [chosen, setChosen] = useState(roster.active?.id ?? null);
  const current = roster.classes.find((item) => item.id === chosen) ?? roster.classes[0] ?? null;
  const [name, setName] = useState(current?.name ?? "");
  const [names, setNames] = useState(current?.names ?? "");
  const [removing, setRemoving] = useState(false);
  const picker = useRef(null);
  const currentId = current?.id;
  // Another class chosen: its name and students go into the form.
  useEffect(() => {
    setName(current?.name ?? "");
    setNames(current?.names ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId]);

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
            <p>{t("classes.lead")}</p>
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

  const label = (item, index) => item.name || t("classes.default", { n: index + 1 });
  const maxClasses = limitsEnabled && !isPro ? limits.class_lists ?? 1 : null;
  const full = maxClasses !== null && roster.classes.length >= maxClasses;
  const count = parseNames(names).length;
  const unchanged = Boolean(current) && name === current.name && names === current.names;
  const onBoard = Boolean(current) && roster.active?.id === current.id;
  // The file's students are added under the ones already written; nothing is saved until
  // the teacher presses Save.
  const importFile = async (event) => {
    const file = event.target.files[0];
    event.target.value = ""; // the same file can be picked again
    if (!file) return;
    try {
      const found = await readClassFile(file);
      if (!found.length) return toast.error(t("classes.importNone"));
      const have = new Set(parseNames(names));
      const fresh = found.filter((line) => !have.has(line));
      setNames((old) => [old.trimEnd(), ...fresh].filter(Boolean).join("\n"));
      toast.success(t("classes.imported", { n: fresh.length }), { duration: 6000 });
    } catch (problem) {
      toast.error(t(problem.message === "old" ? "classes.importOld" : "classes.importBad"), { duration: 8000 });
    }
    return undefined;
  };
  const downloadTemplate = async () => {
    const { name: fileName, bytes } = await classTemplate(lang);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  const add = () => setChosen(roster.add(t("classes.default", { n: roster.classes.length + 1 })));
  const save = () => {
    // The class on the board: the board follows what was just saved.
    if (onBoard) roster.use(current.id, { name: name.trim(), names });
    else roster.update(current.id, { name: name.trim(), names });
  };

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
          <p>{t("classes.lead")}</p>
        </div>
        <button type="button" className="primary-button adm-add" disabled={full} onClick={add}>
          <PiPlusBold aria-hidden="true" />
          {t("classes.add")}
        </button>
      </header>

      {full && (
        <div className="cl-limit">
          <p>{t("classes.limit", { n: maxClasses })}</p>
          <GoPro />
        </div>
      )}

      {!current ? (
        <section className="pf-card cl-empty">
          <PiChalkboardTeacherDuotone aria-hidden="true" />
          <p>{t("classes.lead")}</p>
          <button type="button" className="primary-button min-h-12 px-6" onClick={add}>
            <PiPlusBold aria-hidden="true" />
            {t("classes.add")}
          </button>
        </section>
      ) : (
        <div className="cl-grid">
          <nav className="cl-list" aria-label={t("classes.title")}>
            {roster.classes.map((item, index) => (
              <button key={item.id} type="button" className="cl-item" aria-current={item.id === current.id ? "true" : undefined} onClick={() => setChosen(item.id)}>
                <span className="cl-item-mark" aria-hidden="true">{label(item, index).charAt(0).toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="cl-item-name">{label(item, index)}</span>
                  <span className="cl-item-count">{parseNames(item.names).length === 1 ? t("names.countOne") : t("names.count", { n: parseNames(item.names).length })}</span>
                </span>
                {roster.active?.id === item.id && <PiPresentationChartDuotone className="cl-item-board" title={t("classes.inUse")} aria-label={t("classes.inUse")} />}
              </button>
            ))}
          </nav>

          <section className="pf-card">
            <label className="auth-field">
              <span className="field-label">{t("classes.name")}</span>
              <input className="tool-input w-full" type="text" maxLength={60} value={name} placeholder={t("classes.default", { n: roster.classes.indexOf(current) + 1 })}
                onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="tool-stack mt-4">
              <span className="flex items-baseline justify-between gap-2">
                <span className="field-label">{t("classes.students")}</span>
                <span className="cl-count">{count === 1 ? t("names.countOne") : t("names.count", { n: count })}</span>
              </span>
              <textarea className="tool-input cl-names w-full" placeholder={t("names.placeholder")}
                value={names} onChange={(event) => setNames(event.target.value)} />
            </label>
            <div className="cl-import">
              <input ref={picker} type="file" hidden accept=".xlsx,.xls,.csv" onChange={importFile} />
              <button type="button" className="secondary-button" onClick={() => picker.current.click()}>
                <PiFileXlsDuotone aria-hidden="true" />
                {t("classes.import")}
              </button>
              <button type="button" className="auth-link cl-template" onClick={() => downloadTemplate().catch(() => toast.error(t("acct.error")))}>
                <PiDownloadSimpleBold aria-hidden="true" />
                {t("classes.template")}
              </button>
              <p className="tool-hint">{t("classes.importHint")}</p>
            </div>
            <div className="cl-actions">
              <button type="button" className="primary-button" disabled={unchanged} onClick={save}>{t("classes.save")}</button>
              {unchanged && current.names.trim() && <p className="pf-ok" role="status"><PiCheckCircleFill aria-hidden="true" />{t("classes.saved")}</p>}
              <span className="flex-1" />
              {onBoard ? (
                <p className="cl-on-board"><PiPresentationChartDuotone aria-hidden="true" />{t("classes.inUse")}</p>
              ) : (
                <button type="button" className="secondary-button" onClick={() => roster.use(current.id, { name: name.trim(), names })}>
                  <PiPresentationChartDuotone aria-hidden="true" />
                  {t("classes.use")}
                </button>
              )}
              <button type="button" className="secondary-button cl-delete" title={t("classes.delete")} aria-label={t("classes.delete")} onClick={() => setRemoving(true)}>
                <PiTrashDuotone aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog open={removing} title={t("classes.delete")}
        message={current ? t("classes.deleteConfirm", { name: label(current, roster.classes.indexOf(current)) }) : ""}
        confirmLabel={t("classes.delete")} cancelLabel={t("settings.cancel")}
        onCancel={() => setRemoving(false)}
        onConfirm={() => { setRemoving(false); roster.remove(current.id); setChosen(null); }} />
    </div>
  );
}
