import { Link } from "react-router-dom";
import { PiCheckCircleFill, PiDownloadSimpleBold, PiFloppyDiskBold, PiUserCircleDuotone } from "react-icons/pi";
import { useI18n } from "../i18n";
import useClassList, { useRoster } from "../hooks/useClassList";

// Under the names box of a tool: pick one of the teacher's classes, keep the names as
// that class, or bring its list back. Without accounts the names are simply remembered,
// so there is nothing to show.
export default function ClassListBar() {
  const { t } = useI18n();
  const [list] = useClassList();
  const roster = useRoster();
  if (!roster.enabled) return null;
  if (!roster.signedIn) {
    return (
      <Link to="/login" className="roster-bar roster-link">
        <PiUserCircleDuotone aria-hidden="true" />
        {t("roster.signIn")}
      </Link>
    );
  }
  const same = roster.saved !== null && roster.saved.trim() === list.trim() && Boolean(list.trim());
  return (
    <div className="roster-bar">
      {roster.classes.length > 1 && (
        <select className="language-select roster-select" aria-label={t("classes.choose")} value={roster.active?.id ?? ""}
          onChange={(event) => roster.use(event.target.value)}>
          {roster.classes.map((item, index) => <option key={item.id} value={item.id}>{item.name || t("classes.default", { n: index + 1 })}</option>)}
        </select>
      )}
      {same ? (
        <p className="roster-saved" role="status"><PiCheckCircleFill aria-hidden="true" />{t("roster.saved")}</p>
      ) : (
        <>
          <button type="button" className="secondary-button" disabled={!list.trim()} onClick={() => roster.save(list)}>
            <PiFloppyDiskBold aria-hidden="true" />
            {t("roster.save")}
          </button>
          {roster.saved?.trim() && (
            <button type="button" className="secondary-button" onClick={roster.load}>
              <PiDownloadSimpleBold aria-hidden="true" />
              {t("roster.load")}
            </button>
          )}
        </>
      )}
    </div>
  );
}
