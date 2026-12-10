import { useEffect, useRef, useState } from "react";
import {
  PiArrowCounterClockwiseBold, PiCheckCircleFill, PiImagesBold, PiPlayFill, PiShuffleBold, PiUploadSimpleBold,
} from "react-icons/pi";
import ConfirmDialog from "../components/ConfirmDialog";
import Loading from "../components/Loading";
import { useI18n } from "../i18n";
import { addToLibrary, listLibrary } from "../boardStore";
import { serverNow, useShare } from "../pair";
import { puzzlePictures } from "../puzzle.data";
import { clock, levelOf, levels, newGame, resultOf } from "../utils/puzzle";
import { puzzlePicture } from "../utils/puzzlePicture";
import { loadSaved, save } from "../utils/words";
import PuzzleTable from "./PuzzleTable";
import { puzzleWords } from "./puzzleWords";
import "./puzzle.css";

// Jigsaw puzzle: one of the ready pictures, or the teacher's own (also sent from a paired
// device or the phone app), cut into 9 to 120 pieces and put together by dragging.

const storageKey = "ftt-puzzle";
// A teacher's own picture is large, so it is kept and shared apart from the moves.
const pictureKey = "ftt-puzzle-pic";
const categories = ["all", "space", "nature", "animals", "art", "science", "history", "mine"];
const nameOf = (picture, lang) => (lang === "tr" ? picture.tr : picture.en);

