/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useMemo, useRef, useState } from "react";
import { PiArrowsLeftRightBold, PiBroomBold, PiEraserDuotone, PiHandPointingDuotone, PiTrashBold } from "react-icons/pi";
import { Canvas, Handle, Step } from "../kit/ui";
import useTool from "../kit/useTool";
import { COLS, EDGES, examples, fitValue, goodPart, keyOf, makePart, neighbours, pointOf, ROWS, solve, TYPES } from "./circuit.logic";
import { flag, oneOf, settings } from "./science.logic";
import { Facts, Lab, T, useNumber } from "./scienceParts";

const words = {
  example: ["Örnek Devre", "Example"], simple: ["Basit", "Simple"], series: ["Seri", "Series"], parallel: ["Paralel", "Parallel"], mixed: ["Karışık", "Mixed"], meters: ["Ölçüm", "Measuring"], short: ["Kısa Devre", "Short Circuit"],
  look: ["Görünüm", "View"], picture: ["Resim", "Picture"], symbol: ["Sembol", "Symbols"], flow: ["Akımı Göster", "Show The Current"], electrons: ["Elektron Yönü", "Electron Direction"], values: ["Değerleri Göster", "Show Values"],
  volts: ["Pillerin Gerilimi (V)", "Voltage Of The Cells (V)"], ohms: ["Ampullerin Direnci (Ω)", "Resistance Of The Bulbs (Ω)"], clear: ["Tahtayı Boşalt", "Clear The Board"], clearAsk: ["Bütün devre elemanları kaldırılsın mı?", "Remove all the parts?"],
  hand: ["Seç", "Select"], erase: ["Sil", "Erase"], wire: ["Kablo", "Wire"], cell: ["Pil", "Cell"], bulb: ["Ampul", "Bulb"], switch: ["Anahtar", "Switch"], resistor: ["Direnç", "Resistor"], ammeter: ["Ampermetre", "Ammeter"], voltmeter: ["Voltmetre", "Voltmeter"],
  switchN: ["Anahtar {n} Kapalı", "Switch {n} Closed"], board: ["Devre tahtası", "Circuit board"], place: ["Yerleştirme yeri: {name}", "Place for: {name}"], closed: ["Kapalı", "Closed"], open: ["Açık", "Open"],
  isNone: ["Pil Yok", "No Cell"], isNoneText: ["Akım için devreye bir pil ekleyin.", "Add a cell to make a current."],
  isOpen: ["Açık Devre", "Open Circuit"], isOpenText: ["Akımın dolaşacağı kapalı bir yol yok; ampuller yanmaz.", "There is no closed path, so no current flows and no bulb lights."],
  isShort: ["Kısa Devre!", "Short Circuit!"], isShortText: ["Pilin iki ucu dirençsiz bir yolla birleşti. Gerçekte çok büyük akım geçer; kablo ve pil ısınır, yangın çıkabilir.", "The ends of the cell are joined by a path with no resistance. In real life a huge current would flow: wires and cell get hot and may start a fire."],
  isFlow: ["Kapalı Devre", "Closed Circuit"], isFlowText: ["Akım, pilin iki ucu arasında dolaşıyor.", "A current flows around from one end of the cell to the other."],
  current: ["Akım", "Current"], voltage: ["Gerilim", "Voltage"], resistance: ["Direnç", "Resistance"], power: ["Güç", "Power"], total: ["Eşdeğer Direnç", "Total Resistance"], mainCurrent: ["Ana Kol Akımı", "Main Current"], battery: ["Toplam Gerilim", "Total Voltage"],
  turn: ["Ters Çevir", "Turn Around"], remove: ["Kaldır", "Remove"],
  hint: ["Bir eleman seçip iki nokta arasına dokunun. Anahtar dokununca açılıp kapanır; elemanlar sürüklenerek taşınır.", "Choose a part and tap between two dots. Tap a switch to open or close it; drag parts to move them."],
  simplified: ["Basitleştirilmiş model: kablolar, pil ve ampermetre dirençsiz, ampullerin direnci sabit sayılır. Gerçek prizlerle asla deney yapmayın.", "Simplified model: wires, cells and ammeters have no resistance and a bulb's resistance does not change. Never experiment with mains sockets."],
};

const fields = settings({ look: oneOf("picture", "symbol"), flow: flag, electrons: flag, values: flag });
const switchesOf = (s) => s.parts.filter((part) => part.type === "switch").slice(0, 6);
const firstOf = (s, type) => s.parts.find((part) => part.type === type);
const same = (part, key) => keyOf(part.a, part.b) === key;

