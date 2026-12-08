import PropTypes from "prop-types";
import { useI18n } from "../i18n";

// "Something is happening": a turning ring, what is being done and, when it can be measured,
// how far along it is (`part` from 0 to 1).
export default function Loading({ label, part = null }) {
  const { lang } = useI18n();
  const known = part !== null;
  return (
    <div className="loading" role="status">
      <span className="loading-ring" aria-hidden="true" />
      <span className="loading-label">{label}{known && <b>{new Intl.NumberFormat(lang, { style: "percent" }).format(part)}</b>}</span>
      <progress max={1} value={known ? part : undefined} aria-label={label} />
    </div>
  );
}
Loading.propTypes = { label: PropTypes.string.isRequired, part: PropTypes.number };
