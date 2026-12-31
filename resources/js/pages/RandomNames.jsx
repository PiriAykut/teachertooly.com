import { useEffect, useMemo, useState } from "react";
import { Wheel } from "react-custom-roulette";
import { PiArrowCounterClockwiseBold, PiPencilSimpleBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import useClassList, { parseNames } from "../hooks/useClassList";
import ClassListBar from "../components/ClassListBar";
import Countdown, { Duration, useSeconds } from "../components/space/Countdown";
import { emptyDraw, nextDraw, readDraw, takeDraw } from "../utils/names";
import { loadSaved, save } from "../utils/words";
import { serverNow, useMirror } from "../pair";

const storageKey = "ftt-randomnames";

// Wheel slices follow the color theme: [slice, text].
const paletteOf = (theme) => [
  [theme.main, "#ffffff"],
  [theme.accent, theme.ink],
  [theme.dark, "#ffffff"],
  [theme.scale[100], theme.dark],
  ["#64748b", "#ffffff"],
];

// The library's own spin at `spinDuration` 1, in milliseconds.
const fullSpin = 11350;

export default function RandomNames() {
  // The class list is remembered on this device, so it is typed once, not every lesson.
  const { t } = useI18n();
  const theme = useTheme();
  const [names, setNames] = useClassList();
  const [editing, setEditing] = useState(() => !names.trim());
  // Who is drawn is decided at the start and shared, so every device counts down to the same name.
  const [draw, setDraw] = useState(() => ({ ...emptyDraw, ...loadSaved(storageKey) }));
  const [spinning, setSpinning] = useState(false);
  const all = parseNames(names);
  const now = serverNow();
  const { left, picked, running, winner, before } = readDraw(draw, all, now);

  useMirror("tool:names", { names, editing }, (shared) => {
    setNames(shared.names);
    setEditing(shared.editing);
  });
  useMirror("tool:spin", draw, (shared) => setDraw((mine) => takeDraw(mine, shared)));
  useEffect(() => save(storageKey, draw), [draw]);

  useSeconds(running, draw.ends, serverNow);

  // The wheel takes the names of this draw first and starts turning a moment later.
  useEffect(() => {
    if (!running) {
      setSpinning(false);
      return undefined;
    }
    const timer = setTimeout(() => setSpinning(true), 60);
    return () => clearTimeout(timer);
  }, [running, draw.at]);

  // The same list as long as the names are the same, so the wheel is not drawn again each second.
  const wheelText = before.join("\n");
  const data = useMemo(() => parseNames(wheelText).map((option) => ({ option })), [wheelText]);
  // Use a palette length that never puts the same color on both sides of the seam.
  const slices = useMemo(() => {
    const palette = paletteOf(theme);
    return palette.slice(0, [4, 3, 5].find((size) => data.length % size !== 1) ?? 4);
  }, [theme, data.length]);
  const backgrounds = useMemo(() => slices.map(([background]) => background), [slices]);
  // The wheel comes to rest just before the name is told, also when this device joined halfway.
  const spinDuration = useMemo(() => Math.max(0.05, (draw.ends - Math.max(draw.at, serverNow()) - 200) / fullSpin), [draw.at, draw.ends]);
  const textColors = useMemo(() => slices.map(([, text]) => text), [slices]);

  if (editing || !all.length) {
    return (
      <form className="tool-stack" onSubmit={(event) => {
        event.preventDefault();
        if (all.length) setEditing(false);
      }}>
        <label className="tool-stack">
          <span className="flex items-baseline justify-between gap-2">
            <span className="field-label">{t("names.label")}</span>
            <span className="text-sm tabular-nums text-slate-500">{all.length === 1 ? t("names.countOne") : t("names.count", { n: all.length })}</span>
          </span>
          <textarea className="tool-input w-full resize-y leading-relaxed" rows={7} autoFocus placeholder={t("names.placeholder")}
            value={names} onChange={(event) => setNames(event.target.value)} />
        </label>
        <ClassListBar />
        <button className="primary-button" disabled={!all.length}>{t("names.showWheel")}</button>
      </form>
    );
  }

  return (
    <div className="tool-stack" data-counting={running}>
      <div className="name-wheel">
        <Wheel
          mustStartSpinning={spinning}
          prizeNumber={draw.prize ?? 0}
          data={data}
          onStopSpinning={() => setSpinning(false)}
          backgroundColors={backgrounds}
          textColors={textColors}
          fontFamily="Lexend"
          fontWeight={600}
          outerBorderColor={theme.dark}
          outerBorderWidth={4}
          radiusLineColor="#ffffff"
          radiusLineWidth={2}
          spinDuration={spinDuration}
        />
        {running && <Countdown key={draw.at} at={draw.at} ends={draw.ends} now={now} />}
      </div>
      {winner && <p className="winner-banner" role="status">{winner}</p>}
      <Duration seconds={draw.seconds} disabled={running} onChange={(seconds) => setDraw({ ...draw, seconds })} />
      <div className="tool-actions">
        <button className="primary-button" disabled={running || !left.length} onClick={() => setDraw(nextDraw(draw, all, serverNow()))}>
          {t("names.pick")}
        </button>
        <button className="secondary-button px-3" disabled={running} title={t("names.edit")} aria-label={t("names.edit")} onClick={() => setEditing(true)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
      {!running && !left.length && <p className="text-center text-sm text-slate-500">{t("names.allPicked")}</p>}
      {picked.length > 0 && (
        <section className="picked-list">
          <div className="flex items-center justify-between gap-2">
            <h3>{t("names.picked")} <span>{picked.length} / {all.length}</span></h3>
            <button type="button" className="secondary-button" disabled={running} onClick={() => setDraw({ ...emptyDraw, seconds: draw.seconds })}>
              <PiArrowCounterClockwiseBold aria-hidden="true" />
              {t("common.reset")}
            </button>
          </div>
          <ol>
            {picked.map((name, index) => <li key={index}><span>{index + 1}</span>{name}</li>)}
          </ol>
        </section>
      )}
    </div>
  );
}
