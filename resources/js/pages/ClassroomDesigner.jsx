import PropTypes from "prop-types";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  PiArrowClockwiseBold,
  PiCopyBold,
  PiShuffleBold,
  PiTrashBold,
  PiUserListBold,
  PiXBold,
} from "react-icons/pi";
import { useI18n } from "../i18n";
import useClassList, { parseNames } from "../hooks/useClassList";
import { Look } from "../modules/kit/look";
import { useKitWords } from "../modules/kit/ui";
import { useShare } from "../pair";

// A drag-and-drop plan of the classroom: desks, tables, the board, the door. The room is
// drawn in its own units (1200 × 860) and scaled to the panel, so it stays sharp at any
// size. Students from the shared class list are seated in order or shuffled.

const ROOM = { w: 1200, h: 800 };
const GRID = 20;
const storageKey = "ftt-classroom";

// Every kind of thing in the room: its size, and where its seats are (relative to its centre).
const kinds = {
  desk1: { w: 90, h: 60, seats: [[0, 0]] },
  desk2: { w: 170, h: 60, seats: [[-42, 0], [42, 0]] },
  round: { w: 150, h: 150, round: true, seats: [[0, -48], [48, 0], [0, 48], [-48, 0]] },
  teacher: { w: 180, h: 70, seats: [] },
  board: { w: 380, h: 22, seats: [] },
  door: { w: 90, h: 16, seats: [] },
  window: { w: 160, h: 12, seats: [] },
  shelf: { w: 150, h: 44, seats: [] },
};
const palette = ["desk1", "desk2", "round", "teacher", "board", "door", "window", "shelf"];

let nextId = 1;
const make = (type, x, y, rot = 0) => ({ id: `${type}-${Date.now().toString(36)}-${nextId++}`, type, x, y, rot });

// Ready-made rooms to start from.
const layouts = {
  rows: () => [
    make("board", 600, 34), make("teacher", 190, 150), make("door", 1160, 700, 90), make("window", 30, 430, 90),
    ...[0, 1, 2, 3].flatMap((row) => [270, 600, 930].map((x) => make("desk2", x, 280 + row * 130))),
  ],
  u: () => [
    make("board", 600, 34), make("teacher", 600, 150), make("door", 1160, 700, 90),
    ...[260, 360, 460, 560, 660].map((y) => make("desk1", 170, y + 60, 90)),
    ...[380, 520, 680, 820].map((x) => make("desk1", x, 730)),
    ...[260, 360, 460, 560, 660].map((y) => make("desk1", 1030, y + 60, -90)),
  ],
  groups: () => [
    make("board", 600, 34), make("teacher", 190, 140), make("door", 1160, 700, 90),
    ...[[330, 340], [600, 340], [870, 340], [330, 620], [600, 620], [870, 620]].map(([x, y]) => make("round", x, y)),
  ],
};

const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.items) return saved;
  } catch {
    // Nothing saved, or unreadable: start from rows.
  }
  return { items: layouts.rows(), seating: {} };
};

const snap = (value) => Math.round(value / GRID) * GRID;
const short = (name, max) => (name.length > max ? `${name.slice(0, max - 1)}…` : name);

// Seats in reading order: front row first, then left to right.
const seatsOf = (items) => items.flatMap((item) => {
  const { seats } = kinds[item.type];
  const angle = (item.rot * Math.PI) / 180;
  return seats.map(([dx, dy], index) => ({
    key: `${item.id}:${index}`,
    x: item.x + dx * Math.cos(angle) - dy * Math.sin(angle),
    y: item.y + dx * Math.sin(angle) + dy * Math.cos(angle),
  }));
}).sort((a, b) => (Math.abs(a.y - b.y) > 30 ? a.y - b.y : a.x - b.x));

