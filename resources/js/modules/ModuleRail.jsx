import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "../components/Logo";
import { useI18n } from "../i18n";
import { MODULES, moduleLook } from "./registry";

// The same logo once for each module, one under the other: only the colour behind it differs.
// The one in view has a ring. A name shows on hover, on focus and while a finger rests on it.
// `busy`: on a phone with tools open, the others fold away until the logo is tapped.
export default function ModuleRail({ module, modules, onPick, busy = false }) {
  const { t } = useI18n();
  const [named, setNamed] = useState(null);
  const [open, setOpen] = useState(false);
  const hold = useRef({ timer: null, shown: false });
  useEffect(() => setOpen(false), [module, busy]);
  useEffect(() => () => clearTimeout(hold.current.timer), []);
  const folded = busy && !open;
  const release = () => {
    clearTimeout(hold.current.timer);
    setNamed(null);
  };
  return (
    <nav className="module-rail" aria-label={t("module.modules")} data-folded={folded || undefined}>
      {modules.map((id) => {
        const here = id === module;
        return (
          <a key={id} href={`/${id}`} className="module-logo" hidden={folded && !here} aria-current={here ? "page" : undefined} aria-label={t(`module.${id}`)}
            aria-expanded={busy && here ? open : undefined} style={{ "--module": moduleLook[id].color }} data-named={named === id || undefined}
            onPointerDown={(event) => {
              hold.current.shown = false;
              if (event.pointerType === "mouse") return;
              hold.current.timer = setTimeout(() => {
                hold.current.shown = true;
                setNamed(id);
              }, 450);
            }}
            onPointerUp={release} onPointerCancel={release} onPointerLeave={release} onContextMenu={(event) => { if (hold.current.shown) event.preventDefault(); }}
            onClick={(event) => {
              if (event.ctrlKey || event.metaKey || event.shiftKey) return;
              event.preventDefault();
              // The press that showed the name was to read it.
              if (hold.current.shown) return;
              if (here) setOpen((old) => !old);
              else onPick(id);
            }}>
            <LogoMark className="h-full w-full" />
            <span className="module-name" aria-hidden="true">{t(`module.${id}`)}</span>
          </a>
        );
      })}
    </nav>
  );
}

ModuleRail.propTypes = {
  module: PropTypes.oneOf(MODULES).isRequired,
  modules: PropTypes.arrayOf(PropTypes.oneOf(MODULES)).isRequired,
  onPick: PropTypes.func.isRequired,
  busy: PropTypes.bool,
};
