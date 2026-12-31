import { useEffect, useState } from "react";
import { PiArrowCounterClockwiseBold, PiPencilSimpleBold } from "react-icons/pi";
import { useI18n } from "../i18n";
import useClassList, { parseNames } from "../hooks/useClassList";
import ClassListBar from "../components/ClassListBar";
import Countdown, { Duration, useSeconds } from "../components/space/Countdown";
import { NameReel, NameWheel } from "../components/space/NameStage";
import { emptyDraw, nextDraw, readDraw, takeDraw, viewOf, wheelLimit } from "../utils/names";
import { loadSaved, save } from "../utils/words";
import { serverNow, useMirror } from "../pair";

const storageKey = "ftt-randomnames";

// The picked names fill columns beside the picker, so the list needs no scrolling.
const columnsFor = (count) => [10, 26, 48].filter((most) => count > most).length + 1;

export default function RandomNames() {
  // The class list is remembered on this device, so it is typed once, not every lesson.
  const { t } = useI18n();
  const [names, setNames] = useClassList();
  const [editing, setEditing] = useState(() => !names.trim());
  // Who is drawn is decided at the start and shared, so every device counts down to the same name.
  const [draw, setDraw] = useState(() => ({ ...emptyDraw, ...loadSaved(storageKey) }));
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

  const view = viewOf(draw, all.length);
  // Where the picked name stands on the wheel: the list may have changed since the draw.
  const prize = running || before.join("\n") === draw.names ? draw.prize ?? 0 : Math.max(0, before.indexOf(winner));
  const stage = { names: before.length ? before : all, prize, seconds: Math.round((draw.ends - draw.at) / 1000), running, at: draw.at, ends: draw.ends, now };
  const columns = columnsFor(picked.length);
  const countdown = running && <Countdown key={draw.at} at={draw.at} ends={draw.ends} now={now} />;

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
        <button className="primary-button" disabled={!all.length}>{t("names.done")}</button>
      </form>
    );
  }

  return (
    <div className="tool-stack name-picker" data-counting={running}>
      <div className="np-main">
        {all.length <= wheelLimit && (
          <fieldset className="segmented" disabled={running}>
            <legend className="sr-only">{t("tool.randomnames")}</legend>
            {["wheel", "names"].map((id) => (
              <label key={id}>
                <input type="radio" name="names-view" className="peer sr-only" checked={view === id} onChange={() => setDraw({ ...draw, view: id })} />
                <span className="segmented-option">{t(`names.view.${id}`)}</span>
              </label>
            ))}
          </fieldset>
        )}
        {view === "wheel" ? (
          <>
            <div className="np-stage"><NameWheel {...stage}>{countdown}</NameWheel></div>
            {(running || winner) && <p className="winner-banner" style={running ? { visibility: "hidden" } : undefined}>{winner ?? "…"}</p>}
          </>
        ) : (
          <>
            <div className="np-ring">
              {countdown || <span className="countdown"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" /></svg><b>{draw.seconds}</b></span>}
            </div>
            <div className="np-stage" data-view="names"><NameReel {...stage} winner={winner} /></div>
          </>
        )}
        <p className="sr-only" role="status">{winner}</p>
        <div className="tool-actions np-actions">
          <Duration seconds={draw.seconds} disabled={running} onChange={(seconds) => setDraw({ ...draw, seconds })} />
          <button className="primary-button" disabled={running || !left.length} onClick={() => setDraw(nextDraw(draw, all, serverNow()))}>
            {t("names.pick")}
          </button>
          <button className="secondary-button px-3" disabled={running} title={t("names.edit")} aria-label={t("names.edit")} onClick={() => setEditing(true)}>
            <PiPencilSimpleBold aria-hidden="true" />
          </button>
        </div>
        {!running && !left.length && <p className="text-center text-sm text-slate-500">{t("names.allPicked")}</p>}
      </div>
      {picked.length > 0 && (
        <section className="picked-list np-side" data-cols={columns} style={{ "--cols": columns, "--rows": Math.ceil(picked.length / columns) }}>
          <div className="np-list">
            <div className="flex items-center justify-between gap-2">
              <h3>{t("names.picked")} <span>{picked.length} / {all.length}</span></h3>
              <button type="button" className="secondary-button" disabled={running} onClick={() => setDraw({ ...emptyDraw, seconds: draw.seconds, view: draw.view })}>
                <PiArrowCounterClockwiseBold aria-hidden="true" />
                {t("common.reset")}
              </button>
            </div>
            <ol>
              {picked.map((name, index) => <li key={index} title={name}><span>{index + 1}</span><b>{name}</b></li>)}
            </ol>
          </div>
        </section>
      )}
    </div>
  );
}
