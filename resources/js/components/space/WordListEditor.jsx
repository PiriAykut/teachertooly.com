import PropTypes from "prop-types";
import { useState } from "react";
import { PiEyeBold, PiEyeSlashBold } from "react-icons/pi";
import { useI18n } from "../../i18n";

// The list a word game is made from: one entry per line, with a count, a hint and a
// start button. `secret` adds a button that blurs the list, for answers the class is
// about to guess while watching the board.
export default function WordListEditor({ value, onChange, onSubmit, label, placeholder, hint, count, submitLabel, SubmitIcon, ready, secret, children }) {
  const { t } = useI18n();
  const [hidden, setHidden] = useState(false);
  return (
    <form className="tool-stack" onSubmit={(event) => {
      event.preventDefault();
      if (ready) onSubmit();
    }}>
      <label className="tool-stack">
        <span className="flex items-baseline justify-between gap-2">
          <span className="field-label">{label}</span>
          <span className="text-sm text-slate-500">{t("list.count", { n: count })}</span>
        </span>
        <textarea className="tool-input word-list-input" data-hidden={hidden} value={value} placeholder={placeholder}
          spellCheck={false} onChange={(event) => onChange(event.target.value)} />
      </label>
      <p className="tool-hint">{hint}</p>
      {children}
      <div className="tool-actions">
        <button className="primary-button" disabled={!ready}>
          <SubmitIcon aria-hidden="true" />
          {submitLabel}
        </button>
        {secret && (
          <button type="button" className="secondary-button px-3" aria-pressed={hidden} onClick={() => setHidden((on) => !on)}>
            {hidden ? <PiEyeBold aria-hidden="true" /> : <PiEyeSlashBold aria-hidden="true" />}
            {hidden ? t("list.show") : t("list.hide")}
          </button>
        )}
      </div>
    </form>
  );
}

WordListEditor.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  label: PropTypes.string.isRequired,
  placeholder: PropTypes.string.isRequired,
  hint: PropTypes.string.isRequired,
  count: PropTypes.number.isRequired,
  submitLabel: PropTypes.string.isRequired,
  SubmitIcon: PropTypes.elementType.isRequired,
  ready: PropTypes.bool.isRequired,
  secret: PropTypes.bool,
  children: PropTypes.node,
};