export const def = {
  id: "circuit",
  words,
  initial: () => ({ parts: examples.simple(), example: "simple", look: "picture", flow: true, electrons: false, values: true }),
  check: (s) => (fields.check(s) && typeof s.example === "string" && s.parts.length <= EDGES.length && s.parts.every(goodPart) && new Set(s.parts.map((part) => keyOf(part.a, part.b))).size === s.parts.length ? s : null),
  reduce(s, action, value) {
    const change = (key, next) => (s.parts.some((part) => same(part, key)) ? { ...s, example: "own", parts: s.parts.map((part) => (same(part, key) ? next(part) : part)) } : s);
    const all = (type, amount) => (firstOf(s, type) && Number.isFinite(amount) ? { ...s, parts: s.parts.map((part) => (part.type === type ? { ...part, value: fitValue(type, amount) } : part)) } : s);
    const taken = (a, b) => s.parts.some((part) => same(part, keyOf(a, b)));
    if (/^switch[1-6]$/.test(action)) {
      const one = switchesOf(s)[Number(action.slice(6)) - 1];
      return one ? { ...change(keyOf(one.a, one.b), (part) => ({ ...part, closed: typeof value === "boolean" ? value : !part.closed })), example: s.example } : s;
    }
    switch (action) {
      case "example": return Object.hasOwn(examples, value) ? { ...s, example: value, parts: examples[value]() } : s;
      case "clear": return s.parts.length ? { ...s, example: "own", parts: [] } : s;
      // A part may take the place of a piece of wire.
      case "put": {
        if (!TYPES.includes(value?.type) || !neighbours(value.a, value.b)) return s;
        const old = s.parts.find((part) => same(part, keyOf(value.a, value.b)));
        return old && (old.type !== "wire" || value.type === "wire") ? s : { ...s, example: "own", parts: [...s.parts.filter((part) => part !== old), makePart(value.type, value.a, value.b)] };
      }
      case "move": return neighbours(value?.a, value?.b) && !taken(value.a, value.b) ? change(value.key, (part) => ({ ...part, a: value.a, b: value.b })) : s;
      case "remove": return s.parts.some((part) => same(part, value)) ? { ...s, example: "own", parts: s.parts.filter((part) => !same(part, value)) } : s;
      case "turn": return change(value, (part) => ({ ...part, a: part.b, b: part.a }));
      case "flip": return { ...change(value, (part) => ({ ...part, closed: !part.closed })), example: s.example };
      case "value": return change(value?.key, (part) => ({ ...part, value: fitValue(part.type, value.value) }));
      case "volts": return all("cell", value);
      case "ohms": return all("bulb", value);
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    { id: "example", type: "choice", label: w("example"), value: s.example, options: Object.keys(examples).map((id) => ({ id, label: w(id) })) },
    ...switchesOf(s).map((part, n) => ({ id: `switch${n + 1}`, type: "toggle", label: w("switchN", { n: n + 1 }), value: part.closed })),
    ...fields.controls(s, w, ["flow", s.flow && "electrons", "values", "look"]),
    firstOf(s, "cell") && { id: "volts", type: "step", label: w("volts"), value: firstOf(s, "cell").value, min: 1.5, max: 9, step: 1.5 },
    firstOf(s, "bulb") && { id: "ohms", type: "step", label: w("ohms"), value: firstOf(s, "bulb").value, min: 5, max: 100, step: 5 },
    { id: "clear", type: "button", label: w("clear"), icon: PiBroomBold, confirm: w("clearAsk"), disabled: !s.parts.length },
  ].filter(Boolean),
};

// --- The parts, drawn from -50 to 50 along their wire --------------------
const metal = "#475569";
const Lead = ({ to = 30, color = metal }) => <path d={`M-50 0H${-to}M${to} 0H50`} stroke={color} strokeWidth="6" strokeLinecap="round" />;

function Glyph({ part, look, glow = 0, hot = false }) {
  const wire = hot ? "#dc2626" : metal;
  const symbol = look === "symbol";
  switch (part.type) {
    case "cell": return symbol ? (
      <><Lead to={7} color={wire} /><line x1="-7" x2="-7" y1="-12" y2="12" stroke={metal} strokeWidth="8" /><line x1="7" x2="7" y1="-25" y2="25" stroke={metal} strokeWidth="4" /><path d="M20 -18h12M26 -24v12M-32 -18h12" stroke="#dc2626" strokeWidth="3" /></>
    ) : (
      <><Lead to={36} color={wire} /><rect x="34" y="-7" width="7" height="14" rx="2" fill="#94a3b8" /><rect x="-36" y="-17" width="72" height="34" rx="6" fill="#1e293b" /><path d="M14 -17h16a6 6 0 0 1 6 6v22a6 6 0 0 1 -6 6h-16z" fill="#f59e0b" /><path d="M19 0h12M25 -6v12" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" /><path d="M-29 0h11" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" /></>
    );
    case "bulb": return (
      <>
        {glow > 0 && <circle r={26 + glow * 30} fill="#fbbf24" opacity={0.12 + glow * 0.25} />}
        {glow > 0 && <circle r={26 + glow * 14} fill="#fde047" opacity={0.2 + glow * 0.4} />}
        <Lead to={symbol ? 24 : 22} color={wire} />
        <circle r="24" fill={glow > 0 ? `rgb(${255 - 0 * glow} ${248 - 20 * glow} ${215 - 140 * glow})` : "#f8fafc"} stroke={metal} strokeWidth="4" />
        {symbol ? <path d="M-17 -17L17 17M-17 17L17 -17" stroke={metal} strokeWidth="4" /> : <path d="M-22 0H-12C-12 -16 -2 -16 -4 0S4 16 4 0S12 -16 12 0H22" fill="none" stroke={glow > 0 ? "#ea580c" : "#64748b"} strokeWidth="3" strokeLinecap="round" />}
      </>
    );
    case "switch": return <><Lead to={24} color={wire} /><line x1="-24" y1="0" x2={part.closed ? 24 : 17} y2={part.closed ? 0 : -27} stroke={symbol ? metal : "#0f766e"} strokeWidth="7" strokeLinecap="round" /><circle cx="-24" r="7" fill="#fff" stroke={metal} strokeWidth="4" /><circle cx="24" r="7" fill="#fff" stroke={metal} strokeWidth="4" /></>;
    case "resistor": return symbol ? <><Lead to={30} color={wire} /><path d="M-30 0L-25 -13L-15 13L-5 -13L5 13L15 -13L25 13L30 0" fill="none" stroke={metal} strokeWidth="4.5" strokeLinejoin="round" /></>
      : <><Lead to={30} color={wire} /><rect x="-32" y="-12" width="64" height="24" rx="10" fill="#e7c79b" stroke="#b08d57" strokeWidth="2" /><path d="M-17 -12v24" stroke="#7c2d12" strokeWidth="6" /><path d="M-4 -12v24" stroke="#111827" strokeWidth="6" /><path d="M9 -12v24" stroke="#111827" strokeWidth="6" /><path d="M22 -12v24" stroke="#ca8a04" strokeWidth="4" /></>;
    case "ammeter":
    case "voltmeter": return <><Lead to={24} color={wire} /><circle r="24" fill="#fff" stroke={part.type === "ammeter" ? "#2563eb" : "#7c3aed"} strokeWidth="4" /></>;
    default: return <line x1="-50" x2="50" stroke={wire} strokeWidth="6" strokeLinecap="round" />;
  }
}
const Letter = ({ type }) => (type === "ammeter" || type === "voltmeter" ? <text y="9" fontSize="26" textAnchor="middle" style={{ fontWeight: 700, fill: type === "ammeter" ? "#1d4ed8" : "#6d28d9" }}>{type === "ammeter" ? "A" : "V"}</text> : null);

const placed = ({ a, b }) => {
  const [p, q] = [pointOf(a), pointOf(b)];
  return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, turn: (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI, upright: p.x === q.x };
};
const nearest = ({ x, y }) => {
  let best = null;
  let far = 42;
  for (const [a, b] of EDGES) {
    const at = placed({ a, b });
    const away = at.upright ? Math.hypot(x - at.x, Math.max(0, Math.abs(y - at.y) - 32)) : Math.hypot(Math.max(0, Math.abs(x - at.x) - 32), y - at.y);
    if (away < far) { far = away; best = [a, b]; }
  }
  return best;
};

export default function Circuit() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const [hand, setHand] = useState("hand");
  const [chosen, setChosen] = useState(null);
  const [drag, setDrag] = useState(null);
  const [cursor, setCursor] = useState(null);
  const pull = useRef(null);
  const solved = useMemo(() => solve(s.parts), [s.parts]);
  const picked = s.parts.find((part) => same(part, chosen));
  const reading = (part) => {
    const { i, v } = solved.parts[keyOf(part.a, part.b)];
    if (part.type === "ammeter") return Math.abs(i) > 50 ? "! ! !" : `${number(Math.abs(i), 2)} A`;
    return `${number(Math.abs(v), 2)} V`;
  };
  const use = (part) => {
    const key = keyOf(part.a, part.b);
    if (hand === "erase") { act("remove", key); return; }
    if (part.type === "switch") act("flip", key);
    setChosen(key);
  };
  const point = (kind, at) => {
    if (kind === "down") {
      const edge = nearest(at);
      const part = edge && s.parts.find((one) => same(one, keyOf(...edge)));
      setCursor(null);
      if (!edge) { setChosen(null); return undefined; }
      pull.current = { part, from: at, moved: false, paint: hand === "erase" || (hand === "wire" && !part) };
      if (!part || (part.type === "wire" && TYPES.includes(hand) && hand !== "wire")) {
        pull.current.part = undefined;
        if (TYPES.includes(hand)) { act("put", { type: hand, a: edge[0], b: edge[1] }); setChosen(keyOf(...edge)); } else setChosen(null);
      } else if (hand === "erase") act("remove", keyOf(part.a, part.b));
      return undefined;
    }
    const held = pull.current;
    if (!held) return undefined;
    if (kind === "move") {
      if (held.paint) {
        const edge = nearest(at);
        if (edge) { if (hand === "erase") act("remove", keyOf(...edge)); else act("put", { type: "wire", a: edge[0], b: edge[1] }); }
      } else if (held.part && (held.moved || Math.hypot(at.x - held.from.x, at.y - held.from.y) > 18)) {
        held.moved = true;
        setDrag({ part: held.part, ...at });
      }
      return undefined;
    }
    pull.current = null;
    setDrag(null);
    if (held.moved) {
      const edge = nearest(at);
      // Its first end stays first, so a cell keeps its direction.
      const ends = edge && (held.part.a < held.part.b ? edge : [edge[1], edge[0]]);
      if (ends) { act("move", { key: keyOf(held.part.a, held.part.b), a: ends[0], b: ends[1] }); setChosen(keyOf(...ends)); }
    } else if (held.part && !held.paint) use(held.part);
    return undefined;
  };
  // Without a mouse: a frame walks over the places with the arrow keys, Enter puts the part.
  const walk = (dx, dy) => setCursor((now) => {
    const from = placed({ a: EDGES[now ?? 0][0], b: EDGES[now ?? 0][1] });
    let best = now ?? 0;
    let far = Infinity;
    EDGES.forEach(([a, b], n) => {
      const to = placed({ a, b });
      const [along, across] = dx ? [(to.x - from.x) * dx, Math.abs(to.y - from.y)] : [(to.y - from.y) * dy, Math.abs(to.x - from.x)];
      if (along > 0 && along + across * 2 < far) { far = along + across * 2; best = n; }
    });
    return best;
  });
  const look = { none: "isNone", open: "isOpen", short: "isShort", flow: "isFlow" }[solved.state];
  const limitsOf = { cell: [1.5, 9, 1.5, "V"], bulb: [5, 100, 5, "Ω"], resistor: [5, 100, 5, "Ω"] }[picked?.type];
  const editing = !tool.watching;
  const spot = EDGES[cursor ?? 0];
  const result = picked && solved.parts[chosen];
  const facts = picked && solved.state !== "short" && ["bulb", "resistor"].includes(picked.type)
    ? [{ label: w("voltage"), value: `${number(Math.abs(result.v), 2)} V` }, { label: w("current"), value: `${number(Math.abs(result.i), 2)} A` }, { label: w("resistance"), value: `${number(picked.value)} Ω` }, { label: w("power"), value: `${number(result.p, 2)} W` }]
    : solved.total && [{ label: w("battery"), value: `${number(solved.total.voltage, 2)} V` }, { label: w("mainCurrent"), value: `${number(solved.total.current, 2)} A` }, { label: w("total"), value: `${number(solved.total.resistance, 1)} Ω` }];
  return (
    <Lab tool={tool} more={["flow", "electrons", "values", "look", "volts", "ohms", "clear", ...switchesOf(s).map((_, n) => `switch${n + 1}`)]} hint={w("hint")} note={w("simplified")} top={(
      <>
        <div className="lab-sc-palette tool-control" role="group">
          {["hand", ...TYPES, "erase"].map((id) => (
            <button key={id} type="button" aria-pressed={hand === id} onClick={() => setHand(id)}>
              {id === "hand" ? <PiHandPointingDuotone aria-hidden="true" /> : id === "erase" ? <PiEraserDuotone aria-hidden="true" /> : <svg viewBox="-54 -32 108 64" aria-hidden="true"><Glyph part={{ type: id, closed: false }} look={s.look} /><Letter type={id} /></svg>}
              {w(id)}
            </button>
          ))}
        </div>
        {picked && (
          <div className="kit-controls">
            <b>{w(picked.type)}</b>
            {limitsOf && <Step label={w(picked.type === "cell" ? "voltage" : "resistance")} value={picked.value} min={limitsOf[0]} max={limitsOf[1]} step={limitsOf[2]} show={(value) => `${number(value)} ${limitsOf[3]}`} onChange={(value) => act("value", { key: chosen, value })} />}
            {picked.type === "cell" && <button type="button" className="chip" onClick={() => act("turn", chosen)}><PiArrowsLeftRightBold aria-hidden="true" />{w("turn")}</button>}
            <button type="button" className="chip" onClick={() => { act("remove", chosen); setChosen(null); }}><PiTrashBold aria-hidden="true" />{w("remove")}</button>
          </div>
        )}
      </>
    )}>
      <p className="lab-sc-say" data-tone={{ short: "bad", flow: "good" }[solved.state]} role="status"><b>{w(look)}</b><span>{w(`${look}Text`)}</span></p>
      <Canvas width={COLS * 100} height={ROWS * 100} label={w("board")} onPoint={editing ? point : undefined}>
        {Array.from({ length: COLS * ROWS }, (_, n) => { const at = pointOf(n); return <circle key={n} cx={at.x} cy={at.y} r="5" fill="#cbd5e1" />; })}
        {picked && !drag && (() => { const at = placed(picked); return <rect x={at.x - (at.upright ? 36 : 52)} y={at.y - (at.upright ? 52 : 36)} width={at.upright ? 72 : 104} height={at.upright ? 104 : 72} rx="16" fill="rgb(var(--brand-50))" stroke="rgb(var(--brand-500))" strokeWidth="2" strokeDasharray="7 5" />; })()}
        {s.parts.map((part) => {
          const key = keyOf(part.a, part.b);
          const at = placed(part);
          const { i, p } = solved.parts[key];
          const short = solved.state === "short";
          const hot = short && Math.abs(i) > 20;
          const speed = Math.min(2.4, Math.max(0.12, 0.16 / Math.abs(i || 1)));
          const way = (i > 0) === !s.electrons;
          const draw = (
            <g transform={`rotate(${at.turn})`}>
              <Glyph part={part} look={s.look} glow={p > 1e-4 && !short ? Math.min(1, Math.max(0.08, Math.sqrt(p / 1.8))) : 0} hot={hot} />
              {s.flow && i !== 0 && (hot || !short) && !["bulb", "cell", "ammeter", "resistor"].includes(part.type) && <line key={`${speed}${way}`} className="lab-sc-charge" x1={way ? -50 : 50} x2={way ? 50 : -50} stroke={hot ? "#fff" : "#fde047"} strokeWidth="6" strokeLinecap="round" strokeDasharray="0.1 24.9" style={{ animationDuration: `${speed}s` }} />}
            </g>
          );
          const text = part.type === "cell" ? `${number(part.value)} V` : part.type === "ammeter" || part.type === "voltmeter" ? reading(part)
            : s.values && !short && (part.type === "bulb" || part.type === "resistor") ? `${number(part.value)} Ω · ${number(Math.abs(i), 2)} A` : "";
          return (
            <g key={key} opacity={drag && same(drag.part, key) ? 0.25 : 1}>
              <Handle x={at.x} y={at.y} label={`${w(part.type)} ${part.type === "switch" ? w(part.closed ? "closed" : "open") : text}`} onPress={editing ? () => use(part) : undefined}>
                {draw}<Letter type={part.type} />
              </Handle>
              {text && <T x={at.upright ? at.x + 40 : at.x} y={at.upright ? at.y + 6 : at.y + (part.type === "cell" ? 42 : 48)} anchor={at.upright ? "start" : "middle"} halo>{text}</T>}
            </g>
          );
        })}
        {drag && <g transform={`translate(${drag.x} ${drag.y}) rotate(${placed(drag.part).turn})`} opacity=".85" pointerEvents="none"><Glyph part={drag.part} look={s.look} /></g>}
        {editing && TYPES.includes(hand) && (
          <Handle x={placed({ a: spot[0], b: spot[1] }).x} y={placed({ a: spot[0], b: spot[1] }).y} label={w("place", { name: w(hand) })} onKey={walk} onPress={() => act("put", { type: hand, a: spot[0], b: spot[1] })} pointerEvents="none">
            <rect x="-22" y="-22" width="44" height="44" rx="12" fill="none" stroke={cursor === null ? "transparent" : "rgb(var(--brand-600))"} strokeWidth="3" />
          </Handle>
        )}
      </Canvas>
      {facts && <Facts items={facts} />}
    </Lab>
  );
}