function Piece({ item, selected, name, labels, onPointerDown }) {
  const kind = kinds[item.type];
  const { w, h } = kind;
  const seatNames = kind.seats.map((_, index) => name(`${item.id}:${index}`));
  const label = labels[item.type];
  return (
    <g transform={`translate(${item.x} ${item.y}) rotate(${item.rot})`} className="room-piece" data-type={item.type}
      data-selected={selected} onPointerDown={onPointerDown}>
      {kind.round ? (
        <circle r={w / 2 - 22} className="room-shape" />
      ) : (
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={item.type === "board" || item.type === "door" || item.type === "window" ? 4 : 10} className="room-shape" />
      )}
      {item.type === "door" && <path d={`M${-w / 2} ${h / 2} A${w} ${w} 0 0 0 ${w / 2} ${h / 2 - w}`} className="room-door-swing" />}
      {kind.round && kind.seats.map(([dx, dy], index) => (
        <circle key={index} cx={dx * 1.25} cy={dy * 1.25} r="13" className="room-chair" />
      ))}
      {!kind.round && kind.seats.map(([dx], index) => (
        <rect key={index} x={dx - 22} y={h / 2 + 6} width="44" height="14" rx="7" className="room-chair" />
      ))}
      {/* Labels stay upright however the piece is turned. */}
      <g transform={`rotate(${-item.rot})`}>
        {kind.seats.length === 0 && item.type !== "door" && item.type !== "window" && (
          <text className="room-label" dy="5">{label}</text>
        )}
      </g>
      {kind.seats.map(([dx, dy], index) => {
        const seatName = seatNames[index];
        if (!seatName) return null;
        return (
          <g key={index} transform={`translate(${dx} ${dy}) rotate(${-item.rot})`}>
            <text className="room-name" dy="6">{short(seatName, kind.round ? 7 : item.type === "desk1" ? 9 : 8)}</text>
          </g>
        );
      })}
    </g>
  );
}

Piece.propTypes = {
  item: PropTypes.object.isRequired,
  selected: PropTypes.bool.isRequired,
  name: PropTypes.func.isRequired,
  labels: PropTypes.object.isRequired,
  onPointerDown: PropTypes.func.isRequired,
};

