import PropTypes from "prop-types";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  PiArrowCounterClockwiseBold, PiFlagCheckeredBold, PiGhostBold, PiImagesBold, PiLightbulbFill,
} from "react-icons/pi";
import Loading from "../components/Loading";
import { serverNow } from "../pair";
import { clock, drop, homeOf, jokerTime, jokersLeft, keepIn, layoutOf, outlines, scatter } from "../utils/puzzle";

// The table of a running game: the board in the middle, the loose pieces around it.
//
// Dragging does not go through React: the held piece is moved straight on the page and the
// game learns where it was left. A piece is picked by its real outline, not its square, so
// the one under the finger is the one that comes up. Several fingers can drag at once.

function useNow(every) {
  const [, set] = useState(0);
  useEffect(() => {
    const id = setInterval(() => set((n) => n + 1), every);
    return () => clearInterval(id);
  }, [every]);
  return serverNow();
}

// One piece, cut out of the picture once.
const Piece = memo(function Piece({ image, layout, path, piece }) {
  const canvas = useRef(null);
  const { cw, ch, tab, cols, bw, bh } = layout;
  useLayoutEffect(() => {
    // Sharp on a large screen, without drawing more than the picture holds.
    const k = Math.min(2, Math.max(1, image.naturalWidth / bw));
    const element = canvas.current;
    element.width = Math.ceil((cw + tab * 2) * k);
    element.height = Math.ceil((ch + tab * 2) * k);
    const pen = element.getContext("2d");
    const outline = new Path2D(path);
    pen.scale(k, k);
    pen.translate(tab, tab);
    pen.save();
    pen.clip(outline);
    pen.drawImage(image, -(piece % cols) * cw, -Math.floor(piece / cols) * ch, bw, bh);
    // A bevel: light from the top left, shade at the bottom right.
    pen.lineWidth = Math.max(2, tab * 0.14);
    pen.translate(1.2, 1.2);
    pen.strokeStyle = "rgba(255,255,255,.55)";
    pen.stroke(outline);
    pen.translate(-2.4, -2.4);
    pen.strokeStyle = "rgba(0,0,0,.35)";
    pen.stroke(outline);
    pen.restore();
    pen.lineWidth = 1;
    pen.strokeStyle = "rgba(15,23,42,.45)";
    pen.stroke(outline);
  }, [image, path, piece, cw, ch, tab, cols, bw, bh]);
  return <canvas ref={canvas} style={{ left: -tab, top: -tab, width: cw + tab * 2, height: ch + tab * 2 }} />;
});
Piece.propTypes = { image: PropTypes.object.isRequired, layout: PropTypes.object.isRequired, path: PropTypes.string.isRequired, piece: PropTypes.number.isRequired };

