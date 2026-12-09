/* eslint-disable react/prop-types */
import { useI18n } from "../../i18n";

const useLabel = () => (useI18n().lang === "tr" ? "Yükleniyor…" : "Loading…");

// "Waiting for the server": the TeacherTooly mark, alive, in the middle of the page. Its two
// T's step up one after the other and the spark blinks. Admin.jsx shows it whenever a request
// is out (useLoading), so there is one sign for the whole panel. Same drawing as Logo.jsx.
export function PageLoader() {
  const label = useLabel();
  return (
    <div className="adm-page-loader" role="status" aria-label={label}>
      <svg viewBox="0 0 512 512" aria-hidden="true">
        <rect width="512" height="512" rx="120" className="fill-brand-600" />
        <path className="adm-mark-a" fill="#fff" d="M96 144h176v64h-56v176h-64V208H96z" />
        <path className="adm-mark-b" fill="#fff" d="M240 224h176v64h-56v96h-64v-96h-56z" />
        <circle className="adm-mark-spark" fill="#ffc83d" cx="372" cy="166" r="32" />
      </svg>
    </div>
  );
}

// The place a list or a page will fill once its answer is here: kept open, and empty, so the
// page does not jump. The sign itself is the PageLoader above.
export default function Loader() {
  return <p className="adm-loading"><span className="sr-only">{useLabel()}</span></p>;
}

// The same, as a table's only row while its rows are on their way.
export function LoaderRow({ cols }) {
  return <tr className="adm-loading-row"><td colSpan={cols}><Loader /></td></tr>;
}