export default function ClassroomDesigner() {
  const { t } = useI18n();
  const look = useKitWords();
  const [list, setList] = useClassList();
  useShare("tool:list", { list }, { list: setList });
  const names = useMemo(() => parseNames(list), [list]);
  const [room, setRoom] = useState(load);
  const [selected, setSelected] = useState(null);
  useShare("tool:seating", { room }, { room: setRoom });
  const svgRef = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(room));
    } catch {
      // Kept for this visit only.
    }
  }, [room]);

  const labels = Object.fromEntries(palette.map((type) => [type, t(`room.${type}`)]));
  const seats = seatsOf(room.items);
  const seated = Object.values(room.seating).filter(Boolean).length;
  const name = (key) => room.seating[key];
  const update = (change) => setRoom((current) => ({ ...current, ...change(current) }));

  // From a pointer on screen to a point in the room's own units.
  const toRoom = (event) => {
    const svg = svgRef.current;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  };

  const startDrag = (item) => (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.stopPropagation();
    setSelected(item.id);
    const at = toRoom(event);
    drag.current = { id: item.id, dx: at.x - item.x, dy: at.y - item.y };
    svgRef.current.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event) => {
    const active = drag.current;
    if (!active) return;
    const at = toRoom(event);
    update(({ items }) => ({
      items: items.map((item) => (item.id === active.id
        ? { ...item, x: Math.max(0, Math.min(ROOM.w, snap(at.x - active.dx))), y: Math.max(0, Math.min(ROOM.h, snap(at.y - active.dy))) }
        : item)),
    }));
  };

  // New pieces land in the middle, a little apart from the last one added.
  const add = (type) => {
    const offset = (room.items.length % 6) * GRID;
    const item = make(type, snap(ROOM.w / 2 + offset), snap(ROOM.h / 2 + offset));
    update(({ items }) => ({ items: [...items, item] }));
    setSelected(item.id);
  };

  const current = room.items.find((item) => item.id === selected);
  const rotate = () => update(({ items }) => ({ items: items.map((item) => (item.id === selected ? { ...item, rot: (item.rot + 45) % 360 } : item)) }));
  const duplicate = () => {
    const copy = make(current.type, Math.min(ROOM.w, current.x + 2 * GRID), Math.min(ROOM.h, current.y + 2 * GRID), current.rot);
    update(({ items }) => ({ items: [...items, copy] }));
    setSelected(copy.id);
  };
  const remove = () => {
    update(({ items, seating }) => ({
      items: items.filter((item) => item.id !== selected),
      seating: Object.fromEntries(Object.entries(seating).filter(([key]) => !key.startsWith(`${selected}:`))),
    }));
    setSelected(null);
  };

  // Seat the class in the room's reading order, or in a random one.
  const seat = (order) => update(() => ({ seating: Object.fromEntries(seats.map((seatAt, index) => [seatAt.key, order[index] ?? null])) }));
  const shuffled = () => {
    const copy = [...names];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  return (
    <div className="tool-stack">
      {/* Everything that can go in the room, in one row that scrolls sideways on a narrow panel. */}
      <div className="tool-control room-palette" role="group" aria-label={t("room.add")}>
        {palette.map((type) => (
          <button key={type} type="button" className="chip shrink-0 whitespace-nowrap" onClick={() => add(type)}>+ {labels[type]}</button>
        ))}
      </div>

      <div className="room-frame">
        <Look words={look} share="look:classroom"><svg ref={svgRef} viewBox={`0 0 ${ROOM.w} ${ROOM.h}`} className="room" role="img" aria-label={t("tool.classroom")}
          onPointerDown={() => setSelected(null)} onPointerMove={moveDrag} onLostPointerCapture={() => { drag.current = null; }}>
          <defs>
            <pattern id="room-grid" width={GRID * 2} height={GRID * 2} patternUnits="userSpaceOnUse">
              <path d={`M${GRID * 2} 0H0V${GRID * 2}`} className="room-grid-line" />
            </pattern>
          </defs>
          <rect width={ROOM.w} height={ROOM.h} className="room-floor" />
          <rect width={ROOM.w} height={ROOM.h} fill="url(#room-grid)" />
          {room.items.map((item) => (
            <Piece key={item.id} item={item} selected={item.id === selected} name={name} labels={labels} onPointerDown={startDrag(item)} />
          ))}
        </svg></Look>
        {current && (
          <div className="room-actions tool-control" onPointerDown={(event) => event.stopPropagation()}>
            <button type="button" className="icon-button" aria-label={t("room.rotate")} title={t("room.rotate")} onClick={rotate}><PiArrowClockwiseBold aria-hidden="true" /></button>
            <button type="button" className="icon-button" aria-label={t("room.duplicate")} title={t("room.duplicate")} onClick={duplicate}><PiCopyBold aria-hidden="true" /></button>
            <button type="button" className="icon-button text-red-700" aria-label={t("room.remove")} title={t("room.remove")} onClick={remove}><PiTrashBold aria-hidden="true" /></button>
          </div>
        )}
      </div>

      <div className="tool-control flex flex-wrap items-center gap-2">
        <div className="segmented mx-0" role="group" aria-label={t("room.layout")}>
          {Object.keys(layouts).map((id) => (
            <button key={id} type="button" className="sticker-tab whitespace-nowrap px-3"
              onClick={() => {
                setRoom({ items: layouts[id](), seating: {} });
                setSelected(null);
              }}>
              {t(`room.layout.${id}`)}
            </button>
          ))}
        </div>
        <span className="me-auto text-sm font-medium text-slate-500">
          {names.length ? t("room.count", { seats: seats.length, students: names.length }) : t("room.namesHint")}
        </span>
        <div className="flex gap-2">
        <button type="button" className="primary-button" disabled={!names.length} onClick={() => seat(names)}>
          <PiUserListBold aria-hidden="true" />
          {t("room.seat")}
        </button>
        <button type="button" className="secondary-button" disabled={!names.length} onClick={() => seat(shuffled())}>
          <PiShuffleBold aria-hidden="true" />
          {t("room.shuffle")}
        </button>
        {seated > 0 && (
          <button type="button" className="secondary-button px-3" aria-label={t("room.clearNames")} title={t("room.clearNames")}
            onClick={() => update(() => ({ seating: {} }))}>
            <PiXBold aria-hidden="true" />
          </button>
        )}
        </div>
      </div>
    </div>
  );
}
