import PropTypes from "prop-types";
import { PiWarningCircleFill } from "react-icons/pi";

// What went wrong with a chosen file, with a way to try again where that can help.
export default function FileAlert({ text, retry, label }) {
  return (
    <div className="doc-alert" role="alert">
      <PiWarningCircleFill aria-hidden="true" />
      <span>{text}</span>
      {retry && <button type="button" className="chip" onClick={retry}>{label}</button>}
    </div>
  );
}

FileAlert.propTypes = { text: PropTypes.string.isRequired, retry: PropTypes.func, label: PropTypes.string };
