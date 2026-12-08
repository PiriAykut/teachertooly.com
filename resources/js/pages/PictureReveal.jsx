import { useEffect, useMemo, useRef, useState } from "react";
import {
  PiArrowRightBold, PiCheckCircleFill, PiEyeBold, PiImageBold, PiMagicWandBold, PiPencilSimpleBold, PiPlayFill,
} from "react-icons/pi";
import Loading from "../components/Loading";
import { useI18n } from "../i18n";
import { boardWords } from "./boardWords";
import { addToLibrary, listLibrary } from "../boardStore";
import { loadSaved, save, shuffled } from "../utils/words";
import { useShare } from "../pair";

// Resmi Bul (Picture Reveal): a picture starts hidden, under tiles or a heavy blur, and
// comes out a little at a time. The sooner the class names it, the more points it is
// worth. Pictures come from "My pictures" on this device, or are added here.

const storageKey = "ftt-picturereveal";
const sizes = [4, 5, 6];
const blurSteps = [36, 26, 19, 14, 10, 7, 4, 2, 0];

export default function PictureReveal() {
  const { t, lang } = useI18n();
  const [saved] = useState(() => loadSaved(storageKey));
  const [library, setLibrary] = useState([]);
  const [chosen, setChosen] = useState(saved.chosen ?? []);
  const [mode, setMode] = useState(saved.mode ?? "tiles");
  const [size, setSize] = useState(saved.size ?? 5);
  const [playing, setPlaying] = useState(false);
  const [order, setOrder] = useState([]);
  const [round, setRound] = useState(0);
  const [open, setOpen] = useState([]);
  const [step, setStep] = useState(0);
  const [shown, setShown] = useState(false);
  useShare("tool:reveal", { mode, size }, { mode: setMode, size: setSize });
  const input = useRef(null);

  // The pictures on this device, each with a URL the page can show.
  const load = () => listLibrary().then((items) => {
    setLibrary((old) => {
      old.forEach((item) => URL.revokeObjectURL(item.url));
      return items.map((item) => ({ ...item, url: URL.createObjectURL(item.blob) }));
    });
  });
  useEffect(() => {
    load();
    return () => setLibrary((old) => {
      old.forEach((item) => URL.revokeObjectURL(item.url));
      return [];
    });
  }, []);
  useEffect(() => save(storageKey, { chosen, mode, size }), [chosen, mode, size]);

  const pictures = useMemo(() => library.filter((item) => chosen.includes(item.id)), [library, chosen]);
  const picture = pictures.find((item) => item.id === order[round]);
  const tiles = size * size;
  const steps = mode === "tiles" ? tiles : blurSteps.length - 1;
  const done = mode === "tiles" ? open.length : step;
  const finished = shown || done >= steps;
  // 100 points while nothing is showing, down to 10 just before the end.
  const points = finished ? 0 : Math.max(10, Math.round(100 - (90 * done) / steps));

  const [adding, setAdding] = useState(null);
  const add = async (files) => {
    const added = [];
    const wanted = files.filter((file) => file.type.startsWith("image/"));
    for (const [at, file] of wanted.entries()) {
      setAdding(at / wanted.length);
      const item = await addToLibrary(file);
      if (item) added.push(item.id);
    }
    await load();
    setAdding(null);
    if (added.length) setChosen((list) => [...new Set([...list, ...added])]);
  };
  const begin = () => {
    setOrder(shuffled(pictures.map((item) => item.id)));
    setRound(0);
    setOpen([]);
    setStep(0);
    setShown(false);
    setPlaying(true);
  };
  const revealOne = (index) => {
    if (finished) return;
    if (mode === "blur") {
      setStep((s) => Math.min(steps, s + 1));
      return;
    }
    const closed = Array.from({ length: tiles }, (_, i) => i).filter((i) => !open.includes(i));
    const pick = index ?? closed[Math.floor(Math.random() * closed.length)];
    if (pick === undefined || open.includes(pick)) return;
    setOpen((list) => [...list, pick]);
  };
  const next = () => {
    if (round + 1 >= order.length) {
      setOrder(shuffled(pictures.map((item) => item.id)));
      setRound(0);
    } else {
      setRound(round + 1);
    }
    setOpen([]);
    setStep(0);
    setShown(false);
  };

  if (!playing || !picture) {
    return (
      <div className="tool-stack">
        {adding !== null && <Loading label={boardWords(lang)("reading")} part={adding} />}
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(event) => { add([...event.target.files]); event.target.value = ""; }} />
        <div className="flex items-baseline justify-between gap-2">
          <span className="field-label">{t("pr.choose")}</span>
          <span className="text-sm text-slate-500">{t("pr.chosen", { n: pictures.length })}</span>
        </div>
        <ul className="pr-pick">
          <li>
            <button type="button" className="pr-add" onClick={() => input.current.click()}>
              <PiImageBold aria-hidden="true" />
              {t("pr.add")}
            </button>
          </li>
          {library.map((item) => {
            const on = chosen.includes(item.id);
            return (
              <li key={item.id}>
                <button type="button" className="pr-thumb" aria-pressed={on}
                  onClick={() => setChosen((list) => (on ? list.filter((id) => id !== item.id) : [...list, item.id]))}>
                  <img src={item.url} alt="" />
                  {on && <PiCheckCircleFill className="pr-check" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
        {!library.length && <p className="tool-hint">{t("pr.empty")}</p>}

        <div className="adm-seg" role="group" aria-label={t("pr.how")}>
          <button type="button" aria-pressed={mode === "tiles"} onClick={() => setMode("tiles")}>{t("pr.tiles")}</button>
          <button type="button" aria-pressed={mode === "blur"} onClick={() => setMode("blur")}>{t("pr.blur")}</button>
        </div>
        {mode === "tiles" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="field-label">{t("pr.grid")}</span>
            {sizes.map((n) => (
              <button key={n} type="button" className="chip" aria-pressed={size === n} onClick={() => setSize(n)}>{n} × {n}</button>
            ))}
          </div>
        )}
        <button type="button" className="primary-button" disabled={!pictures.length} onClick={begin}>
          <PiPlayFill aria-hidden="true" />
          {t("pr.start")}
        </button>
      </div>
    );
  }

  return (
    <div className="tool-stack">
      <div className="pr-bar">
        <p className="pr-points" data-finished={finished}>
          {finished ? t("pr.revealed") : <>{t("pr.worth")} <b>{points}</b></>}
        </p>
        <p className="tool-hint">{t("pr.progress", { n: round + 1, total: order.length })}</p>
      </div>

      <div className="pr-stage">
        <img src={picture.url} alt="" className="pr-image"
          style={mode === "blur" ? { filter: `blur(${finished ? 0 : blurSteps[step]}px)`, scale: finished ? "1" : "1.08" } : undefined} />
        {mode === "tiles" && (
          <div className="pr-tiles" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
            {Array.from({ length: tiles }, (_, i) => (
              <button key={i} type="button" className="pr-tile" data-open={finished || open.includes(i)}
                tabIndex={finished || open.includes(i) ? -1 : 0} aria-label={t("pr.openTile", { n: i + 1 })} onClick={() => revealOne(i)}>
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="tool-actions">
        {finished ? (
          <button type="button" className="primary-button" onClick={next}>
            <PiArrowRightBold className="rtl-flip" aria-hidden="true" />
            {t("pr.next")}
          </button>
        ) : (
          <>
            <button type="button" className="primary-button" onClick={() => revealOne()}>
              <PiMagicWandBold aria-hidden="true" />
              {t(mode === "tiles" ? "pr.openOne" : "pr.sharpen")}
            </button>
            <button type="button" className="secondary-button" onClick={() => setShown(true)}>
              <PiEyeBold aria-hidden="true" />
              {t("pr.show")}
            </button>
          </>
        )}
        <button type="button" className="secondary-button px-3" aria-label={t("list.edit")} title={t("list.edit")} onClick={() => setPlaying(false)}>
          <PiPencilSimpleBold aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