export default function PuzzleTable({ picture, game, setGame, onReset, onFinish, onChange, words }) {
  const now = useNow(500);
  const [image, setImage] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let off = false;
    const next = new Image();
    next.onload = () => !off && setImage(next);
    next.onerror = () => !off && setFailed(true);
    next.src = picture.src;
    return () => { off = true; };
  }, [picture.src]);

  const layout = useMemo(() => layoutOf(picture.w / picture.h, game.level), [picture.w, picture.h, game.level]);
  const paths = useMemo(() => outlines(layout, game.seed), [layout, game.seed]);
  const shapes = useMemo(() => paths.map((path) => new Path2D(path)), [paths]);
  const starts = useMemo(() => scatter(layout, game.seed), [layout, game.seed]);
  const done = useMemo(() => new Set(game.done), [game.done]);

  // The table is laid out in the puzzle's own units and shrunk or grown to the room.
  const wrap = useRef(null);
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const element = wrap.current;
    const measure = () => setScale(element.clientWidth / layout.width);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    return () => watch.disconnect();
  }, [layout.width]);

  const world = useRef(null);
  const nodes = useRef([]);
  // Pointer id → the piece that finger holds and where it is now.
  const drags = useRef(new Map());
  const [held, setHeld] = useState([]);
  const [clicked, setClicked] = useState(null);
  const [picker] = useState(() => document.createElement("canvas").getContext("2d"));
  const latest = useRef(game);
  latest.current = game;

  const positionOf = (piece) => {
    for (const drag of drags.current.values()) if (drag.piece === piece) return drag;
    if (done.has(piece)) return homeOf(layout, piece);
    const moved = game.pos[piece];
    return moved ? { x: moved[0], y: moved[1] } : starts[piece];
  };
  // Moved pieces lie over the untouched ones, the last moved on top.
  const depthOf = (piece) => {
    if (held.includes(piece)) return 1000;
    if (done.has(piece)) return 2;
    const at = game.order.indexOf(piece);
    return at < 0 ? 10 : 11 + at;
  };

  const point = (event) => {
    const rect = world.current.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * layout.width) / rect.width,
      y: ((event.clientY - rect.top) * layout.height) / rect.height,
      // One screen pixel, in the table's units.
      pixel: layout.width / rect.width,
    };
  };

  const pick = ({ x, y, pixel }) => {
    const taken = new Set([...drags.current.values()].map((drag) => drag.piece));
    const loose = paths.map((_, piece) => piece)
      .filter((piece) => !done.has(piece) && !taken.has(piece))
      .sort((a, b) => depthOf(b) - depthOf(a) || b - a);
    const inside = (piece, test) => {
      const at = positionOf(piece);
      return test(shapes[piece], x - at.x, y - at.y);
    };
    const exact = loose.find((piece) => inside(piece, (shape, px, py) => picker.isPointInPath(shape, px, py)));
    if (exact !== undefined) return exact;
    // A finger that lands just beside a piece still takes it.
    picker.lineWidth = 22 * pixel;
    return loose.find((piece) => inside(piece, (shape, px, py) => picker.isPointInStroke(shape, px, py)));
  };

  const place = (piece, x, y) => {
    const node = nodes.current[piece];
    if (node) node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };

  const down = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const at = point(event);
    const piece = pick(at);
    if (piece === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    const from = positionOf(piece);
    drags.current.set(event.pointerId, { piece, x: from.x, y: from.y, from, dx: at.x - from.x, dy: at.y - from.y });
    world.current.setPointerCapture(event.pointerId);
    setHeld((list) => [...list, piece]);
  };

  const move = (event) => {
    const drag = drags.current.get(event.pointerId);
    if (!drag) {
      if (event.pointerType === "mouse") world.current.style.cursor = pick(point(event)) === undefined ? "" : "grab";
      return;
    }
    event.preventDefault();
    const at = point(event);
    Object.assign(drag, keepIn(layout, at.x - drag.dx, at.y - drag.dy));
    world.current.style.cursor = "grabbing";
    place(drag.piece, drag.x, drag.y);
  };

  const up = (event) => {
    const drag = drags.current.get(event.pointerId);
    if (!drag) return;
    drags.current.delete(event.pointerId);
    world.current.style.cursor = "";
    const { piece, x, y, from } = drag;
    setHeld((list) => list.filter((other) => other !== piece));
    // A tap is not a move.
    if (Math.hypot(x - from.x, y - from.y) < 3) {
      place(piece, from.x, from.y);
      setGame((now) => (now.done.includes(piece) ? now : { ...now, order: [...now.order.filter((i) => i !== piece), piece] }));
      return;
    }
    const outcome = drop(latest.current, layout, piece, x, y);
    const target = outcome.placed ? homeOf(layout, piece) : { x, y };
    place(piece, target.x, target.y);
    if (outcome.placed) setClicked(piece);
    setGame((now) => (now.done.includes(piece) ? now : drop(now, layout, piece, x, y).game));
  };

  const spendJoker = (kind) => setGame((current) => {
    if (!jokersLeft(current) || current[kind] > serverNow()) return current;
    return { ...current, [kind]: serverNow() + jokerTime[kind], used: { ...current.used, [kind]: current.used[kind] + 1 } };
  });

  const left = jokersLeft(game);
  const lightFor = Math.max(0, Math.ceil((game.light - now) / 1000));
  const ghostFor = Math.max(0, Math.ceil((game.ghost - now) / 1000));
  const complete = game.done.length === layout.count;
  // The light points at what is in the hand, else at the piece touched last.
  const lit = held.length ? held : game.order.slice(-1);

  const jokerButton = (kind, Icon, running) => (
    <button type="button" className="pz-btn pz-joker" data-on={running > 0} disabled={!running && !left}
      aria-pressed={running > 0} title={words(`${kind}Help`)} onClick={() => !running && spendJoker(kind)}>
      <Icon aria-hidden="true" />
      <span>{words(kind)}</span>
      <b>{running ? `${Math.min(running, jokerTime[kind] / 1000)}s` : left}</b>
    </button>
  );

  return (
    <div className="tool-stack pz">
      <div className="pz-status">
        <span><small>{words("time")}</small><b>{clock(Math.max(0, Math.floor((now - game.startedAt) / 1000)))}</b></span>
        <span><small>{words("found")}</small><b>{game.done.length}</b></span>
        <span><small>{words("left")}</small><b>{layout.count - game.done.length}</b></span>
        <span><small>{words("moves")}</small><b>{game.moves}</b></span>
        <div className="pz-progress" role="progressbar" aria-valuemin={0} aria-valuemax={layout.count} aria-valuenow={game.done.length}>
          <i style={{ width: `${(game.done.length * 100) / layout.count}%` }} />
        </div>
      </div>

      <div ref={wrap} className="pz-wrap" style={{ aspectRatio: `${layout.width} / ${layout.height}` }}>
        {!image && !failed && <Loading label={words("loading")} />}
        {failed && <p className="tool-error">{words("failed")}</p>}
        {image && (
          <div ref={world} className="pz-world" dir="ltr" style={{ width: layout.width, height: layout.height, transform: `scale(${scale})` }}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
            onContextMenu={(event) => event.preventDefault()}>
            <svg className="pz-under" viewBox={`0 0 ${layout.width} ${layout.height}`} aria-hidden="true">
              <rect className="pz-board" x={layout.bx} y={layout.by} width={layout.bw} height={layout.bh} rx="4" />
              {ghostFor > 0 && <image className="pz-ghost" href={picture.src} x={layout.bx} y={layout.by} width={layout.bw} height={layout.bh} preserveAspectRatio="none" />}
              {lightFor > 0 && paths.map((path, piece) => {
                if (done.has(piece)) return null;
                const home = homeOf(layout, piece);
                return <path key={piece} className="pz-slot" d={path} transform={`translate(${home.x} ${home.y})`} />;
              })}
            </svg>
            {lightFor > 0 && (
              <svg className="pz-over" viewBox={`0 0 ${layout.width} ${layout.height}`} aria-hidden="true">
                {lit.filter((piece) => !done.has(piece)).map((piece) => {
                  const home = homeOf(layout, piece);
                  return <path key={piece} className="pz-target" d={paths[piece]} transform={`translate(${home.x} ${home.y})`} />;
                })}
              </svg>
            )}
            {paths.map((path, piece) => {
              const at = positionOf(piece);
              return (
                <div key={piece} ref={(node) => { nodes.current[piece] = node; }} className="pz-piece" data-piece={piece}
                  data-done={done.has(piece)} data-held={held.includes(piece)} data-clicked={clicked === piece}
                  data-lit={lightFor > 0 && !done.has(piece) && lit.includes(piece)}
                  style={{ transform: `translate3d(${at.x}px, ${at.y}px, 0)`, zIndex: depthOf(piece) }}>
                  <Piece image={image} layout={layout} path={path} piece={piece} />
                </div>
              );
            })}
            {complete && <img className="pz-complete" src={picture.src} alt="" style={{ left: layout.bx, top: layout.by, width: layout.bw, height: layout.bh }} />}
          </div>
        )}
      </div>

      <div className="pz-bar">
        {jokerButton("light", PiLightbulbFill, lightFor)}
        {jokerButton("ghost", PiGhostBold, ghostFor)}
        <span className="pz-space" />
        <button type="button" className="pz-btn" onClick={onChange}>
          <PiImagesBold aria-hidden="true" />
          <span>{words("change")}</span>
        </button>
        <button type="button" className="pz-btn" onClick={onReset}>
          <PiArrowCounterClockwiseBold aria-hidden="true" />
          <span>{words("reset")}</span>
        </button>
        <button type="button" className="pz-btn pz-main" onClick={onFinish}>
          <PiFlagCheckeredBold aria-hidden="true" />
          <span>{words("finish")}</span>
        </button>
      </div>
    </div>
  );
}

PuzzleTable.propTypes = {
  picture: PropTypes.shape({ src: PropTypes.string.isRequired, w: PropTypes.number.isRequired, h: PropTypes.number.isRequired }).isRequired,
  game: PropTypes.object.isRequired,
  setGame: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired,
  onFinish: PropTypes.func.isRequired,
  onChange: PropTypes.func.isRequired,
  words: PropTypes.func.isRequired,
};
