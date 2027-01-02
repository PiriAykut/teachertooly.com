/* eslint-disable react-refresh/only-export-components */
import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { PiEyeBold, PiEyeDuotone, PiEyeSlashBold, PiEyeSlashDuotone, PiXBold } from "react-icons/pi";
import { LogoMark } from "../components/Logo";
import { useI18n } from "../i18n";
import { useShare } from "../pair";
import { moduleLook } from "./registry";

// What is on the board by its kind. Everything stays in view in Board, Lab and Studio alike;
// the teacher may hide a kind for a while. Hiding is only for the eye (modules.css, by
// data-layer): what is hidden goes on, is saved and comes back where it was.
const BOARD_KINDS = ["ink", "texts", "pictures", "shapes", "media", "tools"];
const KINDS = [...BOARD_KINDS, "lab", "studio"];
const clean = (list) => (Array.isArray(list) ? KINDS.filter((kind) => list.includes(kind)) : []);

// Kept until the page is closed: another lesson starts with everything in view.
const read = () => {
  try {
    return clean(JSON.parse(sessionStorage.getItem("ftt-layers")));
  } catch {
    return [];
  }
};

// `counts`: how many there are of each kind. `scene` changes when other contents are put on
// the screen (another board, undo): then a higher number is not something just added.
export function useLayers(counts, scene) {
  const [hidden, setHidden] = useState(read);
  const change = (next) => setHidden((old) => {
    const list = clean(typeof next === "function" ? next(old) : next);
    return list.join() === old.join() ? old : list;
  });
  useShare("tool:layers", { hidden }, { hidden: change });
  useEffect(() => {
    try {
      sessionStorage.setItem("ftt-layers", JSON.stringify(hidden));
    } catch {
      // For this page only.
    }
  }, [hidden]);
  // Something new is never put on the board unseen.
  const last = useRef({ scene, counts });
  useEffect(() => {
    const before = last.current;
    last.current = { scene, counts };
    if (before.scene !== scene) return;
    // (A drawing takes a moment to be put back; taking up the pen shows it, see SmartBoard.)
    const more = KINDS.filter((kind) => kind !== "ink" && counts[kind] > before.counts[kind]);
    if (more.length) change((old) => old.filter((kind) => !more.includes(kind)));
  });
  return {
    hidden,
    show: (...kinds) => change((old) => old.filter((kind) => !kinds.includes(kind))),
    toggle: (...kinds) => change((old) => (kinds.every((kind) => old.includes(kind)) ? old.filter((kind) => !kinds.includes(kind)) : [...old, ...kinds])),
    reset: () => change([]),
  };
}

export function LayersButton({ layers, counts, modules, open, onToggle }) {
  const { t } = useI18n();
  const { hidden } = layers;
  const count = (kinds) => kinds.reduce((sum, kind) => sum + counts[kind], 0);
  const away = count(hidden);
  const off = (kinds) => kinds.filter((kind) => counts[kind] || hidden.includes(kind)).every((kind) => hidden.includes(kind)) && kinds.some((kind) => hidden.includes(kind));
  const label = away ? `${t("layers.title")} · ${t("layers.hidden", { n: away })}` : t("layers.title");
  const Icon = away ? PiEyeSlashDuotone : PiEyeDuotone;
  return (
    <span className="layers" data-popover>
      <button type="button" className="icon-button" aria-expanded={open} aria-label={label} title={label} data-away={away > 0 || undefined} onClick={onToggle}>
        <Icon aria-hidden="true" />
        {away > 0 && <b aria-hidden="true">{away}</b>}
      </button>
      {open && (
        <section className="layers-panel surface" aria-label={t("layers.title")}>
          <div className="popover-heading">
            <h2>{t("layers.title")}</h2>
            <button type="button" className="icon-button" aria-label={t("common.close")} onClick={onToggle}><PiXBold aria-hidden="true" /></button>
          </div>
          <p className="layers-hint">{t("layers.hint")}</p>
          {["board", "lab", "studio"].filter((id) => modules.includes(id)).map((id) => {
            const kinds = id === "board" ? BOARD_KINDS : [id];
            const gone = off(kinds);
            const parts = id === "board" ? BOARD_KINDS.filter((kind) => counts[kind]) : [];
            return (
              <div key={id} className="layers-group" style={{ "--module": moduleLook[id].color }}>
                <button type="button" className="layers-row" aria-pressed={!gone} disabled={!count(kinds) && !gone} onClick={() => (gone ? layers.show(...kinds) : layers.toggle(...kinds.filter((kind) => !hidden.includes(kind))))}>
                  <span className="layers-logo"><LogoMark className="h-full w-full" /></span>
                  <span>{t(`layers.${id}`)}</span>
                  <small>{count(kinds)}</small>
                  {gone ? <PiEyeSlashBold aria-hidden="true" /> : <PiEyeBold aria-hidden="true" />}
                </button>
                {parts.length > 1 && (
                  <div className="layers-parts">
                    {parts.map((kind) => (
                      <button key={kind} type="button" className="chip" aria-pressed={!hidden.includes(kind)} onClick={() => layers.toggle(kind)}>
                        {hidden.includes(kind) ? <PiEyeSlashBold aria-hidden="true" /> : <PiEyeBold aria-hidden="true" />}
                        {t(`layers.${kind}`)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {/* Always there: the panel must not grow and shrink under the hand. */}
          <button type="button" className="layers-all" disabled={!hidden.length} onClick={layers.reset}><PiEyeBold aria-hidden="true" />{t("layers.all")}</button>
        </section>
      )}
    </span>
  );
}

LayersButton.propTypes = {
  layers: PropTypes.shape({ hidden: PropTypes.arrayOf(PropTypes.string).isRequired, show: PropTypes.func.isRequired, toggle: PropTypes.func.isRequired, reset: PropTypes.func.isRequired }).isRequired,
  counts: PropTypes.objectOf(PropTypes.number).isRequired,
  modules: PropTypes.arrayOf(PropTypes.string).isRequired,
  open: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
};