export default function Puzzle() {
  const { lang } = useI18n();
  const words = puzzleWords(lang);
  const [saved] = useState(() => loadSaved(storageKey));
  const [own, setOwn] = useState(() => loadSaved(pictureKey).own ?? null);
  // {kind: "stock", id} or {kind: "own", key}.
  const [pic, setPic] = useState(saved.pic ?? null);
  const [level, setLevel] = useState(saved.level ?? "easy");
  const [game, setGame] = useState(saved.game ?? null);
  const [result, setResult] = useState(saved.result ?? null);
  useShare("tool:puzzlepic", { own }, { own: setOwn });
  useShare("tool:puzzle", { pic, level, game, result }, { pic: setPic, level: setLevel, game: setGame, result: setResult });
  useEffect(() => save(pictureKey, { own }), [own]);
  useEffect(() => save(storageKey, { pic, level, game, result }), [pic, level, game, result]);

  const stock = pic?.kind === "stock" ? puzzlePictures.find((item) => item.id === pic.id) : null;
  const picture = stock
    ? { src: `/puzzles/${stock.id}.jpg`, w: stock.w, h: stock.h, name: nameOf(stock, lang) }
    : pic?.kind === "own" && own?.key === pic.key ? { src: own.src, w: own.w, h: own.h, name: words("chosen") } : null;

  const [category, setCategory] = useState("all");
  const [library, setLibrary] = useState([]);
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState(false);
  const [asking, setAsking] = useState(null);
  const input = useRef(null);

  const load = () => listLibrary().then((items) => setLibrary((old) => {
    old.forEach((item) => URL.revokeObjectURL(item.url));
    return items.map((item) => ({ ...item, url: URL.createObjectURL(item.blob) }));
  }));
  useEffect(() => {
    load();
    return () => setLibrary((old) => {
      old.forEach((item) => URL.revokeObjectURL(item.url));
      return [];
    });
  }, []);

  const pickOwn = async (blob) => {
    setBusy(true);
    setBad(false);
    try {
      const ready = await puzzlePicture(blob);
      setOwn(ready);
      setPic({ kind: "own", key: ready.key });
      return true;
    } catch {
      setBad(true);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const upload = async (file) => {
    if (!file || !(await pickOwn(file))) return;
    await addToLibrary(file);
    load();
  };

  const shown = category === "all" ? puzzlePictures : puzzlePictures.filter((item) => item.cat === category);
  const random = () => {
    const list = category === "mine" ? library : shown;
    const others = list.filter((item) => item.id !== pic?.id);
    const found = (others.length ? others : list)[Math.floor(Math.random() * (others.length || list.length))];
    if (!found) return;
    if (category === "mine") pickOwn(found.blob);
    else setPic({ kind: "stock", id: found.id });
  };
  const chosen = useRef(null);
  // A random choice may be far down the list: bring it into view, without moving the page.
  useEffect(() => {
    const tile = chosen.current;
    const list = tile?.closest(".pz-grid");
    if (!list) return;
    const top = tile.parentElement.offsetTop;
    if (top < list.scrollTop || top + tile.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top - 8;
  }, [pic]);

  const start = () => {
    setResult(null);
    setGame(newGame(level, serverNow()));
  };
  const finish = () => {
    if (!game) return;
    setResult({ ...resultOf(game, serverNow()), pic });
    setGame(null);
    setAsking(null);
  };
  const reset = () => {
    setGame(newGame(game.level, serverNow()));
    setAsking(null);
  };
  const leave = () => {
    setGame(null);
    setAsking(null);
  };
  // Nothing is lost while no piece has been touched, so nothing needs asking.
  const ask = (what, now) => (game.moves || game.used.light || game.used.ghost ? setAsking(what) : now());

  // The last piece ends the game, after a moment to look at the whole picture.
  const complete = Boolean(game) && game.done.length === levelOf(game.level).pieces;
  const end = useRef(finish);
  end.current = finish;
  useEffect(() => {
    if (!complete) return undefined;
    const timer = setTimeout(() => end.current(), 2200);
    return () => clearTimeout(timer);
  }, [complete]);

  if (game && picture) {
    return (
      <>
        <PuzzleTable key={`${game.seed}-${picture.src.length}`} picture={picture} game={game} words={words}
          setGame={(change) => setGame((now) => (now ? change(now) : now))}
          onReset={() => ask("reset", reset)} onFinish={() => setAsking("finish")} onChange={() => ask("change", leave)} />
        <ConfirmDialog open={asking !== null}
          title={words(asking === "finish" ? "finishTitle" : "resetTitle")} message={words(asking === "finish" ? "finishText" : "resetText")}
          confirmLabel={words(asking === "finish" ? "finish" : asking === "change" ? "change" : "reset")} cancelLabel={words("cancel")}
          onConfirm={asking === "finish" ? finish : asking === "change" ? leave : reset} onCancel={() => setAsking(null)} />
      </>
    );
  }

  if (result) {
    const found = result.pic?.kind === "stock" ? puzzlePictures.find((item) => item.id === result.pic.id) : null;
    const image = found ? `/puzzles/thumbs/${found.id}.jpg` : result.pic?.key === own?.key ? own?.src : null;
    const accuracy = result.moves ? Math.round((result.found * 100) / result.moves) : 0;
    const stats = [
      [words("found"), `${result.found} / ${result.total}`],
      [words("left"), result.left],
      [words("time"), clock(result.seconds)],
      [words("moves"), result.moves],
      [words("misses"), result.misses],
      [words("accuracy"), `%${Math.min(100, accuracy)}`],
      [words("jokersUsed"), `${result.jokers} / ${result.jokersTotal}`],
      [words("level"), words(result.level)],
    ];
    return (
      <div className="tool-stack pz pz-result" role="status">
        <h3>{words("result")}</h3>
        <div className="pz-hero">
          <div className="pz-score" style={{ "--score": result.score }}>
            <div><b>{result.score}</b><small>/ 100</small></div>
          </div>
          {image && (
            <figure>
              <img src={image} alt="" />
              {found && <figcaption>{nameOf(found, lang)}</figcaption>}
            </figure>
          )}
        </div>
        <p className="pz-cheer">{words(result.score === 100 ? "perfect" : result.score >= 70 ? "great" : result.score >= 40 ? "good" : "keep")}</p>
        <dl className="pz-stats">
          {stats.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <div className="pz-bar pz-center">
          <button type="button" className="pz-btn pz-main" disabled={!picture} onClick={start}>
            <PiArrowCounterClockwiseBold aria-hidden="true" />
            <span>{words("again")}</span>
          </button>
          <button type="button" className="pz-btn" onClick={() => setResult(null)}>
            <PiImagesBold aria-hidden="true" />
            <span>{words("another")}</span>
          </button>
        </div>
      </div>
    );
  }

  const tile = (key, src, label, on, choose) => (
    <li key={key}>
      <button type="button" ref={on ? chosen : undefined} className="pz-thumb" aria-pressed={on} title={label} onClick={choose}>
        <img src={src} alt={label} loading="lazy" />
        {label && <span>{label}</span>}
        {on && <PiCheckCircleFill className="pz-check" aria-hidden="true" />}
      </button>
    </li>
  );

  return (
    <div className="tool-stack pz">
      {busy && <Loading label={words("loading")} />}
      <input ref={input} type="file" accept="image/*" hidden onChange={(event) => { upload(event.target.files[0]); event.target.value = ""; }} />
      <div className="pz-cats" role="group" aria-label={words("pick")}>
        {categories.map((id) => (
          <button key={id} type="button" className="pz-chip" aria-pressed={category === id} onClick={() => setCategory(id)}>{words(id)}</button>
        ))}
      </div>
      <div className="pz-bar">
        <button type="button" className="pz-btn" disabled={category === "mine" && !library.length} onClick={random}>
          <PiShuffleBold aria-hidden="true" />
          <span>{words("random")}</span>
        </button>
        <button type="button" className="pz-btn" disabled={busy} onClick={() => input.current.click()}>
          <PiUploadSimpleBold aria-hidden="true" />
          <span>{words("upload")}</span>
        </button>
      </div>
      {bad && <p className="tool-error">{words("badPicture")}</p>}

      <ul className="pz-grid">
        {category === "mine"
          ? library.map((item) => tile(item.id, item.url, "", false, () => pickOwn(item.blob)))
          : shown.map((item) => tile(item.id, `/puzzles/thumbs/${item.id}.jpg`, nameOf(item, lang), pic?.id === item.id, () => setPic({ kind: "stock", id: item.id })))}
      </ul>
      {category === "mine" && !library.length && <p className="tool-hint">{words("noMine")}</p>}

      <div className="pz-levels" role="group" aria-label={words("level")}>
        {levels.map((item) => (
          <button key={item.id} type="button" className="pz-level" aria-pressed={level === item.id} onClick={() => setLevel(item.id)}>
            <b>{words(item.id)}</b>
            <span>{words("pieces", { n: item.pieces })}</span>
            <small>{words("jokers", { n: item.jokers })}</small>
          </button>
        ))}
      </div>

      <div className="pz-start">
        {picture && <img src={stock ? `/puzzles/thumbs/${stock.id}.jpg` : picture.src} alt="" />}
        <p>{picture ? picture.name : words("pick")}</p>
        <button type="button" className="pz-btn pz-main pz-big" disabled={!picture || busy} onClick={start}>
          <PiPlayFill aria-hidden="true" />
          <span>{words("start")}</span>
        </button>
      </div>
    </div>
  );
}
