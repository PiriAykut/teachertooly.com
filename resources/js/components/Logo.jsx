import PropTypes from "prop-types";

// The TeacherTooly mark, in the theme color. The same drawing is the browser tab icon (src/theme.js).
export function LogoMark({ className = "h-9 w-9" }) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true" className={`shrink-0 ${className}`}>
      <rect width="512" height="512" rx="120" className="fill-brand-600" />
      {/* The same letters as icon.svg: two stepped T's and a spark. */}
      <path fill="#fff" d="M96 144h176v64h-56v176h-64V208H96z" />
      <path fill="#fff" d="M240 224h176v64h-56v96h-64v-96h-56z" />
      <circle fill="#ffc83d" cx="372" cy="166" r="32" />
    </svg>
  );
}

LogoMark.propTypes = {
  className: PropTypes.string,
};

// The logo: the mark and the site name. `compact` keeps only the mark on phones, where
// the name would be cut off; `markOnly` shows the mark alone, and with `reveal` the name
// slides out beside it on hover or focus. The name always stays in the page for screen readers.
export default function Logo({ as: Tag = "span", compact = false, markOnly = false, reveal = false }) {
  const nameClass = reveal ? "logo-reveal" : markOnly ? "sr-only" : `truncate ${compact ? "max-sm:sr-only" : ""}`;
  return (
    <Tag className={`flex min-w-0 items-center ${reveal ? "" : "gap-2.5"} text-lg font-semibold leading-none tracking-tight text-slate-900`}>
      <LogoMark />
      <span className={nameClass}>TeacherTooly</span>
    </Tag>
  );
}

Logo.propTypes = {
  as: PropTypes.elementType,
  compact: PropTypes.bool,
  markOnly: PropTypes.bool,
  reveal: PropTypes.bool,
};
