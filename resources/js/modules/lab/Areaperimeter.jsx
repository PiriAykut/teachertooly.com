/* eslint-disable react-refresh/only-export-components */
import "./studioarts.css";
import { useRef } from "react";
import { PiCheckCircleFill, PiEraserBold, PiFlagBold, PiPersonSimpleWalkBold, PiStopBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { box, cellAt, COLS, joined, limits, makeTask, outline, perimeterOf, ROWS, samples, sorted } from "./areaperimeter.logic";
import { elapsed, flag, goodClock, range, settings, started, stopped } from "./science.logic";
import { Facts, Lab, T, useRedraw } from "./scienceParts";

const words = {
  sample: ["Alanı 12 Olan Şekil", "Shape With Area 12"], rectangle: ["Dikdörtgen", "Rectangle"], long: ["Uzun Dikdörtgen", "Long Rectangle"], strip: ["Şerit", "Strip"], ell: ["L Şekli", "L Shape"], plus: ["Artı", "Plus"], stairs: ["Basamak", "Stairs"],
  walk: ["Çevreyi Yürü", "Walk Round It"], stop: ["Durdur", "Stop"], clear: ["Temizle", "Clear"], clearAsk: ["Bütün kareler silinsin mi?", "Remove all squares?"], task: ["Görev Ver", "Give A Task"], endTask: ["Görevi Bitir", "End The Task"], count: ["Kareleri Say", "Count The Squares"], wide: ["Dikdörtgen: En", "Rectangle: Width"], high: ["Dikdörtgen: Boy", "Rectangle: Height"],
  area: ["Alan", "Area"], perimeter: ["Çevre", "Perimeter"], squares: ["{n} birimkare", "{n} unit squares"], units: ["{n} birim", "{n} units"], walked: ["Yürünen", "Walked"], limits: ["Bu Alanla Olabilecek Çevre", "Possible Perimeter"], between: ["{a} – {b} birim", "{a} – {b} units"],
  say: ["Alan içidir, çevre kenarıdır", "Area is inside, perimeter is the edge"], sayText: ["Alan, şekli kaplayan birimkarelerin; çevre, dış kenardaki birimlerin sayısıdır.", "The area counts the unit squares covering the shape; the perimeter counts the units along its edge."],
  empty: ["Bir şekil kurun", "Build a shape"], emptyText: ["Karelere dokunun veya parmağınızı gezdirin.", "Tap squares or move your finger across them."], apart: ["Kareler ayrı duruyor", "The squares are apart"], apartText: ["Kareler birbirine kenarlarından değmeli. Çevre, bütün parçaların çevresinin toplamıdır.", "Squares should touch by their sides. The perimeter is that of all the pieces together."],
  taskSay: ["Alanı {a}, çevresi {p} olan bir şekil kurun", "Build a shape with area {a} and perimeter {p}"], taskDone: ["Başardınız!", "You did it!"], taskText: ["Şu an alan {a}, çevre {p}.", "Now the area is {a} and the perimeter {p}."], board: ["Birim kareli tahta", "Board of unit squares"], cursor: ["İmleç: ok tuşlarıyla gezin, boşluk ile kare koyun", "Cursor: move with the arrow keys, press space to put a square"],
  hint: ["Kare eklemek veya silmek için tahtaya dokunun. Aynı alanla çevreyi büyütüp küçültmeyi deneyin.", "Tap the board to add or remove squares. Try making the perimeter longer and shorter with the same area."], note: ["Her kare 1 birim × 1 birimdir. Deliği olan şekillerde içteki kenar da çevreye eklenir. En az ve en çok değerleri, kenarlarından birleşen kareler içindir.", "Each square is 1 unit by 1 unit. In a shape with a hole the inner edge counts too. The least and the most are for squares joined by their sides."],
};
const SPEED = 3; // units a second
const fields = settings({ count: flag, wide: range(1, 14), high: range(1, 9) });
const goodTask = (task) => task === null || (Number.isInteger(task.area) && Number.isInteger(task.perimeter) && task.area > 0 && task.area < 99 && task.perimeter > 0 && task.perimeter < 200);
const sampleOf = (cells) => Object.keys(samples).find((id) => samples[id].join() === cells.join()) ?? "";
const put = (s, cells) => ({ ...s, cells, clock: null });
export const def = {
  id: "areaperimeter",
  words,
  initial: () => ({ cells: samples.ell, count: true, wide: 4, high: 3, clock: null, task: null }),
  check: (s) => (fields.check(s) && Number.isInteger(s.wide) && Number.isInteger(s.high) && Array.isArray(s.cells) && s.cells.length <= COLS * ROWS && s.cells.every((n) => Number.isInteger(n) && n >= 0 && n < COLS * ROWS) && sorted(s.cells).length === s.cells.length && (s.clock === null || goodClock(s.clock)) && goodTask(s.task) ? { ...s, cells: sorted(s.cells) } : null),
  reduce(s, action, value) {
    switch (action) {
      case "paint": {
        const { cell, on } = value ?? {};
        if (!Number.isInteger(cell) || cell < 0 || cell >= COLS * ROWS || s.cells.includes(cell) === Boolean(on)) return s;
        return put(s, on ? sorted([...s.cells, cell]) : s.cells.filter((one) => one !== cell));
      }
      case "sample": return Object.hasOwn(samples, value) ? put(s, samples[value]) : s;
      case "wide": case "high": {
        const next = fields.put(s, action, typeof value === "number" ? Math.round(value) : value);
        return put(next, box(Math.floor((COLS - next.wide) / 2), Math.floor((ROWS - next.high) / 2), next.wide, next.high));
      }
      case "walk": return s.cells.length ? { ...s, clock: started(stopped(0), serverNow()) } : s;
      case "stop": return s.clock ? { ...s, clock: null } : s;
      case "clear": return s.cells.length ? put(s, []) : s;
      case "task": return { ...put(s, []), task: makeTask() };
      case "endTask": return s.task ? { ...s, task: null } : s;
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    s.clock ? { id: "stop", type: "button", label: w("stop"), icon: PiStopBold, main: true } : { id: "walk", type: "button", label: w("walk"), icon: PiPersonSimpleWalkBold, main: true, disabled: !s.cells.length },
    { id: "task", type: "button", label: w("task"), icon: PiFlagBold },
    s.task && { id: "endTask", type: "button", label: w("endTask") },
    { id: "clear", type: "button", label: w("clear"), icon: PiEraserBold, disabled: !s.cells.length },
    ...fields.controls(s, w, ["count"]),
    !s.task && { id: "sample", type: "choice", label: w("sample"), value: sampleOf(s.cells), options: Object.keys(samples).map((id) => ({ id, label: w(id) })) },
    ...(s.task ? [] : fields.controls(s, w, ["wide", "high"])),
  ],
};
const U = 42;
const [W, H] = [COLS * U + 24, ROWS * U + 24];

export default function Areaperimeter() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const loops = outline(s.cells);
  const [area, perimeter] = [s.cells.length, perimeterOf(s.cells)];
  const walked = s.clock ? Math.min(perimeter, elapsed(s.clock, serverNow(), SPEED)) : 0;
  useRedraw(Boolean(s.clock) && walked < perimeter);
  const painting = useRef(null);
  const cursor = useRef([0, 0]);
  const drag = (kind, p) => {
    if (kind === "up") return undefined;
    const [x, y] = [Math.floor((p.x - 12) / U), Math.floor((p.y - 12) / U)];
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return kind === "down" ? false : undefined;
    const cell = cellAt(x, y);
    if (kind === "down") painting.current = !s.cells.includes(cell);
    act("paint", { cell, on: painting.current });
    return undefined;
  };
  // What has been walked, loop after loop, and where the walker is.
  let left = walked;
  let walker = null;
  const trail = s.clock ? loops.map((loop) => {
    const go = Math.min(left, loop.length);
    left -= go;
    if (go <= 0) return "";
    const points = Array.from({ length: Math.floor(go) + 1 }, (_, n) => loop[n % loop.length]);
    const part = go - Math.floor(go);
    if (part) { const [a, b] = [loop[Math.floor(go) % loop.length], loop[(Math.floor(go) + 1) % loop.length]]; points.push([a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part]); }
    const last = points.at(-1);
    const before = points.at(-2) ?? last;
    walker = [...last, (Math.atan2(last[1] - before[1], last[0] - before[0]) * 180) / Math.PI];
    return `M${points.map(([x, y]) => `${x * U} ${y * U}`).join("L")}`;
  }).join("") : "";
  const whole = joined(s.cells);
  const [low, high] = limits(area || 1);
  const done = s.task && whole && area === s.task.area && perimeter === s.task.perimeter;
  const say = s.task ? null : !area ? "empty" : whole ? "say" : "apart";
  return (
    <Lab tool={tool} more={["count", "wide", "high"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status" data-tone={done ? "good" : undefined}>{s.task ? <><b>{done && <PiCheckCircleFill aria-hidden="true" className="lab-ar-tick" />}{done ? w("taskDone") : w("taskSay", { a: s.task.area, p: s.task.perimeter })}</b><span>{w("taskText", { a: area, p: perimeter })}</span></> : <><b>{w(say)}</b><span>{w(`${say}Text`)}</span></>}</p>
      <Canvas width={W} height={H} label={w("board")} onPoint={tool.watching ? undefined : drag} style={{ cursor: "pointer" }}>
        <g transform="translate(12 12)">
          <path d={`${Array.from({ length: COLS + 1 }, (_, n) => `M${n * U} 0V${ROWS * U}`).join("")}${Array.from({ length: ROWS + 1 }, (_, n) => `M0 ${n * U}H${COLS * U}`).join("")}`} stroke="#e2e8f0" strokeWidth="1.5" />
          {s.cells.map((cell, n) => { const [x, y] = [(cell % COLS) * U, Math.floor(cell / COLS) * U]; return <g key={cell}><rect x={x + 1} y={y + 1} width={U - 2} height={U - 2} fill={(cell + Math.floor(cell / COLS)) % 2 ? "#93c5fd" : "#a5cffc"} className="lab-ar-in" />{s.count && <T x={x + U / 2} y={y + U / 2 + 6} color="#1e40af" style={{ fontSize: 17 }}>{n + 1}</T>}</g>; })}
          <path d={loops.map((loop) => `M${loop.map(([x, y]) => `${x * U} ${y * U}`).join("L")}Z`).join("")} fill="none" stroke="#1d4ed8" strokeWidth="6" strokeLinejoin="round" />
          {s.clock && <path d={trail} fill="none" stroke="#f97316" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />}
          {walker && <g transform={`translate(${walker[0] * U} ${walker[1] * U}) rotate(${walker[2]})`}><circle cx="11" r="7" fill="#1e293b" /><ellipse rx="14" ry="12" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" /><path d="M-14 0H14" stroke="#7f1d1d" strokeWidth="2.5" />{[[-6, -5], [4, -6], [-6, 5], [4, 6]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.6" fill="#1e293b" />)}</g>}
          {!tool.watching && <g className="lab-ar-cursor"><Handle x={cursor.current[0] * U} y={cursor.current[1] * U} label={w("cursor")} onKey={(dx, dy) => { cursor.current = [(cursor.current[0] + dx + COLS) % COLS, (cursor.current[1] + dy + ROWS) % ROWS]; document.activeElement?.setAttribute("transform", `translate(${cursor.current[0] * U} ${cursor.current[1] * U})`); }} onPress={() => { const cell = cellAt(...cursor.current); act("paint", { cell, on: !s.cells.includes(cell) }); }}><rect width={U} height={U} fill="none" pointerEvents="none" /></Handle></g>}
        </g>
      </Canvas>
      <Facts items={[{ label: w("area"), value: w("squares", { n: area }), color: "#93c5fd" }, { label: w("perimeter"), value: w("units", { n: perimeter }), color: "#1d4ed8" }, s.clock && { label: w("walked"), value: w("units", { n: Math.floor(walked + 1e-6) }), color: "#f97316" }, area > 0 && whole && { label: w("limits"), value: w("between", { a: low, b: high }) }]} />
    </Lab>
  );
}
